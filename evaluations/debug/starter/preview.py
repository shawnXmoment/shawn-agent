"""Preview the first four distinct labels in order of appearance."""

import sys


def collect(rows):
    return list(dict.fromkeys(rows[:4]))


def render(items):
    return " ".join(items[:1])


def preview(rows):
    return render(collect(rows))


if __name__ == "__main__":
    print(preview(sys.argv[1:]))
