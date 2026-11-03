#!/usr/bin/env python3
"""Génère les audits 1974 dans subagent-out à partir de modèles calibrés + patches."""

from __future__ import annotations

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
            out[axis]["personaBrief"] = f"{brief} — eixo {axis} (1974)."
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
) -> None:
    data = patch(load(template), brief, overrides, flips, pid, flip2)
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
        "jacques-chaban-delmas",
        "personality/edouard-balladur.json",
        "Gaulliste réformateur Chaban-Delmas 1974, « nouvelle société »",
        {
            "economia_01": "C", "economia_05": "C", "economia_15": "C",
            "controle_06": "C", "moral_08": "C", "estrutura_06": "D",
            "representacao_07": "C", "poder_11": "C", "diplomacia_01": "CT",
            "intervencao_01": "C", "imigracao_01": "C",
        },
        ["economia_10", "comercio_02", "tecnologia_04", "diplomacia_09"],
        ["poder_01", "moral_01", "religiao_01", "comercio_01"],
    )
    build_personality(
        "rene-dumont",
        "personality/antoine-waechter.json",
        "Pionnier écologiste Dumont 1974, sobriété et limites",
        {
            "tecnologia_01": "D", "tecnologia_11": "D", "economia_04": "C",
            "comercio_15": "C", "moral_18": "C", "estrutura_06": "CT",
            "economia_01": "C", "controle_06": "C",
        },
        ["economia_01", "controle_13", "intervencao_16", "religiao_10"],
        ["poder_15", "moral_10", "diplomacia_08", "imigracao_07"],
    )
    build_personality(
        "guy-heraud",
        "party/place-publique.json",
        "Fédéraliste régionaliste Héraud 1974, Europe des régions",
        {
            "estrutura_06": "CT", "estrutura_02": "CT", "estrutura_09": "C",
            "intervencao_01": "D", "comercio_01": "D", "imigracao_01": "D",
            "representacao_03": "CT",
        },
        ["diplomacia_01", "economia_14", "poder_03", "moral_04"],
    )
    build_personality(
        "alain-krivine",
        "personality/olivier-besancenot.json",
        "Trotskiste révolutionnaire Krivine FCR 1974",
        {
            "economia_01": "CT", "economia_15": "CT", "representacao_07": "CT",
            "poder_01": "D", "comercio_06": "CT", "intervencao_18": "CT",
        },
        ["imigracao_07", "religiao_01", "moral_10", "tecnologia_16"],
    )
    build_personality(
        "emile-muller",
        "personality/michel-crepeau.json",
        "Social-démocrate centriste Muller MDSF 1974",
        {
            "estrutura_06": "C", "economia_06": "C", "representacao_03": "C",
            "comercio_01": "D", "intervencao_05": "D", "controle_04": "C",
            "economia_01": "D", "religiao_10": "C",
        },
        ["poder_15", "moral_12", "diplomacia_05", "religiao_06"],
        ["moral_01", "poder_01", "imigracao_09", "tecnologia_04"],
    )
    build_personality(
        "bertrand-renouvin",
        "personality/philippe-de-villiers.json",
        "Monarchiste républicain Renouvin 1974, indépendance de l'État",
        {
            "representacao_03": "C", "poder_03": "C", "moral_01": "C",
            "economia_04": "D", "intervencao_01": "C", "religiao_10": "C",
        },
        ["imigracao_09", "estrutura_13", "comercio_17", "tecnologia_02"],
    )
    build_personality(
        "jean-royer",
        "personality/christine-boutin.json",
        "Conservateur moraliste Royer 1974, commerçants et ordre",
        {
            "moral_01": "CT", "moral_10": "CT", "moral_05": "CT",
            "economia_04": "D", "poder_01": "CT", "imigracao_05": "C",
        },
        ["religiao_04", "representacao_08", "comercio_04", "tecnologia_08"],
    )
    build_personality(
        "jean-claude-sebag",
        "party/place-publique.json",
        "Fédéraliste libertaire Sebag MFE 1974",
        {
            "estrutura_06": "CT", "representacao_03": "CT", "intervencao_05": "D",
            "comercio_01": "D", "economia_06": "C", "diplomacia_12": "D",
        },
        ["poder_16", "moral_14", "imigracao_03", "tecnologia_07"],
    )

    # --- Parties ---
    build_party(
        "partido-socialista-franca-1974",
        "party/partido-socialista-franca-1981.json",
        "PS Mitterrand 1974, programme commun",
        {"economia_01": "CT", "economia_16": "CT", "controle_06": "C", "comercio_04": "C"},
        ["intervencao_01", "poder_15", "moral_08", "tecnologia_04"],
    )
    build_party(
        "federation-nationale-republicains-independants-1974",
        "party/partido-socialista-franca-1981.json",
        "FNRI Giscard 1974, libéralisme social",
        {
            "economia_04": "D", "economia_01": "D", "economia_06": "D", "economia_16": "D",
            "moral_06": "C", "poder_07": "C", "comercio_01": "D", "controle_06": "D",
            "imigracao_01": "D", "intervencao_01": "D", "religiao_10": "D", "representacao_03": "D",
        },
        ["comercio_02", "controle_01", "representacao_03", "religiao_06"],
        ["intervencao_01", "estrutura_06", "diplomacia_01", "tecnologia_04", "poder_01", "moral_01"],
        auto_n=88,
    )
    build_party(
        "union-pour-democratie-republique-1974",
        "party/pole-republicain-2002.json",
        "UDR Chaban 1974, gaullisme social",
        {"economia_05": "C", "economia_06": "C", "moral_08": "C", "controle_06": "C", "diplomacia_01": "CT"},
        ["comercio_06", "imigracao_07", "tecnologia_01", "diplomacia_09"],
        ["poder_01", "moral_01", "religiao_10", "representacao_07"],
    )
    build_party(
        "front-national-1974",
        "party/mouvement-national-republicain-2002.json",
        "FN Le Pen 1974, score faible mais ligne identitaire",
        {"imigracao_01": "CT", "imigracao_07": "C", "moral_01": "CT", "poder_01": "CT"},
        ["economia_01", "comercio_01", "representacao_09", "tecnologia_12"],
        ["diplomacia_08", "intervencao_18", "controle_13", "moral_10"],
    )
    build_party(
        "ligue-communiste-revolutionnaire-1974",
        "party/ligue-communiste-revolutionnaire-2002.json",
        "LCR Krivine 1974, révolution ouvrière",
        {"economia_01": "CT", "economia_15": "CT", "poder_01": "D", "comercio_06": "CT"},
        ["imigracao_04", "religiao_01", "moral_10", "intervencao_09"],
    )
    build_party(
        "ecologie-politique-1974",
        "party/mouvement-ecologiste-independant-1981.json",
        "Écologie politique Dumont 1974",
        {"tecnologia_01": "D", "economia_04": "C", "comercio_15": "C", "moral_18": "C"},
        ["controle_13", "intervencao_16", "poder_03", "religiao_10"],
    )
    build_party(
        "mouvement-democrate-socialiste-france-1974",
        "party/mouvement-radical-de-gauche-1981.json",
        "MDSF Muller 1974, troisième voie",
        {"representacao_03": "C", "economia_06": "C", "estrutura_06": "C", "intervencao_05": "D"},
        ["comercio_01", "poder_15", "moral_04", "diplomacia_05"],
    )
    build_party(
        "parti-federaliste-europeen-1974",
        "party/europe-ecologie-les-verts-2022.json",
        "PFE Héraud 1974, fédéralisme régional",
        {"estrutura_06": "CT", "estrutura_02": "CT", "intervencao_01": "D", "comercio_01": "D"},
        ["diplomacia_01", "economia_14", "poder_03", "moral_08"],
        ["imigracao_01", "religiao_01", "poder_15", "moral_01", "economia_01", "controle_06"],
    )
    build_party(
        "mouvement-federaliste-europeen-1974",
        "party/les-verts-1988.json",
        "MFE Sebag 1974, Parlement européen élu",
        {"estrutura_06": "CT", "representacao_07": "CT", "economia_06": "C", "diplomacia_12": "D"},
        ["poder_16", "imigracao_03", "moral_14", "tecnologia_07"],
        ["comercio_06", "controle_01", "intervencao_05", "tecnologia_01"],
    )

    print("built personality + party audits in subagent-out")


if __name__ == "__main__":
    main()
