"""Ship grappled onto an asteroid in a busy part of the field, drilling."""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from stage import boot, finish, js, progression  # noqa: E402


def run(driver):
    boot(driver, 2002)
    js(driver, """
        __mkt.applyProgression(arguments[0]);
        __mkt.startLevel();
        const target = __mkt.densestAsteroid(650, a => !a.isHazard && a.radius > 30);
        __mkt.placeFacing(target.x, target.y, target.radius + 80, Math.PI * 0.25);
        __mkt.grapple(target);
        __mkt.advance(2500);
    """, progression("midgame"))
    finish(driver)
