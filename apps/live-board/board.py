#!/usr/bin/env python3
"""Write live consultation sessions for the mentor live board.

Sessions live in a shared data folder (default /mnt/project-files/live-board/data)
so every project thread sees all of them; `stage` copies what changed into a
local folder for publish_files.
"""
import argparse
import json
import os
import re
import shutil
import sys
from datetime import datetime, timezone
from pathlib import Path

DATA = Path(os.environ.get("BOARD_DATA", "/mnt/project-files/live-board/data"))
KINDS = {"topic", "analysis", "challenge", "response", "verdict", "note"}
STATUSES = {"discussing", "concluded", "waiting"}


def now():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def session_path(sid):
    if not re.fullmatch(r"[a-z0-9-]{3,80}", sid):
        sys.exit(f"invalid session id: {sid}")
    return DATA / "sessions" / f"{sid}.json"


def load(sid):
    p = session_path(sid)
    if not p.exists():
        sys.exit(f"no session {sid} in {p.parent}")
    return json.loads(p.read_text())


def save(s):
    s["updatedAt"] = now()
    p = session_path(s["id"])
    p.parent.mkdir(parents=True, exist_ok=True)
    tmp = p.with_suffix(".tmp")
    tmp.write_text(json.dumps(s, ensure_ascii=False, indent=1))
    tmp.replace(p)
    rebuild_index()


def rebuild_index():
    rows = []
    for f in sorted((DATA / "sessions").glob("*.json")):
        try:
            s = json.loads(f.read_text())
        except json.JSONDecodeError:
            continue
        rows.append({k: s.get(k) for k in ("id", "question", "status", "mode", "createdAt", "updatedAt", "summary")}
                    | {"mentors": s.get("mentors", []), "sample": s.get("sample", False)})
    rows.sort(key=lambda r: r["createdAt"] or "", reverse=True)
    (DATA / "index.json").write_text(json.dumps(rows, ensure_ascii=False, indent=1))


def read_body(args):
    if args.body is not None:
        return args.body
    if args.body_file == "-":
        return sys.stdin.read().strip()
    if args.body_file:
        return Path(args.body_file).read_text().strip()
    return ""


def parse_mentor(spec):
    slug, _, name = spec.partition(":")
    temporary = name.endswith("!")
    return {"slug": slug.strip(), "name": name.rstrip("!").strip() or None, "temporary": temporary}


def cmd_new(a):
    stamp = datetime.now(timezone.utc).strftime("%Y%m%d-%H%M")
    slug = re.sub(r"[^a-z0-9]+", "-", (a.slug or "").lower()).strip("-")
    sid = f"{stamp}-{slug}" if slug else stamp
    if session_path(sid).exists():
        sys.exit(f"session {sid} exists")
    s = {
        "id": sid,
        "question": a.question,
        "mode": a.mode,
        "status": "discussing",
        "mentors": [parse_mentor(m) for m in a.mentors.split(",") if m.strip()],
        "threadUrl": a.thread_url,
        "createdAt": now(),
        "summary": None,
        "turns": [],
        "conclusion": None,
        "sample": a.sample,
    }
    save(s)
    print(sid)


def cmd_turn(a):
    s = load(a.id)
    if a.kind not in KINDS:
        sys.exit(f"kind must be one of {sorted(KINDS)}")
    slugs = {m["slug"] for m in s["mentors"]}
    for who in filter(None, [a.mentor, a.to]):
        if who not in slugs and who != "moderator":
            sys.exit(f"{who} is not on this session; add it with `mentor` first")
    s["turns"].append({
        "round": a.round,
        "kind": a.kind,
        "mentor": a.mentor or "moderator",
        "to": a.to,
        "title": a.title,
        "body": read_body(a),
        "at": now(),
    })
    save(s)
    print(f"{a.id}: {len(s['turns'])} turns")


def cmd_mentor(a):
    s = load(a.id)
    m = parse_mentor(a.spec)
    if all(x["slug"] != m["slug"] for x in s["mentors"]):
        s["mentors"].append(m)
        save(s)
    print(", ".join(x["slug"] for x in s["mentors"]))


def cmd_status(a):
    if a.status not in STATUSES:
        sys.exit(f"status must be one of {sorted(STATUSES)}")
    s = load(a.id)
    s["status"] = a.status
    s["statusNote"] = a.note
    save(s)


def cmd_conclude(a):
    s = load(a.id)
    s["status"] = "concluded"
    s["summary"] = a.summary
    s["conclusion"] = {"summary": a.summary, "body": read_body(a), "at": now()}
    save(s)


def cmd_stage(a):
    out = Path(a.out)
    (out / "sessions").mkdir(parents=True, exist_ok=True)
    rebuild_index()
    shutil.copy(DATA / "index.json", out / "index.json")
    files = ["index.json"]
    for sid in a.ids:
        shutil.copy(session_path(sid), out / "sessions" / f"{sid}.json")
        files.append(f"sessions/{sid}.json")
    print(json.dumps([{"as": f, "path": str((out / f).resolve())} for f in files], ensure_ascii=False))


def cmd_show(a):
    s = load(a.id)
    print(f"{s['id']} [{s['status']}] {s['question']}")
    for t in s["turns"]:
        print(f"  R{t['round']} {t['kind']:9} {t['mentor']}{' → ' + t['to'] if t['to'] else ''}: {t['title']}")


def main():
    p = argparse.ArgumentParser()
    sub = p.add_subparsers(dest="cmd", required=True)

    n = sub.add_parser("new")
    n.add_argument("--question", required=True)
    n.add_argument("--mentors", required=True, help="slug[:顯示名[!]],...  ! 表示臨時導師")
    n.add_argument("--mode", choices=["council", "single", "light"], default="council")
    n.add_argument("--slug", help="ASCII 短名，接在時間戳後")
    n.add_argument("--thread-url")
    n.add_argument("--sample", action="store_true")
    n.set_defaults(fn=cmd_new)

    t = sub.add_parser("turn")
    t.add_argument("id")
    t.add_argument("--round", type=int, required=True)
    t.add_argument("--kind", required=True)
    t.add_argument("--mentor")
    t.add_argument("--to")
    t.add_argument("--title", required=True)
    t.add_argument("--body")
    t.add_argument("--body-file")
    t.set_defaults(fn=cmd_turn)

    m = sub.add_parser("mentor")
    m.add_argument("id")
    m.add_argument("spec")
    m.set_defaults(fn=cmd_mentor)

    st = sub.add_parser("status")
    st.add_argument("id")
    st.add_argument("status")
    st.add_argument("--note")
    st.set_defaults(fn=cmd_status)

    c = sub.add_parser("conclude")
    c.add_argument("id")
    c.add_argument("--summary", required=True)
    c.add_argument("--body")
    c.add_argument("--body-file")
    c.set_defaults(fn=cmd_conclude)

    sg = sub.add_parser("stage")
    sg.add_argument("ids", nargs="*")
    sg.add_argument("--out", default=".board-out")
    sg.set_defaults(fn=cmd_stage)

    sh = sub.add_parser("show")
    sh.add_argument("id")
    sh.set_defaults(fn=cmd_show)

    a = p.parse_args()
    a.fn(a)


if __name__ == "__main__":
    main()
