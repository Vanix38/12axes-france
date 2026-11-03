#!/usr/bin/env python3
"""Génère les audits IVe République (présidents + partis) dans subagent-out."""

from __future__ import annotations

INSTITUTION = "IVe République"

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
            out[axis]["personaBrief"] = f"{brief} — eixo {axis} ({INSTITUTION})."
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
    archetype: dict | None = None,
) -> None:
    raw = load(template)
    data = patch(raw, brief, overrides, flips, pid, flip2, auto_n)
    if "archetype" not in data:
        if archetype:
            data["archetype"] = archetype
        elif "archetype" in raw:
            data["archetype"] = copy.deepcopy(raw["archetype"])
        else:
            data["archetype"] = {
                "sociedade": "B",
                "poder": "C",
                "economia": "C",
                "mundo": "B",
                "tecnologia": "C",
            }
    save(OUT_P / f"{pid}.json", data)


def build_party(
    pid: str,
    template: str,
    brief: str,
    overrides: dict,
    flips: list[str],
    flip2: list[str] | None = None,
    auto_n: int = 72,
    archetype: dict | None = None,
) -> None:
    raw = load(template)
    data = patch(raw, brief, overrides, flips, pid, flip2, auto_n)
    if "archetype" not in data:
        if archetype:
            data["archetype"] = archetype
        elif "archetype" in raw:
            data["archetype"] = copy.deepcopy(raw["archetype"])
    save(OUT_Y / f"{pid}.json", data)


