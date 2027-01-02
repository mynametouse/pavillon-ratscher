#!/usr/bin/env bash
# cloudflare.sh <folder> [test|offen]: builds one of the planner's two websites into <folder> and puts it online at Cloudflare: the one of the product test (docs/planer/erprobung.md) or the
# public one (docs/planer/konten.md). On the first time it makes the project and the databases, kept inside the EU: gartenprobe with the answers of the test, gartenkonten with the accounts,
# which both sites share, gartendinge with the things that were built after pictures (test only: dienst/dinge.js). The tables are made by the services themselves. Needs in the environment:
# CLOUDFLARE_API_TOKEN (Pages and D1, both „Edit“); FASSUNG which version this is
set -euo pipefail
cd "$(dirname "$0")/../.."
P="${1:?folder}" SEITE="${2:-test}"
case "$SEITE" in test) N=gartenprobe ;; offen) N=mein-gartenplaner ;; *) echo "test or offen?"; exit 1 ;; esac
export SEITE WRANGLER_SEND_METRICS=false WRANGLER_HIDE_BANNER=true
W="npx --yes wrangler@4.177.0"
# whose account: the key knows it, as a rule
if [ -z "${CLOUDFLARE_ACCOUNT_ID:-}" ]; then
  CLOUDFLARE_ACCOUNT_ID=$(curl -s --max-time 30 -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" https://api.cloudflare.com/client/v4/accounts | python3 -c "import json, sys; L = json.load(sys.stdin).get('result') or []; print(L[0]['id'] if len(L) == 1 else '')" || true)
  [ -n "$CLOUDFLARE_ACCOUNT_ID" ] || { echo "::error title=Cloudflare::Der Schlüssel gilt nicht, oder er sagt nicht, zu welchem Konto er gehört (Secret CLOUDFLARE_ACCOUNT_ID anlegen)"; exit 1; }
  export CLOUDFLARE_ACCOUNT_ID
fi
# (what wrangler lists, whatever the columns are called: the row that has this name in it)
zeile() { python3 -c "import json, sys; L = json.load(sys.stdin); print(json.dumps(next((d for d in L if '$1' in map(str, d.values())), {})))"; }
kennung() { $W d1 list --json | zeile "$1" | python3 -c "import json, sys; print(json.load(sys.stdin).get('uuid', ''))"; }
adresse() { $W pages project list --json | zeile "$N" | grep -oE '[a-z0-9-]+\.pages\.dev' | head -1 || true; }
# a database, made if there is none yet → its number; where does it lie? (the privacy page promises the EU)
datenbank() {
  local i; i=$(kennung "$1")
  if [ -z "$i" ]; then $W d1 create "$1" --jurisdiction eu > /dev/null; i=$(kennung "$1"); fi
  [ -n "$i" ] || { echo "::error title=Cloudflare::Die Datenbank $1 lässt sich nicht anlegen" >&2; return 1; }
  ($W d1 list --json | zeile "$1"; $W d1 info "$1" --json 2>/dev/null || true) | python3 -c "
import json, re, sys
t = sys.stdin.read(); w = ' '.join(sorted(set(k + '=' + str(v) for k, v in re.findall(r'\"(jurisdiction|running_in_region|region|num_tables|file_size|database_size)\"\s*:\s*\"?([^\",}]+)', t)))); print('::notice title=Datenbank $1::' + w, file=sys.stderr)
sys.exit(0 if 'jurisdiction=eu' in w else 1)" || { echo "::error title=Cloudflare::Die Datenbank $1 liegt nicht nachweislich in der EU" >&2; return 1; }
  echo "$i"
}
# (without the library of rebuilt things the site is what it was before: then it stays closed, and nothing waits for it)
DB_ID='' DINGE_ID=ohne; if [ "$SEITE" = test ]; then DB_ID=$(datenbank gartenprobe); DINGE_ID=$(datenbank gartendinge) || { DINGE_ID=ohne; echo "::warning title=Bibliothek::Ohne die Datenbank gartendinge bleibt die Bibliothek der nachgebauten Dinge zu."; }; fi
KONTEN_ID=$(datenbank gartenkonten)
A=$(adresse)
if [ -z "$A" ]; then $W pages project create "$N" --production-branch main --compatibility-date 2026-12-01 > /dev/null; A=$(adresse); fi
[ -n "$A" ] || { echo "::error title=Cloudflare::Das Projekt $N lässt sich nicht anlegen"; exit 1; }
ADRESSE="https://$A" DB_ID="$DB_ID" DINGE_ID="$DINGE_ID" KONTEN_ID="$KONTEN_ID" python3 viz3/planer/erprobung/bauen.py "$P"
# the key for exact copies of things out of pictures (erprobung/dienst/nachbau.js): Falko lays it down as a secret of this repository, it goes to the test site only and nobody can read it there
if [ "$SEITE" = test ] && [ -n "${ANTHROPIC_API_KEY:-}" ]; then
  printf '%s' "$ANTHROPIC_API_KEY" | tr -d '[:space:]' | $W pages secret put ANTHROPIC_API_KEY --project-name "$N" > /dev/null && echo "::notice title=Nachbau::Der Schlüssel für Claude liegt bei der Testseite." || echo "::warning title=Nachbau::Der Schlüssel für Claude ließ sich nicht ablegen."
elif [ "$SEITE" = test ]; then echo "::warning title=Nachbau::Das Secret ANTHROPIC_API_KEY fehlt, „Genau nachbauen“ bleibt zu."; fi
# the keys for the pictures of Pixabay and Pexels (erprobung/dienst/bildsuche.js), the same way; the search asks whom it has a key for, and without any the free collections only
for H in Pixabay Pexels; do
  K="${H^^}_API_KEY"
  if [ "$SEITE" = test ] && [ -n "${!K:-}" ]; then
    printf '%s' "${!K}" | tr -d '[:space:]' | $W pages secret put "$K" --project-name "$N" > /dev/null && echo "::notice title=Bildsuche::Der Schlüssel für $H liegt bei der Testseite." || echo "::warning title=Bildsuche::Der Schlüssel für $H ließ sich nicht ablegen."
  fi
done
# the key for the mails to the testers (konto/dienst/briefe.js): both sites have it, because one signs up on the public one and Falko invites on the other
if [ -n "${BREVO_API_KEY:-}" ]; then
  printf '%s' "$BREVO_API_KEY" | tr -d '[:space:]' | $W pages secret put BREVO_API_KEY --project-name "$N" > /dev/null && echo "::notice title=E-Mails::Der Schlüssel für Brevo liegt bei der Seite." || echo "::warning title=E-Mails::Der Schlüssel für Brevo ließ sich nicht hinterlegen."
  case "$(printf '%s' "$BREVO_API_KEY" | tr -d '[:space:]' | cut -c1-9)" in xkeysib-*) ;; *) echo "::warning title=E-Mails::Das ist kein API-Schlüssel von Brevo (er beginnt mit xkeysib-, ein SMTP-Schlüssel mit xsmtpsib-)." ;; esac
else echo "::notice title=E-Mails::Das Secret BREVO_API_KEY fehlt noch, Falko lädt aus seinem eigenen Postfach ein."; fi
(cd "$P" && $W pages deploy --project-name "$N" --branch main --commit-dirty=true | tail -3)
# does it answer, with its databases?
for i in $(seq 1 24); do
  S=$(curl -s --max-time 20 "https://$A/api/ich" || true)
  if echo "$S" | grep -q "\"seite\":\"$SEITE\""; then echo "::notice title=$([ "$SEITE" = test ] && echo Testseite || echo 'Öffentliche Seite')::https://$A $S"; exit 0; fi
  sleep 5
done
echo "::error title=Cloudflare::https://$A antwortet nicht: $(echo "$S" | cut -c1-200)"
exit 1
