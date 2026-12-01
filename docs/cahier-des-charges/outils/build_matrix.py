"""Construit la matrice de traçabilité et le catalogue de tests du cahier des charges ACADEX,
et contrôle la cohérence des identifiants. Usage : python3 -I build_matrix.py <docs_dir>"""
import re
import sys
from collections import defaultdict, OrderedDict
from pathlib import Path

docs = Path(sys.argv[1])
cdc = docs / "cahier-des-charges"

MODULE_FILES = OrderedDict([
    ("M00_SOCLE_TRANSVERSE.md", "M00 Socle"),
    ("M01_DASHBOARD.md", "M01 Dashboard"),
    ("M02_GESTION_ACADEMIQUE.md", "M02 Académique"),
    ("M03_CENTRE_DOCUMENTAIRE.md", "M03 Documents"),
    ("M04_ASSISTANT_IA.md", "M04 Assistant IA"),
    ("M05_PLANIFICATEUR.md", "M05 Planificateur"),
    ("M06_SUIVI_PROGRES.md", "M06 Progrès"),
    ("M07_EXERCICES_REVISIONS.md", "M07 Exercices"),
    ("M08_MOTEUR_AUTOMATISATION.md", "M08 Automatisation"),
    ("M09_PARAMETRES.md", "M09 Paramètres"),
])

fr_re = re.compile(r"^\| (FR-[A-Z]+-\d{3}) \| (.+?) \| (P[012]) \| (.+?) \|\s*$")
ac_re = re.compile(r"^\| (AC-[A-Z]+-\d{3}) \| (FR-[A-Z]+-\d{3}) \| (.+?) \| (.+?) \| (.+?) \| (TC-[A-Z]+-\d{3}) \| (U|I|E2E|M) \|\s*$")
nfr_re = re.compile(r"^\| (NFR-[A-Z0-9]+-\d{3}) \| (.+?) \| (.+?) \| (AC-NFR-[A-Z0-9]+-\d{3}) : (.+?) \| (P[012]) \| (TC-[A-Z0-9-]+) \|\s*$")
br_re = re.compile(r"^\| (BR-\d{3}) \| (.+?) \| (.+?) \| (.+?) \| (.+?) \| (.+?) \|\s*$")

errors = []
FR, AC, NFR, BR = OrderedDict(), OrderedDict(), OrderedDict(), OrderedDict()

for fname, mod in MODULE_FILES.items():
    for line in (cdc / fname).read_text(encoding="utf-8").splitlines():
        m = fr_re.match(line)
        if m:
            i = m.group(1)
            if i in FR:
                errors.append(f"FR dupliquée {i}")
            FR[i] = dict(text=m.group(2), prio=m.group(3), ref=m.group(4), mod=mod, acs=[])
            continue
        m = ac_re.match(line)
        if m:
            i = m.group(1)
            if i in AC:
                errors.append(f"AC dupliqué {i}")
            AC[i] = dict(fr=m.group(2), given=m.group(3), when=m.group(4), then=m.group(5),
                         tc=m.group(6), level=m.group(7), mod=mod)

for line in (cdc / "EXIGENCES_NON_FONCTIONNELLES.md").read_text(encoding="utf-8").splitlines():
    m = nfr_re.match(line)
    if m:
        NFR[m.group(1)] = dict(text=m.group(2), method=m.group(3), ac=m.group(4), crit=m.group(5),
                               prio=m.group(6), tc=m.group(7))

for line in (cdc / "REGLES_METIER.md").read_text(encoding="utf-8").splitlines():
    m = br_re.match(line)
    if m and m.group(1) != "ID":
        BR[m.group(1)] = dict(text=m.group(2), mods=m.group(3), status=m.group(4), src=m.group(5),
                              tcs=[t.strip() for t in m.group(6).split(",")])

# --- contrôles ---
for a, d in AC.items():
    if d["fr"] not in FR:
        errors.append(f"{a} référence une FR inconnue {d['fr']}")
    else:
        FR[d["fr"]]["acs"].append(a)
    if a.replace("AC-", "TC-") != d["tc"]:
        errors.append(f"{a} : numéro de test incohérent {d['tc']}")
