import unittest

from preview import collect, preview


class PreviewTest(unittest.TestCase):
    def test_empty(self):
        self.assertEqual(preview([]), "")

    def test_one_label(self):
        self.assertEqual(preview(["B", "B"]), "B")

    def test_limit(self):
        self.assertEqual(collect(["C", "B", "A", "E", "D"]), ["C", "B", "A", "E"])


if __name__ == "__main__":
    unittest.main()