def main() -> None:
    build_personality(
        "vincent-auriol",
        "personality/gaston-defferre.json",
        "Président Auriol SFIO 1947, conciliateur républicain",
        {
            "representacao_03": "CT", "representacao_07": "CT", "representacao_01": "C",
            "estrutura_06": "C", "estrutura_02": "C", "poder_01": "D",
            "religiao_10": "CT", "religiao_01": "C", "diplomacia_01": "C",
            "diplomacia_08": "D", "intervencao_01": "C", "intervencao_18": "C",
            "economia_06": "C", "economia_01": "C", "controle_06": "C",
            "imigracao_01": "C", "moral_08": "C", "comercio_04": "C",
            "tecnologia_01": "C", "poder_11": "C",
        },
        [
            "moral_10", "comercio_06", "diplomacia_12", "poder_15", "estrutura_14",
            "imigracao_07", "controle_01", "representacao_09", "tecnologia_16", "economia_10",
        ],
        [
            "moral_01", "intervencao_09", "religiao_04", "poder_07", "comercio_01",
            "estrutura_17", "diplomacia_05", "moral_18", "tecnologia_04", "representacao_20",
        ],
        auto_n=98,
    )
    build_personality(
        "rene-coty",
        "personality/raymond-barre.json",
        "Président Coty CNIP 1954, modéré provincial",
        {
            "representacao_03": "C", "representacao_07": "C", "representacao_01": "C", "representacao_20": "D",
            "religiao_10": "D", "religiao_01": "D", "religiao_08": "D", "religiao_19": "D",
            "estrutura_06": "DT", "estrutura_02": "D", "estrutura_09": "D", "estrutura_14": "D",
            "economia_06": "D", "economia_04": "D", "economia_01": "D", "economia_10": "D",
            "controle_06": "D", "controle_04": "D", "controle_01": "D", "controle_12": "D",
            "comercio_01": "C", "comercio_04": "C", "comercio_06": "C", "comercio_15": "C",
            "intervencao_01": "C", "intervencao_05": "C", "intervencao_18": "C", "intervencao_09": "D",
            "diplomacia_01": "C", "diplomacia_08": "D", "diplomacia_05": "D",
            "poder_01": "C", "poder_03": "C", "poder_11": "D", "poder_07": "D",
            "imigracao_01": "DT", "imigracao_05": "DT", "imigracao_04": "D", "imigracao_18": "D",
            "moral_08": "DT", "moral_06": "DT", "moral_01": "D", "moral_12": "D",
            "tecnologia_01": "D", "tecnologia_04": "D", "tecnologia_11": "D", "tecnologia_16": "D",
        },
        [],
        [
            "representacao_16", "representacao_12", "representacao_09", "representacao_06",
            "economia_08", "economia_02", "economia_15", "economia_20", "economia_12",
            "comercio_08", "comercio_12", "comercio_02", "comercio_18", "comercio_20",
            "moral_14", "moral_20", "moral_02", "moral_18", "moral_10",
            "tecnologia_14", "tecnologia_18", "tecnologia_08", "tecnologia_02", "tecnologia_20",
            "imigracao_02", "imigracao_12", "imigracao_07", "imigracao_20",
            "controle_08", "controle_13", "controle_18", "controle_20",
            "religiao_12", "religiao_06", "religiao_04",
            "intervencao_16", "intervencao_04", "intervencao_02", "intervencao_20",
            "estrutura_08", "estrutura_17", "estrutura_20",
            "poder_12", "poder_18", "poder_19", "poder_20",
            "diplomacia_18", "diplomacia_03", "diplomacia_20",
        ],
        auto_n=0,
        archetype={
            "sociedade": "B",
            "poder": "C",
            "economia": "D",
            "mundo": "B",
            "tecnologia": "C",
        },
    )

    build_party(
        "section-francaise-internationale-ouvriere-4e-republique",
        "party/parti-comuniste-frances-1988.json",
        "SFIO IVe République 1947, social-démocratie",
        {
            "economia_01": "C", "economia_06": "C", "economia_04": "C", "economia_15": "D",
            "controle_06": "C", "controle_04": "C", "controle_01": "C",
            "representacao_07": "C", "representacao_03": "CT", "religiao_10": "CT",
            "estrutura_06": "C", "intervencao_01": "C", "intervencao_18": "D",
            "diplomacia_08": "D", "diplomacia_01": "D", "poder_01": "D", "poder_11": "D",
            "imigracao_01": "C", "moral_08": "C", "moral_01": "C", "comercio_04": "C",
            "tecnologia_01": "C", "tecnologia_04": "D",
        },
        [
            "economia_10", "controle_13", "intervencao_09", "diplomacia_12", "moral_10",
            "imigracao_07", "poder_15", "comercio_06", "religiao_01", "estrutura_02",
        ],
        [
            "representacao_16", "economia_08", "comercio_08", "moral_14", "tecnologia_14",
            "imigracao_02", "controle_08", "religiao_12", "intervencao_16", "estrutura_08",
            "poder_12", "diplomacia_18", "moral_20", "comercio_12", "representacao_12",
        ],
        auto_n=56,
    )
    build_party(
        "centre-national-independants-paysans-4e-republique",
        "party/union-democratique-francaise-1995.json",
        "CNIP IVe République 1954, indépendants modérés",
        {
            "economia_06": "D", "economia_04": "D", "economia_01": "D", "economia_10": "D",
            "controle_06": "D", "controle_04": "D", "controle_01": "D",
            "representacao_07": "C", "representacao_03": "C", "religiao_10": "D", "religiao_01": "D",
            "estrutura_06": "D", "estrutura_02": "D",
            "intervencao_01": "C", "intervencao_05": "C", "intervencao_18": "C",
            "diplomacia_01": "C", "diplomacia_08": "D",
            "poder_01": "C", "poder_11": "D", "imigracao_01": "DT", "imigracao_05": "D",
            "moral_08": "DT", "moral_06": "D", "moral_01": "D",
            "comercio_01": "C", "comercio_04": "C", "comercio_06": "C",
            "tecnologia_01": "D", "tecnologia_04": "D",
        },
        [
            "economia_15", "moral_12", "poder_15", "diplomacia_09", "estrutura_14",
            "imigracao_07", "controle_13", "representacao_09", "comercio_02", "tecnologia_08",
        ],
        [
            "moral_18", "religiao_04", "intervencao_02", "poder_07", "estrutura_17",
            "diplomacia_12", "economia_02", "comercio_18", "representacao_20", "moral_10",
            "tecnologia_16", "imigracao_04", "controle_18", "religiao_12", "intervencao_16",
        ],
        auto_n=52,
    )

    print("built IVe République personality + party audits in subagent-out")


if __name__ == "__main__":
    main()
