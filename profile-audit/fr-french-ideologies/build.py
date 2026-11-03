#!/usr/bin/env python3
"""Build French ideology audits from calibrated sources + merge into catalog."""
from __future__ import annotations

import json
import shutil
import subprocess
import sys
from copy import deepcopy
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
AUDIT = ROOT / "profile-audit"
sys.path.insert(0, str(AUDIT))
from profile_vector import compute_vector, AXIS_ORDER  # noqa: E402

IDEologies_PT = ROOT / "backend/src/main/resources/data/ideologies.json"
IDEologies_FR = ROOT / "backend/src/main/resources/data/i18n/fr/ideologies.json"
PROFILES = ROOT / "backend/src/main/resources/data/ideology-profiles.json"
STATE = AUDIT / "STATE.json"

FR_CATEGORIES = {
    "Esquerda Radical": "Gauche radicale",
    "Esquerda": "Gauche",
    "Centro": "Centre",
    "Direita": "Droite",
    "Extrema Direita": "Extrême droite",
    "Terceira Posição": "Troisième position",
    "Libertário": "Libertaire",
    "Anarquismo": "Anarchisme",
}


def load_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def save_json(path: Path, data) -> None:
    with path.open("w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")


def load_answers(catalog: str, pid: str) -> dict:
    return load_json(AUDIT / "answers" / catalog / f"{pid}.json")


def merge_axis(base: dict, overlay: dict, axes: list[str]) -> dict:
    out = deepcopy(base)
    for ax in axes:
        if ax in overlay:
            out[ax] = deepcopy(overlay[ax])
    return out


def tweak_gaullisme(data: dict) -> None:
    """Differentiate doctrine from generic nacionalismo; cut excess neutrals on economia/comercio."""
    data["tecnologia"]["personaBrief"] = (
        "O gaullismo aposta na modernização industrial, no nuclear e na grande técnica "
        "de Estado para a independência nacional, sem romantismo rural."
    )
    for ax in ("tecnologia", "economia", "comercio", "intervencao", "representacao", "imigracao"):
        ans = data[ax]["answers"]
        for k in list(ans):
            if ans[k] != "N":
                continue
            if ax == "tecnologia":
                ans[k] = "C"
            elif ax == "economia":
                ans[k] = "C"  # economia mista / estatais estratégicas
            elif ax == "comercio":
                ans[k] = "D"  # UE com autonomia, não livre-comércio puro
            elif ax == "intervencao":
                ans[k] = "C"  # soberania e distância da tutela americana
            elif ax == "representacao":
                ans[k] = "C"
            elif ax == "imigracao":
                ans[k] = "C"

    rep = data["representacao"]["answers"]
    for k in rep:
        if rep[k] in ("D", "DT", "N", "C"):
            rep[k] = "CT"
    rep["representacao_08"] = "D"
    rep["representacao_06"] = "C"

    rel = data["religiao"]["answers"]
    for k in rel:
        if rel[k] in ("D", "N", "C"):
            rel[k] = "CT"
    rel["religiao_06"] = "C"
    data["representacao"]["personaBrief"] = (
        "Legitima o presidencialismo forte e os plebiscitos, mas dentro da soberania popular "
        "e das instituições da Quinta República, não de um nacionalismo autoritário genérico."
    )

    imm = data["imigracao"]["answers"]
    for k in imm:
        if imm[k] == "CT":
            imm[k] = "C"
    data["imigracao"]["personaBrief"] = (
        "Defende a integração republicana dos migrantes à nação francesa, sem multiculturalismo "
        "de direitos grupais, mas também sem xenofobia de exclusão total."
    )

    intv = data["intervencao"]["answers"]
    for k in intv:
        if intv[k] in ("D", "DT", "CT"):
            intv[k] = "C"
    intv["intervencao_05"] = "CT"
    intv["intervencao_09"] = "CT"
    data["intervencao"]["personaBrief"] = (
        "Prioriza a independência da França (nuclear, OTAN, Terce Mundo) e recusa alinhamentos "
        "automáticos, sem isolacionismo total."
    )

    eco = data["economia"]["answers"]
    for k in ("economia_13", "economia_14", "economia_19", "economia_12", "economia_15", "economia_20", "economia_02"):
        if k in eco:
            eco[k] = "C"
    eco["economia_07"] = "CT"
    eco["economia_09"] = "CT"


