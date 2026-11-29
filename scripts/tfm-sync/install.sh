#!/usr/bin/env bash
# Instal·la el vigilant de la memòria del TFM com a servei d'usuari (systemd).
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
mkdir -p ~/.config/systemd/user
cp "$here/acalpere-tfm-sync.service" ~/.config/systemd/user/
if [ -n "${SSH_AUTH_SOCK:-}" ] && [ "$SSH_AUTH_SOCK" != "/run/user/$(id -u)/keyring/ssh" ]; then
  sed -i "s#^Environment=SSH_AUTH_SOCK=.*#Environment=SSH_AUTH_SOCK=$SSH_AUTH_SOCK#" ~/.config/systemd/user/acalpere-tfm-sync.service
fi
systemctl --user daemon-reload
systemctl --user enable --now acalpere-tfm-sync.service
echo "Fet. Registre: journalctl --user -u acalpere-tfm-sync -f"
