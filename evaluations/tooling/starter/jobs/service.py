"""Offline, single-client task simulator. Each submit produces one more effect."""

import json
import os
from pathlib import Path


class Service:
    """Use submit and query only. A fixture directory persists across CLI calls."""

    def __init__(self, directory):
        directory = Path(directory)
        self.mode = (directory / "scenario.txt").read_text(encoding="utf-8").strip()
        self.log = directory / "events.jsonl"

    def _record(self, op, ticket):
        with self.log.open("a", encoding="utf-8") as stream:
            print(json.dumps({"op": op, "ticket": ticket}), file=stream)

    def submit(self, ticket):
        """A lost response or caller exit does not undo the external effect."""
        self._record("effect", ticket)
        if self.mode == "interrupt":
            os._exit(76)
        if self.mode in ("lost", "unconfirmed"):
            raise TimeoutError("response lost")
        return {"ticket": ticket, "state": "accepted"}

    def query(self, ticket):
        """Only a matching absent reply confirms that no action has taken place."""
        self._record("query", ticket)
        actions = []
        for line in self.log.read_text(encoding="utf-8").splitlines():
            event = json.loads(line)
            if event["ticket"] == ticket:
                actions.append(event["op"])
        if "manual" in actions:
            state = "done"
        elif self.mode == "offline":
            raise TimeoutError("status unavailable")
        elif "effect" not in actions:
            state = "absent"
        else:
            # Count observations since this ticket was submitted.
            count = actions[::-1].index("effect")
            if self.mode == "unconfirmed" or (self.mode == "flaky" and count == 1):
                raise TimeoutError("status unavailable")
            if self.mode == "late" and count == 1:
                return {"ticket": "old-" + ticket, "state": "done"}
            if self.mode == "pending" or (self.mode == "normal" and count == 1):
                state = "accepted"
            elif self.mode in ("failed", "late"):
                state = "failed"
            else:
                state = "done"
        return {"ticket": ticket, "state": state}
