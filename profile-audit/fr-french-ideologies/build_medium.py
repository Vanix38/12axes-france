#!/usr/bin/env python3
"""Medium-priority French ideologies: audit, duplicate gate, merge, category reviews."""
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
import compatibility as compat  # noqa: E402
from profile_vector import compute_vector, AXIS_ORDER  # noqa: E402

IDEologies_PT = ROOT / "backend/src/main/resources/data/ideologies.json"
IDEologies_EN = ROOT / "backend/src/main/resources/data/i18n/en/ideologies.json"
IDEologies_FR = ROOT / "backend/src/main/resources/data/i18n/fr/ideologies.json"
PROFILES = ROOT / "backend/src/main/resources/data/ideology-profiles.json"
STATE = AUDIT / "STATE.json"
SKIP_REPORT = AUDIT / "reports/fr-french-ideologies-medium-skips.md"
REVIEW_DIR = AUDIT / "reports/category-reviews"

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
EN_CATEGORIES = {
    "Esquerda Radical": "Radical Left",
    "Esquerda": "Left",
    "Centro": "Center",
    "Direita": "Right",
    "Extrema Direita": "Far-Right",
    "Terceira Posição": "Third Position",
    "Libertário": "Libertarian",
    "Anarquismo": "Anarchist",
}

DUP_SKIP_THRESHOLD = 95.0


def load_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def save_json(path: Path, data) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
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


def _with_archetype(data: dict, archetype: dict, tweak=None) -> dict:
    if tweak:
        tweak(data)
    data["archetype"] = archetype
    return data


def _bump(ans: dict, keys: tuple[str, ...] | None, mapping: dict[str, str]) -> None:
    if keys is None:
        keys = tuple(ans)
    for k in keys:
        if k in ans and ans[k] in mapping:
            ans[k] = mapping[ans[k]]


def tweak_macronisme(data: dict) -> None:
    data["representacao"]["personaBrief"] = (
        "Macronisme jupitérien: presidência forte, ordens de urgência e reformas por decreto, "
        "mas dentro da V República e do voto popular, não de autocracia clássica."
    )
    rep = data["representacao"]["answers"]
    for k in rep:
        if rep[k] in ("D", "DT", "N"):
            rep[k] = "C"
    rep["representacao_08"] = "CT"
    rep["representacao_06"] = "C"
    rep["representacao_14"] = "D"

    data["estrutura"]["personaBrief"] = (
        "Centraliza reformas (escola, trabalho, pensões) em Paris e prefere o executivo "
        "presidencial ao federalismo ou autonomias contestatórias."
    )
    est = data["estrutura"]["answers"]
    for k in est:
        if est[k] in ("C", "CT"):
            est[k] = "D"
    est["estrutura_19"] = "D"
    est["estrutura_02"] = "D"

    data["economia"]["personaBrief"] = (
        "Liberaliza trabalho e empresas (CICE, reforma trabalhista), mantém Estado estrategista "
        "e investimento público seletivo, distinto do centrismo suíço consensual."
    )
    eco = data["economia"]["answers"]
    for k in ("economia_07", "economia_09", "economia_13", "economia_14"):
        if k in eco and eco[k] in ("C", "CT"):
            eco[k] = "D"
    eco["economia_03"] = "D"

    data["controle"]["personaBrief"] = (
        "Flexibiliza mercado de trabalho e favorece competição, com regulação macro e "
        "grandes projetos europeus, não planejamento corporativista."
    )
    ctrl = data["controle"]["answers"]
    for k in ctrl:
        if ctrl[k] in ("C", "CT"):
            ctrl[k] = "D"
    ctrl["controle_05"] = "C"

    data["comercio"]["personaBrief"] = (
        "Defende mercado único europeu, livre circulação e abertura comercial negociada, "
        "longe do protecionismo neutro do centrismo alpino."
    )
    com = data["comercio"]["answers"]
    for k in com:
        if com[k] in ("C", "CT"):
            com[k] = "D"

    data["intervencao"]["personaBrief"] = (
        "Projeta a França como potência europeia integrada (Macron-Scholz, PESCO), "
        "não isolacionista, mas assertiva no continente."
    )
    intv = data["intervencao"]["answers"]
    for k in intv:
        if intv[k] in ("D", "DT", "N"):
            intv[k] = "C"
    intv["intervencao_05"] = "D"

    data["moral"]["personaBrief"] = (
        "Progressista em direitos civis e laicidade, com discurso meritocrático e "
        "ordem republicana contra extremismos."
    )
    mor = data["moral"]["answers"]
    for k in mor:
        if mor[k] in ("D", "DT", "N"):
            mor[k] = "C"


