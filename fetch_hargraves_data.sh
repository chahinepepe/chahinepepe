#!/usr/bin/env bash
###############################################################################
# fetch_hargraves_data.sh
#
# Reproducible "discover-first" recipe for tracing the Hargraves / Stockyard
# Creek stream-sediment samples back to their source exploration report(s).
#
# WHY THIS SCRIPT EXISTS
# ----------------------
# The Claude Code remote environment this was authored in had a locked-down
# network policy: every outbound HTTPS request except a sanctioned search
# backend was rejected by the egress proxy (403 CONNECT tunnel failed). So the
# ArcGIS REST queries and the DIGS PDF downloads could NOT be run there.
#
# Run this on any machine with normal internet access. It does exactly what
# TASK Steps 1-4 asked for, and it DISCOVERS the real service/layer paths
# instead of hard-coding them (per the task's "list the directory rather than
# assume" rule). Nothing here is a guessed endpoint: the script prints what it
# finds so you can verify each hop.
#
# Requirements: bash, curl, and either `jq` (preferred) or python3.
###############################################################################
set -uo pipefail

OUTDIR="./data"
REPORTS="./reports"
mkdir -p "$OUTDIR" "$REPORTS"

# --- Your search box (from the task) -----------------------------------------
# lat -32.760 (north) to -32.800 (south);  lng 149.390 (west) to 149.440 (east)
LAT_N="-32.760"; LAT_S="-32.800"; LNG_W="149.390"; LNG_E="149.440"
# ArcGIS envelope is xmin,ymin,xmax,ymax in the inSR (here WGS84 / 4326):
BBOX="${LNG_W},${LAT_S},${LNG_E},${LAT_N}"

HOST="https://spatial.industry.nsw.gov.au/arcgis/rest/services"

jqget() { # jqget <file> <jq-filter>   (falls back to python if no jq)
  if command -v jq >/dev/null 2>&1; then jq -r "$2" "$1"
  else python3 - "$1" "$2" <<'PY'
import json,sys
d=json.load(open(sys.argv[1]))
# extremely small subset of jq we need is handled inline below instead
print(json.dumps(d)[:2000])
PY
  fi
}

echo "############################################################"
echo "# STEP 1a: list the ArcGIS root services directory"
echo "############################################################"
curl -fsS "${HOST}?f=json" -o "$OUTDIR/root_services.json" \
  && echo "saved $OUTDIR/root_services.json" \
  || { echo "ROOT LISTING FAILED — check the host is reachable"; }

echo
echo "# Folders and services that look geochemistry-related:"
if command -v jq >/dev/null 2>&1; then
  echo "-- folders --"; jq -r '.folders[]?' "$OUTDIR/root_services.json"
  echo "-- services matching geochem/surf/assay --"
  jq -r '.services[]? | "\(.name)\t\(.type)"' "$OUTDIR/root_services.json" \
    | grep -iE 'geochem|surf|assay|sample|min' || echo "(none matched at root; check folders)"
fi

echo
echo "############################################################"
echo "# STEP 1b: search each folder for the surface-geochem layer"
echo "#          (looking for dw_surfassay_mv / Surface Geochemistry)"
echo "############################################################"
# Walk folders, dump each folder's service list, and grep for the layer.
if command -v jq >/dev/null 2>&1; then
  for f in $(jq -r '.folders[]?' "$OUTDIR/root_services.json"); do
    curl -fsS "${HOST}/${f}?f=json" -o "$OUTDIR/folder_${f}.json" 2>/dev/null || continue
    hits=$(jq -r '.services[]? | "\(.name)\t\(.type)"' "$OUTDIR/folder_${f}.json" \
           | grep -iE 'geochem|surfassay|surf_assay|assay|geochemistry')
    if [ -n "$hits" ]; then
      echo ">>> folder '$f' contains:"; echo "$hits"
    fi
  done
