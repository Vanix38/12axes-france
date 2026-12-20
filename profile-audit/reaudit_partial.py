"""Reauditoria parcial: so as perguntas que mudaram no fork France (dez. 2026).

O fork trocou 33 perguntas (mesmo id e mesmo polo, texto novo) e criou o eixo
"europa" (20 perguntas). As respostas antigas dessas 33 perguntas valem para o
texto antigo; o eixo europa nao tem respostas. Este script monta um prompt so
com essas 53 perguntas e mescla a saida no arquivo permanente answers/.

Uso (a partir da raiz do repo):
    python profile-audit/reaudit_partial.py prompt <catalog> <id>
        grava prompts/<catalog>/<id>.partial.txt
    python profile-audit/reaudit_partial.py merge <catalog> <id> [<id> ...]
        valida subagent-out/<catalog>/<id>.partial.json, atualiza answers/<catalog>/<id>.json,
        recalcula o vetor (13 eixos) e grava o arquivo de perfis do catalogo
    python profile-audit/reaudit_partial.py ids <catalog> [france]
        lista os ids do catalogo (france = so os perfis franceses)
"""
import json
import os
import sys

BASE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(BASE, "..")
DATA = os.path.join(ROOT, "backend", "src", "main", "resources", "data")
sys.path.insert(0, BASE)
from profile_vector import compute_vector, question_map  # noqa: E402

CHANGED = [
    # serie 1: contexto brasileiro / politica monetaria
    "controle_03", "controle_04", "controle_08", "controle_16", "controle_17", "controle_18",
    "economia_15", "tecnologia_07", "tecnologia_12", "poder_01", "poder_09", "poder_15",
    "imigracao_01", "imigracao_11", "religiao_07", "moral_16", "moral_19",
    # serie 2: imigracao (modelo de integracao), laicidade, perguntas consensuais
    "imigracao_03", "imigracao_09", "imigracao_12", "imigracao_17", "imigracao_18", "imigracao_14",
    "religiao_03", "religiao_05", "religiao_17", "religiao_10",
    "controle_05", "economia_11", "representacao_03", "representacao_15", "diplomacia_02", "diplomacia_20",
]
NEW_AXIS = "europa"
CODES = {"DT", "D", "N", "C", "CT"}

CATALOGS = {
    "personality": ("personalities.json", "personality-profiles.json", "personalityId", "figura histórica/pública"),
    "ideology": ("ideologies.json", "ideology-profiles.json", "ideologyId", "ideologia política"),
    "country": ("countries.json", "countries-profiles.json", "countryId", "país/nação"),
    "party": ("parties.json", "parties-profiles.json", "partyId", "partido/organização política"),
}

AXIS_HINTS = {
    "imigracao": "modelo de integração: assimilação exigida vs. multiculturalismo (NÃO mede o volume de imigração)",
    "religiao": "irreligião/laicidade aplicada a TODAS as religiões, cristianismo incluído, vs. religiosidade",
    "europa": "federalismo europeu (mais integração na UE) vs. soberanismo nacional (França decide sozinha)",
}


def _load(name):
    with open(os.path.join(DATA, name), encoding="utf-8-sig") as f:
        return json.load(f)


def target_questions():
    pool = _load("questions-pool.json")
    fr = {q["id"]: q["text"] for q in _load(os.path.join("i18n", "fr", "questions.json"))}
    wanted = set(CHANGED)
    by_axis = {}
    for q in pool:
        if q["id"] in wanted or q["axisId"] == NEW_AXIS:
            by_axis.setdefault(q["axisId"], []).append((q["id"], fr.get(q["id"], q["text"])))
    return by_axis


def metadata(catalog, pid):
    meta_file = CATALOGS[catalog][0]
    item = next((m for m in _load(meta_file) if m["id"] == pid), None)
    if item is None:
        raise SystemExit(f"{pid} nao existe em {meta_file}")
    lines = [f"id: {pid}", f"name: {item['name']}"]
    for field in ("role", "category", "lifespan"):
        if item.get(field):
            lines.append(f"{field}: {item[field]}")
    if catalog == "party" and item.get("countryId"):
        lines.append(f"país associado (só contexto): {item['countryId']}")
    if item.get("historical"):
        lines.append(f"period: {item.get('period', '')}")
    lines.append(f"description: {item.get('description', '')}")
    return item["name"], "\n".join(lines)


