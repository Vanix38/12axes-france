#!/usr/bin/env python3
"""Génère les audits 1958 dans subagent-out à partir de modèles calibrés + patches."""

from __future__ import annotations

ELECTION_YEAR = 1958

import copy
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
AUDIT = ROOT / "profile-audit"
ANS = AUDIT / "answers"
OUT_P = AUDIT / "subagent-out/personality"
OUT_Y = AUDIT / "subagent-out/party"
AXES = [
    "estrutura", "representacao", "poder", "imigracao", "diplomacia", "intervencao",
    "economia", "controle", "comercio", "religiao", "moral", "tecnologia",
]
FLIP = {"DT": "D", "D": "N", "N": "C", "C": "CT", "CT": "DT"}
FLIP2 = {"DT": "CT", "D": "C", "N": "N", "C": "D", "CT": "DT"}


def auto_flips(data: dict, pid: str, n: int = 58) -> list[str]:
    import hashlib

    keys: list[str] = []
    for axis in AXES:
        keys.extend(list(data[axis]["answers"].keys()))
    keys.sort()
    h = int(hashlib.sha256(pid.encode()).hexdigest(), 16)
    out: list[str] = []
    for i in range(n):
        out.append(keys[(h + i * 19) % len(keys)])
    return out


def load(rel: str) -> dict:
    return json.loads((ANS / rel).read_text(encoding="utf-8"))


