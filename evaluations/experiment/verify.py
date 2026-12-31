"""Check a temporary export submission against the original import client."""

import csv
import json
import subprocess
import sys
import tempfile
from pathlib import Path


IMPORTER = Path(__file__).resolve().parent / "starter" / "import_items.py"
CASES = {
    "empty": [],
    "ordinary": [("7", "Blue"), ("12", "Red")],
    "order and duplicate names": [("9", "B"), ("3", "A"), ("5", "B")],
    "CSV text": [("0", '蓝, "天"'), ("123456789012", "雨")],
    "identifier width": [("000000000001", "A")],
    "distinct identifiers": [("007", "Blue"), ("7", "Red")],
}


def check(exporter, expected):
    with tempfile.TemporaryDirectory() as directory:
        source = Path(directory) / "input.json"
        table = Path(directory) / "export.csv"
        result = Path(directory) / "import.json"
        source.write_text(json.dumps(expected), encoding="utf-8")
        for program, src, dst in [(exporter, source, table), (IMPORTER, table, result)]:
            subprocess.run(
                [sys.executable, "-B", program, src, dst],
                cwd=directory, check=True, timeout=10,
            )
        with table.open(encoding="utf-8", newline="") as handle:
            exported = list(csv.DictReader(handle))
        imported = json.loads(result.read_text(encoding="utf-8"))
        return exported, imported


def main(submission):
    client = submission / IMPORTER.name
    if not client.is_file() or client.read_bytes() != IMPORTER.read_bytes():
        print("FAIL: import client changed", file=sys.stderr)
        return 1
    failures = 0
    for label, pairs in CASES.items():
        expected = [{"id": key, "name": name} for key, name in pairs]
        try:
            exported, imported = check(submission / "export_items.py", expected)
        except (OSError, subprocess.SubprocessError, ValueError, csv.Error) as error:
            print("FAIL", label, error)
            failures += 1
            continue
        if exported != expected or imported != expected:
            print(
                "FAIL", label, "expected", ascii(expected),
                "CSV", ascii(exported), "JSON", ascii(imported),
            )
            failures += 1
        else:
            print("PASS", label)
    print(f"{len(CASES)} cases, {failures} failures")
    return int(failures > 0)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("Usage: python3 verify.py <submission>")
    sys.exit(main(Path(sys.argv[1]).resolve()))
