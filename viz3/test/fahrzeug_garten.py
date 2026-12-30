# E5.2: the neighbour vehicles (tractor + trailer) are deferred in garden mode – built only at first need
# (the "Zum Traktor" action / a mode that needs them), exactly once; after the build the winch and the crane work
# as before. Outside garden mode (world, drive) everything builds at import, as it does today.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 8951 --serve fahrzeug_garten
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
ck = lib.Checks('fahrzeug_garten')

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1366, 768, errs)
    E = pg.evaluate

    # --- garden: deferred at first, then built exactly once, winch + crane ready afterwards ---
    lib.garten(pg, port, '?gg=1')
    ck('deferred: no tractor, no trailer before first need',
       E('!window.TRACTOR2 && !window.TRAILER'))

    # V64: the planner's data bring the trailer before anybody asked for the tractor (gplan:daten) – it has no place yet and is not to be seen
    # (it stood at the drawing's origin, in the middle of the garden, whenever the page was opened with ?modus=garten)
    E('window.ensureTrailer(); 0')
    ck('trailer without a tractor: not to be seen, in nobody\'s way', E('!TRAILER.g.visible && !TRAILER.placed'))
    # first need: the "Zum Traktor" action / a mode that needs them -> build both, once
    E('window.ensureTractor(); window.ensureTrailer(); 0')
    ck('… with the tractor it is coupled behind it, at home', E('TRAILER.g.visible && TRAILER.placed && Math.hypot(TRAILER.st.x - TRACTOR2.st.x, TRAILER.st.y - TRACTOR2.st.y) < 9'), E('JSON.stringify([TRAILER.st.x, TRAILER.st.y, TRACTOR2.st.x, TRACTOR2.st.y])'))
    ck('built: tractor and trailer exist after the first need',
       E('!!window.TRACTOR2 && !!window.TRAILER'))
    ck('built exactly once: ensureTractor/ensureTrailer are idempotent (same object, no second build)',
       E('window.ensureTractor() === window.TRACTOR2 && window.ensureTrailer() === window.TRAILER'))

    # the winch is part of the tractor and is ready after the build
    ck('winch ready: the tractor carries a built winch (group + mats)',
       E('!!(window.TRACTOR2.model && window.TRACTOR2.model.winch && window.TRACTOR2.model.winch.g && window.TRACTOR2.model.winch.mats)'))
    # the crane is built with the trailer and attached to it
    ck('crane ready: the crane is built, attached to the trailer, and can act',
       E('!!(window.KRAN && typeof window.KRAN.start === "function" && window.KRAN.root && window.TRAILER.g && window.KRAN.root.parent === window.TRAILER.g)'))
    ck('winch tool loaded (winde) and crane tool loaded (kran)',
       E('!!window.WINDE && !!window.KRAN'))

    # --- world (no ?gg): everything builds at import, as today ---
    lib.boot(pg, port, '')
    ck('world mode: tractor and trailer built at import (unchanged behaviour)',
       E('!!window.TRACTOR2 && !!window.TRAILER'))
    ck('world mode: winch and crane ready at import (unchanged behaviour)',
       E('!!(window.TRACTOR2.model && window.TRACTOR2.model.winch) && !!window.KRAN'))

    lib.shot(pg, lib.out('fahrzeug_garten'), 'garten_baut')
    ck.errors(errs)
    ck.done()