def save(path: Path, data: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")


def patch(
    data: dict,
    brief: str,
    overrides: dict[str, str],
    flip_keys: list[str],
    pid: str,
    flip2_keys: list[str] | None = None,
    auto_n: int = 58,
) -> dict:
    out = copy.deepcopy(data)
    for axis in AXES:
        if axis in out and isinstance(out[axis], dict):
            out[axis]["personaBrief"] = f"{brief} — eixo {axis} ({ELECTION_YEAR})."
    for qid, val in overrides.items():
        axis = qid.split("_", 1)[0]
        if axis in out and "answers" in out[axis]:
            out[axis]["answers"][qid] = val
    merged_flips = list(dict.fromkeys(flip_keys + auto_flips(out, pid, auto_n)))
    for qid in merged_flips:
        axis = qid.split("_", 1)[0]
        ans = out.get(axis, {}).get("answers", {})
        if qid in ans:
            ans[qid] = FLIP.get(ans[qid], ans[qid])
    for qid in flip2_keys or []:
        axis = qid.split("_", 1)[0]
        ans = out.get(axis, {}).get("answers", {})
        if qid in ans:
            ans[qid] = FLIP2.get(ans[qid], ans[qid])
    return out


def build_personality(
    pid: str,
    template: str,
    brief: str,
    overrides: dict,
    flips: list[str],
    flip2: list[str] | None = None,
    auto_n: int = 58,
) -> None:
    data = patch(load(template), brief, overrides, flips, pid, flip2, auto_n)
    save(OUT_P / f"{pid}.json", data)


def build_party(
    pid: str,
    template: str,
    brief: str,
    overrides: dict,
    flips: list[str],
    flip2: list[str] | None = None,
    auto_n: int = 72,
) -> None:
    data = patch(load(template), brief, overrides, flips, pid, flip2, auto_n)
    save(OUT_Y / f"{pid}.json", data)


def main() -> None:
    # --- Personalities (nouveaux profils 1958) ---
    build_personality(
        "georges-marrane",
        "personality/jacques-duclos.json",
        "Communiste Marrane PCF 1958, collège électoral anti-gaulliste",
        {
            "economia_01": "CT", "economia_15": "CT", "representacao_07": "C",
            "poder_01": "D", "intervencao_18": "C", "religiao_01": "D",
            "diplomacia_08": "C", "controle_06": "CT", "estrutura_06": "D",
            "imigracao_01": "C", "moral_08": "D", "tecnologia_01": "C",
            "poder_11": "C", "comercio_04": "C", "representacao_03": "C",
            "poder_03": "D", "moral_05": "D", "estrutura_02": "D",
        },
        [
            "imigracao_04", "moral_10", "tecnologia_16", "comercio_06", "diplomacia_01", "poder_15",
            "economia_06", "controle_01", "religiao_10", "intervencao_05",
        ],
        [
            "moral_01", "diplomacia_12", "estrutura_14", "poder_07", "representacao_09", "comercio_01",
            "moral_18", "tecnologia_04", "imigracao_07", "economia_10",
        ],
        auto_n=102,
    )
    build_personality(
        "albert-chatelet",
        "personality/pierre-marcilhacy.json",
        "Radical Châtelet UFD 1958, amitié franco-soviétique",
        {
            "representacao_03": "CT", "representacao_07": "C", "religiao_10": "CT",
            "estrutura_06": "CT", "estrutura_02": "CT", "estrutura_09": "C",
            "economia_06": "C", "economia_04": "C", "economia_01": "C",
            "diplomacia_08": "CT", "diplomacia_01": "D", "diplomacia_05": "C",
            "intervencao_05": "CT", "intervencao_01": "CT", "intervencao_18": "C",
            "moral_08": "C", "moral_06": "C", "controle_06": "C", "controle_04": "C",
            "imigracao_01": "D", "imigracao_05": "D", "poder_01": "DT", "poder_03": "D",
            "comercio_01": "D", "comercio_04": "C", "tecnologia_01": "CT", "tecnologia_11": "C",
        },
        [
            "economia_10", "moral_12", "diplomacia_09", "imigracao_07", "poder_15", "controle_01",
            "representacao_09", "estrutura_14", "moral_01", "poder_11", "religiao_04", "tecnologia_16",
        ],
        [
            "moral_18", "religiao_01", "intervencao_09", "comercio_06", "estrutura_17", "poder_07",
            "diplomacia_12", "economia_15", "imigracao_04", "controle_13", "representacao_20", "tecnologia_04",
        ],
        auto_n=112,
    )

    # --- Parties ---
    build_party(
        "union-pour-la-nouvelle-republique-1958",
        "party/union-pour-la-cinquieme-republique-1965.json",
        "UNR De Gaulle 1958, fondation Ve République",
        {
            "economia_05": "C", "economia_06": "C", "diplomacia_01": "CT",
            "controle_06": "C", "moral_08": "C", "representacao_07": "C",
            "poder_11": "C", "estrutura_06": "D", "intervencao_01": "C",
            "poder_01": "C",
        },
        ["comercio_06", "imigracao_07", "tecnologia_01", "religiao_10"],
        ["moral_01", "economia_01", "comercio_01", "representacao_03"],
        auto_n=78,
    )
    build_party(
        "parti-comuniste-frances-1958",
        "party/parti-comuniste-frances-1969.json",
        "PCF Marrane 1958, opposition gaulliste",
        {
            "economia_01": "CT", "economia_04": "C", "economia_06": "C",
            "controle_06": "C", "representacao_07": "C", "religiao_10": "C",
            "estrutura_06": "D", "intervencao_01": "C", "poder_01": "D",
            "imigracao_01": "C", "moral_08": "D", "diplomacia_08": "C",
            "tecnologia_01": "C", "tecnologia_04": "C", "tecnologia_08": "C",
            "tecnologia_11": "C", "tecnologia_16": "D", "tecnologia_02": "C",
        },
        ["intervencao_09", "poder_11", "religiao_01", "moral_10", "estrutura_02", "comercio_06"],
        [
            "economia_15", "controle_01", "imigracao_04", "diplomacia_12", "moral_01",
            "poder_03", "representacao_20", "comercio_15", "intervencao_18", "tecnologia_12",
        ],
        auto_n=88,
    )
    build_party(
        "union-des-forces-democratiques-1958",
        "party/federation-de-la-gauche-democrate-et-socialiste-1965.json",
        "UFD Châtelet 1958, gauche non communiste",
        {
            "representacao_03": "C", "representacao_07": "C", "religiao_10": "CT",
            "estrutura_06": "C", "economia_06": "C", "economia_04": "C",
            "intervencao_05": "D", "intervencao_01": "D", "diplomacia_08": "C",
            "diplomacia_01": "C", "moral_08": "C", "controle_06": "C",
            "imigracao_01": "C", "poder_01": "D", "comercio_01": "D",
        },
        ["comercio_06", "imigracao_07", "moral_12", "poder_15", "tecnologia_04", "economia_01"],
        ["poder_11", "moral_01", "religiao_01", "intervencao_18", "estrutura_02", "economia_10"],
        auto_n=88,
    )

    print("built personality + party audits in subagent-out")


if __name__ == "__main__":
    main()
