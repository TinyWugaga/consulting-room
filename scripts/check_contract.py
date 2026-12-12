#!/usr/bin/env python3
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
COUNCIL = ROOT / "skills/mentor-council"
TRAINER = ROOT / "skills/mentor-trainer"
MENTORS = COUNCIL / "references/mentors"
SCHEMA = TRAINER / "references/mentor-schema.md"
VALIDATOR = TRAINER / "scripts/validate_mentor.py"


def read_contract():
    text = (COUNCIL / "SKILL.md").read_text(encoding="utf-8")
    m = re.search(r"^## 讀取契約\n(.*?)(?=^## |\Z)", text, flags=re.M | re.S)
    if not m:
        sys.exit("mentor-council/SKILL.md 缺少「## 讀取契約」")
    body = m.group(1)
    fm_line = next((l for l in body.splitlines() if l.startswith("- frontmatter")), "")
    section_line = next((l for l in body.splitlines() if l.startswith("- 章節")), "")
    fields = re.findall(r"`([a-z_]+)`", fm_line)
    sections = re.findall(r"`## ([^`]+)`", section_line)
    if not fields or not sections:
        sys.exit("讀取契約的 frontmatter 或章節清單是空的")
    return fields, sections


def frontmatter(text):
    m = re.match(r"^---\n(.*?)\n---\n", text, flags=re.S)
    if not m:
        return {}
    return dict(
        (k.strip(), v.strip())
        for k, v in (l.split(":", 1) for l in m.group(1).splitlines() if ":" in l)
    )


def main():
    fields, sections = read_contract()
    errors = []

    schema = SCHEMA.read_text(encoding="utf-8")
    for f in fields:
        if not re.search(rf"^{f}:", schema, flags=re.M):
            errors.append(f"schema 範本缺 frontmatter 欄位：{f}")
    for s in sections:
        if not re.search(rf"^## {re.escape(s)}\s*$", schema, flags=re.M):
            errors.append(f"schema 範本缺章節：## {s}")

    validator = VALIDATOR.read_text(encoding="utf-8")
    for s in sections:
        if f'"{s}"' not in validator:
            errors.append(f"validate_mentor.py 沒有檢查章節：{s}")
    for f in fields:
        if f'"{f}"' not in validator:
            errors.append(f"validate_mentor.py 沒有檢查欄位：{f}")

    packs = sorted(p for p in MENTORS.glob("*.md") if not p.name.startswith("_"))
    index = (MENTORS / "_index.md").read_text(encoding="utf-8")
    for heading in ("## 領域重疊時的分工", "## 尚未訓練"):
        if heading not in index:
            errors.append(f"_index.md 缺少段落：{heading}")
    listed = set(re.findall(r"^\| *([a-z][a-z0-9-]*) *\|", index, flags=re.M)) - {"slug"}
    for p in packs:
        text = p.read_text(encoding="utf-8")
        fm = frontmatter(text)
        for f in fields:
            if not fm.get(f):
                errors.append(f"{p.name} 缺 frontmatter 欄位：{f}")
        for s in sections:
            if not re.search(rf"^## {re.escape(s)}\s*$", text, flags=re.M):
                errors.append(f"{p.name} 缺章節：## {s}")
        if p.stem not in listed:
            errors.append(f"_index.md 沒有列出 {p.stem}")
    for slug in listed - {p.stem for p in packs}:
        errors.append(f"_index.md 列了 {slug}，但沒有 {slug}.md")

    result = subprocess.run(
        [sys.executable, str(VALIDATOR), *map(str, packs)], capture_output=True, text=True
    )
    if result.returncode != 0:
        errors.append("validate_mentor.py 失敗：\n" + result.stdout)

    if errors:
        print("[FAIL] 介面不一致")
        for e in errors:
            print(f"  {e}")
        sys.exit(1)
    print(f"[PASS] 讀取契約 {len(fields)} 個欄位、{len(sections)} 個章節；{len(packs)} 份知識包一致")


if __name__ == "__main__":
    main()
