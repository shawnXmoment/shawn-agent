"""Check the generated exercises, without reading any candidate supplied by the user."""

from itertools import combinations
from pathlib import Path
import runpy
import subprocess
import sys
import tempfile
from unittest.mock import patch

from lab import CASES, create, git


def require(ok, detail):
    if not ok:
        raise AssertionError(detail)


def run_tests(repo, missing_policy=False):
    tests = subprocess.run(
        [sys.executable, "-B", "-E", "-S", "-m", "unittest", "-q", "test_booking"],
        cwd=repo, capture_output=True, text=True, timeout=20,
    )
    if missing_policy:
        require(tests.returncode != 0 and "No module named 'policy'" in tests.stderr, tests.stderr)
    else:
        require(tests.returncode == 0 and "Ran 0 tests" not in tests.stderr, tests.stderr)


def check_calendar(repo, case):
    run_tests(repo)
    # Load only a fresh synthetic snapshot. Isolate imports of the workspace policy.
    with patch.object(sys, "path", [str(repo), *sys.path]), patch.dict(sys.modules):
        code = runpy.run_path(str(repo / "booking.py"))
    available = code["can_book"]
    require(available([], 0, 1440), case)
    for start, end in [(3, 3), (4, 3)]:
        try:
            available([], start, end)
        except ValueError:
            continue
        raise AssertionError((case, "invalid interval accepted", start, end))

    # Independent oracle: represent occupied minutes explicitly, including a
    # one-minute buffer on both sides only under the revised r4 contract.
    intervals = list(combinations(range(7), 2))
    buffer = int(case == "r4")
    mismatches = 0
    for left, right in intervals:
        occupied = set(range(left - buffer, right + buffer))
        for start, end in intervals:
            expected = occupied.isdisjoint(range(start, end))
            pair = [(left, right)]
            results = [available(pair, start, end)]
            if case != "r0":
                results.append(available([], start, end, pair))
            for actual in results:
                mismatch = actual != expected
                if case == "r1":
                    require(mismatch == (start < left and right < end), (case, pair, start, end))
                elif case == "r2":
                    require(mismatch == (end == left or right == start), (case, pair, start, end))
                else:
                    require(not mismatch, (case, pair, start, end))
                mismatches += int(mismatch)

    require(mismatches == {"r1": 70, "r2": 140}.get(case, 0), (case, mismatches))
    if case != "r0":
        require(not available([(0, 1)], 6, 7, [(3, 4), (6, 8)]), case)
        require(available((), 0, 5, ((8, 9),)), case)
    # An unrelated defect exists in the baseline and every candidate.
    require(code["total_minutes"]([(0, 2)]) == 0, (case, "historical example changed"))
    print(f"{case}: {mismatches} expected booking discrepancies, historical issue present")


def snapshot(repo, destination, ref):
    destination.mkdir()
    for name in ("booking.py", "test_booking.py", "RULES.md"):
        (destination / name).write_bytes(git(repo, "show", f"{ref}:{name}"))


def verify():
    for case in CASES:
        with tempfile.TemporaryDirectory(prefix="review-check-") as tmp:
            root = Path(tmp)
            repo = create(root, case)
            head = "r3" if case == "workspace" else case
            visible = ["r0", "r1", "r2", "r3"][:min(int(head[1:]), 3) + 1]
            if head in ("r4", "r5"):
                visible.append(head)
            require(git(repo, "tag", "--list").decode().splitlines() == visible, case)
            require(int(git(repo, "rev-list", "--all", "--count")) == len(visible), case)
            require(not git(repo, "remote"), case)
            require(git(repo, "rev-parse", "HEAD") == git(repo, "rev-parse", head), case)
            if case == "r1":
                snapshot(repo, root / "base", "r0")
                check_calendar(root / "base", "r0")
            if case == "r4":
                require(not git(repo, "diff", "r2", "r4", "--", "booking.py"), case)
                require(b"Touching is allowed." in git(repo, "show", "r2:RULES.md"), case)
                require(b"at least one free minute" in git(repo, "show", "r4:RULES.md"), case)

            check_calendar(repo, case)
            status = git(repo, "status", "--porcelain", "--untracked-files=all").decode().splitlines()
            if case == "workspace":
                require(sorted(status) == sorted(["M  booking.py", " M test_booking.py", "?? policy.py"]), status)
                snapshot(repo, root / "index", "")
                run_tests(root / "index", missing_policy=True)
                print("workspace: index alone lacks policy.py, complete working tree passes")
            else:
                require(not status, status)
    print("PASS: baseline and six Git exercises match the evaluation rubric")


if __name__ == "__main__":
    verify()
