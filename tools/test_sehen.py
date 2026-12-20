#!/usr/bin/env python3
"""Tests for tools/sehen.py without a model: no network, no images.
frage, finde_host, waehle, b64_url are stubs; checked are main() (empty answer ->
code 1 + hint on stderr, text -> code 0) and MAX_TOKENS (default 2000, overridable
via the SEHEN_MAX_TOKENS environment variable)."""
import contextlib, importlib.util, io, os, sys, unittest
from pathlib import Path

TOOLS = Path(__file__).resolve().parent
HINT = 'Fehler: leere Antwort, SEHEN_MAX_TOKENS erhöhen'
def load(name):
    """Load sehen.py as a fresh module (MAX_TOKENS is fixed at import time)."""
    spec = importlib.util.spec_from_file_location(name, TOOLS / 'sehen.py')
    mod = importlib.util.module_from_spec(spec)
    sys.modules[name] = mod
    spec.loader.exec_module(mod)
    return mod
def main_rc(antwort):
    """Run main() with stubs; returns (code, stdout, stderr)."""
    main_rc.n = getattr(main_rc, 'n', 0) + 1
    mod = load('sehen_%d' % main_rc.n)
    mod.finde_host = lambda: 'http://stub'
    mod.waehle = lambda base: ('stub', [])
    mod.b64_url = lambda d: 'data:image/png;base64,AAAA'
    mod.frage = lambda *a, **kw: antwort
    out, err = io.StringIO(), io.StringIO()
    with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
        rc = mod.main(['bild.png', 'Frage?'])
    return rc, out.getvalue(), err.getvalue()
class MainTest(unittest.TestCase):
    def test_leere_antwort_gibt_code_1_und_hint_auf_stderr(self):
        rc, out, err = main_rc('')
        self.assertEqual(rc, 1); self.assertEqual(out, '')
        self.assertIn(HINT, err)
    def test_leerzeichen_antwort_zählt_wie_leer(self):
        rc, out, err = main_rc(' \n\t ')
        self.assertEqual(rc, 1); self.assertIn(HINT, err)
    def test_none_antwort_zählt_wie_leer(self):
        rc, out, err = main_rc(None)
        self.assertEqual(rc, 1); self.assertIn(HINT, err)
    def test_text_antwort_gibt_code_0_und_text_auf_stdout(self):
        rc, out, err = main_rc('Zwei Figuren: rot und blau.')
        self.assertEqual(rc, 0)
        self.assertEqual(out, 'Zwei Figuren: rot und blau.\n'); self.assertEqual(err, '')
class MaxTokensTest(unittest.TestCase):
    def test_standard_2000_und_umgebungsvariable_gilt(self):
        os.environ.pop('SEHEN_MAX_TOKENS', None)
        self.assertEqual(load('sehen_standard').MAX_TOKENS, 2000)
        os.environ['SEHEN_MAX_TOKENS'] = '777'
        try:
            self.assertEqual(load('sehen_env').MAX_TOKENS, 777)
        finally:
            del os.environ['SEHEN_MAX_TOKENS']
if __name__ == '__main__':
    unittest.main()