def tweak_radicalisme(data: dict) -> None:
    data["religiao"]["personaBrief"] = (
        "O radicalismo republicano fez da laicidade de combate e da lei de 1905 a marca "
        "identitária, hostil ao clero e à influência religiosa na escola e no Estado."
    )
    r = data["religiao"]["answers"]
    for k in list(r):
        if r[k] in ("D", "N", "C"):
            r[k] = "CT"
    r["religiao_06"] = "C"
    data["representacao"]["personaBrief"] = (
        "Defende o parlamentarismo, o sufrágio e a alternância de gabinetes contra monarquia "
        "e plebiscitos bonapartistas, confiando na Assembleia como centro do regime."
    )


def tweak_solidarisme(data: dict) -> None:
    data["economia"]["personaBrief"] = (
        "O solidarismo de Léon Bourgeois combina propriedade privada com deveres sociais, "
        "impostos progressivos e seguros mútuos obrigatórios financiados pela solidaridade nacional."
    )
    data["controle"]["personaBrief"] = (
        "Aceita regulação e previdência estatal para corrigir desigualdades, sem socializar "
        "a produção nem abrir mão do mercado e da pequena propriedade."
    )
    e = data["economia"]["answers"]
    for k in ("economia_07", "economia_13", "economia_03", "economia_19"):
        if k in e and e[k] in ("D", "DT", "N"):
            e[k] = "C"
    c = data["controle"]["answers"]
    for k in ("controle_05", "controle_19", "controle_01", "controle_11"):
        if k in c and c[k] in ("D", "DT"):
            c[k] = "C"


def tweak_dirigisme(data: dict) -> None:
    data["economia"]["personaBrief"] = (
        "Dirigismo republicano: setores estratégicos, planificação indicativa e grandes "
        "estatais (EDF, Renault, Areva) orientam a economia sem abolir o capital privado."
    )
    data["controle"]["personaBrief"] = (
        "Estado planejador com comissões, planos quinquenais e controle de cambio e crédito, "
        "longe do laissez-faire mas também do coletivismo integral."
    )


