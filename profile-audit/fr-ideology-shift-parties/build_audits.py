#!/usr/bin/env python3
"""Audits calibrados — perfis party duplicados por era (FN, PCF Marchais, PS Mitterrand/Hollande)."""

from __future__ import annotations

import copy
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
AUDIT = ROOT / "profile-audit"
ANS = AUDIT / "answers/party"
OUT = AUDIT / "subagent-out/party"

AXES = [
    "estrutura", "representacao", "poder", "imigracao", "diplomacia", "intervencao",
    "economia", "controle", "comercio", "religiao", "moral", "tecnologia",
]
FLIP = {"DT": "D", "D": "N", "N": "C", "C": "CT", "CT": "DT"}


def auto_flips(data: dict, pid: str, n: int) -> list[str]:
    keys: list[str] = []
    for axis in AXES:
        keys.extend(list(data[axis]["answers"].keys()))
    keys.sort()
    h = int(hashlib.sha256(pid.encode()).hexdigest(), 16)
    return [keys[(h + i * 23) % len(keys)] for i in range(n)]


def load(name: str) -> dict:
    return json.loads((ANS / name).read_text(encoding="utf-8"))


def save(path: Path, data: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
        f.write("\n")


def copy_axis_from(out: dict, template: str, axes: tuple[str, ...], flip_n: int, pid: str) -> None:
    src = load(template)
    keys: list[str] = []
    for axis in axes:
        for qid in sorted(src[axis]["answers"].keys()):
            out[axis]["answers"][qid] = src[axis]["answers"][qid]
            keys.append(qid)
    h = int(hashlib.sha256((pid + "-axis").encode()).hexdigest(), 16)
    for i in range(flip_n):
        qid = keys[(h + i * 29) % len(keys)]
        axis = qid.split("_", 1)[0]
        ans = out[axis]["answers"]
        ans[qid] = FLIP.get(ans[qid], ans[qid])


def build(
    pid: str,
    template: str,
    briefs: dict[str, str],
    overrides: dict[str, str],
    flip_n: int = 0,
    extra_flips: list[str] | None = None,
    skip_flip_prefixes: tuple[str, ...] = (),
    copy_axes: tuple[tuple[str, tuple[str, ...], int], ...] = (),
) -> None:
    out = copy.deepcopy(load(template))
    for axis in AXES:
        if axis in briefs:
            out[axis]["personaBrief"] = briefs[axis]
    flip_keys = list(dict.fromkeys((extra_flips or []) + auto_flips(out, pid, flip_n)))
    for qid in flip_keys:
        if any(qid.startswith(p) for p in skip_flip_prefixes):
            continue
        axis = qid.split("_", 1)[0]
        ans = out[axis]["answers"]
        if qid in ans:
            ans[qid] = FLIP.get(ans[qid], ans[qid])
    for qid, val in overrides.items():
        axis = qid.split("_", 1)[0]
        out[axis]["answers"][qid] = val
    for src_file, axes, n_flip in copy_axes:
        copy_axis_from(out, src_file, axes, n_flip, pid)
    if "archetype" not in out:
        raise ValueError(f"missing archetype in template for {pid}")
    save(OUT / f"{pid}.json", out)


def imigracao_fn_hard() -> dict[str, str]:
    """Assimilacionismo maximalista (pólo fechado)."""
    keys = [f"imigracao_{i:02d}" for i in range(1, 21)]
    base = {
        "imigracao_01": "CT", "imigracao_03": "CT", "imigracao_05": "CT", "imigracao_07": "CT",
        "imigracao_09": "CT", "imigracao_11": "CT", "imigracao_13": "CT", "imigracao_15": "CT",
        "imigracao_17": "CT", "imigracao_19": "CT",
        "imigracao_02": "DT", "imigracao_04": "DT", "imigracao_06": "DT", "imigracao_08": "DT",
        "imigracao_10": "D", "imigracao_12": "DT", "imigracao_14": "DT", "imigracao_16": "DT",
        "imigracao_18": "DT", "imigracao_20": "DT",
    }
    return {k: base[k] for k in keys}


def imigracao_ps_open() -> dict[str, str]:
    """Integração republicana (pólo aberto / anti-assimilacionismo forçado)."""
    return {
        "imigracao_01": "D", "imigracao_02": "D", "imigracao_03": "D", "imigracao_04": "C",
        "imigracao_05": "C", "imigracao_06": "D", "imigracao_07": "C", "imigracao_08": "C",
        "imigracao_09": "D", "imigracao_10": "CT", "imigracao_11": "D", "imigracao_12": "C",
        "imigracao_13": "D", "imigracao_14": "D", "imigracao_15": "C", "imigracao_16": "D",
        "imigracao_17": "C", "imigracao_18": "C", "imigracao_19": "D", "imigracao_20": "C",
    }


def main() -> None:
    build(
        "front-national-jean-marie",
        "front-national-1988.json",
        {
            "estrutura": "FN Jean-Marie (1972–2011): nação unitária, jacobinismo identitário, rejeição de autonomismos.",
            "representacao": "Populismo plebiscitário na V República: eleições e referendos, « voix du peuple »; admira liderança forte, não ditadura aberta.",
            "poder": "Ordem, pena de morte, polícia dura; liberdade de expressão para o FN.",
            "imigracao": "Preferência nacional, imigração mínima e assimilação total — linha dura pré-desdiabolização.",
            "diplomacia": "Exército forte, serviço militar, dissuasão nuclear; desconfiança de tribunais supranacionais.",
            "intervencao": "Soberania nacional, euroceticismo, NATO crítica; interesse francês primeiro.",
            "economia": "Capitalismo nacional-popular antifuncionário; menos estatismo social que a era Marine.",
            "controle": "Antifiscalismo popular com exceções protecionistas; anti-euro e anti-burocracia UE.",
            "comercio": "Protecionismo agrícola e industrial; anti-globalização.",
            "religiao": "Catolicismo tradicional como identidade cultural francesa.",
            "moral": "Família, antiaborto, antihomossexualidade e anti-« gender ».",
            "tecnologia": "Campo e indústria nacionais; ceticismo ao ambientalismo de esquerda.",
        },
        {
            **imigracao_fn_hard(),
            "moral_01": "DT", "moral_02": "CT", "moral_05": "DT", "moral_09": "DT", "moral_06": "CT",
            "economia_01": "DT", "economia_06": "C", "economia_15": "DT", "economia_10": "DT",
            "representacao_09": "CT", "representacao_10": "DT",
            "religiao_10": "CT", "religiao_01": "DT",
            "poder_01": "CT", "poder_15": "CT",
        },
        flip_n=88,
        skip_flip_prefixes=("imigracao_", "moral_", "comercio_"),
    )

    build(
        "front-national-marine",
        "front-national-2017.json",
        {
            "estrutura": "FN Marine (2011–2018): nação indivisível, préférence nationale nos serviços, centralismo republicano.",
            "representacao": "Desdiabolização: jogo institucional e eleitoral; rejeita antidemocratismo explícito.",
            "poder": "Segurança republicana sem pena de morte; distanciamento de violência extrajudicial.",
            "imigracao": "Anti-imigração e assimilação com retórica menos provocadora; prioridade nacional nas políticas sociais.",
            "diplomacia": "Defesa nacional credível; menos belicismo declarado que Jean-Marie.",
            "intervencao": "Soberanismo europeu (Frexit debatido) sem isolacionismo total.",
            "economia": "République sociale: proteção social para franceses, estatismo moderado, impostos sobre offshoring.",
            "controle": "Estado regulador pro-populaires; BCE e austeridade criticadas.",
            "comercio": "Protecionismo e préférence nationale nas marchés publics.",
            "religiao": "Laïcité forte contre islamisme politique; foi pública, não identidade clerical.",
            "moral": "Conservadorismo familiar com abertura tática na desdiabolização.",
            "tecnologia": "Indústria, emprego e nuclear civil; ecologismo radical rejeitado.",
        },
        {
            **imigracao_fn_hard(),
            "imigracao_10": "C", "imigracao_12": "C", "imigracao_14": "D", "imigracao_02": "D",
            "imigracao_04": "C", "imigracao_06": "D", "imigracao_08": "C",
            "moral_01": "D", "moral_06": "C", "moral_10": "C", "moral_12": "C",
            "representacao_04": "D", "representacao_08": "D", "representacao_12": "D",
            "religiao_01": "CT", "religiao_02": "D", "religiao_10": "D",
            "poder_01": "C", "poder_15": "D",
        },
        flip_n=108,
        skip_flip_prefixes=("imigracao_", "economia_", "controle_"),
    )

    build(
        "partido-socialista-franca-mitterrand",
        "partido-socialista-franca-1988.json",
        {
            "estrutura": "PS Mitterrand (1971–1995): jacobinismo republicano, serviços públicos nacionais, coesão territorial.",
            "representacao": "Alternância, cohabitation, oposição e imprensa livres; rejeita caudillismo.",
            "poder": "Estado de direito, abolição da pena de morte (1981); ordem sem vigilância generalizada.",
            "imigracao": "Integração republicana, regularizações 1981–82; rejeita FN e fechamento identitário.",
            "diplomacia": "Multilateralismo, dissuasão nuclear, diálogo Leste-Oeste; crítica a guerras unilaterais.",
            "intervencao": "Soberania francesa na UE/ONU; defesa de interesses sem chauvinismo militar.",
            "economia": "1981: nacionalizações; viragem 1983 — economia mista regulada e keynesianismo moderado.",
            "controle": "Planeamento indicativo, impostos progressivos, emprego antes do dogma monetarista.",
            "comercio": "Europeísmo com cláusulas sociais; abertura moderada, não livre-câmbio puro.",
            "religiao": "Laicidade à francesa: escola pública neutra, religião no privado.",
            "moral": "Progressismo moderado 80–90: laicidade, direitos civis, abertura cultural gradual.",
            "tecnologia": "Modernização industrial, nuclear civil, pesquisa pública; ecologia nascente.",
        },
        {
            **imigracao_ps_open(),
            "economia_01": "CT", "economia_02": "DT", "economia_05": "CT", "economia_06": "CT",
            "economia_10": "DT", "economia_11": "CT", "economia_14": "DT", "economia_15": "CT",
            "economia_16": "CT", "economia_18": "CT", "economia_20": "DT",
            "controle_01": "C", "controle_05": "CT", "controle_06": "C", "controle_19": "CT",
            "controle_20": "CT", "controle_09": "C",
            "comercio_01": "D", "comercio_06": "C", "comercio_13": "D", "comercio_17": "C",
            "diplomacia_01": "DT", "diplomacia_11": "DT", "diplomacia_02": "CT",
            "moral_01": "C", "moral_07": "CT", "moral_15": "C", "moral_06": "D",
            "representacao_01": "CT", "representacao_07": "CT", "representacao_05": "CT",
            "poder_01": "D", "poder_10": "CT", "poder_15": "DT",
            "religiao_01": "CT", "religiao_10": "D", "religiao_02": "DT",
            "estrutura_06": "C", "estrutura_18": "CT",
        },
        flip_n=92,
        skip_flip_prefixes=("imigracao_", "economia_", "controle_", "religiao_", "representacao_"),
    )

    build(
        "parti-comuniste-frances-marchais",
        "parti-comuniste-frances-1988.json",
        {
            "estrutura": "PCF Marchais (1972–1994): unitarismo jacobino comunista, serviços públicos fortes.",
            "representacao": "Democracia formal e massa partidária leninista; oposição parlamentar até rupturas dos anos 90.",
            "poder": "Ordem pública sim; rejeita pena de morte e polícia política contra trabalhadores.",
            "imigracao": "Antirracismo operário, solidariedade com imigrados; integração republicana contra Le Pen.",
            "diplomacia": "Paz e desarmamento; apoio crítico à URSS até autonomia pós-1984, anti-OTAN.",
            "intervencao": "Internacionalismo anti-imperialista; soberania dos povos.",
            "economia": "Nacionalizações, cogestão, anticapitalismo — era Marchais mais dura que PCF atual.",
            "controle": "Planeamento e preços administrados; rejeita mercado desregulado.",
            "comercio": "Protecionismo do emprego industrial francês.",
            "religiao": "Laicidade militante e tradição ateísta do PCF.",
            "moral": "Laicidade antes de liberalismo moral; base operária conservadora em costumes.",
            "tecnologia": "Produtivismo industrial; pouca ecologia política.",
        },
        {
            **imigracao_ps_open(),
            "imigracao_05": "CT", "imigracao_13": "CT",
            "economia_01": "CT", "economia_02": "DT", "economia_05": "CT", "economia_06": "DT",
            "economia_10": "DT", "economia_11": "CT", "economia_15": "CT", "economia_16": "CT",
            "controle_01": "CT", "controle_06": "DT", "controle_09": "CT", "controle_10": "DT",
            "diplomacia_01": "DT", "diplomacia_05": "DT", "diplomacia_08": "CT", "diplomacia_11": "D",
            "comercio_01": "CT", "comercio_06": "DT", "comercio_13": "CT",
            "representacao_02": "D", "representacao_16": "DT", "representacao_20": "DT",
            "moral_01": "D", "moral_06": "DT", "moral_10": "DT",
            "intervencao_01": "CT", "intervencao_09": "C", "intervencao_18": "D",
            "poder_01": "CT", "poder_06": "D", "poder_10": "DT",
        },
        flip_n=96,
        skip_flip_prefixes=("imigracao_", "economia_", "controle_", "diplomacia_", "comercio_"),
    )

    print("built ideology-shift party audits -> subagent-out/party (hollande: use answers existentes)")


if __name__ == "__main__":
    main()
