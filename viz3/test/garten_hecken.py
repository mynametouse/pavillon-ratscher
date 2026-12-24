# garten-echt (E4.7): the hedge as a leaf wall - fill bushes (1.6-2.4 m) between the main bushes (2.6-3.4 m), capped at 30 % more;
# pictures: bird's-eye 74 m (15 July), on foot 6 m at the south belt (15 January) - both on a belt that carries fill.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9077 --serve garten_hecken
import sys, os, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

port = sys.argv[1]
OUT = lib.out("garten_hecken")
ck = lib.Checks("garten_hecken")

with lib.browser() as b:
    errs = []
    pg = lib.page(b, 1280, 760, errs, tier="schnell")
    E = pg.evaluate
    J = lambda js: json.loads(pg.evaluate("JSON.stringify(" + js + ")"))

    def steps(n=4, dt=0.05):
        for _ in range(n):
            E(f"GAME.step({dt})")

    def raf(n=2):
        for _ in range(n):
            E("new Promise(r => requestAnimationFrame(() => r()))")

    def pic(day, el, r, tgt, name):
        E(f"LAUBJAHR.setze({day})")
        steps(8)
        E(f"GAME.orbit(0, {el}, {r}, [{tgt[0]}, {tgt[1]}, {tgt[2]}])")
        steps(6)
        raf()
        lib.shot(pg, OUT, name)

    try:
        lib.boot(pg, port, "?modus=garten")
        steps(6)
        time.sleep(0.5)
        steps(4)
        raf()
        H = J("window.HECKEN || null")
        cap = H and H["vor"] > 0 and H["fill"] > 0 and H["nach"] >= H["vor"] and H["nach"] <= H["vor"] * 1.3 and H["fill"] <= H["vor"] * 0.3
        ck("die Hecke steht, die Fuellung passiert und bleibt unter der 30-%-Kostenkappe", cap, json.dumps(H))
        pic(196, 40, 74, [-6, -36, 1], "a_hecke_vogel_74m_15juli")
        pic(15, 8, 6, [10, -42, 1.2], "b_hecke_zufuss_6m_15januar")
        E("LAUBJAHR.setze()")
        steps(4)
    except Exception as ex:
        ck("der Test lief bis zum Ende", False, repr(ex)[:300])
        try:
            lib.shot(pg, OUT, "x_fehler")
        except Exception:
            pass
    ck.errors(errs, ignore=("Texture marked for update", "Failed to load resource"))
sys.exit(ck.done())
