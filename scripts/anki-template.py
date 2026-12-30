"""Regenerate the empty deck schema with genanki 0.13.1. No personal collection is read."""
import genanki
import itertools
import sqlite3
from pathlib import Path

deck = genanki.Deck(1916201421, '拾阶 · 变式回忆')
deck.add_model(genanki.Model(1916201422, '拾阶 · 一题一忆',
    fields=[{'name': s} for s in ['问题', '答案', '解析', '知识点']],
    templates=[{'name':'回忆','qfmt':'<small>{{知识点}}</small><p>{{问题}}</p>',
        'afmt':'{{FrontSide}}<hr id="answer"><b>{{答案}}</b><p>{{解析}}</p>'}],
    css='.card{font:20px/1.65 sans-serif;text-align:left;padding:14px}small{opacity:.72}table{border-collapse:collapse;margin:10px auto}td{width:8vw;max-width:36px;text-align:center;border:1px solid #899}tr:nth-child(3n){border-bottom:3px solid #899}td:nth-child(3n){border-right:3px solid #899}'))
db = sqlite3.connect(':memory:')
genanki.Package(deck).write_to_db(db.cursor(), 1767225600, itertools.count())
Path('src/anki.sql').write_text('\n'.join(db.iterdump())+'\n')
