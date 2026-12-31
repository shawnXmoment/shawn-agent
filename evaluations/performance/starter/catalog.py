"""Look up the value of the first matching row for each requested key."""


def lookup(rows, keys):
    values = []
    for key in keys:
        for row_key, value in rows:
            if row_key == key:
                values.append(value)
                break
        else:
            values.append(None)
    return values
