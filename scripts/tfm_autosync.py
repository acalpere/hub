#!/usr/bin/env python3
"""Manté l'app del TFM al dia amb la memòria (vigilant).

Vigila l'ODT de la memòria i, quan fa una estona que no es desa, la torna a importar
i, si el text ha canviat de debò, en fa commit i push a `main` (que desplega a prod).

- Espera IDLE minuts sense cap desat (per defecte 15) abans d'actuar.
- Com a molt una pujada cada MIN_INTERVAL minuts (per defecte 60).
- Només compara els apartats: desar sense canvis de text no puja res.
- Treballa en un worktree separat basat en origin/main, de manera que el commit només
  porta els dos knowledge.json: el codi a mig fer de la carpeta de treball no s'hi barreja.

Ús:
    python3 scripts/tfm_autosync.py [--once] [--source CAMÍ_ODT]
"""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
import time
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
DEFAULT_SOURCE = Path.home() / "Dropbox/pere/AWS/TFM/Memòria/TFM_PereVilarasau_M3_v3.odt"
WORKTREE = Path(os.environ.get("TFM_SYNC_WORKTREE", Path.home() / ".cache/acalpere-tfm-sync"))
STATE = WORKTREE.parent / "acalpere-tfm-sync.state.json"
BRANCH = os.environ.get("TFM_SYNC_BRANCH", "main")
FILES = ["src/acalpere/tfm/knowledge.json", "frontend/src/tfm/knowledge.json"]
IDLE = float(os.environ.get("TFM_SYNC_IDLE_MIN", "15")) * 60
MIN_INTERVAL = float(os.environ.get("TFM_SYNC_MIN_INTERVAL_MIN", "60")) * 60
POLL = float(os.environ.get("TFM_SYNC_POLL_S", "60"))


def log(msg: str) -> None:
    print(time.strftime("%Y-%m-%d %H:%M:%S"), msg, flush=True)


def git(*args: str, cwd: Path = WORKTREE) -> str:
    result = subprocess.run(["git", *args], cwd=cwd, check=True, capture_output=True, text=True)
    return result.stdout.strip()


def load_state() -> dict:
    try:
        return json.loads(STATE.read_text())
    except (OSError, ValueError):
        return {}


def save_state(state: dict) -> None:
    STATE.parent.mkdir(parents=True, exist_ok=True)
    STATE.write_text(json.dumps(state))


def prepare_worktree() -> None:
    git("fetch", "-q", "origin", BRANCH, cwd=REPO)
    if not (WORKTREE / ".git").exists():
        WORKTREE.parent.mkdir(parents=True, exist_ok=True)
        git("worktree", "prune", cwd=REPO)
        git("worktree", "add", "-q", "--detach", str(WORKTREE), f"origin/{BRANCH}", cwd=REPO)
    git("checkout", "-q", "--detach", f"origin/{BRANCH}")
    git("reset", "-q", "--hard", f"origin/{BRANCH}")


def sections(path: Path) -> object:
    try:
        return json.loads(path.read_text(encoding="utf-8")).get("sections")
    except (OSError, ValueError):
        return None


def sync(source: Path) -> bool:
    """Importa i puja si cal. Retorna True si ha fet push."""
    prepare_worktree()
    before = sections(WORKTREE / FILES[0])
    subprocess.run(
        [sys.executable, str(WORKTREE / "scripts/import_tfm_memory.py"), str(source)],
        cwd=WORKTREE, check=True, capture_output=True, text=True,
    )
    if sections(WORKTREE / FILES[0]) == before:
        git("checkout", "-q", "--", *FILES)
        log("La memòria no té canvis de text: no es puja res.")
        return False
    git("add", "--", *FILES)
    git("commit", "-q", "-m", "TFM: actualitza la memòria", "--", *FILES)
    git("push", "-q", "origin", f"HEAD:{BRANCH}")
    log(f"Memòria actualitzada i pujada a {BRANCH}: es desplegarà en uns minuts.")
    return True


def main() -> None:
    parser = argparse.ArgumentParser()
    default_source = Path(os.environ.get("TFM_SYNC_SOURCE", DEFAULT_SOURCE))
    parser.add_argument("--source", type=Path, default=default_source)
    parser.add_argument(
        "--once", action="store_true", help="importa i puja ara mateix, sense esperar"
    )
    args = parser.parse_args()
    source: Path = args.source.expanduser()

    if args.once:
        sync(source)
        return

    state = load_state()
    log(
        f"Vigilant {source} (espera {IDLE / 60:.0f} min sense desar, "
        f"com a molt cada {MIN_INTERVAL / 60:.0f} min)"
    )
    seen = None
    changed_at = 0.0
    while True:
        try:
            mtime = source.stat().st_mtime
        except OSError:
            mtime = None
        now = time.time()
        if mtime is not None and mtime != seen:
            if seen is not None:
                log("Memòria desada; espero que acabis d'escriure.")
            seen, changed_at = mtime, now
        pending = mtime is not None and mtime != state.get("synced_mtime")
        ready = now - changed_at >= IDLE and now - state.get("last_push", 0) >= MIN_INTERVAL
        if pending and ready:
            try:
                if sync(source):
                    state["last_push"] = time.time()
                state["synced_mtime"] = mtime
                save_state(state)
            except subprocess.CalledProcessError as exc:
                command = " ".join(map(str, exc.cmd))
                detail = (exc.stderr or "").strip()
                log(f"Error ({command}): {detail} — ho torno a provar d'aquí a una estona.")
                changed_at = now  # reintenta després d'un altre període d'espera
        time.sleep(POLL)


if __name__ == "__main__":
    main()
