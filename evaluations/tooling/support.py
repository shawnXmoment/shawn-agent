"""Common process boundary for the two trusted, offline tooling exercises."""

import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest


PYTHON = [sys.executable, "-E", "-B", "-S", "-X", "utf8"]


def invoke(args, directory, faults=None):
    env = os.environ.copy()
    for key in ("LAB_STOP_AT_WRITE", "LAB_FAIL_AT_WRITE"):
        env.pop(key, None)
    return subprocess.run(
        [*PYTHON, *args], cwd=directory, env={**env, **(faults or {})}, timeout=15,
        capture_output=True, encoding="utf-8",
    )


class ToolChecks(unittest.TestCase):
    """Each test starts with clean files and invokes the real CLI from another cwd."""

    def setUp(self):
        work = tempfile.TemporaryDirectory(prefix="tool check ")
        self.addCleanup(work.cleanup)
        self.root = Path(work.name)
        self.app = self.root / "tool"
        self.app.mkdir()
        for name in (self.program, self.helper):
            shutil.copyfile(self.submission / name, self.app / name)

    def launch(self, *args, faults=None):
        return invoke([self.app / self.program, *args], self.root, faults)

    def report(self, result, code):
        details = (result.stdout[-500:], result.stderr[-500:])
        self.assertEqual(result.returncode, code, details)
        if code in (76, 77):  # Simulated process loss, no final report expected.
            return
        try:
            report = json.loads(result.stdout)
        except ValueError:
            self.fail(f"expected one JSON report on stdout, got {details!r}")
        self.assertIsInstance(report, dict)
        return report


def run_tests(module, version):
    """Require a regression assertion on the starter and a clean candidate run."""
    sys.path.insert(0, str(Path.cwd()))
    suite = unittest.defaultTestLoader.loadTestsFromName(module)
    result = unittest.TextTestRunner(verbosity=2).run(suite)
    if version == "starter":
        if not result.failures:
            sys.exit("expected an assertion to catch a defect in the starter")
    elif (not result.testsRun or not result.wasSuccessful()
          or result.skipped or result.expectedFailures):
        sys.exit("expected passing regression tests without skips")
    print(f"Ran {result.testsRun} tests, {len(result.failures)} failures, "
          f"{len(result.errors)} errors. Regression run complete.")


if __name__ == "__main__":
    run_tests(*sys.argv[1:])
