# the garden generator as the planner's page has it: the modules it is made of, copied and changed by the very lists the page is built with (viz3/planer/naht*.py, applied by
# viz3/planer/bauen3d.py aendere()) – without a bundle and without the website. For the calculation tests in node (viz3/test/unit/planer_entwuerfe*.test.mjs).
#   python3 viz3/test/planer_entwuerfe_kopie.py <target folder>      → <target folder>/src
import glob, os, re, shutil, sys
VIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ziel = os.path.abspath(sys.argv[1])
sys.path.insert(0, os.path.join(VIZ, 'planer'))
sys.argv = ['bauen3d.py', ziel]
import bauen3d, naht
SRC, NEU = os.path.join(VIZ, 'src'), os.path.join(ziel, 'src')
shutil.rmtree(NEU, ignore_errors=True)
shutil.copytree(SRC, NEU, ignore=lambda d, N: [n for n in N if n == 'ersatz'])
for f, liste in naht.TEXT.items():
    p = os.path.join(NEU, f)
    t = bauen3d.aendere(f, bauen3d.lies(p), liste)
    with open(p, 'w', encoding='utf8') as g: g.write(t)
for muster, was, wort in naht.WORTE:
    for f in glob.glob(os.path.join(NEU, muster)):
        t, k = re.subn(was, wort, bauen3d.lies(f), flags=re.M)
        if k:
            with open(f, 'w', encoding='utf8') as g: g.write(t)
print(NEU)
