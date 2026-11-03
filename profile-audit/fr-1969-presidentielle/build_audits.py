#!/usr/bin/env python3
"""Génère les audits 1969 dans subagent-out à partir de modèles calibrés + patches."""

from __future__ import annotations

ELECTION_YEAR = 1969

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
    # --- Personalities ---
    build_personality(
        "gaston-defferre",
        "personality/lionel-jospin.json",
        "Socialiste réformiste Defferre SFIO 1969, front de gauche",
        {
            "economia_01": "C", "economia_06": "C", "controle_06": "C",
            "representacao_07": "C", "estrutura_06": "D", "religiao_10": "C",
            "diplomacia_01": "C", "intervencao_05": "D", "economia_04": "C",
            "comercio_01": "D", "poder_01": "C", "moral_08": "C", "imigracao_01": "C",
        },
        ["poder_15", "moral_12", "comercio_04", "imigracao_07", "tecnologia_04", "diplomacia_09"],
        ["poder_11", "moral_01", "religiao_01", "intervencao_01", "economia_15", "controle_01"],
        auto_n=72,
    )
    build_personality(
        "louis-ducatel",
        "personality/nicolas-dupont-aignan.json",
        "Libéral antisystème Ducatel DVG 1969, capitalisme populaire",
        {
            "economia_04": "D", "economia_01": "D", "economia_06": "D",
            "controle_06": "D", "comercio_01": "D", "intervencao_01": "D",
            "estrutura_06": "C", "diplomacia_12": "C", "poder_01": "D",
            "moral_06": "C", "imigracao_01": "D", "representacao_03": "C",
            "tecnologia_01": "C", "religiao_10": "C",
        },
        ["poder_07", "moral_12", "religiao_04", "tecnologia_08", "diplomacia_01", "controle_01"],
        ["representacao_07", "imigracao_07", "moral_01", "poder_15", "economia_15", "comercio_06"],
        auto_n=92,
    )
    build_personality(
        "jacques-duclos",
        "personality/andre-lajoinie.json",
        "Communiste Duclos PCF 1969, front populaire",
        {
            "economia_01": "CT", "economia_15": "CT", "representacao_07": "CT",
            "poder_01": "D", "intervencao_18": "C", "religiao_01": "D",
            "diplomacia_08": "C", "controle_06": "CT", "estrutura_06": "D",
            "imigracao_01": "C", "moral_08": "D", "tecnologia_01": "C",
            "poder_11": "C", "comercio_04": "C",
        },
        ["imigracao_04", "moral_10", "tecnologia_16", "comercio_06", "diplomacia_01", "poder_15"],
        ["moral_01", "diplomacia_12", "estrutura_02", "poder_03", "economia_06", "representacao_03"],
        auto_n=88,
    )
    build_personality(
        "alain-poher",
        "personality/raymond-barre.json",
        "Centriste européen Poher CD 1969, ordre républicain",
        {
            "diplomacia_01": "CT", "diplomacia_12": "C", "representacao_03": "C",
            "estrutura_06": "C", "economia_06": "C", "religiao_10": "C",
            "intervencao_05": "D", "moral_08": "C", "poder_01": "C",
            "imigracao_01": "C", "controle_06": "C",
        },
        ["comercio_01", "poder_15", "imigracao_07", "tecnologia_04", "economia_04", "moral_12"],
        ["poder_11", "moral_01", "economia_01", "controle_01", "intervencao_01", "religiao_01"],
        auto_n=86,
    )
    build_personality(
        "georges-pompidou",
        "personality/jacques-chaban-delmas.json",
        "Gaulliste Pompidou UDR 1969, continuité Ve République",
        {
            "economia_05": "C", "economia_06": "C", "diplomacia_01": "CT",
            "controle_06": "C", "moral_08": "C", "representacao_07": "C",
            "poder_11": "C", "estrutura_06": "D", "intervencao_01": "C",
        },
        ["comercio_06", "imigracao_07", "tecnologia_01", "religiao_10"],
        ["poder_01", "moral_01", "economia_01", "comercio_01"],
    )
    build_personality(
        "michel-rocard",
        "personality/brice-lalonde.json",
        "Socialiste autogestionnaire Rocard PSU 1969",
        {
            "economia_01": "C", "economia_15": "C", "representacao_07": "C",
            "tecnologia_01": "D", "moral_18": "C", "intervencao_18": "D",
            "controle_06": "C", "religiao_10": "C", "estrutura_06": "C",
            "diplomacia_08": "D", "comercio_15": "C",
        },
        ["poder_01", "comercio_06", "imigracao_07", "diplomacia_01", "moral_08", "poder_15"],
        ["moral_10", "tecnologia_16", "estrutura_02", "intervencao_05", "economia_06", "religiao_01"],
        auto_n=84,
    )

    # --- Parties ---
    build_party(
        "union-pour-democratie-republique-1969",
        "party/pole-republicain-2002.json",
        "UDR Pompidou 1969, gaullisme continu",
        {"economia_05": "C", "economia_06": "C", "diplomacia_01": "CT", "controle_06": "C", "moral_08": "C"},
        ["comercio_06", "imigracao_07", "tecnologia_01", "representacao_07"],
        ["poder_01", "moral_01", "religiao_10", "intervencao_01"],
    )
    build_party(
        "centre-democrate-1969",
        "party/pole-republicain-2002.json",
        "Centre démocrate Poher 1969, européisme modéré",
        {
            "diplomacia_01": "CT", "diplomacia_12": "C", "representacao_03": "C",
            "economia_06": "C", "intervencao_05": "D", "religiao_10": "C",
            "economia_04": "D", "controle_06": "D", "comercio_01": "D",
            "estrutura_06": "C", "poder_01": "C", "moral_08": "C", "imigracao_01": "C",
        },
        ["comercio_04", "estrutura_02", "poder_15", "imigracao_07", "tecnologia_04", "economia_01"],
        ["controle_01", "imigracao_04", "poder_11", "moral_01", "intervencao_01", "religiao_01"],
        auto_n=100,
    )
    build_party(
        "section-francaise-internationale-ouvriere-1969",
        "party/partido-socialista-franca-1988.json",
        "SFIO Defferre 1969, social-démocratie réformiste",
        {
            "economia_01": "CT", "controle_06": "C", "representacao_07": "C", "religiao_10": "C",
            "estrutura_06": "D", "intervencao_01": "C", "economia_06": "C", "poder_15": "C",
            "comercio_04": "C", "diplomacia_01": "C",
            "moral_01": "C", "moral_08": "C", "moral_10": "C", "moral_12": "C", "moral_18": "C",
        },
        ["intervencao_05", "poder_01", "estrutura_02", "comercio_01", "diplomacia_12", "tecnologia_04"],
        ["economia_04", "comercio_06", "diplomacia_09", "imigracao_01", "poder_11", "religiao_01"],
        auto_n=76,
    )
    build_party(
        "parti-comuniste-frances-1969",
        "party/parti-comuniste-frances-1981.json",
        "PCF Duclos 1969, communisme de l'époque",
        {"economia_01": "CT", "economia_15": "CT", "controle_06": "CT", "representacao_07": "CT"},
        ["imigracao_04", "religiao_01", "moral_10", "intervencao_09"],
        ["diplomacia_01", "poder_01", "estrutura_06", "comercio_06"],
    )
    build_party(
        "ligue-communiste-1969",
        "party/parti-comuniste-frances-1981.json",
        "LC Krivine 1969, trotskisme révolutionnaire",
        {
            "economia_01": "CT", "economia_15": "CT", "poder_01": "D", "comercio_06": "CT",
            "representacao_07": "D", "intervencao_18": "CT", "religiao_01": "D", "moral_10": "D",
        },
        ["imigracao_04", "religiao_10", "moral_08", "intervencao_09", "diplomacia_08", "poder_15"],
        ["diplomacia_01", "estrutura_06", "controle_06", "economia_06", "imigracao_01", "tecnologia_01"],
        auto_n=96,
    )
    build_party(
        "parti-socialiste-unifie-1969",
        "party/parti-socialiste-unifie-1981.json",
        "PSU Rocard 1969, autogestion et écologie",
        {"economia_01": "C", "economia_15": "C", "tecnologia_01": "D", "moral_18": "C", "intervencao_18": "D"},
        ["poder_01", "comercio_06", "religiao_10", "controle_13"],
        ["representacao_07", "diplomacia_08", "imigracao_07", "estrutura_06"],
    )

    print("built personality + party audits in subagent-out")


if __name__ == "__main__":
    main()
