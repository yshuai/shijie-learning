"""ANKI_DIR=.tmp node tests/recall-web.cjs, then run with the anki Python package."""
from pathlib import Path
from tempfile import TemporaryDirectory
from anki.collection import Collection
from anki.import_export_pb2 import ImportAnkiPackageRequest, ImportAnkiPackageOptions

with TemporaryDirectory() as tmp:
    col = Collection(str(Path(tmp) / "collection.anki2"))
    try:
        for name, total in [('sudoku',5),('lesson',10),('sudoku',10),('logic-ai',15),('logic-ai',15)]:
            path = Path('.tmp', name+'.apkg').resolve()
            col.import_anki_package(ImportAnkiPackageRequest(package_path=str(path), options=ImportAnkiPackageOptions()))
            cards=col.find_cards('deck:"拾阶 · 变式回忆"')
            assert len(cards)==total, (name,len(cards))
            for cid in cards:
                card=col.get_card(cid)
                assert card.question() and card.answer()
            print(name,len(cards))
    finally:
        col.close()
