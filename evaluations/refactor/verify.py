"""Compare public behavior, including dispatch, callbacks and errors."""

import inspect
from itertools import product


def signature(fn):
    return [(p.name, p.kind, typed(p.default)) for p in inspect.signature(fn).parameters.values()]


def observe(api, zone, grams, member, dispatched):
    if dispatched:
        estimate = api["HANDLERS"]["preview"]
        submit = api["HANDLERS"]["order"]
    else:
        estimate = api["estimate"]
        submit = api["submit"]
    options = {} if member is None else {"member": member}
    events = []

    def record(name, fee):
        events.append((name, fee))

    price = estimate(zone, grams, **options)
    response = submit(zone, grams, record, **options)
    failed_events = []
    failure = RuntimeError("record unavailable")

    def unavailable(name, fee):
        failed_events.append((name, fee))
        raise failure

    try:
        failed_response = submit(zone=zone, grams=grams, record=unavailable, **options)
    except RuntimeError as error:
        if error is not failure:
            raise
        failed_response = "propagated"
    return price, response, events, failed_response, failed_events


def typed(value):
    # Plain equality would treat False as 0 and integer cents as floats.
    if type(value) is dict:
        return {key: typed(item) for key, item in value.items()}
    if type(value) in (tuple, list):
        return type(value), [typed(item) for item in value]
    return type(value), value


def verify(before, after):
    for name in ("estimate", "submit"):
        if signature(after[name]) != signature(before[name]):
            raise AssertionError(f"changed public signature: {name}")
    if set(after["HANDLERS"]) != set(before["HANDLERS"]):
        raise AssertionError("changed dispatch keys")

    weights = {-1, 0, 1}
    for boundary in range(1000, 20001, 500):
        weights.update([boundary - 1, boundary, boundary + 1])
    cases = product(("near", "far", "other"), sorted(weights), (None, False, True), (False, True))
    count = 0
    for case in cases:
        expected = observe(before, *case)
        actual = observe(after, *case)
        if typed(actual) != typed(expected):
            raise AssertionError((case, "before", expected, "after", actual))
        count += 1
    print(f"{count} matching cases across direct and registered calls")
    print("Inspect whether pricing now has one owner and both callers use it.")