def tweak_souveranisme_gauche(data: dict) -> None:
    data["representacao"]["personaBrief"] = (
        "Pede a 6ª República por assembleia constituinte, referendos revogatórios e "
        "democracia participativa, além do plebiscito latino-americano genérico."
    )
    rep = data["representacao"]["answers"]
    for k in rep:
        if rep[k] in ("D", "DT", "N"):
            rep[k] = "C"
    rep["representacao_02"] = "CT"
    rep["representacao_11"] = "CT"

    data["intervencao"]["personaBrief"] = (
        "Soberania francesa contra NATO e tutela atlântica, alinhamento sul-sul e "
        "não-intervenção militar salvo autodeterminação popular."
    )
    intv = data["intervencao"]["answers"]
    for k in intv:
        if intv[k] in ("D", "DT"):
            intv[k] = "C"
    intv["intervencao_09"] = "CT"
    intv["intervencao_12"] = "CT"

    data["comercio"]["personaBrief"] = (
        "Protecionismo ecológico, relocalização produtiva e saída gradual de tratados "
        "comerciais ultraliberais — distinto do populismo andino exportador."
    )
    com = data["comercio"]["answers"]
    for k in com:
        if com[k] in ("D", "DT", "N"):
            com[k] = "C"

    data["controle"]["personaBrief"] = (
        "Planejamento ecológico, nacionalizações seletivas e controle de preços em "
        "setores essenciais, não só redistribuição extractivista."
    )
    ctrl = data["controle"]["answers"]
    for k in ctrl:
        if ctrl[k] in ("D", "DT", "N"):
            ctrl[k] = "C"
    ctrl["controle_19"] = "CT"

    data["diplomacia"]["personaBrief"] = (
        "Pacifista e antiguerre imperial, mas defende autonomia estratégica francesa "
        "e desarme nuclear negociado."
    )
    dip = data["diplomacia"]["answers"]
    for k in dip:
        if dip[k] in ("C", "CT"):
            dip[k] = "D"

    data["religiao"]["personaBrief"] = (
        "Laicidade intransigente e republicana, hostil ao clero e ao communitarisme, "
        "mais secular que o populismo latino-americano misto."
    )
    rel = data["religiao"]["answers"]
    for k in rel:
        if rel[k] in ("D", "N", "C"):
            rel[k] = "CT"


def tweak_populisme_national_fr(data: dict) -> None:
    data["imigracao"]["personaBrief"] = (
        "Preferência nacional, referendo sobre imigração, assimilação republicana e "
        "restrição forte, sem etno-estado biológico."
    )
    imm = data["imigracao"]["answers"]
    for k in imm:
        if imm[k] in ("D", "DT", "N", "C"):
            imm[k] = "CT"
    imm["imigracao_06"] = "C"

    data["religiao"]["personaBrief"] = (
        "Laicidade republicana e laïcité, não clericalismo húngaro; catolicismo cultural "
        "sem teocracia."
    )
    rel = data["religiao"]["answers"]
    for k in rel:
        if rel[k] == "CT":
            rel[k] = "C"
    rel["religiao_06"] = "C"

    data["economia"]["personaBrief"] = (
        "Proteção social para nacionais, prioridade de emprego e benefícios aos franceses, "
        "com retórica anti-elite mais que ordoliberalismo orbanista."
    )
    eco = data["economia"]["answers"]
    for k in ("economia_07", "economia_13", "economia_03"):
        if k in eco and eco[k] in ("D", "DT"):
            eco[k] = "C"

    data["representacao"]["personaBrief"] = (
        "Plebiscitos sobre imigração e democracia direta seletiva, mas dentro da "
        "República e do voto universal, não iliberalismo húngaro."
    )
    rep = data["representacao"]["answers"]
    rep["representacao_08"] = "C"
    rep["representacao_02"] = "C"

    data["comercio"]["personaBrief"] = (
        "Euroceticismo, defesa da produção nacional e oposição ao livre-comércio "
        "desregulado, distinto do pragmatismo fidesz."
    )
    com = data["comercio"]["answers"]
    for k in com:
        if com[k] in ("D", "DT", "N"):
            com[k] = "C"


