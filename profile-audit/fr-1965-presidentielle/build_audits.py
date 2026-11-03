#!/usr/bin/env python3
"""Génère les audits 1965 dans subagent-out à partir de modèles calibrés + patches."""

from __future__ import annotations

ELECTION_YEAR = 1965

import copy
import json
import subprocess
import sys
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
    # --- Personalities (nouveaux profils 1965) ---
    build_personality(
        "marcel-barbu",
        "personality/louis-ducatel.json",
        "Autogestionnaire pacifiste Barbu 1965, troisième force ouvrière",
        {
            "economia_01": "C", "economia_15": "C", "economia_04": "C",
            "representacao_07": "C", "representacao_03": "C",
            "tecnologia_01": "D", "moral_18": "C", "intervencao_18": "D",
            "controle_06": "C", "religiao_10": "C",
            "estrutura_06": "CT", "estrutura_02": "C", "estrutura_09": "C",
            "estrutura_11": "C", "estrutura_14": "C", "estrutura_17": "C",
            "diplomacia_08": "D", "comercio_15": "C", "poder_01": "D",
            "imigracao_01": "C", "moral_06": "C",
        },
        ["poder_07", "moral_12", "religiao_04", "tecnologia_08", "diplomacia_01", "controle_01"],
        ["representacao_07", "imigracao_07", "moral_01", "poder_15", "economia_06", "comercio_06"],
        auto_n=52,
    )
    build_personality(
        "jean-lecanuet",
        "personality/raymond-barre.json",
        "Centriste européen Lecanuet MRP 1965, troisième voie",
        {
            "diplomacia_01": "CT", "diplomacia_12": "C", "representacao_03": "C",
            "estrutura_06": "C", "economia_06": "C", "religiao_10": "C",
            "intervencao_05": "D", "moral_08": "C", "poder_01": "C",
            "imigracao_01": "C", "controle_06": "C", "representacao_07": "D",
            "economia_04": "D", "comercio_01": "D", "tecnologia_04": "C",
        },
        ["comercio_04", "poder_15", "imigracao_07", "moral_12", "estrutura_02", "economia_01"],
        ["poder_11", "moral_01", "controle_01", "intervencao_01", "religiao_01", "diplomacia_09"],
        auto_n=72,
    )
    build_personality(
        "pierre-marcilhacy",
        "personality/valery-giscard-destaing.json",
        "Radical républicain Marcilhacy 1965, laïcité et petite propriété",
        {
            "estrutura_06": "C", "estrutura_02": "C", "representacao_03": "CT",
            "religiao_10": "CT", "economia_06": "C", "economia_04": "C",
            "intervencao_05": "D", "moral_08": "C", "controle_04": "D",
            "imigracao_01": "C", "diplomacia_01": "C", "poder_01": "D",
            "comercio_01": "D", "tecnologia_01": "C",
        },
        ["economia_10", "moral_12", "diplomacia_09", "imigracao_07", "poder_15", "controle_01"],
        ["moral_01", "religiao_01", "intervencao_01", "representacao_07", "comercio_06", "estrutura_14"],
        auto_n=68,
    )
    build_personality(
        "jean-louis-tixier-vignancour",
        "personality/philippe-de-villiers.json",
        "Nationaliste Tixier-Vignancour 1965, ordre et souveraineté",
        {
            "imigracao_01": "CT", "imigracao_05": "CT", "imigracao_07": "C",
            "moral_01": "CT", "moral_05": "CT", "poder_01": "CT", "poder_03": "C",
            "intervencao_01": "C", "diplomacia_01": "C", "diplomacia_08": "C",
            "economia_04": "D", "religiao_10": "C", "representacao_03": "D",
            "estrutura_06": "D", "comercio_04": "C", "controle_06": "C",
        },
        ["imigracao_09", "estrutura_13", "comercio_17", "tecnologia_02", "moral_10", "economia_01"],
        ["diplomacia_12", "intervencao_18", "religiao_04", "representacao_09", "tecnologia_12", "poder_15"],
        auto_n=64,
    )

    # --- Parties ---
    build_party(
        "union-pour-la-cinquieme-republique-1965",
        "party/pole-republicain-2002.json",
        "UNR De Gaulle 1965, gaullisme fondateur",
        {
            "economia_05": "C", "economia_06": "C", "diplomacia_01": "CT",
            "controle_06": "C", "moral_08": "C", "representacao_07": "C",
            "poder_11": "C", "estrutura_06": "D", "intervencao_01": "C",
        },
        ["comercio_06", "imigracao_07", "tecnologia_01", "religiao_10"],
        ["poder_01", "moral_01", "economia_01", "comercio_01"],
    )
    build_party(
        "federation-de-la-gauche-democrate-et-socialiste-1965",
        "party/section-francaise-internationale-ouvriere-1969.json",
        "FGDS Mitterrand 1965, front anti-gaulliste",
        {
            "economia_01": "CT", "economia_04": "C", "economia_06": "C", "economia_16": "C",
            "controle_06": "C", "representacao_07": "C", "representacao_03": "C",
            "religiao_10": "C", "estrutura_06": "D", "intervencao_01": "C",
            "comercio_04": "C", "comercio_01": "D", "diplomacia_01": "C",
            "diplomacia_08": "D", "moral_08": "C", "moral_18": "C",
            "poder_15": "C", "poder_01": "D", "imigracao_01": "C", "imigracao_07": "C",
            "tecnologia_01": "C", "intervencao_05": "D",
        },
        ["intervencao_09", "poder_11", "religiao_01", "moral_10", "estrutura_02", "comercio_06"],
        [
            "economia_15", "controle_01", "imigracao_04", "diplomacia_12", "moral_01",
            "poder_03", "representacao_20", "tecnologia_16", "comercio_15", "intervencao_18",
            "religiao_06", "moral_05", "estrutura_09", "economia_10", "diplomacia_05",
        ],
        auto_n=102,
    )
    build_party(
        "mouvement-republicain-populaire-1965",
        "party/federation-nationale-republicains-independants-1974.json",
        "MRP Lecanuet 1965, christianisme démocrate",
        {
            "diplomacia_01": "CT", "diplomacia_12": "C", "representacao_03": "C",
            "representacao_07": "C", "economia_06": "C", "economia_04": "C",
            "intervencao_05": "D", "intervencao_01": "D", "religiao_10": "C",
            "religiao_04": "C", "controle_06": "C", "comercio_01": "C",
            "estrutura_06": "C", "poder_01": "C", "moral_08": "C", "moral_01": "C",
            "imigracao_01": "C", "economia_01": "C", "poder_15": "C",
        },
        ["comercio_02", "controle_01", "tecnologia_04", "moral_06", "poder_07", "imigracao_07"],
        [
            "economia_16", "intervencao_18", "religiao_01", "moral_10", "estrutura_02",
            "diplomacia_08", "comercio_06", "representacao_20", "poder_11", "tecnologia_16",
        ],
        auto_n=96,
    )
    build_party(
        "comites-tixier-vignancour-1965",
        "party/front-national-1974.json",
        "Comités T.V. 1965, droite nationaliste pré-FN",
        {
            "imigracao_01": "CT", "imigracao_07": "C", "moral_01": "CT",
            "poder_01": "CT", "intervencao_01": "C", "diplomacia_01": "C",
            "representacao_03": "D", "economia_04": "D",
        },
        ["economia_01", "comercio_01", "representacao_09", "tecnologia_12", "controle_13", "moral_08"],
        ["diplomacia_08", "intervencao_18", "religiao_10", "estrutura_06", "imigracao_04", "controle_06"],
        auto_n=96,
    )
    build_party(
        "parti-republicain-radical-socialiste-1965",
        "party/pole-republicain-2002.json",
        "PR Marcilhacy 1965, radicalisme républicain",
        {
            "representacao_03": "CT", "representacao_07": "C", "religiao_10": "CT",
            "estrutura_06": "C", "estrutura_02": "C", "economia_06": "C",
            "economia_04": "C", "economia_01": "C", "intervencao_05": "D",
            "intervencao_01": "D", "moral_08": "C", "controle_04": "C",
            "controle_06": "C", "controle_13": "C", "imigracao_01": "C",
            "diplomacia_01": "C", "comercio_01": "D", "poder_01": "D",
            "tecnologia_01": "C", "tecnologia_04": "C", "tecnologia_11": "C",
        },
        ["comercio_06", "imigracao_07", "moral_12", "diplomacia_09", "poder_15", "religiao_04"],
        ["poder_11", "moral_01", "economia_05", "intervencao_18", "comercio_04", "estrutura_14"],
        auto_n=82,
    )

    print("built personality + party audits in subagent-out")


if __name__ == "__main__":
    main()
