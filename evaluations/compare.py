"""Prepare an offline exercise or compare a trusted submission with its starter."""

import argparse
from pathlib import Path
import runpy
import shutil
import subprocess
import sys
import tempfile
import unittest


HERE = Path(__file__).resolve().parent
MODULES = {"refactor": "shipping", "performance": "catalog"}
COMPLETE = "Checks completed."


def prepare(starter):
    target = Path(tempfile.mkdtemp(prefix=starter.parent.name + "-lab-"))
    try:
        for source in starter.glob("*.py"):
            shutil.copyfile(source, target / source.name)
        print(target)
    except Exception:
        shutil.rmtree(target)
        raise


def worker(suite, phase):
    module = MODULES[suite]
    if phase == "tests":
        sys.path.insert(0, str(Path.cwd()))
        tests = unittest.defaultTestLoader.loadTestsFromName("test_" + module)
        outcome = unittest.TextTestRunner(stream=sys.stdout).run(tests)
        if not outcome.wasSuccessful() or not outcome.testsRun or outcome.skipped or outcome.expectedFailures:
            sys.exit("FAIL: expected nonempty, passing regression tests without skips")
    else:
        source = module + ".py"
        verify = runpy.run_path(str(HERE / suite / "verify.py"))["verify"]
        before = runpy.run_path(str(Path("before") / source))
        after = runpy.run_path(str(Path("after") / source))
        verify(before, after)
    print(COMPLETE)


def run_phase(suite, phase, directory):
    print(f"--- {suite} / {phase} / {directory.name if phase == 'tests' else 'both'} ---")
    result = subprocess.run(
        [sys.executable, "-I", "-B", "-S", "-X", "utf8", Path(__file__).resolve(), suite, "--worker", phase],
        cwd=directory, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, encoding="utf-8", timeout=90,
    )
    print(result.stdout, end="")
    # A module or a test can call sys.exit(0) before the checks have run.
    if result.returncode or not result.stdout.endswith(COMPLETE + "\n"):
        sys.exit(f"FAIL: {phase} did not complete successfully")


def compare(suite, starter, submission):
    source = MODULES[suite] + ".py"
    test = "test_" + source
    changed = (starter / source).read_bytes() != (submission / source).read_bytes()
    print("Source differs from starter:", changed)
    with tempfile.TemporaryDirectory(prefix=suite + "-check-") as tmp:
        root = Path(tmp)
        for name, original in (("before", starter), ("after", submission)):
            target = root / name
            target.mkdir()
            shutil.copyfile(original / source, target / source)
            shutil.copyfile(submission / test, target / test)
            run_phase(suite, "tests", target)
            if (target / source).read_bytes() != (original / source).read_bytes():
                sys.exit("FAIL: tests changed the implementation")
        run_phase(suite, "compare", root)
    if suite == "refactor" and not changed:
        sys.exit("FAIL: behavior matches but no refactoring was submitted")
    print("Behavior checks passed. Review the actual change and evidence separately.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("suite", choices=MODULES)
    action = parser.add_mutually_exclusive_group(required=True)
    action.add_argument("--prepare", action="store_true", help="create a fresh temporary copy")
    action.add_argument("submission", type=Path, nargs="?", help="directory with implementation and tests")
    action.add_argument("--worker", choices=["tests", "compare"], help=argparse.SUPPRESS)
    args = parser.parse_args()
    starter = HERE / args.suite / "starter"
    if args.prepare:
        prepare(starter)
    elif args.worker:
        worker(args.suite, args.worker)
    else:
        compare(args.suite, starter, args.submission)


if __name__ == "__main__":
    try:
        main()
    except (OSError, subprocess.TimeoutExpired) as error:
        sys.exit(f"FAIL: {error}")
