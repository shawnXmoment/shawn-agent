import csv
import json
import sys
from pathlib import Path


items = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
with Path(sys.argv[2]).open("w", encoding="utf-8", newline="") as output:
    writer = csv.writer(output)
    writer.writerow(["id", "name"])
    for item in items:
        writer.writerow([int(item["id"]), item["name"]])
