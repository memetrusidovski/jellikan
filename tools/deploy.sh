#!/usr/bin/env bash
# Copy dist/ (styles, script and fonts) to the web server and check that the theme is served.
# Settings come from the environment or from local/deploy.env:
#   JELLIKAN_HOST  SSH host that runs nginx
#   JELLIKAN_DIR   directory on that host that nginx serves
#   JELLIKAN_URL   public URL of that directory (optional, for the check)
set -euo pipefail
cd "$(dirname "$0")/.."

if [[ -f local/deploy.env ]]; then
    # shellcheck disable=SC1091
    source local/deploy.env
fi
: "${JELLIKAN_HOST:?Set JELLIKAN_HOST or create local/deploy.env}"
: "${JELLIKAN_DIR:?Set JELLIKAN_DIR or create local/deploy.env}"

rsync -av --delete --include='*.css' --include='*.js' --include='fonts/' --include='fonts/*.woff2' --exclude='*' dist/ "${JELLIKAN_HOST}:${JELLIKAN_DIR}/"

if [[ -n "${JELLIKAN_URL:-}" ]]; then
    status=$(curl -sS -o /dev/null -w '%{http_code} %{content_type}' "${JELLIKAN_URL}/jellikan.css")
    echo "GET ${JELLIKAN_URL}/jellikan.css -> ${status}"
    [[ "${status}" == 200\ text/css* ]] || { echo "Theme is not served correctly." >&2; exit 1; }
fi
