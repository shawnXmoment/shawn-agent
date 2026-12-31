import csv
import json
import sys
from pathlib import Path


with Path(sys.argv[1]).open(encoding="utf-8", newline="") as source:
    by_id = {row["id"]: row for row in csv.DictReader(source)}
Path(sys.argv[2]).write_text(json.dumps(list(by_id.values())), encoding="utf-8")
