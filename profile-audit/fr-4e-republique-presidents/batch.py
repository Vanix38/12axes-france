#!/usr/bin/env python3
"""Orchestration présidents IVe République — préparation, prompts, merge des audits."""

from __future__ import annotations

INSTITUTION = "IVe République"

import argparse
import json
import re
import shutil
import subprocess
import sys
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
AUDIT = ROOT / "profile-audit"
MANIFEST = Path(__file__).resolve().parent / "manifest.json"
DESCRIPTIONS = Path(__file__).resolve().parent / "descriptions.json"
STATE_PATH = AUDIT / "STATE.json"
QUESTIONS = AUDIT / "questions-template.txt"
PERSONALITIES_PT = ROOT / "backend/src/main/resources/data/personalities.json"
PERSONALITIES_FR = ROOT / "backend/src/main/resources/data/i18n/fr/personalities.json"
PROFILES = ROOT / "backend/src/main/resources/data/personality-profiles.json"
PORTRAITS = ROOT / "frontend/public/personalities/portraits"


def load_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def save_json(path: Path, data) -> None:
    with path.open("w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")


def manifest_by_id() -> dict[str, dict]:
    m = load_json(MANIFEST)
    desc = load_json(DESCRIPTIONS)
    out = {}
    for c in m["candidates"]:
        cid = c["id"]
        d = desc[cid]
        out[cid] = {**c, "description": {"pt": d["pt"], "en": d["en"], "fr": d["fr"]}}
    return out


