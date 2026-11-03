#!/usr/bin/env python3
"""Pipeline partis FR 1958 — profils historiques (1969) et nouveaux partis."""

from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
AUDIT = ROOT / "profile-audit"
MANIFEST = Path(__file__).resolve().parent / "parties-manifest.json"
DESCRIPTIONS = Path(__file__).resolve().parent / "party-descriptions.json"
INSTITUTION = "GPRF / État français / IIIe République"
STATE_PATH = AUDIT / "STATE.json"
QUESTIONS = AUDIT / "questions-template.txt"
PARTIES_PT = ROOT / "backend/src/main/resources/data/parties.json"
PARTIES_FR = ROOT / "backend/src/main/resources/data/i18n/fr/parties.json"
PROFILES = ROOT / "backend/src/main/resources/data/parties-profiles.json"
LOGOS = ROOT / "frontend/public/parties/logos"

CATEGORY_FR = {
    "Partido": "Parti",
    "Movimento": "Mouvement",
    "Casa dinástica": "Maison dynastique",
    "Organização armada": "Organisation armée",
    "Organização internacional": "Organisation internationale",
}


def load_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def save_json(path: Path, data) -> None:
    with path.open("w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")


def manifest_parties() -> dict[str, dict]:
    m = load_json(MANIFEST)
    desc = load_json(DESCRIPTIONS)
    out = {}
    for p in m["parties"]:
        pid = p["id"]
        d = desc[pid]
        out[pid] = {
            **p,
            "description": {"pt": d["pt"], "en": d["en"], "fr": d["fr"]},
            "calibration": d["calibration"],
        }
    return out


