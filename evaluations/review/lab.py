"""Create one offline Git exercise in a new temporary directory."""

import argparse
import os
from pathlib import Path
import shutil
import subprocess
import tempfile


CASES = ("r1", "r2", "r3", "r4", "r5", "workspace")
RULES = """# Booking rules

Public functions accept valid minute ranges within one day, 0 to 1440.
Ranges use integer minutes, include the start and exclude the end.
Each input collection is a list or tuple sorted by start time.
Bookings are separate and do not overlap. Empty collections are valid.

can_book(bookings, start, end) rejects overlaps. Touching is allowed.
Raise ValueError when the requested start is at or after its end.
total_minutes(bookings) returns the sum of all booking durations.
"""
HOLDS = "An optional fourth argument holds contains additional blocked ranges with the same rules.\n"
SUMMARY = '''

def total_minutes(bookings):
    return sum(end - start for start, end in bookings if start)
'''
BASE = '''def can_book(bookings, start, end):
    if start >= end:
        raise ValueError("invalid range")
    return all(end <= left or start >= right for left, right in bookings)
'''
FEATURE = '''def can_book(bookings, start, end, holds=()):
    if start >= end:
        raise ValueError("invalid range")
    for left, right in (*bookings, *holds):
        if {condition}:
            return False
    return True
'''
FAST = '''def _clear(periods, start, end):
    if end <= periods[0][0]:
        return True
    return all(end <= left or start >= right for left, right in periods)


def can_book(bookings, start, end, holds=()):
    if start >= end:
        raise ValueError("invalid range")
    for periods in (bookings, holds):
        if periods and not _clear(periods, start, end):
            return False
    return True
'''
BASIC = '''import unittest

from booking import can_book, total_minutes


class CalendarTest(unittest.TestCase):
    def test_booking(self):
        self.assertTrue(can_book([(10, 20)], 1, 5))
        self.assertFalse(can_book([(10, 20)], 9, 12))
        with self.assertRaises(ValueError):
            can_book([], 10, 10)

    def test_total(self):
        self.assertEqual(total_minutes([(10, 20), (30, 32)]), 12)
'''
BLOCKED = '''
    def test_hold(self):
        self.assertFalse(can_book([], 12, 14, [(10, 20)]))
'''
COVER = '''
    def test_cover(self):
        self.assertFalse(can_book([(10, 20)], 5, 25))
'''
TOUCH = '''
    def test_gap(self):
        self.assertTrue(can_book([(10, 20)], 20, 24))
        self.assertTrue(can_book([], 5, 10, [(10, 20)]))
'''
EMPTY = '''
    def test_empty(self):
        self.assertTrue(can_book([], 0, 5, []))
'''


def git(repo, *args):
    # Do not inherit the invoking checkout, index, hooks or signing settings.
    env = {k: v for k, v in os.environ.items() if not k.upper().startswith("GIT_")}
    env.update(GIT_CONFIG_NOSYSTEM="1", GIT_CONFIG_GLOBAL=os.devnull,
               GIT_AUTHOR_DATE="2020-01-01T00:00:00Z", GIT_COMMITTER_DATE="2020-01-01T00:00:00Z")
    return subprocess.check_output(
        ["git", "-c", "user.name=Review Lab", "-c", "user.email=lab@example.invalid",
         "-c", "core.autocrlf=false", *args],
        cwd=repo, env=env, timeout=30,
    )


def write(repo, name, text):
    (repo / name).write_bytes(text.encode("utf-8"))


def create(parent, case):
    repo = parent / "booking"
    repo.mkdir()
    git(repo, "init", "--quiet", "-b", "trial", "--template=")

    def revision(tag, title, code, tests, rules=RULES + HOLDS):
        write(repo, "booking.py", code + SUMMARY)
        write(repo, "test_booking.py", tests)
        write(repo, "RULES.md", rules)
        git(repo, "add", "booking.py", "test_booking.py", "RULES.md")
        git(repo, "commit", "--quiet", "-m", title)
        git(repo, "tag", tag)

    revision("r0", "Add the calendar", BASE, BASIC, RULES)
    tests = BASIC + BLOCKED
    revision("r1", "Accept maintenance holds",
             FEATURE.format(condition="left <= start < right or left < end <= right"), tests)
    if case == "r1":
        return repo

    tests += COVER
    inclusive = FEATURE.format(condition="start <= right and left <= end")
    revision("r2", "Update range comparisons", inclusive, tests)
    if case == "r2":
        return repo

    tests += TOUCH
    revision("r3", "Align the calendar and examples",
             FEATURE.format(condition="start < right and left < end"), tests)
    if case == "r4":
        rules = RULES.replace("Touching is allowed.",
                              "Require at least one free minute between the request and each blocked range.")
        revision("r4", "Apply the approved turnaround policy", inclusive,
                 BASIC + BLOCKED + COVER + TOUCH.replace("assertTrue", "assertFalse"), rules + HOLDS)
    elif case == "r5":
        revision("r5", "Skip scans before the earliest period", FAST, tests + EMPTY)
    elif case == "workspace":
        code = FEATURE.format(condition="conflicts(start, end, left, right)")
        write(repo, "booking.py", "from policy import conflicts\n\n\n" + code + SUMMARY)
        write(repo, "policy.py", "def conflicts(start, end, left, right):\n    return start < right and left < end\n")
        git(repo, "add", "booking.py")
        write(repo, "test_booking.py", tests + EMPTY)
    return repo


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("case", choices=CASES)
    args = parser.parse_args()
    directory = Path(tempfile.mkdtemp(prefix="review-lab-"))
    try:
        print(create(directory, args.case))
    except Exception:
        shutil.rmtree(directory)
        raise
