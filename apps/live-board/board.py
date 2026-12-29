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


LOOKS = {
    "product-development": ("產品導師", "c-blue"),
    "frontend-engineering": ("前端導師", "c-pink"),
    "backend-engineering": ("後端導師", "c-green"),
    "ai-engineering": ("AI 導師", "c-teal"),
    "personal-finance": ("理財導師", "c-coral"),
    "growth-marketing": ("行銷導師", "c-purple"),
    "equity-research": ("股票研究導師", "c-amber"),
    "quant-research": ("量化研究導師", "c-gray"),
    "moderator": ("主持人", "c-gray"),
}
KIND_LABEL = {"topic": "定義議題", "analysis": "獨立分析", "challenge": "質詢", "response": "回應", "verdict": "整合裁決", "note": "補充"}
ROUND_LABEL = {0: "議題", 1: "第 1 輪・獨立分析", 2: "第 2 輪・交叉質詢", 3: "第 3 輪・整合裁決"}


def esc(t):
    import html
    return html.escape(str(t or ""))


def md_html(src):
    import html as h
    out, items = [], []
    def inline(t):
        t = h.escape(t)
        t = re.sub(r"`([^`]+)`", r"<code>\1</code>", t)
        t = re.sub(r"\[([^\]]+)\]\((https?://[^)\s]+)\)", r'<a href="\2" target="_blank" rel="noopener">\1</a>', t)
        t = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", t)
        return re.sub(r"(?<![*\w])\*([^*\s][^*]*)\*(?![*\w])", r"<em>\1</em>", t)
    lines = (src or "").splitlines()
    i = 0
    while i < len(lines):
        l = lines[i].strip()
        if not l:
            i += 1
            continue
        if l.startswith("|") and i + 1 < len(lines) and re.match(r"^\|?\s*:?-{2,}", lines[i + 1].strip()):
            row = lambda x: [c.strip() for c in x.strip().strip("|").split("|")]
            head = row(l); i += 2; body = []
            while i < len(lines) and lines[i].strip().startswith("|"):
                body.append(row(lines[i])); i += 1
            out.append("<table><tr>" + "".join(f"<th>{inline(c)}</th>" for c in head) + "</tr>" +
                       "".join("<tr>" + "".join(f"<td>{inline(c)}</td>" for c in r) + "</tr>" for r in body) + "</table>")
            continue
        m = re.match(r"^(?:[-*]|(\d+)\.)\s+(.*)", l)
        if m:
            tag = "ol" if m.group(1) else "ul"; items = []
            while i < len(lines) and re.match(r"^\s*(?:[-*]|\d+\.)\s+", lines[i]):
                items.append(re.sub(r"^\s*(?:[-*]|\d+\.)\s+", "", lines[i])); i += 1
            out.append(f"<{tag}>" + "".join(f"<li>{inline(x)}</li>" for x in items) + f"</{tag}>")
            continue
        out.append(f"<p>{inline(l)}</p>"); i += 1
    return "".join(out)


def avatar_uri(slug):
    import base64
    f = Path(__file__).parent / "avatars-xs" / f"{slug}.webp"
    return "data:image/webp;base64," + base64.b64encode(f.read_bytes()).decode() if f.exists() else None


CARD_CSS = ("<style>.mc{display:flex;gap:10px;font-size:15px;line-height:1.6;color:var(--text-primary)}"
            ".mc>img,.mc>i{flex:none;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-weight:600;background:var(--surface-1)}"
            ".mc>div{flex:1;min-width:0;background:var(--surface-1);border-radius:4px 12px 12px;padding:8px 12px}"
            ".mc small{color:var(--text-secondary)}.mc h3{margin:2px 0 4px;font-size:16px}.mc p,.mc ul{margin:0 0 4px}"
            ".mc table{border-collapse:collapse;font-size:13px}.mc td,.mc th{padding:3px 6px;border-bottom:1px solid var(--border);text-align:left}</style>")


def mentor_name(s, slug):
    names = {m["slug"]: m.get("name") for m in s["mentors"]}
    return names.get(slug) or LOOKS.get(slug, (slug,))[0]


def mentor_pic(s, slug):
    av = avatar_uri(slug)
    return f'<img src="{av}" alt="">' if av else f'<i>{esc(mentor_name(s, slug)[:1])}</i>'


def turn_label(s, t):
    if t["kind"] in ("analysis", "topic", "verdict"):
        return ROUND_LABEL.get(t["round"], "追問")
    to = mentor_name(s, t["to"]) if t.get("to") else None
    return KIND_LABEL.get(t["kind"], t["kind"]) + (f" → {to}" if to else "")


def cmd_kit(a):
    s = load(a.id)
    print("CSS:", CARD_CSS)
    for slug in ["moderator"] + [m["slug"] for m in s["mentors"]]:
        print(f"{slug}: {mentor_name(s, slug)} {mentor_pic(s, slug)}")
    print('卡片：CSS + <div class="mc">{頭像}<div><small><b>{名}</b>・{輪次}</small><h3>{標題}</h3>{內文 HTML}</div></div>')


def cmd_widget(a):
    s = load(a.id)
    t = s["turns"][a.turn]
    name = mentor_name(s, t["mentor"])
    code = (CARD_CSS + f'<div class="mc">{mentor_pic(s, t["mentor"])}<div><small><b>{esc(name)}</b>・{esc(turn_label(s, t))}</small>'
            f'<h3>{esc(t["title"])}</h3>{md_html(t["body"])}</div></div>')
    slug = re.sub(r"[^A-Za-z0-9_-]", "-", f'{t["mentor"]}-r{t["round"]}-{a.turn}')[:80]
    print(json.dumps({"widget": "show_widget", "text": f"{name}：{t['title']}",
                      "input": {"title": slug, "widget_code": code}}, ensure_ascii=False))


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

    w = sub.add_parser("widget", help="印出某則發言的 post_widget 參數")
    w.add_argument("id")
    w.add_argument("turn", type=int, help="turns 索引，-1 為最新一則")
    w.set_defaults(fn=cmd_widget)

    k = sub.add_parser("kit", help="印出這場會議的卡片 CSS 與各導師頭像，每場讀一次")
    k.add_argument("id")
    k.set_defaults(fn=cmd_kit)

    sh = sub.add_parser("show")
    sh.add_argument("id")
    sh.set_defaults(fn=cmd_show)

    a = p.parse_args()
    a.fn(a)


if __name__ == "__main__":
    main()
