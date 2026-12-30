"""Integration against a temporary collection using the official Anki backend."""

import http.client
import json
import secrets
import sys
import tempfile
import threading
import time
from pathlib import Path

sys.path.insert(0, str(Path("shijie_loop").resolve()))
from anki.collection import Collection
from anki.import_export_pb2 import ImportAnkiPackageOptions, ImportAnkiPackageRequest
from bridge import DECK, push, report
from http_api import ORIGIN, server


def exercise(col):
    batch = {
        "id": "logic.statements.claim.1",
        "cards": json.loads(Path("docs/anki-logic.json").read_text()),
        "name": "命题",
    }
    assert push(col, batch) == 5
    assert push(col, batch) == 0
    t = "logic.statements.claim"
    assert report(col)[t]["cards"] == 5
    col.decks.select(col.decks.id(DECK))
    card = col.sched.getCard()
    assert card and card.question() and card.answer()
    col.sched.answerCard(card, 1)
    assert report(col)[t]["status"] == "risk"
    if Path(".tmp/logic-ai.apkg").exists():
        col.import_anki_package(
            ImportAnkiPackageRequest(
                package_path=str(Path(".tmp/logic-ai.apkg").resolve()),
                options=ImportAnkiPackageOptions(),
            )
        )
        assert report(col)[t]["cards"] == 5
    # Synthetic revlog in this disposable test collection only.
    ids = col.find_cards('deck:"' + DECK + '"')
    now = int(time.time() * 1000)
    col.db.execute("delete from revlog")
    for i, button in enumerate([1, 4, 3, 3, 3, 3, 3, 3]):
        at = now - 8 * 86400000 + i * 86400000
        if i == 1:
            at = now - 8 * 86400000 + 1
        cid = ids[0] if i < 2 else ids[i % 5]
        col.db.execute(
            "insert into revlog values (?,?,0,?,1,1,0,1000,1)", at, cid, button
        )
        if i == 1:
            assert report(col, now)[t]["status"] == "risk"
    assert report(col, now)[t]["status"] == "recall"
    assert report(col, now)[t]["days"] == 6
    assert report(col, now + 100 * 86400000)[t]["status"] == "new"
    print(
        "Anki collection: note creation, idempotence, ratings, same-day collapse and multi-day recall OK"
    )


with tempfile.TemporaryDirectory() as folder:
    c = Collection(str(Path(folder) / "collection.anki2"))
    try:
        exercise(c)
    finally:
        c.close()
token = secrets.token_hex(24)
listener = server(lambda: token, lambda q, key: {"topics": {}, "added": 0}, 0)
threading.Thread(target=listener.serve_forever, daemon=True).start()


def call(origin, key, body="{}"):
    client = http.client.HTTPConnection("127.0.0.1", listener.server_port)
    client.request(
        "POST", "/recall", body, {"Origin": origin, "Authorization": "Bearer " + key}
    )
    res = client.getresponse()
    client.close()
    return res.status


assert call(ORIGIN, token) == 200 and call(ORIGIN, "bad") == 403
assert (
    call("https://example.org", token) == 403
    and call(ORIGIN, token, '{"other":1}') == 400
)
listener.shutdown()
listener.server_close()
print("Loopback pairing and restricted protocol OK")
