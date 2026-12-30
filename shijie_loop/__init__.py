"""Anki add-on. Only active in the paired profile."""

import hashlib
import secrets
import ssl
import threading
from concurrent.futures import Future
from pathlib import Path

from aqt import gui_hooks, mw
from aqt.qt import QAction, QApplication
from aqt.utils import showInfo

from .bridge import push, report
from .http_api import server

key = ""
listener = None


def dispatch(request, token):
    done = Future()

    def run():
        if not done.set_running_or_notify_cancel():
            return
        try:
            if not mw.col or token != key:
                raise ValueError()
            added = push(mw.col, request["batch"]) if "batch" in request else 0
            if added and mw.state == "deckBrowser":
                mw.reset()
            done.set_result({"added": added, "topics": report(mw.col)})
        except Exception as e:  # noqa: BLE001 - forward failures to the waiting HTTP thread
            done.set_exception(e)

    mw.taskman.run_on_main(run)
    try:
        return done.result(15)
    finally:
        done.cancel()


def file():
    return Path(mw.pm.profileFolder()) / "shijie-pair.txt"


def load(*unused):
    global key, listener
    key = file().read_text().strip() if file().exists() else ""
    if key and not listener:
        try:
            listener = server(lambda: key, dispatch)
            threading.Thread(target=listener.serve_forever, daemon=True).start()
        except OSError:
            showInfo("拾阶同步端口 39464 已占用，请关闭其他实例。")


def close(*unused):
    global key
    key = ""


def pair(phone=False):
    if not mw.col:
        return
    if not key:
        with file().open("x") as output:
            file().chmod(0o600)
            output.write(secrets.token_hex(24))
        load()
    code = key
    if phone:
        base = Path.home() / "Library/Application Support/CreekFamily"
        try:
            host, ip, pin, _ = (base / "手机1.txt").read_text().strip().split("|")
            actual = hashlib.sha256(
                ssl.PEM_cert_to_DER_cert((base / "server.crt").read_text())
            ).hexdigest()
            if actual != pin:
                raise ValueError()
            code = f"{host}|{ip}|{pin}|{key}"
        except (OSError, ValueError):
            return showInfo("请先安装或更新 Mac 家庭主机。")
    QApplication.clipboard().setText(code)
    showInfo(
        "已复制私人配对码。只粘贴到自己的拾阶「今日任务 → Anki」中。切换 Anki 用户会暂停当前同步。"
    )


def forget():
    if not mw.col:
        return
    close()
    file().unlink(missing_ok=True)
    showInfo("已停用当前用户的配对码。原卡和复习记录保留。")


gui_hooks.profile_did_open.append(load)
gui_hooks.profile_will_close.append(close)
for label, action in [
    ("复制网页配对码", lambda: pair()),
    ("复制安卓配对码", lambda: pair(True)),
    ("撤销配对码", forget),
]:
    item = QAction("拾阶 · " + label, mw)
    item.triggered.connect(lambda checked=False, fn=action: fn())
    mw.form.menuTools.addAction(item)