for f, d in FR.items():
    if not d["acs"]:
        errors.append(f"{f} sans critère d'acceptation")

all_tc = {d["tc"] for d in AC.values()} | {d["tc"] for d in NFR.values()}
if len(all_tc) != len(AC) + len(NFR):
    errors.append("TC dupliqués")
for b, d in BR.items():
    for t in d["tcs"]:
        if t not in all_tc:
            errors.append(f"{b} référence un test inconnu {t}")

# Références croisées dans tous les fichiers
defined = set(FR) | set(AC) | set(NFR) | set(BR) | all_tc | {d["ac"] for d in NFR.values()}
all_text = ""
for p in sorted(cdc.glob("*.md")):
    all_text += p.read_text(encoding="utf-8")
main = docs / "CAHIER_DES_CHARGES.md"
if main.exists():
    all_text += main.read_text(encoding="utf-8")
patterns = {
    "ESR": r"\bESR-\d{2}\b", "CAM": r"\bCAM-\d{2}\b", "ECART": r"\bECART-\d{2}\b",
    "H": r"\bH-\d{2}\b", "R": r"\bR-\d{2}\b", "OPEN": r"\bOPEN-\d{3}\b", "AUTO": r"\bAUTO-R\d{2}\b",
}
def_files = {
    "ESR": "CONTRATS_DONNEES_API.md", "CAM": "CONTRATS_DONNEES_API.md",
    "ECART": "ECARTS_ET_DECISIONS_OUVERTES.md", "H": "ECARTS_ET_DECISIONS_OUVERTES.md",
    "R": "ECARTS_ET_DECISIONS_OUVERTES.md", "OPEN": "ECARTS_ET_DECISIONS_OUVERTES.md",
    "AUTO": "M08_MOTEUR_AUTOMATISATION.md",
}
for k, pat in patterns.items():
    src = (cdc / def_files[k]).read_text(encoding="utf-8")
    defs = set(re.findall(r"^\| (" + pat.strip("\\b") + r")", src, re.M))
    if k == "OPEN":
        defs = set(re.findall(r"^\| (OPEN-\d{3})", src, re.M))
    for ref in sorted(set(re.findall(pat, all_text))):
        if ref not in defs:
            errors.append(f"Référence non définie : {ref}")
for pat in [r"\bFR-[A-Z]+-\d{3}\b", r"\bBR-\d{3}\b", r"\bTC-[A-Z0-9-]+-\d{3}\b", r"\bTC-[A-Z]+-\d{3}\b", r"\bNFR-[A-Z0-9]+-\d{3}\b"]:
    for ref in sorted(set(re.findall(pat, all_text))):
        if ref not in defined:
            errors.append(f"Identifiant non défini : {ref}")

# --- génération ---
def esc(s):
    return s.replace("|", "\\|")

prio_count = defaultdict(int)
rows = []
for f, d in FR.items():
    prio_count[("FR", d["prio"])] += 1
    acs = d["acs"]
    rows.append(f"| {f} | {esc(d['text'])} | {d['mod']} | {d['prio']} | {', '.join(acs)} | {', '.join(AC[a]['tc'] for a in acs)} |")
nfr_rows = []
for n, d in NFR.items():
    prio_count[("NFR", d["prio"])] += 1
    nfr_rows.append(f"| {n} | {esc(d['text'])} | Transverse | {d['prio']} | {d['ac']} | {d['tc']} |")
br_rows = []
for b, d in BR.items():
    br_rows.append(f"| {b} | {esc(d['text'])} | {d['mods']} | {d['status']} | — | {', '.join(d['tcs'])} |")

level_count = defaultdict(int)
for d in AC.values():
    level_count[d["level"]] += 1

