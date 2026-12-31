"""Tractor beam held on a cluster of small asteroids."""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from stage import boot, finish, js, progression  # noqa: E402


def run(driver):
    boot(driver, 3003)
    js(driver, """
        __mkt.applyProgression(arguments[0]);
        __mkt.startLevel();
        const target = __mkt.densestAsteroid(300, a => !a.isHazard && a.radius < 30);
        __mkt.placeFacing(target.x, target.y, 200, Math.PI * -0.15);
        __mkt.hold('keyF', true);
        __mkt.advance(900);
    """, progression("midgame"))
    finish(driver)
