#!/usr/bin/env python3
import re
import sys
from pathlib import Path

REQUIRED_FRONTMATTER = ["schema", "domain", "slug", "version", "last_verified", "review_every", "covers"]
SUPPORTED_SCHEMA = 1

SECTIONS = {
    "涵蓋範圍": None,
    "診斷問題": ("list", 5),
    "核心框架": ("h3", 3),
    "判斷基準": ("list", 5),
    "常見失敗模式": ("list", 4),
    "校準案例": ("h3", 2),
    "可靠來源": ("list", 1),
    "更新紀錄": None,
}


def split_sections(body):
    parts = re.split(r"^## +(.+?)\s*$", body, flags=re.M)
    return {parts[i].strip(): parts[i + 1] for i in range(1, len(parts) - 1, 2)}


def count_items(text, kind):
    if kind == "h3":
        return len(re.findall(r"^### +", text, flags=re.M))
    return len(re.findall(r"^(?:[-*]|\d+\.) +", text, flags=re.M))


def validate(path):
    text = Path(path).read_text(encoding="utf-8")
    errors, warnings = [], []

    m = re.match(r"^---\n(.*?)\n---\n", text, flags=re.S)
    if not m:
        return ["缺少 YAML frontmatter"], warnings
    fm = dict(
        (k.strip(), v.strip())
        for k, v in (line.split(":", 1) for line in m.group(1).splitlines() if ":" in line)
    )
    for key in REQUIRED_FRONTMATTER:
        if not fm.get(key):
            errors.append(f"frontmatter 缺少 {key}")
    if fm.get("last_verified") and not re.fullmatch(r"\d{4}-\d{2}-\d{2}", fm["last_verified"]):
        errors.append("last_verified 格式應為 YYYY-MM-DD")
    if fm.get("review_every") and not re.fullmatch(r"\d+d", fm["review_every"]):
        errors.append("review_every 格式應為 <天數>d，例如 180d")
    if fm.get("schema") and fm["schema"] != str(SUPPORTED_SCHEMA):
        errors.append(f"schema 應為 {SUPPORTED_SCHEMA}，目前是 {fm['schema']}")
    if fm.get("slug") and Path(path).stem != fm["slug"]:
        errors.append(f"檔名應與 slug 相同：{fm['slug']}.md")

    sections = split_sections(text[m.end():])
    for name, rule in SECTIONS.items():
        if name not in sections:
            errors.append(f"缺少章節：## {name}")
            continue
        if rule:
            kind, minimum = rule
            n = count_items(sections[name], kind)
            if n < minimum:
                unit = "個 ### 小節" if kind == "h3" else "條列項目"
                errors.append(f"## {name} 只有 {n} {unit}，至少需要 {minimum}")

    frameworks = sections.get("核心框架", "")
    blocks = re.split(r"^### +", frameworks, flags=re.M)[1:]
    for block in blocks:
        title = block.splitlines()[0].strip()
        if "不適用" not in block:
            errors.append(f"框架「{title}」缺少不適用條件")
        if "出處" not in block:
            warnings.append(f"框架「{title}」沒有標出處")

    benchmarks = sections.get("判斷基準", "")
    for line in re.findall(r"^[-*] +(.+)$", benchmarks, flags=re.M):
        if not re.search(r"來源|出處|\[需查證\]|推論", line):
            warnings.append(f"判斷基準缺來源或查證標記：{line[:40]}…")

    return errors, warnings


def main():
    if len(sys.argv) < 2:
        print("用法：python validate_mentor.py <知識包.md> [...]")
        sys.exit(2)
    failed = False
    for p in sys.argv[1:]:
        errors, warnings = validate(p)
        status = "FAIL" if errors else "PASS"
        print(f"[{status}] {p}")
        for e in errors:
            print(f"  錯誤：{e}")
        for w in warnings:
            print(f"  提醒：{w}")
        failed = failed or bool(errors)
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