def init_state() -> None:
    state = load_json(STATE_PATH)
    ids = [p["id"] for p in load_json(MANIFEST)["parties"]]
    done = set(state["party"]["done"])
    pending = [i for i in ids if i not in done]
    state["party"]["pending"] = pending
    state["lastUpdated"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    save_json(STATE_PATH, state)
    print(f"STATE party: {len(pending)} pending, {len(done)} done")


def download_url(url: str, dest: Path) -> None:
    req = urllib.request.Request(url, headers={"User-Agent": "12axes-bot/1.0"})
    with urllib.request.urlopen(req, timeout=90) as resp:
        dest.write_bytes(resp.read())


def download_commons_file(filename: str, dest: Path) -> None:
    title = "File:" + filename.replace(" ", "_")
    api = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(
        {"action": "query", "format": "json", "titles": title, "prop": "imageinfo", "iiprop": "url"}
    )
    req = urllib.request.Request(api, headers={"User-Agent": "12axes-bot/1.0"})
    with urllib.request.urlopen(req, timeout=90) as resp:
        data = json.load(resp)
    pages = data.get("query", {}).get("pages", {})
    page = next(iter(pages.values()), {})
    infos = page.get("imageinfo") or []
    if not infos or "missing" in page:
        raise RuntimeError(f"Commons file not found: {filename}")
    download_url(infos[0]["url"], dest)


def square_logo(src: Path, dest: Path) -> None:
    subprocess.run(
        ["npm", "run", "square:logo", "--", str(src), str(dest.relative_to(ROOT / "frontend"))],
        cwd=ROOT / "frontend",
        check=True,
        shell=sys.platform == "win32",
    )


def append_party(meta: dict) -> None:
    pid = meta["id"]
    pt_list = load_json(PARTIES_PT)
    existing = next((p for p in pt_list if p["id"] == pid), None)
    logo_path = f"/parties/logos/{pid}.png"
    if existing:
        print(f"skip metadata (exists): {pid}")
        return

    dest = LOGOS / f"{pid}.png"
    dest.parent.mkdir(parents=True, exist_ok=True)
    if meta.get("logoCopyFrom"):
        src = LOGOS / f"{meta['logoCopyFrom']}.png"
        if not src.exists():
            raise FileNotFoundError(f"logoCopyFrom missing: {src}")
        shutil.copy2(src, dest)
    else:
        tmp = AUDIT / "tmp-logos" / pid
        tmp.mkdir(parents=True, exist_ok=True)
        raw = tmp / meta["commonsFile"].replace("/", "_")
        if meta.get("logoUrl"):
            download_url(meta["logoUrl"], raw)
        else:
            download_commons_file(meta["commonsFile"], raw)
        square_logo(raw, dest)

    pt_list.append(
        {
            "id": pid,
            "name": meta["name"],
            "category": meta["category"],
            "description": meta["description"]["pt"],
            "logoPath": logo_path,
            "logoSourceName": "Wikimedia Commons / Wikipédia",
            "logoSourceUrl": meta["commonsPage"],
            "logoNote": f"Símbolo oficial de {meta['name']} via Wikipédia/Wikimedia Commons, em formato quadrado 1:1.",
            "countryId": meta["countryId"],
            "historical": meta["historical"],
            "period": meta.get("period") or "",
            "religions": meta.get("religions") or [],
        }
    )
    save_json(PARTIES_PT, pt_list)

    fr_list = load_json(PARTIES_FR)
    if not any(p["id"] == pid for p in fr_list):
        fr_list.append(
            {
                "id": pid,
                "name": meta.get("nameFr") or meta["name"],
                "category": CATEGORY_FR.get(meta["category"], meta["category"]),
                "description": meta["description"]["fr"],
            }
        )
        save_json(PARTIES_FR, fr_list)

    profiles = load_json(PROFILES)
    if not any(p["partyId"] == pid for p in profiles):
        neutral = {a: 50.0 for a in [
            "estrutura", "representacao", "poder", "imigracao", "diplomacia", "intervencao",
            "economia", "controle", "comercio", "religiao", "moral", "tecnologia",
        ]}
        profiles.append({"partyId": pid, "vector": neutral})
        save_json(PROFILES, profiles)
    print(f"prepared party: {pid}")


def prompt_header(meta: dict) -> str:
    hist = meta["historical"]
    period_line = f"period: {meta.get('period') or ''}\n" if hist else "historical: false\n"
    return f'''Você está auditando, pergunta a pergunta e de forma totalmente independente, o perfil "{meta["name"]}" (catálogo: partido/organização política) nos 12 eixos políticos do projeto 12axes. Avalie ESTE perfil sozinho — você não tem (e não deve imaginar) as respostas dadas a nenhum outro perfil.

Dados curados deste perfil (não invente informação além disto; se precisar de contexto histórico adicional, baseie-se apenas em fatos amplamente documentados e verificáveis sobre esta entidade específica):
id: {meta["id"]}
name: {meta["name"]}
category: {meta["category"]}
país associado (contexto): França
{period_line}description: {meta["description"]["pt"]}

FATO PÚBLICO E CALIBRAÇÃO (contexto, nunca alvo numérico):
{meta["calibration"]}

CONTEXTO: partido/organização sous la {INSTITUTION} (période {meta.get("period") or "actuelle"}). Répondez selon la pratique et le programme de cette époque, pas la ligne actuelle post-2024 sauf si identique.

METODOLOGIA (obrigatória):
- Responda como o PRÓPRIO partido/grupo/organização pela sua PRÁTICA real e pelas IDEIAS e valores programáticos, e não pelo que críticos, apoiadores isolados ou a população pensam. Em `representacao`, democracia interna e eleições formais não contam se, no poder, a organização elimina oposição, imprensa livre ou alternância.
- Para CADA um dos 12 eixos: primeiro escreva um persona brief de 1-2 frases conectando especificamente a description e o contexto ao tema daquele eixo.
- Depois responda as 20 perguntas do eixo, uma a uma, com um destes codigos: DT (discordo totalmente), D (discordo), N (neutro/indiferente), C (concordo), CT (concordo totalmente).
- Simule genuinamente como a própria organização / seus porta-vozes reais responderiam CADA pergunta individualmente. NAO escolha um valor-alvo para o eixo e trabalhe de tras para frente.
- Maximo 2 respostas N por eixo e no maximo 18% de N no total (validate.py bloqueia acima disso).
- Evite perfil duplicado (>97% de similaridade) de outro partido do catalogo.
- Cada pergunta e independente. Responda pelo id da pergunta.
- `estrutura` mede descentralização vs. unitarismo; `representacao` mede democracia vs. autocracia. Não confunda os dois eixos.

SAIDA (obrigatoria): grave JSON estrito (sem markdown) em:
{ROOT / "profile-audit/subagent-out/party"}/{meta["id"]}.json

Formato: 12 eixos com personaBrief + answers (20 ids cada) + bloco archetype.

'''


def generate_prompt(pid: str, meta: dict) -> None:
    archetype = subprocess.run(
        [sys.executable, str(AUDIT / "profile_vector.py"), "--prompt-block"],
        cwd=ROOT,
        capture_output=True,
        text=True,
        check=True,
    ).stdout
    body = prompt_header(meta) + QUESTIONS.read_text(encoding="utf-8") + "\n" + archetype
    out = AUDIT / "prompts/party" / f"{pid}.txt"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(body, encoding="utf-8")
    print(f"prompt: {out}")


def merge_ids(ids: list[str]) -> None:
    sys.path.insert(0, str(AUDIT))
    from profile_vector import AXIS_ORDER, compute_vector  # noqa: E402

    profiles = load_json(PROFILES)
    by_id = {p["partyId"]: p for p in profiles}
    state = load_json(STATE_PATH)

    for pid in ids:
        out_path = AUDIT / "subagent-out/party" / f"{pid}.json"
        if not out_path.exists():
            raise FileNotFoundError(out_path)
        subprocess.run([sys.executable, str(AUDIT / "validate.py"), "party", pid], cwd=ROOT, check=True)
        answers = load_json(out_path)
        vector = compute_vector(answers)
        by_id[pid]["vector"] = {axis: vector[axis] for axis in AXIS_ORDER}
        ans_dest = AUDIT / "answers/party" / f"{pid}.json"
        ans_dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(out_path, ans_dest)
        out_path.unlink(missing_ok=True)
        if pid in state["party"]["pending"]:
            state["party"]["pending"].remove(pid)
        if pid not in state["party"]["done"]:
            state["party"]["done"].append(pid)
            state["party"]["totalProfiles"] += 1
            state["totalProfiles"] += 1
        print(f"merged party: {pid}")

    for i, row in enumerate(profiles):
        pid = row["partyId"]
        if pid in by_id:
            profiles[i] = by_id[pid]
    save_json(PROFILES, profiles)
    state["lastUpdated"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    save_json(STATE_PATH, state)


def next_batch(n: int) -> list[str]:
    state = load_json(STATE_PATH)
    return state["party"]["pending"][:n]


def cmd_prepare(args: argparse.Namespace) -> None:
    by_id = manifest_parties()
    ids = args.ids or next_batch(args.batch_size)
    for pid in ids:
        append_party(by_id[pid])


def cmd_prompts(args: argparse.Namespace) -> None:
    by_id = manifest_parties()
    ids = args.ids or next_batch(args.batch_size)
    for pid in ids:
        generate_prompt(pid, by_id[pid])


def cmd_merge(args: argparse.Namespace) -> None:
    merge_ids(args.ids)


def main() -> None:
    p = argparse.ArgumentParser()
    sub = p.add_subparsers(dest="cmd", required=True)
    init_p = sub.add_parser("init-state")
    init_p.set_defaults(func=lambda a: init_state())

    prep = sub.add_parser("prepare")
    prep.add_argument("--batch-size", type=int, default=6)
    prep.add_argument("--ids", nargs="*")
    prep.set_defaults(func=cmd_prepare)

    pr = sub.add_parser("prompts")
    pr.add_argument("--batch-size", type=int, default=6)
    pr.add_argument("--ids", nargs="*")
    pr.set_defaults(func=cmd_prompts)

    mg = sub.add_parser("merge")
    mg.add_argument("--ids", nargs="+", required=True)
    mg.set_defaults(func=cmd_merge)

    args = p.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
