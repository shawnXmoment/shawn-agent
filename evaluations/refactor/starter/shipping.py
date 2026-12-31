"""Freight charges in cents. The UI and order service call these separately."""


def estimate(zone, grams, *, member=False):
    if zone not in ("near", "far") or not 0 < grams <= 20000:
        return None

    base = 500 if zone == "near" else 800
    step = 80 if zone == "near" else 150
    extra = max(0, grams - 1000)
    blocks = (extra + 499) // 500
    if member:
        base -= 100
    return base + blocks * step


def submit(zone, grams, record, *, member=False):
    if not 0 < grams <= 20000:
        return {"accepted": False, "error": "weight"}
    if zone not in ("near", "far"):
        return {"accepted": False, "error": "zone"}

    base = 500 if zone == "near" else 800
    step = 80 if zone == "near" else 150
    extra = max(0, grams - 1000)
    blocks = (extra + 499) // 500
    if member:
        base -= 100
    fee = base + blocks * step
    record("freight", fee)
    return {"accepted": True, "fee": fee}


HANDLERS = {"preview": estimate, "order": submit}