def prompt(catalog, pid):
    name, meta = metadata(catalog, pid)
    kind = CATALOGS[catalog][3]
    by_axis = target_questions()
    out_path = os.path.abspath(os.path.join(BASE, "subagent-out", catalog, f"{pid}.partial.json"))
    blocks = []
    for axis, items in by_axis.items():
        hint = f" ({AXIS_HINTS[axis]})" if axis in AXIS_HINTS else ""
        rows = "\n".join(f"{i}. [id={qid}] {text}" for i, (qid, text) in enumerate(items, 1))
        blocks.append(f'### Eixo "{axis}"{hint}\n{rows}')
    fmt = ",\n".join(f'  "{axis}": {{ "personaBrief": "...", "answers": {{ "{items[0][0]}": "C", ... }} }}'
                     for axis, items in by_axis.items())
    text = f"""Você está reauditando, pergunta a pergunta e de forma totalmente independente, o perfil "{name}" (catálogo: {kind}) do projeto 12axes (versão francesa). Só algumas perguntas mudaram de texto e um eixo novo ("europa") foi criado: responda APENAS às perguntas abaixo. Avalie ESTE perfil sozinho.

Dados curados deste perfil (não invente informação além disto; use só fatos amplamente documentados sobre esta entidade específica):
{meta}

METODOLOGIA (obrigatória):
- Para CADA eixo listado: escreva um persona brief de 1-2 frases ligando a description ao tema daquele eixo, depois responda cada pergunta com um código: DT (discordo totalmente), D (discordo), N (neutro), C (concordo), CT (concordo totalmente).
- Simule como o próprio perfil / seus porta-vozes reais responderiam CADA pergunta. Não escolha um valor-alvo para o eixo. Evite N salvo quando o perfil realmente não tem posição.
- As perguntas falam da França. Para um perfil estrangeiro ou histórico, responda como ele julgaria a mesma medida aplicada ao seu próprio país/época (ex.: "a França deveria sair do euro" = "o meu país deveria sair da moeda comum / de uma união supranacional").
- Para o catálogo país/nação, responda como o REGIME em exercício (ou do período), pela prática real.

SAÍDA (obrigatória): use a ferramenta Write para gravar UM arquivo JSON estrito exatamente neste caminho:
{out_path}

Formato (todas as perguntas abaixo, pelo id):
{{
{fmt}
}}

Depois de gravar, responda apenas "OK {catalog}:{pid}".

=== PERGUNTAS ===

""" + "\n\n".join(blocks) + "\n"
    path = os.path.join(BASE, "prompts", catalog, f"{pid}.partial.txt")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    return path


def check(data, by_axis):
    problems = []
    for axis, items in by_axis.items():
        block = data.get(axis)
        if not isinstance(block, dict) or not str(block.get("personaBrief", "")).strip():
            problems.append(f"{axis}: bloco ou personaBrief ausente")
            continue
        answers = block.get("answers", {})
        for qid, _ in items:
            if answers.get(qid) not in CODES:
                problems.append(f"{qid}: resposta ausente ou invalida ({answers.get(qid)!r})")
    n = sum(1 for b in data.values() if isinstance(b, dict) for a in b.get("answers", {}).values() if a == "N")
    total = sum(len(items) for items in by_axis.values())
    if n / total > 0.25:
        problems.append(f"neutros demais: {n}/{total}")
    return problems


def shifted_vector(stored, before, after):
    """Aplica ao vetor salvo so a variacao causada pelas respostas novas.

    Varios vetores salvos foram calibrados a mao depois da auditoria e ja nao
    batem com o recalculo das respostas; recalcular do zero apagaria essa
    calibracao. Eixos ausentes do vetor salvo (ex.: europa) vem do recalculo.
    """
    out = {}
    for axis, value in after.items():
        if axis in stored and axis in before:
            out[axis] = round(min(100.0, max(0.0, stored[axis] + value - before[axis])), 1)
        else:
            out[axis] = value
    for axis, value in stored.items():
        out.setdefault(axis, value)
    return out


