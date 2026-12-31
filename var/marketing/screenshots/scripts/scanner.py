"""Scanner pulse sweeping outwards and revealing asteroid minerals."""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from stage import boot, finish, js, progression  # noqa: E402


def run(driver):
    boot(driver, 4004)
    js(driver, """
        __mkt.applyProgression(arguments[0]);
        __mkt.startLevel();
        const target = __mkt.densestAsteroid(700, a => !a.isHazard);
        __mkt.placeFacing(target.x, target.y, 260, Math.PI * -0.5);
        __mkt.hold('keyQ', true);
        __mkt.advance(2050);
        __mkt.hold('keyQ', false);
        __mkt.advance(450);
    """, progression("midgame"))
    finish(driver)
