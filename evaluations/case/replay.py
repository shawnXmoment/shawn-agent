"""Replay the evidence for the two case exercises. Assess explanations separately."""

import argparse
import csv
from itertools import product
import json
import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory


CONVERTER = Path(__file__).resolve().parents[1] / "tooling" / "starter" / "batch" / "convert.py"


def observe(source, destination, fail=False):
    env = os.environ.copy()
    for key in ("LAB_STOP_AT_WRITE", "LAB_FAIL_AT_WRITE"):
        env.pop(key, None)
    if fail:
        env["LAB_FAIL_AT_WRITE"] = "1"
    result = subprocess.run(
        [sys.executable, "-E", "-s", "-B", "-S", "-X", "utf8", CONVERTER, source, destination],
        cwd=source.parent, env=env, capture_output=True, encoding="utf-8", timeout=10, check=True,
    )
    with (destination / "sample.csv").open(encoding="utf-8", newline="") as stream:
        contents = list(csv.reader(stream))
    print(destination.name, "exit", result.returncode, "report", json.loads(result.stdout), "csv", contents)


def extract():
    with TemporaryDirectory(prefix="case replay ") as directory:
        base = Path(directory)
        source = base / "input"
        source.mkdir()
        sample = source / "sample.json"
        sample.write_text(json.dumps([["A", 3], ["B", 2]]), encoding="utf-8")
        observe(source, base / "original", fail=True)
        observe(source, base / "original")
        observe(source, base / "fresh")
        sample.write_text(json.dumps([["A", 0], ["B", 2]]), encoding="utf-8")
        observe(source, base / "zero")


def select(flags):
    # The two contracts limit different quantities. Candidate positions start at one.
    eligible = [i for i, flag in enumerate(flags, 1) if flag == "Y"]
    reviewed = [i for i, flag in enumerate(flags[:2], 1) if flag == "Y"]
    return eligible[:2], reviewed


def transfer():
    for flags in ("NYY", "NYN"):
        seats, reviews = select(flags)
        print(flags, "two seats", seats, "two reviews", reviews)
    total = different = 0
    for size in range(6):
        for flags in product("NY", repeat=size):
            seats, reviews = select(flags)
            total += 1
            different += seats != reviews
    print(total, "inputs,", different, "different results")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("exercise", choices=("extract", "transfer"))
    args = parser.parse_args()
    if args.exercise == "extract":
        extract()
    else:
        transfer()