def merge(catalog, ids):
    _, profiles_file, key, _ = CATALOGS[catalog]
    by_axis = target_questions()
    qmap = question_map()
    profiles = _load(profiles_file)
    by_id = {p[key]: p for p in profiles}
    failed = []
    for pid in ids:
        out = os.path.join(BASE, "subagent-out", catalog, f"{pid}.partial.json")
        ans_path = os.path.join(BASE, "answers", catalog, f"{pid}.json")
        try:
            with open(out, encoding="utf-8-sig") as f:
                new = json.load(f)
        except (OSError, ValueError) as error:
            failed.append((pid, [f"saida ilegivel: {error}"]))
            continue
        problems = check(new, by_axis)
        if problems:
            failed.append((pid, problems))
            continue
        with open(ans_path, encoding="utf-8-sig") as f:
            answers = json.load(f)
        before = compute_vector(answers, qmap)
        for axis, items in by_axis.items():
            if axis == NEW_AXIS or axis not in answers:
                answers[axis] = {"personaBrief": new[axis]["personaBrief"],
                                 "answers": {qid: new[axis]["answers"][qid] for qid, _ in items}}
            else:
                for qid, _ in items:
                    answers[axis]["answers"][qid] = new[axis]["answers"][qid]
        with open(ans_path, "w", encoding="utf-8") as f:
            json.dump(answers, f, ensure_ascii=False, indent=2)
            f.write("\n")
        if pid in by_id:
            by_id[pid]["vector"] = shifted_vector(by_id[pid]["vector"], before, compute_vector(answers, qmap))
        os.remove(out)
        prompt_path = os.path.join(BASE, "prompts", catalog, f"{pid}.partial.txt")
        if os.path.exists(prompt_path):
            os.remove(prompt_path)
    with open(os.path.join(DATA, profiles_file), "w", encoding="utf-8") as f:
        json.dump(profiles, f, ensure_ascii=False, indent=2)
        f.write("\n")
    for pid, problems in failed:
        print(f"FALHOU {catalog}:{pid}: " + "; ".join(problems[:5]))
    print(f"mesclados {len(ids) - len(failed)}/{len(ids)}")
    return failed


def vectors(catalog, ids):
    """Recalcula os vetores a partir dos arquivos de respostas (sem mesclar nada)."""
    _, profiles_file, key, _ = CATALOGS[catalog]
    qmap = question_map()
    profiles = _load(profiles_file)
    by_id = {p[key]: p for p in profiles}
    for pid in ids:
        with open(os.path.join(BASE, "answers", catalog, f"{pid}.json"), encoding="utf-8-sig") as f:
            by_id[pid]["vector"] = compute_vector(json.load(f), qmap)
    with open(os.path.join(DATA, profiles_file), "w", encoding="utf-8") as f:
        json.dump(profiles, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print(f"vetores recalculados: {len(ids)}")


def ids(catalog, france=False):
    meta_file, _, _, _ = CATALOGS[catalog]
    items = _load(meta_file)
    have = {f[:-5] for f in os.listdir(os.path.join(BASE, "answers", catalog)) if f.endswith(".json")}
    if france and catalog == "personality":
        wanted = set(_load("france-personality-ids.json"))
        items = [m for m in items if m["id"] in wanted]
    elif france and catalog == "party":
        items = [m for m in items if m.get("countryId") == "franca"]
    return [m["id"] for m in items if m["id"] in have]


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    if len(sys.argv) == 4 and sys.argv[1] == "prompt":
        print(prompt(sys.argv[2], sys.argv[3]))
    elif len(sys.argv) >= 4 and sys.argv[1] == "merge":
        sys.exit(1 if merge(sys.argv[2], sys.argv[3:]) else 0)
    elif len(sys.argv) >= 4 and sys.argv[1] == "vectors":
        vectors(sys.argv[2], sys.argv[3:])
    elif len(sys.argv) in (3, 4) and sys.argv[1] == "ids":
        print("\n".join(ids(sys.argv[2], len(sys.argv) == 4 and sys.argv[3] == "france")))
    else:
        print(__doc__)
        sys.exit(1)
