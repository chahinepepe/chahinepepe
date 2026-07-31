# Hargraves / Stockyard Creek stream-sediment samples — tracing the source report

**Prepared:** 2026-07-31
**Your search box:** latitude −32.760 to −32.800, longitude 149.390 to 149.440 (near Hargraves, Mid-Western Regional LGA, NSW)
**Sample of interest:** `A 204-1`, type STREAM, Au 2230 ppb, on Stockyard Creek ≈ −32.7789, 149.4183; a second nearby sample ≈ 11 000 ppb Au.

---

## ⚠️ Read this first — why the five answers are not filled in

The plan was to (1) query the NSW Geological Survey's public map service for every
sample in your box, read off the report number attached to each point, then
(2) open that report in DIGS and read it. **I was not able to run those steps from
this environment, and I have not guessed the answers, because your instructions
(rightly) forbid inventing numbers.**

This session runs inside a locked-down remote sandbox whose **network policy blocks
all outbound internet except a search engine**. I verified this three separate ways:

- `curl https://spatial.industry.nsw.gov.au/...` → proxy rejected it: `403 CONNECT tunnel failed (policy denial)`
- `curl https://digs.geoscience.nsw.gov.au/` and `search.geoscience.nsw.gov.au` → same `403`
- Even `curl https://example.com` and the built-in page-fetch tool on `example.com` → `403`

So the ArcGIS REST query (Step 1), the DIGS lookup (Step 2/3) and the PDF downloads
(Step 4) simply cannot reach their servers from here. A keyword **web search** is the
only outside channel that works, and it returns short snippets — not the map-service
data, not the DIGS record, and not the report text.

**What this means for you:** the actual answers are all obtainable — the data is public —
but they have to be fetched from a machine with normal internet. I've written a
ready-to-run script, `fetch_hargraves_data.sh`, that performs exactly the intended
steps and *discovers* the real service/layer paths rather than assuming them. Run it on
your laptop (needs `curl` plus `jq` or `python3`) and it will produce the verified
sample list and the report number(s). See **"How to finish this"** near the bottom.

Everything below is split into **(A) what a web search could establish** and
**(B) what remains unconfirmed** — kept strictly separate so you can trust the line.

---

## The five questions

> None of these can be answered *from the source report* yet, because the report
> could not be retrieved (see above). Here is the honest status of each.

### 1. Sampling method — fine-fraction vs panned concentrate vs BLEG *(YOUR TOP PRIORITY)*
**Not confirmed.** This is written in the source report's methods section and/or is
stored in a field of the map-service record; both are behind the blocked network.
*Un-verified context, NOT an answer:* stream-sediment values as high as **2 230 and
11 000 ppb Au (≈ 2.2 and 11 grams per tonne)** are very high for a routine
minus-80-mesh *fine-fraction* survey and are more typical of a **panned heavy-mineral
concentrate** or a **BLEG (bulk-leach extractable gold)** result — but I am flagging
this only as the kind of thing to check, not as a finding. Do not rely on it. The
report's own methods paragraph settles it, and the map-service usually records the
sample medium in a field (something like `SAMPLE_TYPE` / `MEDIUM` / `SIZE_FRACTION`).

### 2. Assay method and detection limits
**Not confirmed.** Also lives in the report's methods section (and often an assay
certificate appendix). Common historic setups were fire-assay or aqua-regia digestion
with AAS/ICP finish, but the specific lab, method code and lower detection limit for
*this* survey must be read from the report — not assumed.

### 3. CSV of every sample in your box
**Not retrieved.** `samples.csv` (delivered alongside this file) currently contains
**only the two/three points you already supplied**, each clearly marked
`provenance = User-supplied`. I did **not** fabricate the rest of the survey. Running
`fetch_hargraves_data.sh` populates the full list with verified IDs, coordinates and
Au values straight from the map service.

### 4. What the company concluded about the anomaly / where they thought the source was
**Not confirmed.** This is in the report's discussion/conclusions — unreadable from here.

### 5. Whether they followed up (rock chips, soil grids, drilling) and the outcome
**Not confirmed.** Follow-up is usually in the same report or a later annual report for
the same licence; again, requires reading the documents.

---

## (A) What a web search could establish (leads, not the source report)

These are starting points with real URLs, **not** confirmed as the report your sample
came from. No report number is asserted because none could be verified.

| # | Item | What it is | URL | Status |
|---|------|-----------|-----|--------|
| 1 | DIGS search portal | The NSW open-file report system you must search for the report | https://search.geoscience.nsw.gov.au/ | Live portal — could not be queried from here |
| 2 | DIGS (about) | Explains DIGS holds company exploration reports submitted under licence | https://meg.resourcesregulator.nsw.gov.au/geoscience/digs | Verified as description of DIGS |
| 3 | NSW company exploration reports | Landing page for open-file exploration reports | https://www.resources.nsw.gov.au/geological-survey/products-and-data/exploration-reports | Verified as the correct index |
| 4 | Vertex Minerals — Hill End & Hargraves | Current licence holder's project page (EL 6996 / EL 9485 area) | https://vertexminerals.com/hill-end-hargraves/ | Verified as current holder's page |
| 5 | Vertex Minerals — ASX announcements | Where recent references to historic geochem would appear | https://vertexminerals.com/asx-announcements | Live index — not readable from here |
| 6 | Hill End Gold Ltd — historic quarterly (example) | Prior holder; historic activity reports | https://www.marketscreener.com/quote/stock/PURE-ALUMINA-LTD-10353504/news/Hill-End-Gold-Limited-March-Quarterly-Activities-Report-3-53-MB-14302723/ | Verified this document exists; not read |
| 7 | "Mining History of the Northeast Lachlan–Macquarie Region, NSW" | Academic review covering Hargraves/Meroo goldfield context | https://www.researchgate.net/publication/365842908_Mining_History_of_the_Northeast_Lachlan-Macquarie_Region_New_South_Wales | Verified exists; background only |
| 8 | Wikipedia — Hargraves, NSW | Confirms gold on Meroo & Louisa creeks; settlement history | https://en.wikipedia.org/wiki/Hargraves,_New_South_Wales | Background only |

