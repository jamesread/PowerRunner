"""Shared helpers for the per-screenshot setup scripts.

Injects stage.js into the page, waits for the game to boot, freezes the
real-time loop, seeds the RNG and applies the fictional progression from
seed/progression.json.
"""
import json
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
SEED_DIR = HERE.parent / "seed"
STAGE_JS = (HERE / "stage.js").read_text()


def progression(name):
    return json.loads((SEED_DIR / "progression.json").read_text())[name]


def boot(driver, seed):
    deadline = time.time() + 30
    while time.time() < deadline:
        # Pass the "Press Enter to begin" gate the way a player would.
        driver.execute_script(
            "const b = window.phaserGame && window.phaserGame.scene.getScene('boot');"
            " if (b && b.awaitingEnter) { b.activateEnter(); }"
        )
        ready = driver.execute_script(
            "return !!(window.phaserGame && window.phaserGame.isBooted &&"
            " window.phaserGame.scene.getScene('mothership') &&"
            " window.phaserGame.scene.getScene('mothership').sys.isActive());"
        )
        if ready:
            break
        time.sleep(0.25)
    else:
        raise RuntimeError("game did not boot")
    driver.execute_script(STAGE_JS)
    driver.execute_script("__mkt.freeze(); __mkt.seed(arguments[0]);", seed)


def js(driver, code, *args):
    return driver.execute_script(code, *args)


def finish(driver):
    """Draws one last fixed frame so the canvas holds the staged state."""
    driver.execute_script("__mkt.advance(17);")