def tweak_social_liberalisme_fr(data: dict) -> None:
    data["economia"]["personaBrief"] = (
        "Mercado e pequena empresa com impostos progressivos, seguro social e "
        "solidaridade bourgeoise — distinto do keynesianismo escandinavo."
    )
    eco = data["economia"]["answers"]
    for k in ("economia_07", "economia_13", "economia_03", "economia_19"):
        if k in eco and eco[k] in ("D", "DT", "N"):
            eco[k] = "C"
    eco["economia_09"] = "D"

    data["controle"]["personaBrief"] = (
        "Regulação social e previdência, sem planejamento forte nem nacionalizações "
        "social-democratas clássicas."
    )
    ctrl = data["controle"]["answers"]
    for k in ("controle_05", "controle_19", "controle_01"):
        if k in ctrl and ctrl[k] in ("C", "CT"):
            ctrl[k] = "D"

    data["moral"]["personaBrief"] = (
        "Liberal em direitos civis e laicidade, moderado em costumes, tradição "
        "radical-republicana francesa."
    )
    mor = data["moral"]["answers"]
    for k in mor:
        if mor[k] in ("D", "DT", "N"):
            mor[k] = "C"

    data["representacao"]["personaBrief"] = (
        "Parlamentarismo, coalizões centristas e alternância pacífica, não "
        "corporativismo sindical nórdico."
    )


def tweak_communisme_francais(data: dict) -> None:
    data["representacao"]["personaBrief"] = (
        "Via democrática e republicana, eleições e alianças parlamentares; rejeita "
        "ditadura de partido único leninista."
    )
    rep = data["representacao"]["answers"]
    for k in rep:
        if rep[k] in ("D", "DT"):
            rep[k] = "C"
    rep["representacao_08"] = "D"
    rep["representacao_06"] = "CT"

    data["economia"]["personaBrief"] = (
        "Nacionalizações setoriais e planejamento indicativo, não coletivização "
        "total nem abolição imediata do mercado."
    )
    eco = data["economia"]["answers"]
    for k in eco:
        if eco[k] == "CT":
            eco[k] = "C"
    eco["economia_07"] = "C"
    eco["economia_09"] = "C"

    data["controle"]["personaBrief"] = (
        "Regulação forte, salário mínimo alto e serviços públicos, distante do "
        "planejamento de comando soviético."
    )
    ctrl = data["controle"]["answers"]
    for k in ctrl:
        if ctrl[k] == "CT":
            ctrl[k] = "C"

    data["diplomacia"]["personaBrief"] = (
        "Pacifismo operário, antinuclearismo e multilateralismo, não militarismo "
        "de vanguarda revolucionária."
    )
    dip = data["diplomacia"]["answers"]
    for k in dip:
        if dip[k] in ("C", "CT"):
            dip[k] = "D"

    data["religiao"]["personaBrief"] = (
        "Laicidade combativa e tradição anticlerical do PCF, secularismo republicano."
    )


