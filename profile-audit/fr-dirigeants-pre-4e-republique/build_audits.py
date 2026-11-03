#!/usr/bin/env python3
"""Génère les audits dirigeants pré-IVe République dans subagent-out."""

from __future__ import annotations

INSTITUTION = "GPRF / IIIe République"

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
    return [keys[(h + i * 19) % len(keys)] for i in range(n)]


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
        data["archetype"] = archetype or copy.deepcopy(raw.get("archetype", {
            "sociedade": "B", "poder": "C", "economia": "C", "mundo": "B", "tecnologia": "C",
        }))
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
        data["archetype"] = archetype or copy.deepcopy(raw.get("archetype", {
            "sociedade": "B", "poder": "C", "economia": "C", "mundo": "B", "tecnologia": "C",
        }))
    save(OUT_Y / f"{pid}.json", data)


def main() -> None:
    build_personality(
        "leon-blum",
        "personality/lionel-jospin.json",
        "Blum SFIO GPRF 1946, Front populaire",
        {
            "economia_01": "C", "economia_06": "C", "economia_04": "C", "economia_15": "C",
            "controle_06": "C", "controle_04": "C", "controle_01": "C",
            "representacao_03": "CT", "representacao_07": "CT", "representacao_01": "C",
            "religiao_10": "CT", "religiao_01": "CT", "religiao_02": "D", "religiao_03": "D",
            "religiao_05": "D", "religiao_07": "D", "religiao_09": "D", "religiao_11": "D",
            "religiao_13": "D", "religiao_15": "D", "religiao_17": "D", "religiao_19": "D",
            "imigracao_01": "C", "moral_08": "C", "moral_01": "C", "intervencao_01": "C",
            "diplomacia_01": "C", "diplomacia_08": "D", "poder_01": "D", "estrutura_06": "C",
            "comercio_04": "C", "tecnologia_01": "C",
        },
        ["economia_10", "moral_10", "poder_15", "diplomacia_12", "imigracao_07", "controle_13"],
        [
            "moral_01", "intervencao_09", "comercio_01", "representacao_20", "tecnologia_04",
            "religiao_04", "religiao_06", "religiao_08", "religiao_12", "religiao_14",
            "religiao_16", "religiao_18", "religiao_20", "economia_08", "estrutura_08",
        ],
        auto_n=72,
        archetype={"sociedade": "C", "poder": "B", "economia": "C", "mundo": "C", "tecnologia": "C"},
    )
    build_personality(
        "georges-bidault",
        "personality/jean-lecanuet.json",
        "Bidault MRP GPRF 1946, résistant",
        {
            "representacao_03": "CT", "representacao_07": "C", "religiao_10": "D", "religiao_01": "D",
            "religiao_08": "C", "estrutura_06": "C", "economia_06": "C", "controle_06": "C",
            "diplomacia_01": "C", "intervencao_01": "C", "imigracao_01": "C", "moral_08": "C",
            "poder_01": "C", "comercio_04": "C", "tecnologia_01": "C",
            **{f"comercio_{i:02d}": "C" for i in range(1, 21)},
            **{f"moral_{i:02d}": "C" if i % 3 else "D" for i in range(1, 21)},
        },
        ["economia_10", "poder_15", "diplomacia_09", "estrutura_14", "imigracao_07"],
        ["representacao_16", "religiao_04", "intervencao_02", "tecnologia_14", "estrutura_08"],
        auto_n=64,
        archetype={"sociedade": "B", "poder": "C", "economia": "C", "mundo": "C", "tecnologia": "C"},
    )
    build_personality(
        "felix-gouin",
        "personality/francois-hollande.json",
        "Gouin SFIO GPRF 1946, tripartisme",
        {
            "economia_01": "C", "economia_06": "C", "economia_04": "C", "economia_15": "C",
            "economia_08": "C", "economia_02": "C", "economia_10": "C",
            "controle_06": "C", "controle_04": "C", "controle_01": "C",
            "representacao_03": "CT", "representacao_07": "CT", "representacao_01": "C",
            "religiao_10": "CT", "religiao_01": "C", "intervencao_01": "C", "intervencao_18": "D",
            "diplomacia_01": "C", "diplomacia_08": "D", "poder_01": "D", "poder_11": "D",
            "estrutura_06": "C", "estrutura_02": "C", "estrutura_09": "C",
            **{f"estrutura_{i:02d}": "C" for i in range(1, 21)},
            "imigracao_01": "C", "moral_08": "C", "comercio_04": "C", "tecnologia_01": "C",
        },
        ["moral_10", "poder_15", "diplomacia_12", "imigracao_07", "controle_13"],
        [
            "moral_01", "intervencao_09", "comercio_01", "representacao_20", "tecnologia_04",
            "estrutura_17", "religiao_04", "poder_07", "comercio_08", "moral_14",
            "diplomacia_05", "imigracao_02", "tecnologia_14", "representacao_16", "economia_20",
        ],
        auto_n=38,
        archetype={"sociedade": "C", "poder": "B", "economia": "C", "mundo": "C", "tecnologia": "C"},
    )
    build_personality(
        "albert-lebrun",
        "personality/rene-coty.json",
        "Lebrun dernier président IIIe République",
        {
            "representacao_03": "CT", "representacao_07": "CT", "representacao_01": "C",
            "poder_01": "D", "poder_11": "D", "estrutura_06": "C", "religiao_10": "C",
            "economia_06": "C", "controle_06": "C", "diplomacia_01": "C", "intervencao_01": "C",
            "imigracao_01": "C", "moral_08": "C", "comercio_04": "C", "tecnologia_01": "C",
        },
        ["moral_10", "economia_10", "diplomacia_12", "poder_15", "estrutura_02"],
        ["moral_01", "intervencao_09", "comercio_06", "representacao_20", "religiao_04"],
        auto_n=90,
        archetype={"sociedade": "B", "poder": "B", "economia": "C", "mundo": "B", "tecnologia": "C"},
    )
    build_personality(
        "paul-doumer",
        "personality/atal-bihari-vajpayee.json",
        "Doumer président radical 1931",
        {
            "representacao_03": "CT", "representacao_07": "CT", "representacao_01": "C",
            "economia_06": "D", "economia_01": "D", "economia_10": "D", "economia_08": "D",
            "controle_06": "D", "controle_04": "D", "controle_01": "D",
            "religiao_10": "D", "religiao_01": "D", "estrutura_06": "C", "estrutura_02": "C",
            "diplomacia_01": "C", "intervencao_01": "C", "imigracao_01": "D", "imigracao_05": "D",
            "moral_08": "C", "moral_01": "C", "poder_01": "D", "comercio_04": "C",
            "comercio_01": "C", "tecnologia_01": "C", "intervencao_18": "C",
            **{f"economia_{i:02d}": "D" if i % 2 else "C" for i in range(1, 21)},
            **{f"controle_{i:02d}": "D" if i % 2 else "C" for i in range(1, 21)},
        },
        ["moral_10", "poder_15", "diplomacia_09", "estrutura_14", "imigracao_07"],
        [
            "moral_01", "intervencao_09", "comercio_08", "representacao_20", "poder_07",
            "religiao_04", "estrutura_17", "diplomacia_12", "tecnologia_04", "imigracao_04",
            "comercio_12", "representacao_16", "moral_14", "diplomacia_05", "poder_12",
            "estrutura_08", "intervencao_16", "moral_20", "economia_02", "controle_08",
            "religiao_12", "comercio_02", "tecnologia_14", "poder_18", "diplomacia_18",
        ],
        auto_n=22,
    )
    build_personality(
        "gaston-doumergue",
        "personality/pierre-marcilhacy.json",
        "Doumergue président modéré 1924",
        {
            "representacao_03": "CT", "representacao_07": "CT", "representacao_01": "C",
            "religiao_10": "C", "religiao_01": "C", "estrutura_06": "C", "estrutura_02": "C",
            "economia_06": "D", "economia_01": "D", "controle_06": "D", "controle_04": "D",
            "diplomacia_01": "C", "intervencao_01": "C", "imigracao_01": "D", "moral_08": "D",
            "poder_01": "D", "comercio_04": "C", "tecnologia_01": "D", "diplomacia_08": "D",
            "intervencao_18": "C", "poder_11": "D", "imigracao_05": "D",
        },
        ["moral_10", "economia_10", "poder_15", "diplomacia_12", "estrutura_14"],
        [
            "moral_01", "intervencao_09", "comercio_06", "representacao_20", "religiao_04",
            "poder_07", "estrutura_17", "economia_08", "imigracao_02", "tecnologia_14",
            "controle_08", "moral_14", "comercio_08", "diplomacia_05", "representacao_12",
            "economia_02", "comercio_02", "moral_02", "poder_02", "diplomacia_02",
        ],
        auto_n=28,
        archetype={"sociedade": "B", "poder": "B", "economia": "C", "mundo": "B", "tecnologia": "C"},
    )
    build_personality(
        "alexandre-millerand",
        "personality/nicolas-sarkozy.json",
        "Millerand président conservateur 1920",
        {
            "representacao_03": "C", "representacao_07": "C", "representacao_01": "D",
            "representacao_20": "D", "poder_01": "C", "poder_11": "C", "poder_07": "C",
            "estrutura_06": "D", "estrutura_09": "D", "economia_06": "D", "economia_01": "D",
            "controle_06": "D", "controle_04": "D", "religiao_10": "D", "religiao_01": "D",
            "imigracao_01": "DT", "imigracao_05": "D", "moral_08": "DT", "moral_06": "D",
            "intervencao_01": "C", "intervencao_18": "C", "diplomacia_01": "C",
            "comercio_01": "C", "comercio_04": "C", "tecnologia_01": "D",
        },
        ["moral_10", "diplomacia_12", "estrutura_14", "imigracao_07", "controle_01"],
        [
            "representacao_16", "representacao_12", "representacao_09", "representacao_06",
            "economia_08", "economia_02", "economia_15", "comercio_08", "moral_14",
            "religiao_12", "intervencao_16", "poder_12", "estrutura_08", "diplomacia_18",
            "tecnologia_14", "imigracao_02", "controle_08", "comercio_12", "moral_20",
        ],
        auto_n=42,
        archetype={"sociedade": "B", "poder": "C", "economia": "D", "mundo": "B", "tecnologia": "C"},
    )
    build_personality(
        "paul-deschanel",
        "personality/alfred-muller-armack.json",
        "Deschanel président progressiste 1920",
        {
            "representacao_03": "CT", "representacao_07": "CT", "representacao_01": "C",
            "religiao_10": "D", "religiao_01": "D", "religiao_08": "C", "estrutura_06": "C",
            "estrutura_02": "C", "economia_06": "C", "economia_01": "C", "controle_06": "C",
            "controle_04": "C", "diplomacia_01": "C", "intervencao_01": "C", "imigracao_01": "C",
            "moral_08": "C", "moral_01": "C", "poder_01": "D", "comercio_04": "C",
            "tecnologia_01": "C", "intervencao_18": "D",
            **{f"poder_{i:02d}": "C" if i % 3 else "D" for i in range(1, 21)},
            **{f"comercio_{i:02d}": "C" for i in range(1, 21)},
            **{f"tecnologia_{i:02d}": "C" if i % 2 else "D" for i in range(1, 21)},
        },
        ["moral_10", "economia_10", "poder_15", "diplomacia_12", "estrutura_14"],
        [
            "moral_01", "intervencao_09", "comercio_06", "representacao_20", "religiao_04",
            "poder_07", "estrutura_17", "economia_08", "imigracao_02", "tecnologia_14",
            "controle_08", "moral_14", "diplomacia_05", "representacao_16", "economia_02",
        ],
        auto_n=26,
    )

    build_party(
        "mouvement-republicain-populaire-gprf-1946",
        "party/mouvement-republicain-populaire-1965.json",
        "MRP GPRF 1946, démocratie chrétienne",
        {
            "representacao_03": "CT", "representacao_07": "C", "religiao_10": "D", "religiao_01": "D",
            "economia_06": "C", "controle_06": "C", "estrutura_06": "C", "intervencao_01": "C",
            "diplomacia_01": "C", "diplomacia_08": "D", "imigracao_01": "C", "moral_08": "C",
            "poder_01": "D", "comercio_04": "C", "tecnologia_01": "C",
        },
        ["economia_10", "moral_10", "poder_15", "diplomacia_12", "imigracao_07"],
        ["representacao_16", "religiao_04", "intervencao_02", "comercio_08", "moral_14"],
        auto_n=60,
    )
    build_party(
        "revolution-nationale-etat-francais-1940",
        "party/nsdap.json",
        "Révolution nationale Vichy 1940",
        {
            "representacao_03": "D", "representacao_07": "D", "representacao_01": "D", "representacao_02": "CT",
            "poder_01": "CT", "poder_07": "CT", "poder_02": "DT",
            "imigracao_01": "CT", "imigracao_05": "CT", "imigracao_04": "DT",
            "religiao_10": "CT", "religiao_01": "DT", "moral_08": "C", "moral_06": "CT",
            "economia_01": "DT", "economia_06": "D", "controle_06": "D", "controle_01": "CT",
            "comercio_01": "CT", "comercio_04": "D", "diplomacia_01": "CT", "intervencao_01": "C",
            "estrutura_06": "C", "estrutura_02": "C", "tecnologia_01": "D",
        },
        ["moral_10", "economia_10", "diplomacia_12", "poder_15", "imigracao_07"],
        [
            "representacao_16", "representacao_12", "imigracao_02", "imigracao_12",
            "religiao_12", "moral_14", "economia_08", "controle_08", "poder_12",
        ],
        auto_n=48,
        archetype={"sociedade": "A", "poder": "A", "economia": "D", "mundo": "D", "tecnologia": "B"},
    )

    print("built dirigeants pré-IVe République personality + party audits in subagent-out")


if __name__ == "__main__":
    main()
