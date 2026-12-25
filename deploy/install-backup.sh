#!/bin/bash
# Installs/refreshes the nightly database backup. Slipway runs and updates the app itself.
# Safe to re-run after changing the unit files in deploy/.
#   sudo ~/cr-assistant/deploy/install-backup.sh
set -euo pipefail

[ "$(id -u)" = 0 ] || { echo "Run with sudo: sudo $0" >&2; exit 1; }
user="${SUDO_USER:?run via sudo from your normal user}"
home=$(getent passwd "$user" | cut -d: -f6)
src="$(cd "$(dirname "$0")" && pwd)"

# The unit files are written for user "maxim"; adapt them to whoever runs this.
for u in cr-assistant-backup.service cr-assistant-backup.timer cr-assistant-failed@.service; do
  sed -e "s#/home/maxim/#$home/#g" -e "s/^User=maxim$/User=$user/" "$src/$u" >"/etc/systemd/system/$u"
done
systemctl daemon-reload
systemctl enable -q cr-assistant-backup.timer
systemctl restart cr-assistant-backup.timer
systemctl list-timers 'cr-assistant-*' --no-pager
