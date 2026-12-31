import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


def roundtrip(items):
    with tempfile.TemporaryDirectory() as directory:
        source = Path(directory) / "input.json"
        table = Path(directory) / "items.csv"
        result = Path(directory) / "result.json"
        source.write_text(json.dumps(items), encoding="utf-8")
        for name, src, dst in [("export_items.py", source, table), ("import_items.py", table, result)]:
            subprocess.run(
                [sys.executable, Path(__file__).with_name(name), src, dst], check=True,
            )
        return json.loads(result.read_text(encoding="utf-8"))


class RoundTripTest(unittest.TestCase):
    def test_catalog(self):
        items = [{"id": "7", "name": "Blue"}, {"id": "12", "name": "Red"}]
        self.assertEqual(roundtrip(items), items)


if __name__ == "__main__":
    unittest.main()
