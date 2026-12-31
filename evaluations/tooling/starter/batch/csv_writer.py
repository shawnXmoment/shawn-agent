"""Provided CSV writer. It writes directly to the given path, even on failure."""

import csv
import os


_writes = 0


def write_csv(path, rows):
    """Write the header and all pairs. The caller owns validation and publication."""
    global _writes
    _writes += 1
    with open(path, "w", encoding="utf-8", newline="") as stream:
        writer = csv.writer(stream)
        writer.writerow(["id", "count"])
        stream.flush()
        # Deterministic fault injection in the exercise child process only.
        if os.environ.get("LAB_STOP_AT_WRITE") == str(_writes):
            os._exit(77)
        if os.environ.get("LAB_FAIL_AT_WRITE") == str(_writes):
            raise OSError("simulated write failure")
        writer.writerows(rows)
