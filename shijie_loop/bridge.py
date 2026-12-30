"""Collection operations run on Anki's main thread. No files or AnkiWeb credentials."""

import datetime as dt
import hashlib
import html
import re
import time

NAME = "拾阶 · 一题一忆"
DECK = "拾阶 · 变式回忆"
FIELDS = ["问题", "答案", "解析", "知识点"]
ID = re.compile(
    r"(?:s[0-9]{1,2}|(?:logic|philosophy|junior|senior)(?:\.[a-zA-Z0-9_]+){2,6}\.\d{1,2})"
)


def clean(s):
    if (
        not isinstance(s, str)
        or not s.strip()
        or len(s) > 1400
        or re.search(r"[\x00-\x09\x0b-\x1f]", s)
    ):
        raise ValueError("invalid field")
    return (
        html.escape(s)
        .replace("&#x27;", "&#39;")
        .replace("\n", "<br>")
        .replace("[sound:", "&#91;sound:")
    )


def fields(card, name):
    cue = clean(card["front"])
    board = card.get("board")
    if board is not None:
        if not re.fullmatch("[0-9]{81}", board):
            raise ValueError("board")
        cue += '<table style="margin:8px auto;border-collapse:collapse">'
        for r in range(9):
            cue += "<tr>"
            for i, v in enumerate(board[r * 9 : r * 9 + 9]):
                cue += (
                    '<td style="text-align:center;width:28px;border:1px solid #99a;'
                    f'border-right-width:{3 if i % 3 == 2 else 1}px;border-bottom-width:{3 if r % 3 == 2 else 1}px">'
                    + ("·" if v == "0" else v)
                    + "</td>"
                )
            cue += "</tr>"
        cue += "</table>"
    return [cue, clean(card["back"]), clean(card["why"]), clean(name)]


def push(col, batch):
    qid = batch["id"]
    cards = batch["cards"]
    if not ID.fullmatch(qid) or len(cards) != 5:
        raise ValueError("bad set")
    rows = [fields(c, batch["name"]) for c in cards]
    if len({row[0] for row in rows}) != 5:
        raise ValueError("duplicate")
    for c in cards:
        if "source" in c and not ID.fullmatch(c["source"]):
            raise ValueError("source")
    mm = col.models
    model = mm.by_name(NAME)
    if not model:
        model = mm.new(NAME)
        for key in FIELDS:
            mm.add_field(model, mm.new_field(key))
        tpl = mm.new_template("回忆")
        tpl["qfmt"] = "<small>{{知识点}}</small><p>{{问题}}</p>"
        tpl["afmt"] = '{{FrontSide}}<hr id="answer"><b>{{答案}}</b><p>{{解析}}</p>'
        mm.add_template(model, tpl)
        mm.add(model)
    if [f["name"] for f in model["flds"]] != FIELDS or len(model["tmpls"]) != 1:
        raise ValueError("incompatible note type")
    did = col.decks.id(DECK)
    added = 0
    for row, card in zip(rows, cards):
        guid = hashlib.sha1(row[0].encode()).hexdigest()[:20]
        if col.db.scalar("select 1 from notes where guid=?", guid):
            continue
        note = col.new_note(model)
        note.guid = guid
        note.tags = ["拾阶", qid]
        if "source" in card:
            note.tags.append("sj_source_" + card["source"])
        for k, v in zip(FIELDS, row):
            note[k] = v
        col.add_note(note, did)
        added += 1
    return added


def report(col, now=None):
    now = now or int(time.time() * 1000)
    model = col.models.by_name(NAME)
    if not model:
        return {}
    due = set(col.find_cards('note:"' + NAME + '" tag:拾阶 is:due'))
    # First retrieval per local calendar day and card. Ignore rescheduling, previews and invalid buttons.
    rows = col.db.all(
        """select n.tags,c.id,r.id,r.ease from notes n join cards c on c.nid=n.id
      left join revlog r on r.cid=c.id and r.id between ? and ? and r.ease between 1 and 4 and r.type in (0,1,2)
      where n.mid=? and n.tags like '% 拾阶 %' order by r.id""",
        now - 90 * 86400000,
        now,
        model["id"],
    )
    first_seen = dict(
        col.db.all(
            """select c.id,min(r.id) from notes n join cards c on c.nid=n.id
        join revlog r on r.cid=c.id where n.mid=? and n.tags like '% 拾阶 %' and r.ease between 1 and 4
        and r.type in (0,1,2) group by c.id""",
            model["id"],
        )
    )
    groups = {}
    for tags, cid, at, rating in rows:
        tags = tags.split()
        q = next((t for t in tags if ID.fullmatch(t)), None)
        if not q:
            continue
        key = q.rsplit(".", 1)[0]
        g = groups.setdefault(key, {"first": {}, "seen": {}, "cards": set()})
        g["cards"].add(cid)
        for t in tags:
            if (
                cid in first_seen
                and t.startswith("sj_source_")
                and ID.fullmatch(t[10:])
            ):
                g["seen"][t[10:]] = min(
                    g["seen"].get(t[10:], first_seen[cid]), first_seen[cid]
                )
        if at:
            day = dt.date.fromtimestamp(at / 1000)
            g["first"].setdefault((day, cid), (at, rating))
    result = {}
    for key, g in groups.items():
        events = [(a, b, d, c) for (d, c), (a, b) in g["first"].items()][-8:]
        at = events[-1][0] if events else 0
        misses = sum(r == 1 for _, r, _, _ in events[-5:])
        wins = [(d, c) for _, r, d, c in events if r >= 3]
        days = len({d for d, _ in wins})
        distinct = len({c for _, c in wins})
        status = "new"
        if events:
            last = events[-1][1]
            if last == 1 or misses >= 2:
                status = "risk"
            elif last == 2:
                status = "slow"
            elif days >= 2 and distinct >= 2 and not misses:
                status = "recall"
            else:
                status = "thin"
        result[key] = {
            "at": at,
            "status": status,
            "misses": misses,
            "days": days,
            "distinct": distinct,
            "cards": len(g["cards"]),
            "due": len(g["cards"] & due),
            "seen": g["seen"],
        }
    return result