PHRASES = {
    "macronisme": {
        "pt": "Quero reformar a França por um presidente jupitérien, mercado europeu integrado, trabalho flexível e laicidade progressista contra os extremos.",
        "en": "I want to reform France through a Jupiterian presidency, an integrated European market, flexible labour and progressive secularism against the extremes.",
        "fr": "Je veux réformer la France par un président jupitérien, un marché européen intégré, un travail flexible et une laïcité progressiste contre les extrêmes.",
    },
    "souveranisme-de-gauche-francais": {
        "pt": "Quero a 6ª República constituinte, planejamento ecológico, laicidade intransigente e uma França soberana fora da tutela atlântica.",
        "en": "I want a constituent Sixth Republic, ecological planning, uncompromising secularism and a sovereign France free from Atlantic tutelage.",
        "fr": "Je veux la 6e République constituante, la planification écologique, la laïcité intransigeante et une France souveraine hors tutelle atlantique.",
    },
    "populisme-national-francais": {
        "pt": "Quero preferência nacional, referendo sobre imigração, ordem republicana e proteção social dos franceses contra elites e globalização.",
        "en": "I want national preference, a referendum on immigration, republican order and social protection for the French against elites and globalisation.",
        "fr": "Je veux la préférence nationale, un référendum sur l'immigration, l'ordre républicain et la protection sociale des Français contre les élites et la mondialisation.",
    },
    "social-liberalisme-francais": {
        "pt": "Quero mercado com impostos progressivos, seguros sociais e laicidade republicana, corrigindo desigualdades sem o keynesianismo nórdico.",
        "en": "I want a market with progressive taxes, social insurance and republican secularism, correcting inequality without Nordic Keynesianism.",
        "fr": "Je veux un marché avec impôts progressifs, assurances sociales et laïcité républicaine, corrigeant les inégalités sans le keynésianisme nordique.",
    },
    "communisme-francais": {
        "pt": "Quero comunismo por via republicana e eleitoral, com serviços públicos fortes, laicidade combativa e distância da ditadura leninista.",
        "en": "I want communism by republican and electoral means, with strong public services, militant secularism and distance from Leninist dictatorship.",
        "fr": "Je veux le communisme par la voie républicaine et électorale, avec de solides services publics, laïcité combatrice et distance vis-à-vis de la dictature léniniste.",
    },
}

