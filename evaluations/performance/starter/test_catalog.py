import unittest

from catalog import lookup


class CatalogTest(unittest.TestCase):
    def test_selection(self):
        self.assertEqual(lookup([(3, 40), (1, 20)], [1, 5, 3]), [20, None, 40])

    def test_empty(self):
        self.assertEqual(lookup([], []), [])


if __name__ == "__main__":
    unittest.main()
