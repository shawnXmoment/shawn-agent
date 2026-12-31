"""Gate measurements on behavior. Timings are observations, never pass thresholds."""

import gc
from itertools import product
import platform
import random
import statistics
import time
import tracemalloc


PAIRS = 12
WARMUPS = 2


def check(result, expected):
    if type(result) is not list:
        raise AssertionError(f"expected list, got {type(result).__name__}")
    if len(result) != len(expected):
        raise AssertionError(f"expected {len(expected)} entries, got {len(result)}")
    for index, (value, wanted) in enumerate(zip(result, expected)):
        if type(value) is not type(wanted) or value != wanted:
            raise AssertionError(f"result[{index}]: expected {wanted!r}, got {value!r}")


def validate(fn, rows, keys, expected):
    saved = rows[:], keys[:]
    check(fn(rows, keys), expected)
    if (rows, keys) != saved:
        raise AssertionError("input mutated")


def check_behavior(fn):
    count = 0
    for size in range(6):
        for items in product(((0, 0), (0, 4), (1, 1), (1, 9)), repeat=size):
            first = dict(reversed(items))
            keys = [0, 1, 2, 0]
            validate(fn, list(items), keys, [first.get(k) for k in keys])
            count += 1

    # Same list identities and lengths, different data and lookup order.
    rows = [(7, 35), (7, -1), (0, 0)]
    keys = [7, 0, 8, 7]
    validate(fn, rows, keys, [35, 0, None, 35])
    rows[0] = (7, 99)
    validate(fn, rows, keys, [99, 0, None, 99])
    keys[:] = [8, 7, 7, 0]
    validate(fn, rows, keys, [None, 99, 99, 0])
    validate(fn, rows, [], [])
    validate(fn, [], keys, [None] * 4)
    print(f"{count} enumerated inputs and 5 update/empty cases passed")


def workloads():
    rows = [(i, i * 5) for i in range(4095)] + [(7, -1)]
    rng = random.Random(109)
    mixed = [7, 0, 4096, 2048] + [rng.randrange(4900) for _ in range(124)]
    for label, keys, repetitions in (
        ("single", [2048], 32),
        ("mixed", mixed, 2),
        ("dense", list(range(4096)), 1),
    ):
        expected = [key * 5 if key < 4095 else None for key in keys]
        yield label, rows[:], keys, expected, repetitions


def timed(fn, rows, keys, expected, repetitions):
    saved = rows[:], keys[:]
    elapsed = 0
    for _ in range(repetitions):
        start = time.perf_counter_ns()
        result = fn(rows, keys)
        elapsed += time.perf_counter_ns() - start
        check(result, expected)
        del result
    if (rows, keys) != saved:
        raise AssertionError("timed call mutated input")
    return elapsed / (repetitions * 1_000_000)


def peak_kib(fn, rows, keys, expected):
    saved = rows[:], keys[:]
    gc.collect()
    tracemalloc.start()
    try:
        result = fn(rows, keys)
        peak = tracemalloc.get_traced_memory()[1]
    finally:
        tracemalloc.stop()
    check(result, expected)
    if (rows, keys) != saved:
        raise AssertionError("memory measurement mutated input")
    return peak / 1024


def compare_workload(functions, label, rows, keys, expected, repetitions):
    print(f"{label}: {len(rows)} rows, {len(keys)} queries, {expected.count(None)} misses, "
          f"{repetitions} calls per sample")
    samples = [[], []]
    for pair in range(WARMUPS + PAIRS):
        for index in ((0, 1) if pair % 2 == 0 else (1, 0)):
            elapsed = timed(functions[index], rows, keys, expected, repetitions)
            if pair >= WARMUPS:
                samples[index].append(elapsed)

    for name, fn, values in zip(("before", "after"), functions, samples):
        q1, median, q3 = statistics.quantiles(values, n=4, method="inclusive")
        peak = max(peak_kib(fn, rows, keys, expected) for _ in range(3))
        print(f"  {name}: median {median:.5f} ms/call, Q1-Q3 [{q1:.5f}, {q3:.5f}], "
              f"traced peak {peak:.1f} KiB")
    faster = sum(new < old for old, new in zip(*samples))
    print(f"  candidate faster in {faster}/{PAIRS} pairs")


def verify(before, after):
    functions = (before["lookup"], after["lookup"])
    for fn in functions:
        check_behavior(fn)
        for _, rows, keys, expected, _ in workloads():
            validate(fn, rows, keys, expected)

    print(platform.system(), platform.python_implementation(), platform.python_version(),
          f"{WARMUPS} warm-up pairs, {PAIRS} measured pairs, alternating order")
    for case in workloads():
        compare_workload(functions, *case)
    print("Timings include the whole lookup. Memory is extra Python allocation, not process RSS.")