SPECS = [
    {
        "id": "gaullisme",
        "name": "Gaullisme",
        "category": "Direita",
        "description": "Corrente francesa fundada por Charles de Gaulle: soberania nacional, Estado forte e presidencialismo, economia mista com planejamento, laicidade republicana, independência estratégica (nuclear, OTAN) e Europa de nações cooperantes.",
        "countryId": "franca-de-gaulle",
        "personalityId": "charles-de-gaulle",
        "religions": [],
        "fr_name": "Gaullisme",
        "fr_description": "Courant français fondé par Charles de Gaulle : souveraineté nationale, État fort et présidentialisme, économie mixte avec planification, laïcité républicaine, indépendance stratégique (nucléaire, OTAN) et Europe des nations coopérantes.",
        "build": lambda: _with_archetype(
            deepcopy(load_answers("personality", "charles-de-gaulle")),
            {"sociedade": "E", "poder": "B", "economia": "C", "mundo": "A", "tecnologia": "D"},
            tweak_gaullisme,
        ),
    },
    {
        "id": "radicalisme-republicain",
        "name": "Radicalismo Republicano",
        "category": "Centro",
        "description": "Tradição do Parti radical de la IIIe République: laicidade combativa, escola pública laica, pequena propriedade, imposto progressivo, parlamentarismo e assimilação republicana, entre liberalismo anticlerical e reforma social moderada.",
        "countryId": "terceira-republica-francesa",
        "personalityId": "voltaire",
        "religions": [],
        "fr_name": "Radicalisme républicain",
        "fr_description": "Tradition du Parti radical sous la IIIe République : laïcité combatrice, école publique laïque, petite propriété, impôt progressif, parlementarisme et assimilation républicaine, entre libéralisme anticlérical et réforme sociale modérée.",
        "build": lambda: _with_archetype(
            merge_axis(
                load_answers("personality", "voltaire"),
                load_answers("country", "terceira-republica-francesa"),
                ["representacao", "imigracao"],
            ),
            {"sociedade": "D", "poder": "C", "economia": "C", "mundo": "B", "tecnologia": "D"},
            tweak_radicalisme,
        ),
    },
    {
        "id": "nationalisme-integral",
        "name": "Nacionalismo Integral",
        "category": "Extrema Direita",
        "description": "Doutrina da Action Française de Charles Maurras: nação orgânica e hierárquica, monarquia hereditária antiparlamentar, regionalismo contra o jacobinismo, protecionismo e ordem católica como civilização, com antissemitismo e xenofobia explícitos.",
        "countryId": "terceira-republica-francesa",
        "personalityId": "joseph-de-maistre",
        "religions": ["catholic"],
        "fr_name": "Nationalisme intégral",
        "fr_description": "Doctrine de l'Action française de Charles Maurras : nation organique et hiérarchique, monarchie héréditaire antiparlementaire, régionalisme contre le jacobinisme, protectionnisme et ordre catholique comme civilisation, avec antisémitisme et xénophobie explicites.",
        "build": lambda: merge_axis(
            load_answers("party", "action-francaise"),
            load_answers("personality", "joseph-de-maistre"),
            ["moral", "religiao", "representacao"],
        ),
    },
    {
        "id": "solidarisme",
        "name": "Solidarismo",
        "category": "Centro",
        "description": "Corrente de Léon Bourgeois na IIIe République: dever de solidaridade entre cidadãos, seguros sociais mútuos, impostos progressivos e Estado regulador que corrige desigualdades sem abolir a propriedade privada nem o parlamentarismo.",
        "countryId": "terceira-republica-francesa",
        "personalityId": "jacques-chirac",
        "religions": [],
        "fr_name": "Solidarisme",
        "fr_description": "Courant de Léon Bourgeois sous la IIIe République : devoir de solidarité entre citoyens, assurances sociales mutuelles, impôts progressifs et État régulateur corrigeant les inégalités sans abolir la propriété privée ni le parlementarisme.",
        "build": lambda: _with_archetype(
            merge_axis(
                load_answers("personality", "jacques-chirac"),
                load_answers("country", "terceira-republica-francesa"),
                ["representacao", "economia", "controle"],
            ),
            {"sociedade": "C", "poder": "C", "economia": "B", "mundo": "B", "tecnologia": "D"},
            tweak_solidarisme,
        ),
    },
    {
        "id": "dirigisme-republicain",
        "name": "Dirigisme Republicano",
        "category": "Centro",
        "description": "Modelo francês de planejamento indicativo e tutela estatal: comissões, planos, nacionalizações seletivas e campeões industriais públicos para garantir soberania produtiva, do pós-guerra gaullista ao keynesianismo de François Mitterrand.",
        "countryId": "franca-de-gaulle",
        "personalityId": "francois-mitterrand",
        "religions": [],
        "fr_name": "Dirigisme républicain",
        "fr_description": "Modèle français de planification indicative et tutelle étatique : commissions, plans, nationalisations sélectives et champions industriels publics pour garantir la souveraineté productive, de l'après-guerre gaulliste au keynésianisme de François Mitterrand.",
        "build": lambda: _with_archetype(
            deepcopy(load_answers("personality", "francois-mitterrand")),
            {"sociedade": "E", "poder": "B", "economia": "B", "mundo": "A", "tecnologia": "D"},
            tweak_dirigisme,
        ),
    },
]


def _with_archetype(data: dict, archetype: dict, tweak=None) -> dict:
    if tweak:
        tweak(data)
    data["archetype"] = archetype
    return data


