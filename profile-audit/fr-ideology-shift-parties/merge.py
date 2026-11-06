#!/usr/bin/env python3
"""Merge subagent-out -> parties-profiles.json + answers + STATE."""

from __future__ import annotations

import json
import shutil
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
AUDIT = ROOT / "profile-audit"
PROFILES = ROOT / "backend/src/main/resources/data/parties-profiles.json"
STATE = AUDIT / "STATE.json"
IDS = [
    "front-national-jean-marie",
    "front-national-marine",
    "parti-comuniste-frances-marchais",
    "partido-socialista-franca-mitterrand",
    "partido-socialista-franca-hollande",
]


def main() -> None:
    sys.path.insert(0, str(AUDIT))
    from profile_vector import AXIS_ORDER, compute_vector  # noqa: E402

    for pid in IDS:
        subprocess.run(
            [sys.executable, str(AUDIT / "validate.py"), "party", pid],
            cwd=ROOT,
            check=True,
        )

    profiles = json.loads(PROFILES.read_text(encoding="utf-8"))
    by_id = {p["partyId"]: p for p in profiles}
    state = json.loads(STATE.read_text(encoding="utf-8"))
    prev_dir = AUDIT / "answers/party/_previous"
    prev_dir.mkdir(parents=True, exist_ok=True)

    for pid in IDS:
        src = AUDIT / "subagent-out/party" / f"{pid}.json"
        dest = AUDIT / "answers/party" / f"{pid}.json"
        if dest.exists():
            shutil.copy2(dest, prev_dir / f"{pid}.json")
        data = json.loads(src.read_text(encoding="utf-8"))
        vector = compute_vector(data)
        by_id[pid]["vector"] = {ax: vector[ax] for ax in AXIS_ORDER}
        shutil.copy2(src, dest)
        if pid in state["party"]["pending"]:
            state["party"]["pending"].remove(pid)
        if pid not in state["party"]["done"]:
            state["party"]["done"].append(pid)
        print(f"merged {pid}")

    for i, row in enumerate(profiles):
        pid = row["partyId"]
        if pid in by_id:
            profiles[i] = by_id[pid]

    PROFILES.write_text(json.dumps(profiles, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    state["lastUpdated"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    STATE.write_text(json.dumps(state, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
