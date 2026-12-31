"""Prepare a fresh tooling exercise or check a trusted local submission."""

import argparse
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

from batch_checks import BatchChecks
from job_checks import JobChecks
from support import invoke


HERE = Path(__file__).resolve().parent
SUITES = {"batch": BatchChecks, "jobs": JobChecks}


def prepare(starter, checks):
    target = Path(tempfile.mkdtemp(prefix=f"tool-{starter.name}-"))
    try:
        for name in (checks.program, checks.helper):
            shutil.copyfile(starter / name, target / name)
        checks.samples(target)
        print(target)
    except Exception:
        shutil.rmtree(target)
        raise


def regressions(starter, checks):
    test = "test_" + checks.program
    for version, source in (("starter", starter), ("submission", checks.submission)):
        with tempfile.TemporaryDirectory(prefix="tool tests ") as tmp:
            root = Path(tmp)
            for name in (checks.program, checks.helper):
                shutil.copyfile(source / name, root / name)
            shutil.copyfile(checks.submission / test, root / test)
            result = invoke([HERE / "support.py", test[:-3], version], root)
            if result.returncode or not result.stdout.endswith("Regression run complete.\n"):
                print(result.stdout[-2000:], result.stderr[-2000:], file=sys.stderr)
                sys.exit(f"FAIL: {version} regression run incomplete or unexpected")
            print(f"{version}: {test} " + ("detected a failure" if version == "starter" else "passed"))
            print(result.stdout, end="")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("suite", choices=SUITES)
    action = parser.add_mutually_exclusive_group(required=True)
    action.add_argument("--prepare", action="store_true")
    action.add_argument("submission", type=Path, nargs="?")
    args = parser.parse_args()
    starter = HERE / "starter" / args.suite
    checks = SUITES[args.suite]
    if args.prepare:
        prepare(starter, checks)
        return

    checks.submission = args.submission.resolve()
    if (checks.submission / checks.helper).read_bytes() != (starter / checks.helper).read_bytes():
        sys.exit(f"FAIL: provided {checks.helper} changed")
    suite = unittest.defaultTestLoader.loadTestsFromTestCase(checks)
    results = unittest.TextTestRunner(verbosity=2).run(suite)
    if not results.testsRun or not results.wasSuccessful() or results.skipped:
        sys.exit("FAIL: independent CLI checks")
    regressions(starter, checks)
    print("Tool checks passed. Review scope, test quality and handover separately.")


if __name__ == "__main__":
    try:
        main()
    except (OSError, subprocess.TimeoutExpired) as error:
        sys.exit(f"FAIL: {error}")
