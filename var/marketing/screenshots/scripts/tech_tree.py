"""Mothership tech tree after a fictional mid-game progression."""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from stage import boot, finish, js, progression  # noqa: E402


def run(driver):
    boot(driver, 1001)
    js(driver, "__mkt.applyProgression(arguments[0]); __mkt.restartMothership();", progression("midgame"))
    # Focus an affordable upgrade so its cost is highlighted in the HUD.
    js(driver, """
        const m = __mkt.scene('mothership');
        const btn = m.getShopItemsByTechId()['drillYield'].button;
        m.setSelectedMenuButtonIndex(m.menuButtons.indexOf(btn));
        __mkt.advance(1500);
    """)
    finish(driver)
