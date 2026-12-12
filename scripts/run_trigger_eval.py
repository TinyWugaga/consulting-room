#!/usr/bin/env python3
import json
import os
import shutil
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SKILLS = ["mentor-council", "mentor-trainer"]


def run(item, cwd, env):
    p = subprocess.run(
        ["claude", "-p", item["query"], "--output-format", "stream-json", "--verbose", "--max-turns", "1"],
        cwd=cwd, env=env, capture_output=True, text=True, timeout=300,
    )
    got, cost = "none", 0
    for line in p.stdout.splitlines():
        try:
            e = json.loads(line)
        except json.JSONDecodeError:
            continue
        if e.get("type") == "assistant" and got == "none":
            for c in e["message"]["content"]:
                if c["type"] == "tool_use" and c["name"] == "Skill":
                    got = c["input"].get("skill", "?")
                    break
        if e.get("type") == "result":
            cost = e.get("total_cost_usd") or 0
    return {**item, "got": got, "pass": got == item["expected"], "cost": cost}


def main():
    queries = json.loads((ROOT / "evals/triggers/queries.json").read_text(encoding="utf-8"))
    env = {k: v for k, v in os.environ.items() if k != "CLAUDECODE"}
    with tempfile.TemporaryDirectory() as tmp:
        for s in SKILLS:
            shutil.copytree(ROOT / "skills" / s, Path(tmp) / ".claude/skills" / s)
        with ThreadPoolExecutor(4) as ex:
            results = list(ex.map(lambda q: run(q, tmp, env), queries))
    for r in results:
        print("PASS" if r["pass"] else "FAIL", f'{r["expected"]} -> {r["got"]}', "|", r["query"][:40])
    passed = sum(r["pass"] for r in results)
    print(f"{passed}/{len(results)} passed, cost ${sum(r['cost'] for r in results):.2f}")
    if len(sys.argv) > 1:
        Path(sys.argv[1]).write_text(json.dumps(results, ensure_ascii=False, indent=1), encoding="utf-8")
    sys.exit(0 if passed == len(results) else 1)


if __name__ == "__main__":
    main()