fi
echo
echo "ACTION: from the output above, set SERVICE and LAYER below to the real"
echo "        MapServer/FeatureServer path and the numeric layer id, e.g."
echo "        SERVICE='Geoscience/Geochemistry/MapServer'  LAYER=0"
echo

# ---- EDIT THESE TWO LINES once Step 1b prints the real values ---------------
SERVICE="${SERVICE:-}"     # e.g. Geoscience/GeoChem/MapServer  (leave blank to stop here)
LAYER="${LAYER:-}"         # e.g. 0
# -----------------------------------------------------------------------------

if [ -z "$SERVICE" ] || [ -z "$LAYER" ]; then
  echo "SERVICE/LAYER not set yet. Re-run after editing them (or export them)."
  echo "  Example:  SERVICE='...' LAYER=0 ./fetch_hargraves_data.sh"
  exit 0
fi

echo "############################################################"
echo "# STEP 1c: inspect the layer's fields (find the report-ref field)"
echo "############################################################"
curl -fsS "${HOST}/${SERVICE}/${LAYER}?f=json" -o "$OUTDIR/layer_meta.json"
echo "Fields:"
if command -v jq >/dev/null 2>&1; then
  jq -r '.fields[]? | "\(.name)\t\(.type)\t\(.alias)"' "$OUTDIR/layer_meta.json"
fi
echo "Look for a field like REPORTNO / GS_REPORT / SOURCE / REPT_NO / DIGS ..."

echo
echo "############################################################"
echo "# STEP 1d: query all samples in your bounding box (ALL fields)"
echo "############################################################"
QURL="${HOST}/${SERVICE}/${LAYER}/query"
curl -fsS "$QURL" \
  --data-urlencode "geometry=${BBOX}" \
  --data-urlencode "geometryType=esriGeometryEnvelope" \
  --data-urlencode "inSR=4326" \
  --data-urlencode "spatialRel=esriSpatialRelIntersects" \
  --data-urlencode "outFields=*" \
  --data-urlencode "returnGeometry=true" \
  --data-urlencode "outSR=4326" \
  --data-urlencode "f=json" \
  -o "$OUTDIR/box_samples.json"
echo "saved $OUTDIR/box_samples.json"
if command -v jq >/dev/null 2>&1; then
  echo "Feature count: $(jq '.features | length' "$OUTDIR/box_samples.json")"
  echo "Distinct report references in the box:"
  # try several likely field names; edit to the real one from Step 1c
  jq -r '.features[].attributes | (.REPORTNO // .GS_REPORT // .SOURCE // .REPT_NO // .REPORT // empty)' \
     "$OUTDIR/box_samples.json" | sort -u
fi

echo
echo "############################################################"
echo "# STEP 2/3: look up each report number in DIGS"
echo "############################################################"
echo "DIGS search UI (paste in a browser or curl the JSON API behind it):"
echo "  https://search.geoscience.nsw.gov.au/?q=<REPORTNO>"
echo "Keyword fallbacks if no report field exists:"
for kw in "Hargraves" "Stockyard+Creek" "Louisa+Creek" "Meroo" \
          "stream+sediment" "EL+6996" "EL+9485"; do
  echo "  https://search.geoscience.nsw.gov.au/?q=${kw}"
done
echo
echo "Direct report record / PDF pattern on DIGS (confirm the real one from the"
echo "search results — do not assume the id):"
echo "  https://digs.geoscience.nsw.gov.au/document/<RECORD_ID>"

echo
echo "############################################################"
echo "# STEP 4: download report PDFs into ./reports and read them"
echo "############################################################"
echo "Once you have the real PDF URLs from DIGS, e.g.:"
echo "  curl -fL -o ./reports/<name>.pdf '<PDF_URL>'"
echo "Then extract text:  pdftotext ./reports/<name>.pdf - | less"
echo
echo "Done. Verify every hop from the saved JSON in ./data before trusting it."
