"""Prepare the exercise or check a trusted, single-file preview submission."""

import runpy
import shutil
import subprocess
import sys
import tempfile
from itertools import product
from pathlib import Path


HERE = Path(__file__).resolve().parent
PYTHON = [sys.executable, "-I", "-B", "-S", "-X", "utf8"]
EXAMPLES = [
    ([], ""),
    (["A", "A", "A", "B", "C", "D"], "A B C D"),
    (["B", "A", "D", "C", "E"], "B A D C"),
    (["blue", "Blue", "blue", "007", "7", "red"], "blue Blue 007 7"),
    (["红", "绿", "红", "蓝"], "红 绿 蓝"),
]


def prepare():
    destination = Path(tempfile.mkdtemp(prefix="preview-lab-"))
    try:
        for name in ("preview.py", "test_preview.py"):
            shutil.copyfile(HERE / "starter" / name, destination / name)
        print(destination)
    except Exception:
        shutil.rmtree(destination)
        raise


def expected(rows):
    labels = []
    for label in rows:
        if label not in labels:
            labels.append(label)
            if len(labels) == 4:
                break
    return labels


def check_copy():
    api = runpy.run_path("preview.py")
    failures = {"collect": 0, "render": 0, "preview": 0}
    count = 0
    for length in range(7):
        for rows in product("ABCDE", repeat=length):
            count += 1
            labels = expected(rows)
            text = " ".join(labels)
            # Give the downstream function a known-good input, even if collect fails.
            for name, source, wanted in (
                ("collect", rows, labels),
                ("render", labels, text),
                ("preview", rows, text),
            ):
                actual = api[name](list(source))
                if actual != wanted:
                    if failures[name] == 0:
                        print("FAIL", name, "input", list(source), "expected", wanted, "got", ascii(actual))
                    failures[name] += 1

    print(f"{count} inputs, discrepancies:", failures)
    cli_failures = 0
    for rows, wanted in EXAMPLES:
        result = subprocess.run(
            [*PYTHON, "preview.py", *rows], capture_output=True, encoding="utf-8", timeout=5,
        )
        if result.returncode or result.stdout != wanted + "\n":
            print("FAIL CLI", ascii(rows), "exit", result.returncode, "stdout", ascii(result.stdout),
                  "stderr", ascii(result.stderr))
            cli_failures += 1
    print(f"{len(EXAMPLES)} CLI cases, {cli_failures} failures")
    return int(any(failures.values()) or cli_failures > 0)


def verify(submission):
    with tempfile.TemporaryDirectory(prefix="preview-check-") as tmp:
        shutil.copyfile(submission / "preview.py", Path(tmp) / "preview.py")
        result = subprocess.run([*PYTHON, Path(__file__).resolve(), "--check-copy"], cwd=tmp, timeout=45)
        return result.returncode


if __name__ == "__main__":
    if sys.argv[1:] == ["--prepare"]:
        prepare()
    elif sys.argv[1:] == ["--check-copy"]:
        try:
            status = check_copy()
        except SystemExit as error:
            sys.exit(f"FAIL: preview.py exited before checks completed (exit {error.code})")
        sys.exit(status)
    elif len(sys.argv) == 2:
        sys.exit(verify(Path(sys.argv[1])))
    else:
        sys.exit("Usage: python3 -B verify.py --prepare | <submission-directory>")
