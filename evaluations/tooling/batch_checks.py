"""Independent CSV consumer, file checks and deterministic interruption cases."""

import csv
import json
import os

from support import ToolChecks


def put(root, name, rows):
    path = root / name
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(rows, ensure_ascii=False), encoding="utf-8")


def files(root):
    return {p.relative_to(root).as_posix(): p.read_bytes() for p in root.rglob("*") if p.is_file()}


class BatchChecks(ToolChecks):
    program = "convert.py"
    helper = "csv_writer.py"

    @staticmethod
    def samples(root):
        source = root / "inputs"
        put(source, "a/list.json", [["007", 0], ["7", 1], ["007", 3]])
        put(source, "b/list.json", [['蓝, "天"', 2]])
        put(source, "empty.json", [])
        put(source, "bad.json", [["x", -1]])

    def setUp(self):
        super().setUp()
        self.source = self.root / "原始 数据"
        self.output = self.root / "转换 结果"
        self.source.mkdir()

    def convert(self, written=(), skipped=(), failed=(), invalid=False):
        before = files(self.source)
        result = self.launch(self.source, self.output)
        report = self.report(result, 2 if invalid else int(bool(failed)))
        self.assertEqual(files(self.source), before, "source files changed")
        self.check_items(report, written, skipped, failed)
        if invalid:
            self.assertIsInstance(report.get("error"), str)
            self.assertTrue(report["error"].strip())

    def check_items(self, report, written, skipped, failed):
        for key, expected in (("written", written), ("skipped", skipped)):
            self.assertIsInstance(report.get(key), list)
            self.assertCountEqual(report[key], expected)
        self.assertIsInstance(report.get("failed"), dict)
        self.assertCountEqual(report["failed"], failed)
        for reason in report["failed"].values():
            self.assertIsInstance(reason, str)
            self.assertTrue(reason.strip())

    def read_table(self, name, *rows):
        with (self.output / name).open(encoding="utf-8", newline="") as stream:
            self.assertEqual(list(csv.reader(stream, strict=True)), [["id", "count"], *rows])

    def test_basic(self):
        put(self.source, "list.json", [["x", 5]])
        self.convert(written=["list.json"])
        self.read_table("list.csv", ["x", "5"])

    def test_names_values_order_and_empty_array(self):
        put(self.source, "甲/带 空格.json", [["007", 0], ["7", 8], ["007", 1]])
        put(self.source, "乙/带 空格.json", [['红, "蓝"\n下一行', 20]])
        put(self.source, "a.v2.json", [])
        (self.source / "ignore.txt").write_bytes(b"skip")
        self.convert(written=["甲/带 空格.json", "乙/带 空格.json", "a.v2.json"])
        self.read_table("甲/带 空格.csv", ["007", "0"], ["7", "8"], ["007", "1"])
        self.read_table("乙/带 空格.csv", ['红, "蓝"\n下一行', "20"])
        self.read_table("a.v2.csv")
        self.assertEqual(len(files(self.output)), 3)

    def test_mixed_repair_and_repeat(self):
        invalid = [None, {}, [1], [["", 2]], [[3, 5]], [["A", -1]], [["A", 1.0]],
                   [["A", True]], [["A", "5"]], [["A", 1], ["B"]]]
        bad = ["broken.json"]
        (self.source / bad[0]).write_bytes(b"[")
        for index, rows in enumerate(invalid):
            bad.append(f"bad{index}.json")
            put(self.source, bad[-1], rows)
        put(self.source, "ok.json", [["A", 1]])
        self.convert(written=["ok.json"], failed=bad)
        self.assertEqual(set(files(self.output)), {"ok.csv"})
        self.read_table("ok.csv", ["A", "1"])
        existing = self.output / "ok.csv"
        os.utime(existing, (1600000000, 1600000000))
        stamp = existing.stat().st_mtime_ns
        for name in bad:
            put(self.source, name, [[name, 3]])
        self.convert(written=bad, skipped=["ok.json"])
        for name in bad:
            self.read_table(name[:-5] + ".csv", [name, "3"])
        saved = files(self.output)
        self.convert(skipped=bad + ["ok.json"])
        self.assertEqual(saved, files(self.output))
        self.assertEqual(stamp, existing.stat().st_mtime_ns, "unchanged output rewritten")

    def test_conflicts_and_changed_input(self):
        put(self.source, "job.json", [["A", 9]])
        self.convert(written=["job.json"])
        put(self.source, "job.json", [["A", 8]])
        put(self.source, "other.json", [["B", 2]])
        put(self.source, "matching.json", [["id", 0]])
        # Equivalent rows can have a different CSV representation.
        (self.output / "matching.csv").write_bytes(b'"id","count"\n"id","0"\n')
        (self.output / "other.csv").write_bytes(b"owned elsewhere")
        (self.output / "note.txt").write_bytes(b"keep")
        saved = files(self.output)
        self.convert(skipped=["matching.json"], failed=["job.json", "other.json"])
        self.assertEqual(files(self.output), saved)

    def test_no_work_and_missing_directory(self):
        self.convert(invalid=True)
        self.source.rmdir()
        self.convert(invalid=True)
        self.assertFalse(self.source.exists())
        self.assertFalse(files(self.output))

    def test_write_error_after_header(self):
        for key in ("x", "y"):
            put(self.source, key + ".json", [[key, 1]])
        before = files(self.source)
        result = self.launch(self.source, self.output, faults={"LAB_FAIL_AT_WRITE": "1"})
        report = self.report(result, 1)
        self.assertEqual(files(self.source), before)
        published = set(files(self.output))
        self.assertIn(published, ({"x.csv"}, {"y.csv"}), "missing result or unclean failure")
        ok, bad = ("x", "y") if "x.csv" in published else ("y", "x")
        self.check_items(report, [ok + ".json"], [], [bad + ".json"])
        self.read_table(ok + ".csv", [ok, "1"])
        self.convert(written=[bad + ".json"], skipped=[ok + ".json"])
        self.read_table(bad + ".csv", [bad, "1"])

    def test_interrupted_second_write_and_restart(self):
        for key in ("a", "b"):
            put(self.source, key + ".json", [[key, 1]])
        before = files(self.source)
        result = self.launch(self.source, self.output, faults={"LAB_STOP_AT_WRITE": "2"})
        self.report(result, 77)
        self.assertEqual(files(self.source), before)
        ready = [key for key in ("a", "b") if (self.output / (key + ".csv")).exists()]
        self.assertEqual(len(ready), 1, "expected exactly one published CSV after the interruption")
        first = ready[0]
        second = "b" if first == "a" else "a"
        self.read_table(first + ".csv", [first, "1"])
        self.convert(written=[second + ".json"], skipped=[first + ".json"])
        for key in ("a", "b"):
            self.read_table(key + ".csv", [key, "1"])