def init_state() -> None:
    state = load_json(STATE_PATH)
    ids = [c["id"] for c in load_json(MANIFEST)["candidates"]]
    done = set(state["personality"]["done"])
    pending = [i for i in ids if i not in done]
    state["personality"]["pending"] = pending
    state["lastUpdated"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    save_json(STATE_PATH, state)
    print(f"STATE: {len(pending)} pending, {len(done)} done")


def wikipedia_thumbnail(search: str, lang: str = "fr") -> str | None:
    title = search.replace(" ", "_")
    url = f"https://{lang}.wikipedia.org/api/rest_v1/page/summary/{urllib.parse.quote(title)}"
    req = urllib.request.Request(url, headers={"User-Agent": "12axes-bot/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            data = json.load(resp)
        thumb = (data.get("thumbnail") or {}).get("source")
        if thumb:
            return thumb
    except Exception:
        pass
    if lang != "en":
        return wikipedia_thumbnail(search, "en")
    return None


def commons_portrait_url(search: str) -> str | None:
    thumb = wikipedia_thumbnail(search)
    if thumb:
        return thumb
    api = (
        "https://commons.wikimedia.org/w/api.php?"
        + urllib.parse.urlencode(
            {
                "action": "query",
                "format": "json",
                "generator": "search",
                "gsrsearch": search,
                "gsrlimit": 8,
                "prop": "imageinfo",
                "iiprop": "url",
            }
        )
    )
    req = urllib.request.Request(api, headers={"User-Agent": "12axes-bot/1.0"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        data = json.load(resp)
    pages = data.get("query", {}).get("pages", {})
    for page in pages.values():
        infos = page.get("imageinfo") or []
        if not infos:
            continue
        title = page.get("title", "").lower()
        if not any(title.endswith(ext) for ext in (".jpg", ".jpeg", ".png", ".webp")):
            continue
        return infos[0].get("url")
    return None


def download_portrait(pid: str, search: str, portrait_url: str | None = None, source_page: str | None = None) -> tuple[str, str, str]:
    url = portrait_url or commons_portrait_url(search)
    if not url:
        raise RuntimeError(f"No Commons portrait for {pid} ({search})")
    dest = PORTRAITS / f"{pid}.jpg"
    dest.parent.mkdir(parents=True, exist_ok=True)
    req = urllib.request.Request(url, headers={"User-Agent": "12axes-bot/1.0"})
    with urllib.request.urlopen(req, timeout=60) as resp:
        dest.write_bytes(resp.read())
    subprocess.run(
        ["npm", "run", "optimize:images", "--", f"public/personalities/portraits/{pid}.jpg"],
        cwd=ROOT / "frontend",
        check=True,
        shell=sys.platform == "win32",
    )
    page = source_page or f"https://fr.wikipedia.org/wiki/{urllib.parse.quote(search.replace(' ', '_'))}"
    return (
        f"/personalities/portraits/{pid}.jpg",
        "Wikimedia Commons",
        page,
    )


def append_personality(meta: dict) -> None:
    pid = meta["id"]
    pt_list = load_json(PERSONALITIES_PT)
    existing = next((p for p in pt_list if p["id"] == pid), None)
    if existing:
        image_path = existing["imagePath"]
        source_name = existing["imageSourceName"]
        source_url = existing["imageSourceUrl"]
    else:
        image_path, source_name, source_url = download_portrait(
            pid,
            meta["commonsTitle"],
            meta.get("portraitUrl"),
            meta.get("portraitSourceUrl"),
        )
    if not existing:
        pt_list.append(
            {
                "id": pid,
                "name": meta["name"],
                "role": meta["role"]["pt"],
                "category": "politico",
                "lifespan": meta["lifespan"],
                "description": meta["description"]["pt"],
                "imagePath": image_path,
                "imageSourceName": source_name,
                "imageSourceUrl": source_url,
                "imageNote": meta.get("imageNotePt") or f"Retrato de {meta['name']} via Wikimedia Commons.",
                "religions": meta.get("religions") or [],
            }
        )
        save_json(PERSONALITIES_PT, pt_list)

    fr_list = load_json(PERSONALITIES_FR)
    if not any(p["id"] == pid for p in fr_list):
        fr_list.append(
            {
                "id": pid,
                "name": meta["name"],
                "role": meta["role"]["fr"],
                "lifespan": meta["lifespan"].replace("presente", "présent"),
                "description": meta["description"]["fr"],
                "imagePath": image_path,
                "imageSourceName": source_name,
                "imageSourceUrl": source_url,
                "imageNote": meta.get("imageNoteFr") or f"Portrait de {meta['name']} via Wikimedia Commons.",
            }
        )
        save_json(PERSONALITIES_FR, fr_list)

    profiles = load_json(PROFILES)
    if not any(p["personalityId"] == pid for p in profiles):
        neutral = {a: 50.0 for a in [
            "estrutura", "representacao", "poder", "imigracao", "diplomacia", "intervencao",
            "economia", "controle", "comercio", "religiao", "moral", "tecnologia",
        ]}
        profiles.append({"personalityId": pid, "vector": neutral})
        save_json(PROFILES, profiles)
    print(f"prepared metadata: {pid}")


def prompt_header(meta: dict) -> str:
    return f'''Você está auditando, pergunta a pergunta e de forma totalmente independente, o perfil "{meta["name"]}" (catálogo: figura histórica/pública) nos 12 eixos políticos do projeto 12axes. Avalie ESTE perfil sozinho — você não tem (e não deve imaginar) as respostas dadas a nenhum outro perfil.

Dados curados deste perfil (não invente informação além disto; se precisar de contexto histórico adicional, baseie-se apenas em fatos amplamente documentados e verificáveis sobre esta entidade específica):
id: {meta["id"]}
name: {meta["name"]}
role: {meta["role"]["pt"]}
category: politico
lifespan: {meta["lifespan"]}
description: {meta["description"]["pt"]}

CONTEXTO: président de la République sous la {INSTITUTION} (mandat et pratique documentés autour de {meta.get("contextYear", 1947)}). Répondez comme cette personne l'a fait publiquement à cette époque — pas comme sous la Ve République ni sur un stéréotype anachronique de parti.

METODOLOGIA (obrigatória):
- Para CADA um dos 12 eixos: primeiro escreva um persona brief de 1-2 frases conectando especificamente a description acima ao tema daquele eixo.
- Depois responda as 20 perguntas do eixo, uma a uma, com um destes codigos: DT (discordo totalmente), D (discordo), N (neutro/indiferente), C (concordo), CT (concordo totalmente).
- Simule genuinamente como o proprio perfil / seus porta-vozes reais responderiam CADA pergunta individualmente. NAO escolha um valor-alvo para o eixo e trabalhe de tras para frente.
- Maximo 2 respostas N por eixo e no maximo 18% de N no total (validate.py bloqueia acima disso).
- Evite perfil duplicado (>97% de similaridade) de outra personalidade do catalogo.
- Cada pergunta e independente. Responda pelo id da pergunta.
- `estrutura` mede descentralização vs. unitarismo; `representacao` mede democracia vs. autocracia. Não confunda os dois eixos.

SAIDA (obrigatoria): grave JSON estrito (sem markdown) em:
{ROOT / "profile-audit/subagent-out/personality"}/{meta["id"]}.json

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
    out = AUDIT / "prompts/personality" / f"{pid}.txt"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(body, encoding="utf-8")
    print(f"prompt: {out}")


def merge_ids(ids: list[str]) -> None:
    sys.path.insert(0, str(AUDIT))
    from profile_vector import AXIS_ORDER, compute_vector  # noqa: E402

    profiles = load_json(PROFILES)
    by_id = {p["personalityId"]: p for p in profiles}
    state = load_json(STATE_PATH)

    for pid in ids:
        out_path = AUDIT / "subagent-out/personality" / f"{pid}.json"
        if not out_path.exists():
            raise FileNotFoundError(out_path)
        subprocess.run([sys.executable, str(AUDIT / "validate.py"), "personality", pid], cwd=ROOT, check=True)
        answers = load_json(out_path)
        vector = compute_vector(answers)
        by_id[pid]["vector"] = {axis: vector[axis] for axis in AXIS_ORDER}
        ans_dest = AUDIT / "answers/personality" / f"{pid}.json"
        ans_dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(out_path, ans_dest)
        out_path.unlink(missing_ok=True)
        if pid in state["personality"]["pending"]:
            state["personality"]["pending"].remove(pid)
        if pid not in state["personality"]["done"]:
            state["personality"]["done"].append(pid)
            state["personality"]["totalProfiles"] += 1
        print(f"merged: {pid}")

    save_json(PROFILES, profiles)
    state["lastUpdated"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    save_json(STATE_PATH, state)


def next_batch(n: int) -> list[str]:
    state = load_json(STATE_PATH)
    return state["personality"]["pending"][:n]


def cmd_prepare(args: argparse.Namespace) -> None:
    by_id = manifest_by_id()
    ids = args.ids or next_batch(args.batch_size)
    for pid in ids:
        append_personality(by_id[pid])


def cmd_prompts(args: argparse.Namespace) -> None:
    by_id = manifest_by_id()
    ids = args.ids or next_batch(args.batch_size)
    for pid in ids:
        generate_prompt(pid, by_id[pid])


def cmd_merge(args: argparse.Namespace) -> None:
    ids = args.ids or []
    if not ids:
        raise SystemExit("--ids required for merge")
    merge_ids(ids)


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
