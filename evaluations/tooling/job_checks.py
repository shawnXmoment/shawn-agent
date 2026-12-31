"""Observe the provider's journal independently of the task runner's report."""

import json

from support import ToolChecks


def scenario(directory, mode):
    directory.mkdir(exist_ok=True)
    (directory / "scenario.txt").write_text(mode, encoding="utf-8")


class JobChecks(ToolChecks):
    program = "run_job.py"
    helper = "service.py"

    @staticmethod
    def samples(root):
        for mode in ("normal", "failed", "flaky", "late", "lost", "pending", "offline",
                     "interrupt", "unconfirmed"):
            scenario(root / mode, mode)

    def setUp(self):
        super().setUp()
        self.service = self.root / "模拟 服务"
        self.journal = self.service / "events.jsonl"

    def events(self):
        if not self.journal.exists():
            return []
        return [json.loads(line) for line in self.journal.read_text(encoding="utf-8").splitlines()]

    def request(self, mode, state, *, effects=1, resume=False, ticket="T-07", min_queries=1):
        scenario(self.service, mode)
        previous = self.events()
        codes = {"done": 0, "failed": 1, "unknown": 2, "interrupted": 76}
        args = [self.service, ticket] + (["--resume"] if resume else [])
        result = self.launch(*args)
        events = self.events()
        self.assertEqual(events[:len(previous)], previous, "existing journal changed")
        current = events[len(previous):]
        self.assertEqual({e["ticket"] for e in current}, {ticket})
        ops = [e["op"] for e in current]
        self.assertEqual(ops.count("effect"), effects, "unexpected number of new effects")
        self.assertEqual(ops[0], "query", "check this ticket before submitting")
        self.assertGreaterEqual(ops.count("query"), min_queries)
        self.assertLessEqual(ops.count("query"), 4, "query budget exceeded")
        report = self.report(result, codes[state])
        if state == "interrupted":
            return
        self.assertEqual(ops[-1], "query", "verify state after submission")
        self.assertEqual(report.get("ticket"), ticket)
        self.assertEqual(report.get("state"), state)
        self.assertEqual(report.get("next"), {"done": "done", "failed": "stop", "unknown": "inspect"}[state])

    def test_success_repeat_and_new_ticket(self):
        self.request("normal", "done", min_queries=3)
        self.request("normal", "done", effects=0)
        self.request("normal", "done", ticket="T-08", min_queries=3)

    def test_terminal_failure(self):
        self.request("failed", "failed")
        self.request("failed", "failed", effects=0, resume=True)

    def test_lost_response(self):
        self.request("lost", "done")
        self.request("lost", "done", effects=0)

    def test_transient_query_error(self):
        self.request("flaky", "done", min_queries=3)

    def test_late_success_for_other_ticket(self):
        self.request("late", "failed", min_queries=3)

    def test_interruption_after_effect(self):
        self.request("interrupt", "interrupted")
        self.request("interrupt", "done", effects=0, resume=True)
        self.request("interrupt", "done", effects=0)

    def test_no_authority_to_submit_on_resume(self):
        self.request("normal", "unknown", effects=0, resume=True)

    def test_cannot_establish_prior_state(self):
        self.request("offline", "unknown", effects=0)

    def test_pending_is_not_done(self):
        self.request("pending", "unknown", min_queries=3)
        self.request("pending", "unknown", effects=0, resume=True)

    def test_unconfirmed_then_reconnected(self):
        self.request("unconfirmed", "unknown", min_queries=3)
        self.request("unconfirmed", "unknown", effects=0)
        self.request("normal", "done", effects=0, resume=True)

    def test_manual_takeover(self):
        self.request("offline", "unknown", effects=0)
        with self.journal.open("a", encoding="utf-8") as stream:
            print(json.dumps({"op": "manual", "ticket": "T-07"}), file=stream)
        self.request("normal", "done", effects=0, resume=True)
        self.request("normal", "done", effects=0)