PHRASES = {
    "gaullisme": {
        "pt": "Quero uma França soberana e laica, com presidente forte e planificação, indústria protegida e uma Europa de nações livres, não de tutela.",
        "fr": "Je veux une France souveraine et laïque, avec un président fort et une planification, une industrie protégée et une Europe des nations libres, non de tutelle.",
    },
    "radicalisme-republicain": {
        "pt": "Quero a República laica de escola pública, pequena propriedade e parlamento, com impostos progressivos e cidadãos assimilados à nação comum.",
        "fr": "Je veux la République laïque d'école publique, de petite propriété et de parlement, avec impôts progressifs et citoyens assimilés à la nation commune.",
    },
    "nationalisme-integral": {
        "pt": "Quero a nação francesa hierárquica e católica sob monarquia hereditária, províncias vivas e economia protegida do capital apátrida e do parlamento.",
        "fr": "Je veux la nation française hiérarchique et catholique sous monarchie héréditaire, provinces vivantes et économie protégée du capital apatride et du parlement.",
    },
    "solidarisme": {
        "pt": "Quero cidadãos ligados por deveres mútuos, seguros sociais e impostos progressivos, com parlamento e propriedade privada corrigida pela solidaridade nacional.",
        "fr": "Je veux des citoyens liés par des devoirs mutuels, des assurances sociales et des impôts progressifs, avec parlement et propriété privée corrigée par la solidarité nationale.",
    },
    "dirigisme-republicain": {
        "pt": "Quero um Estado republicano planificador, com setores estratégicos nacionais, grandes empresas públicas e mercado privado subordinado à soberania industrial.",
        "fr": "Je veux un État républicain planificateur, avec des secteurs stratégiques nationaux, de grands groupes publics et un marché privé subordonné à la souveraineté industrielle.",
    },
}


def append_metadata(spec: dict, phrase_pt: str) -> None:
    pt_list = load_json(IDEologies_PT)
    if any(x["id"] == spec["id"] for x in pt_list):
        return
    pt_list.append(
        {
            "id": spec["id"],
            "name": spec["name"],
            "category": spec["category"],
            "description": spec["description"],
            "phrase": phrase_pt,
            "countryId": spec["countryId"],
            "personalityId": spec["personalityId"],
            "religions": spec["religions"],
        }
    )
    save_json(IDEologies_PT, pt_list)

    fr_list = load_json(IDEologies_FR)
    if not any(x["id"] == spec["id"] for x in fr_list):
        fr_list.append(
            {
                "id": spec["id"],
                "name": spec["fr_name"],
                "category": FR_CATEGORIES[spec["category"]],
                "description": spec["fr_description"],
                "phrase": PHRASES[spec["id"]]["fr"],
            }
        )
        save_json(IDEologies_FR, fr_list)


def merge_profile(spec_id: str, vector: dict) -> None:
    profiles = load_json(PROFILES)
    by_id = {p["ideologyId"]: p for p in profiles}
    entry = {"ideologyId": spec_id, "vector": {ax: vector[ax] for ax in AXIS_ORDER}}
    if spec_id in by_id:
        by_id[spec_id]["vector"] = entry["vector"]
    else:
        profiles.append(entry)
    save_json(PROFILES, profiles)


def update_state(spec_id: str) -> None:
    state = load_json(STATE)
    ide = state["ideology"]
    if spec_id not in ide["done"]:
        ide["done"].append(spec_id)
        ide["totalProfiles"] = ide.get("totalProfiles", 0) + 1
    ide["pending"] = [x for x in ide.get("pending", []) if x != spec_id]
    state["lastUpdated"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    save_json(STATE, state)


def main() -> int:
    for spec in SPECS:
        sid = spec["id"]
        out_dir = AUDIT / "subagent-out" / "ideology"
        ans_dir = AUDIT / "answers" / "ideology"
        out_dir.mkdir(parents=True, exist_ok=True)
        ans_dir.mkdir(parents=True, exist_ok=True)

        data = spec["build"]()
        out_path = out_dir / f"{sid}.json"
        save_json(out_path, data)

        print(f"=== validate {sid} ===")
        r = subprocess.run(
            [sys.executable, str(AUDIT / "validate.py"), "ideology", sid, str(out_path)],
            cwd=ROOT,
        )
        if r.returncode != 0:
            print(f"VALIDATION FAILED for {sid}", file=sys.stderr)
            return 1

        vector = compute_vector(data)
        print(f"vector {sid}:", {k: round(vector[k], 1) for k in AXIS_ORDER})

        append_metadata(spec, PHRASES[sid]["pt"])
        merge_profile(sid, vector)
        shutil.copy2(out_path, ans_dir / f"{sid}.json")
        update_state(sid)

        compat = subprocess.run(
            [sys.executable, str(AUDIT / "compatibility.py"), "ideology", sid],
            cwd=ROOT,
            capture_output=True,
            text=True,
        )
        print(compat.stdout)
        if compat.returncode != 0:
            print(compat.stderr, file=sys.stderr)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
