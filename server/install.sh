#!/bin/bash
# Installation du serveur Права Легко sur un serveur Ubuntu neuf.
# Usage : bash install.sh pravalegko.ru
set -e
DOMAIN="$1"
if [ -z "$DOMAIN" ]; then echo "Indique le nom de domaine : bash install.sh pravalegko.ru"; exit 1; fi
apt-get update -y && apt-get install -y unzip git rsync curl
id pb >/dev/null 2>&1 || useradd --system --home /opt/pb --shell /usr/sbin/nologin pb
mkdir -p /opt/pb/pb_public /opt/pb/pb_hooks /opt/pb/pb_migrations /opt/pb/pb_data
cd /opt/pb
VER=$(curl -s https://api.github.com/repos/pocketbase/pocketbase/releases/latest | grep -o '"tag_name": *"v[0-9.]*"' | grep -o 'v[0-9.]*')
curl -L -o pb.zip "https://github.com/pocketbase/pocketbase/releases/download/${VER}/pocketbase_${VER#v}_linux_amd64.zip"
unzip -o pb.zip pocketbase && rm pb.zip
[ -d /opt/pb/repo ] || git clone -b ios-app https://github.com/azmodj/pdd-ru-fr /opt/pb/repo
if [ ! -f /opt/pb/.env ]; then
  cat > /opt/pb/.env <<ENV
SITE_URL=https://$DOMAIN
YK_SHOP_ID=a_remplir
YK_SECRET=a_remplir
ENV
fi
chmod 600 /opt/pb/.env
cat > /etc/systemd/system/pocketbase.service <<UNIT
[Unit]
Description=Prava Legko (PocketBase)
After=network.target

[Service]
User=pb
Group=pb
WorkingDirectory=/opt/pb
EnvironmentFile=/opt/pb/.env
AmbientCapabilities=CAP_NET_BIND_SERVICE
ExecStart=/opt/pb/pocketbase serve $DOMAIN www.$DOMAIN --dir=/opt/pb/pb_data --hooksDir=/opt/pb/pb_hooks --migrationsDir=/opt/pb/pb_migrations --publicDir=/opt/pb/pb_public
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable pocketbase
bash /opt/pb/repo/server/update.sh
echo
echo "Installation terminée. Site : https://$DOMAIN"
