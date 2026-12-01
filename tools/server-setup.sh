#!/usr/bin/env bash
# One-time setup on the host that runs nginx in front of Jellyfin. Needs sudo.
# It creates the theme directory and adds a location block to the Jellyfin site.
#
# Usage (on the server):  sudo bash server-setup.sh [site-file] [directory]
set -euo pipefail

site="${1:-/etc/nginx/sites-available/jellyfin}"
dir="${2:-/var/www/jellikan}"
owner="${SUDO_USER:?Run this script with sudo}"
snippet=/etc/nginx/snippets/jellikan.conf

install -d -o "$owner" -g "$owner" -m 755 "$dir"

# no-cache makes the browser check for a new file on each load. The check is
# cheap (304 when nothing changed) and a deploy shows up on the next refresh.
cat > "$snippet" <<EOF
location /jellikan/ {
    alias ${dir}/;
    add_header Cache-Control "no-cache";
    add_header Access-Control-Allow-Origin "*";
}
EOF

if grep -q 'snippets/jellikan.conf' "$site"; then
    echo "Site already includes the snippet."
else
    cp -a "$site" "${site}.bak-jellikan"
    # Add the include before the first "location / {" (the HTTPS server block).
    sed -i '0,/^\s*location \/ {/s||    include snippets/jellikan.conf;\n\n&|' "$site"
    echo "Added include to ${site} (backup: ${site}.bak-jellikan)"
fi

if nginx -t; then
    systemctl reload nginx
    echo "Done. Theme directory: ${dir}"
else
    echo "nginx config test failed. Restoring the backup." >&2
    [[ -f "${site}.bak-jellikan" ]] && cp -a "${site}.bak-jellikan" "$site"
    exit 1
fi
