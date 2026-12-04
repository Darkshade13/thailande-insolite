# V13.1 — Contrôle qualité

Tests isolés avec données fictives, sans accès à Supabase ni navigateur réel.

- budget / amount 0: OK
- budget / amount 12.34: OK
- budget / amount 12.34: OK
- budget / amount -1: OK
- budget / amount null: OK
- budget / amount : OK
- budget / amount NaN: OK
- budget / amount Infinity: OK
- budget / amount 12.345: OK
- budget / amount 10000000000: OK
- budget / paid: OK
- budget / partial: OK
- budget / unpaid: OK
- budget / unknown: OK
- budget / overpaid: OK
- budget / currency: OK
- budget / sum and split: OK
- dates / 2027-02-28: OK
- dates / 2028-02-29: OK
- dates / 2027-02-29: OK
- dates / 2027-02-30: OK
- dates / 2027-13-01: OK
- dates / explicit end: OK
- dates / nights: OK
- dates / invalid arrival: OK
- dates / no invented day: OK
- dates / recorded endpoints: OK
- schedule / valid: OK
- schedule / invalid: OK
- schedule / overlap: OK
- schedule / adjacent: OK
- backup / valid: OK
- backup / invalid date: OK
- backup / duplicate: OK
- backup / bad status: OK

Syntaxe des scripts et empreintes CSP : OK. Tests de bout en bout, sauvegarde cryptographique sur téléphone et contrôle des politiques Supabase : non réalisés.