**Tenement facts corroborated by search (consistent with what you already knew):**
- EL 6996 (Hargraves) is held by **Vertex Minerals** and covers gold-mineralised
  structures ~30 km SW of Mudgee, incl. the "Big Nugget Hill" structure —
  https://vertexminerals.com/hill-end-hargraves/
- **Hill End Gold Limited** is a historic holder in the district — search result #6 above.
- The `A 204-1` style **letter-number field code** is a company's own sample-numbering
  scheme; the map service ties each such point to the DIGS report the company lodged.
  The report number is the key that unlocks everything — but it must be read from the
  map-service record, which I could not query.

*Sources for section A:* the URLs in the table plus the DPI DIGS index at
https://www.resources.nsw.gov.au/geological-survey/products-and-data/exploration-reports

---

## (B) What remains unconfirmed (the actual deliverables)

- The **DIGS report number(s)** for the survey containing `A 204-1`.
- The **report title, author, company and year**, and its **download URL**.
- Whether the report is **open-file or still confidential** (and if confidential, the
  date it becomes open — this is printed on the DIGS record).
- The **sampling method**, **assay method** and **detection limits** (Questions 1 & 2).
- The **full sample list** in your box (Question 3).
- The company's **conclusions** and any **follow-up** work (Questions 4 & 5).

---

## How to finish this (5 minutes on a normal internet connection)

A script is included: **`fetch_hargraves_data.sh`**. It is written to *discover* the
real endpoints rather than assume them, so it stays honest even if the service layout
differs from the task's description.

```bash
# needs: curl, and jq (preferred) or python3
./fetch_hargraves_data.sh
```

What it does, in order:
1. **Lists** the ArcGIS root at `https://spatial.industry.nsw.gov.au/arcgis/rest/services`
   and every folder, and greps for a geochemistry/`surfassay` service — no path is
   hard-coded.
2. Prints the layer's **field list** so you can see the real name of the report-reference
   field (e.g. `REPORTNO` / `GS_REPORT` / `SOURCE`).
3. **Queries your exact box** (`geometry=149.390,-32.800,149.440,-32.760`, `inSR=4326`,
   `outFields=*`, `f=json`) and saves the raw JSON to `./data/box_samples.json`.
4. Prints the **distinct report numbers** found in the box.
5. Gives the **DIGS search URLs** for each report number and for your keyword fallbacks
   (`Hargraves`, `Stockyard Creek`, `Louisa Creek`, `Meroo`, `stream sediment`,
   `EL 6996`, `EL 9485`).
6. Shows the `curl` + `pdftotext` commands to pull each report PDF into `./reports/`
   and read it.

After step 4 you will have the verified report number; steps 5–6 get you the PDF, and
the PDF answers Questions 1, 2, 4 and 5. Step 3's JSON answers Question 3 — I can then
turn that JSON into the finished `samples.csv` for you.

**Alternative if you can't run scripts:** open
`https://search.geoscience.nsw.gov.au/` in a browser and search `Hargraves` +
`stream sediment`, or paste the map-service query URL that the script prints into the
browser — both are public and need no login.

---

## Confidence and gaps

**Confident (verified this session):**
- The network in this environment blocks the required servers (reproduced 3×; see top).
- DIGS is the correct system, at `search.geoscience.nsw.gov.au` /
  `digs.geoscience.nsw.gov.au`, and is where the report lives.
- Vertex Minerals is the current EL 6996 / EL 9485 holder; Hill End Gold is a historic
  holder — consistent with what you supplied.

**Could NOT confirm (network-blocked, not guessed):**
- The source **report number, title, author, company, year, and whether it is open-file
  or still confidential** (and any embargo date).
- The **sampling method** (fine-fraction / panned concentrate / BLEG) — Question 1,
  your top priority. *The 2 230 / 11 000 ppb values hint at a concentrate or BLEG method,
  but this is only a hint to check, not a confirmed answer.*
- The **assay method and detection limits** — Question 2.
- The **complete sample list** in your box — Question 3. `samples.csv` holds only the
  points you supplied, marked as such.
- The company's **conclusions and interpreted source** — Question 4.
- Any **follow-up program and its outcome** — Question 5.

**Assumptions I deliberately did NOT make:**
- I did not assume an ArcGIS service path, layer id, or field name — the script
  discovers them.
- I did not invent a DIGS report number, report title, or any sample coordinate/value.
- I did not assume the sampling or assay method from the ppb values.

**Files delivered:** `findings.md` (this file), `samples.csv` (user-supplied points
only, labelled), `fetch_hargraves_data.sh` (runnable recipe). The `./data/` and
`./reports/` folders are created for the script's output.