header = "| ID | Exigence | Module | Priorité | Critère d'acceptation | Test associé |\n| :--- | :--- | :--- | :--- | :--- | :--- |"
summary = [
    "| Indicateur | Valeur |", "| :--- | :--- |",
    f"| Exigences fonctionnelles (FR) | {len(FR)} (P0 : {prio_count[('FR','P0')]}, P1 : {prio_count[('FR','P1')]}, P2 : {prio_count[('FR','P2')]}) |",
    f"| Exigences non fonctionnelles (NFR) | {len(NFR)} (P0 : {prio_count[('NFR','P0')]}, P1 : {prio_count[('NFR','P1')]}) |",
    f"| Règles métier (BR) | {len(BR)} |",
    f"| Critères d'acceptation (AC) | {len(AC) + len(NFR)} ({len(AC)} fonctionnels + {len(NFR)} non fonctionnels) |",
    f"| Cas de test (TC) | {len(all_tc)} (U : {level_count['U']}, I : {level_count['I']}, E2E : {level_count['E2E']}, M : {level_count['M']}, NFR : {len(NFR)}) |",
    f"| Exigences FR sans critère | {sum(1 for d in FR.values() if not d['acs'])} |",
]

matrix = f"""# Matrice de traçabilité

> Annexe du [Cahier des charges](../CAHIER_DES_CHARGES.md). **Document généré** à partir des annexes par `outils/build_matrix.py` : ne pas éditer à la main, modifier les annexes sources puis régénérer.
> Chaîne de traçabilité : **Exigence (FR / NFR / BR) → Critère d'acceptation (AC) → Cas de test (TC)**. Le détail « Étant donné / Quand / Alors » de chaque AC est dans l'annexe du module ; le catalogue des TC dans [CRITERES_ACCEPTATION_ET_TESTS §5](./CRITERES_ACCEPTATION_ET_TESTS.md#5-catalogue-des-cas-de-test).

## 1. Synthèse

{chr(10).join(summary)}

## 2. Exigences fonctionnelles

{header}
{chr(10).join(rows)}

## 3. Exigences non fonctionnelles

{header}
{chr(10).join(nfr_rows)}

## 4. Règles métier

Le critère d'acceptation d'une règle métier est son énoncé même ; elle est vérifiée par les tests listés.

| ID | Règle | Modules | Statut | Critère d'acceptation | Tests associés |
| :--- | :--- | :--- | :--- | :--- | :--- |
{chr(10).join(br_rows)}
"""
(cdc / "MATRICE_TRACABILITE.md").write_text(matrix, encoding="utf-8")

cat_rows = ["| TC | Vérifie | Exigence | Module | Priorité | Niveau | Scénario (Étant donné / Quand / Alors) |",
            "| :--- | :--- | :--- | :--- | :--- | :--- | :--- |"]
for a, d in AC.items():
    pr = FR[d["fr"]]["prio"] if d["fr"] in FR else "?"
    scen = f"Étant donné {d['given']} ; quand {d['when']} ; alors {d['then']}"
    cat_rows.append(f"| {d['tc']} | {a} | {d['fr']} | {d['mod']} | {pr} | {d['level']} | {esc(scen)} |")
for n, d in NFR.items():
    cat_rows.append(f"| {d['tc']} | {d['ac']} | {n} | Transverse | {d['prio']} | NFR | {esc(d['method'])} → {esc(d['crit'])} |")

crit_path = cdc / "CRITERES_ACCEPTATION_ET_TESTS.md"
crit = crit_path.read_text(encoding="utf-8")
crit = re.sub(r"<!-- CATALOGUE:START -->.*<!-- CATALOGUE:END -->",
              "<!-- CATALOGUE:START -->\n" + "\n".join(cat_rows) + "\n<!-- CATALOGUE:END -->",
              crit, flags=re.S)
crit_path.write_text(crit, encoding="utf-8")

if main.exists():
    mt = main.read_text(encoding="utf-8")
    mt = re.sub(r"<!-- COMPTES:START -->.*<!-- COMPTES:END -->",
                "<!-- COMPTES:START -->\n" + "\n".join(summary) + "\n<!-- COMPTES:END -->", mt, flags=re.S)
    mt = re.sub(r"Référentiel central de \*\*\d+ règles\*\*", f"Référentiel central de **{len(BR)} règles**", mt)
    main.write_text(mt, encoding="utf-8")

print("FR", len(FR), "AC", len(AC), "NFR", len(NFR), "BR", len(BR), "TC", len(all_tc))
print(dict(prio_count))
print(dict(level_count))
if errors:
    print("\nERREURS :")
    for e in errors:
        print(" -", e)
    sys.exit(1)
print("OK : aucune incohérence d'identifiants")
