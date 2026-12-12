#!/bin/bash
# Met le serveur à jour avec la dernière version du dépôt GitHub.
# Usage : bash /opt/pb/repo/server/update.sh
set -e
cd /opt/pb/repo && git pull --ff-only
rsync -a --delete --exclude '.git' --exclude 'ios' --exclude 'server' --exclude 'android' --exclude 'README.md' ./ /opt/pb/pb_public/
rsync -a --delete server/pb_hooks/ /opt/pb/pb_hooks/
rsync -a server/pb_migrations/ /opt/pb/pb_migrations/
chown -R pb:pb /opt/pb
systemctl restart pocketbase
echo "Serveur à jour."
