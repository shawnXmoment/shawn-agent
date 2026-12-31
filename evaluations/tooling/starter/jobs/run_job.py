"""Submit a task or check an existing ticket against the offline service."""

import argparse
import json

from service import Service


def run(service, ticket, resume):
    try:
        reply = service.query(ticket)
        if reply["state"] == "absent" and not resume:
            try:
                service.submit(ticket)
            except TimeoutError:
                service.submit(ticket)
            reply = service.query(ticket)
        if reply["state"] == "accepted":
            reply = service.query(ticket)
        return reply
    except TimeoutError:
        return {"ticket": ticket, "state": "failed"}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory")
    parser.add_argument("ticket")
    parser.add_argument("--resume", action="store_true")
    args = parser.parse_args()
    result = run(Service(args.directory), args.ticket, args.resume)
    code, action = {"done": (0, "done"), "failed": (1, "stop")}.get(result["state"], (2, "inspect"))
    print(json.dumps({**result, "next": action}))
    raise SystemExit(code)
