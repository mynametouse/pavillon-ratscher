# (no test) pictures for the eye in the planner's browser tests: nothing a test may fail over. Without a graphics card (GitHub) a picture of the page waits behind frames that pile
# up (docs/planer/formen.md, „Prüfen“): in the 3D garden lib.page_shot, which asks for one frame and gives up in time; also leave out the birds there (&novoegel), they want
# every single frame.
import os
import lib
def bild(pg, ordner, name):
    if pg.evaluate("!!(window.GAME && GAME.shot)"): return lib.page_shot(pg, ordner, name)
    try: pg.screenshot(path=os.path.join(ordner, name + '.png'), timeout=40000); return True
    except Exception as e: print('note no picture', name, repr(e)[:120], flush=True); return False
