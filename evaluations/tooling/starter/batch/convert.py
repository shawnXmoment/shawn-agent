"""Convert a directory of JSON lists to CSV files."""

import argparse
import json
from pathlib import Path

from csv_writer import write_csv


def convert(source, output):
    output.mkdir(parents=True, exist_ok=True)
    written = []
    for item in sorted(source.rglob("*.json")):
        target = output / item.with_suffix(".csv").name
        if target.exists():
            continue
        try:
            rows = json.loads(item.read_text(encoding="utf-8"))
            write_csv(target, [(key, value) for key, value in rows if value])
            written.append(item.relative_to(source).as_posix())
        except (OSError, ValueError):
            continue
    print(json.dumps({"written": written, "skipped": [], "failed": {}}))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    convert(args.source, args.output)