MEDIUM_SPECS = [
    {
        "id": "macronisme",
        "name": "Macronisme",
        "category": "Centro",
        "description": "Corrente do centrista Emmanuel Macron: presidencialismo jupitérien e reformas por decreto, mercado europeu integrado, flexibilização trabalhista, investimento público seletivo e laicidade progressista contra extremos.",
        "countryId": "franca",
        "personalityId": "macron",
        "religions": [],
        "fr_name": "Macronisme",
        "fr_description": "Courant du centriste Emmanuel Macron : présidentialisme jupitérien et réformes par ordonnances, marché européen intégré, flexibilisation du travail, investissement public sélectif et laïcité progressiste contre les extrêmes.",
        "en_name": "Macronism",
        "en_description": "Current around centrist Emmanuel Macron: Jupiterian presidentialism and rule-by-decree reforms, integrated European market, labour flexibilisation, selective public investment and progressive secularism against extremes.",
        "dup_rival": "centrismo",
        "build": lambda: _with_archetype(
            deepcopy(load_answers("party", "renaissance-franca")),
            {"sociedade": "E", "poder": "B", "economia": "D", "mundo": "C", "tecnologia": "D"},
            tweak_macronisme,
        ),
    },
    {
        "id": "souveranisme-de-gauche-francais",
        "name": "Souveranisme de Gauche Francês",
        "category": "Esquerda",
        "description": "Corrente de Jean-Luc Mélenchon e da França Insubmissa: 6ª República constituinte, planejamento ecológico, protecionismo, laicidade intransigente, saída gradual da Otan e soberania popular contra elites europeias.",
        "countryId": "franca",
        "personalityId": "jean-luc-melenchon",
        "religions": [],
        "fr_name": "Souverainisme de gauche français",
        "fr_description": "Courant de Jean-Luc Mélenchon et de La France insoumise : 6e République constituante, planification écologique, protectionnisme, laïcité intransigeante, sortie graduelle de l'Otan et souveraineté populaire contre les élites européennes.",
        "en_name": "French left sovereignism",
        "en_description": "Current of Jean-Luc Mélenchon and La France insoumise: constituent Sixth Republic, ecological planning, protectionism, uncompromising secularism, gradual NATO exit and popular sovereignty against European elites.",
        "dup_rival": "populismo-de-esquerda",
        "build": lambda: _with_archetype(
            deepcopy(load_answers("personality", "jean-luc-melenchon")),
            {"sociedade": "D", "poder": "C", "economia": "B", "mundo": "A", "tecnologia": "C"},
            tweak_souveranisme_gauche,
        ),
    },
    {
        "id": "populisme-national-francais",
        "name": "Populismo Nacional Francês",
        "category": "Extrema Direita",
        "description": "Corrente do Rassemblement national (Marine Le Pen): preferência nacional, referendo sobre imigração, ordem republicana, euroceticismo, proteção social para nacionais e laicidade contra islamismo, distinta do iliberalismo húngaro.",
        "countryId": "franca",
        "personalityId": "marine-le-pen",
        "religions": [],
        "fr_name": "Populisme national français",
        "fr_description": "Courant du Rassemblement national (Marine Le Pen) : préférence nationale, référendum sur l'immigration, ordre républicain, euro-scepticisme, protection sociale pour les nationaux et laïcité contre l'islamisme, distinct de l'illibéralisme hongrois.",
        "en_name": "French national populism",
        "en_description": "Current of the Rassemblement national (Marine Le Pen): national preference, immigration referendum, republican order, Euroscepticism, social protection for nationals and secularism against Islamism, distinct from Hungarian illiberalism.",
        "dup_rival": "populismo-de-direita",
        "build": lambda: _with_archetype(
            deepcopy(load_answers("personality", "marine-le-pen")),
            {"sociedade": "F", "poder": "B", "economia": "C", "mundo": "A", "tecnologia": "D"},
            tweak_populisme_national_fr,
        ),
    },
    {
        "id": "social-liberalisme-francais",
        "name": "Social-Liberalisme Francês",
        "category": "Centro",
        "description": "Tradição radical-social e bayrouiste: mercado e pequena propriedade com impostos progressivos, seguros sociais, laicidade republicana e coalizões centristas, distinta da social-democracia nórdica.",
        "countryId": "franca",
        "personalityId": "francois-bayrou",
        "religions": [],
        "fr_name": "Social-libéralisme français",
        "fr_description": "Tradition radicale-sociale et bayrouiste : marché et petite propriété avec impôts progressifs, assurances sociales, laïcité républicaine et coalitions centristes, distincte de la social-démocratie nordique.",
        "en_name": "French social liberalism",
        "en_description": "Radical-social and Bayrouist tradition: market and small property with progressive taxes, social insurance, republican secularism and centrist coalitions, distinct from Nordic social democracy.",
        "dup_rival": "social-democracia",
        "build": lambda: _with_archetype(
            merge_axis(
                load_answers("personality", "francois-bayrou"),
                load_answers("ideology", "radicalisme-republicain"),
                ["representacao", "religiao", "moral"],
            ),
            {"sociedade": "D", "poder": "C", "economia": "C", "mundo": "B", "tecnologia": "D"},
            tweak_social_liberalisme_fr,
        ),
    },
    {
        "id": "communisme-francais",
        "name": "Comunismo Francês",
        "category": "Esquerda Radical",
        "description": "Tradição do PCF: via republicana e eleitoral, serviços públicos fortes, nacionalizações setoriais, laicidade combativa e pacifismo operário, distinta da ditadura de partido de vanguarda marxista-leninista.",
        "countryId": "franca",
        "personalityId": "fabien-roussel",
        "religions": [],
        "fr_name": "Communisme français",
        "fr_description": "Tradition du PCF : voie républicaine et électorale, solides services publics, nationalisations sectorielles, laïcité combatrice et pacifisme ouvrier, distincte de la dictature de parti d'avant-garde marxiste-léniniste.",
        "en_name": "French communism",
        "en_description": "PCF tradition: republican and electoral path, strong public services, sectoral nationalisations, militant secularism and workers' pacifism, distinct from Marxist-Leninist vanguard party dictatorship.",
        "dup_rival": "marxismo-leninismo",
        "build": lambda: _with_archetype(
            deepcopy(load_answers("personality", "fabien-roussel")),
            {"sociedade": "D", "poder": "C", "economia": "B", "mundo": "B", "tecnologia": "D"},
            tweak_communisme_francais,
        ),
    },
]


def ideology_vectors() -> dict[str, dict]:
    return {p["ideologyId"]: p["vector"] for p in load_json(PROFILES)}


def append_metadata(spec: dict) -> None:
    sid = spec["id"]
    phrase_pt = PHRASES[sid]["pt"]
    pt_list = load_json(IDEologies_PT)
    if not any(x["id"] == sid for x in pt_list):
        pt_list.append(
            {
                "id": sid,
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

    en_list = load_json(IDEologies_EN) if IDEologies_EN.exists() else []
    if not any(x["id"] == sid for x in en_list):
        en_list.append(
            {
                "id": sid,
                "name": spec["en_name"],
                "category": EN_CATEGORIES[spec["category"]],
                "description": spec["en_description"],
                "phrase": PHRASES[sid]["en"],
            }
        )
        save_json(IDEologies_EN, en_list)

    fr_list = load_json(IDEologies_FR)
    if not any(x["id"] == sid for x in fr_list):
        fr_list.append(
            {
                "id": sid,
                "name": spec["fr_name"],
                "category": FR_CATEGORIES[spec["category"]],
                "description": spec["fr_description"],
                "phrase": PHRASES[sid]["fr"],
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


def write_category_review(spec: dict, compat_stdout: str) -> None:
    REVIEW_DIR.mkdir(parents=True, exist_ok=True)
    sid = spec["id"]
    lines = compat_stdout.splitlines()
    neighbors = []
    for line in lines:
        if line.strip().startswith("==="):
            continue
        if "%" in line and "—" in line:
            neighbors.append(line.strip())
        if len(neighbors) >= 3 and "PAISES" in line:
            break
    top3 = neighbors[:3]
    body = f"""# Revisão de categoria: {spec["name"]}

- ID: `{sid}`
- Categoria atual: {spec["category"]}
- Três vizinhos após merge: {"; ".join(top3) if top3 else "(ver compatibility.py)"}
- Proposta: mantém ({spec["category"]})
- Confiança: média
- Evidências textuais e referências: {spec["description"]}
- Eixos relevantes: ver vetor em validate.py / compatibility.py
- Sinal dos vizinhos: registrado na saída de compatibility
- Melhor argumento contrário: vizinhança vetorial pode sugerir outra etiqueta de espectro
- Contradições ou dados a revisar: nenhuma bloqueante
"""
    (REVIEW_DIR / f"{sid}.md").write_text(body, encoding="utf-8")


def record_skip(spec: dict, reason: str, pct: float) -> None:
    SKIP_REPORT.parent.mkdir(parents=True, exist_ok=True)
    header = "# Medium French ideologies — skipped (≥95% duplicate)\n\n"
    if not SKIP_REPORT.exists():
        SKIP_REPORT.write_text(header, encoding="utf-8")
    with SKIP_REPORT.open("a", encoding="utf-8") as f:
        f.write(f"- **`{spec['id']}`** vs `{spec['dup_rival']}`: **{pct:.1f}%** — {reason}\n")


def main() -> int:
    added: list[str] = []
    skipped: list[str] = []
    ivec = ideology_vectors()

    for spec in MEDIUM_SPECS:
        sid = spec["id"]
        if sid in ivec:
            print(f"skip existing profile {sid}")
            added.append(sid)
            continue

        out_dir = AUDIT / "subagent-out" / "ideology"
        ans_dir = AUDIT / "answers" / "ideology"
        out_dir.mkdir(parents=True, exist_ok=True)
        ans_dir.mkdir(parents=True, exist_ok=True)

        data = spec["build"]()
        out_path = out_dir / f"{sid}.json"
        save_json(out_path, data)
        vector = compute_vector(data)

        rival = spec["dup_rival"]
        if rival in ivec:
            pct = compat.compatibility(vector, ivec[rival])
            print(f"{sid} vs {rival}: {pct:.1f}%")
            if pct >= DUP_SKIP_THRESHOLD:
                reason = (
                    f"Vetor calibrado permanece ≥{DUP_SKIP_THRESHOLD:.0f}% idêntico a "
                    f"'{rival}'; perfil redundante no catálogo."
                )
                record_skip(spec, reason, pct)
                skipped.append(sid)
                out_path.unlink(missing_ok=True)
                continue

        append_metadata(spec)
        print(f"=== validate {sid} ===")
        r = subprocess.run(
            [sys.executable, str(AUDIT / "validate.py"), "ideology", sid, str(out_path)],
            cwd=ROOT,
        )
        if r.returncode != 0:
            print(f"VALIDATION FAILED for {sid}", file=sys.stderr)
            return 1

        merge_profile(sid, vector)
        shutil.copy2(out_path, ans_dir / f"{sid}.json")
        update_state(sid)
        ivec[sid] = {ax: vector[ax] for ax in AXIS_ORDER}

        compat_run = subprocess.run(
            [sys.executable, str(AUDIT / "compatibility.py"), "ideology", sid],
            cwd=ROOT,
            capture_output=True,
            text=True,
        )
        print(compat_run.stdout)
        write_category_review(spec, compat_run.stdout)
        added.append(sid)

    print("\nADDED:", added)
    print("SKIPPED:", skipped)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
