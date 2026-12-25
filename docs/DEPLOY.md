# Running CR Assistant on a home server

Host the app on an always-on Linux machine and reach it privately over HTTPS from your
phone, anywhere, through [Tailscale](https://tailscale.com). Nothing is exposed to the
public internet, so the app needs no login.

```
 phone / laptop ──Tailscale (HTTPS :8455)──▶ home server
                                              ├─ tailscale serve :8455 ─▶ 127.0.0.1:8788
                                              ├─ slip-cr-assistant      (Docker: app + match sync)
                                              ├─ Slipway                (pulls GitHub main, builds, restarts)
                                              └─ cr-assistant-backup.timer (nightly DB backup)
```

What you get:
- The app at `https://<machine>.<tailnet>.ts.net:8455`, only reachable from your devices.
- Your matches saved every 2 minutes by the server itself (`SYNC_TAG`), even when no
  browser is open.
- A push to `main` is picked up within 30 seconds: linted, built and migrated, then the app
  restarts on it. If anything fails, the previous version keeps running.
- A database backup every night, and optional push alerts through ntfy.

This follows the same setup as a typical Ubuntu + Tailscale home server. If the
machine is new, install Ubuntu Server, Node 24 (NodeSource) and Tailscale first.

## 1. Code and settings
```bash
git clone https://github.com/maximdel/cr-assistant.git ~/cr-assistant
cd ~/cr-assistant
cp .env.example .env && chmod 600 .env
mkdir -p data
```

Edit `.env`:

| Key | Value |
|---|---|
| `CR_API_TOKEN` | a Clash Royale API key created for the server's **public** IP |
| `DATABASE_URL` | `file:./data/cr-assistant.db` |
| `SYNC_TAG` | your tag, **in quotes**: `"#ABC123"` |
| `PUBLIC_URL` | `https://<machine>.<tailnet>.ts.net:8455` |
| `NTFY_URL` | optional: `https://ntfy.sh/cr-assistant-<random>` for alerts |

The API key must allow the IP your server goes out to the internet with (at home, the
same as your home computer). If it changes often, see "My IP keeps changing" in the
README.

## 2. Start it
Slipway (a small push-to-deploy tool on the server, in a private repo) builds, runs and updates the app, with the `.env` and
`data/` above:

```bash
slipway adopt ~/slipway/deploy/apps/cr-assistant.json
slipway start cr-assistant
sudo tailscale serve --bg --https=8455 http://127.0.0.1:8788
sudo ~/cr-assistant/deploy/install-backup.sh
```

The app is then at `https://<machine>.<tailnet>.ts.net:8455`. Never put it on a port that Tailscale
Funnel makes public: it has no login. The last line installs the nightly backup (~03:45, to
`~/backups/cr-assistant`), which alerts when it fails.


Without Slipway, build it with `npm ci && npx prisma migrate deploy && npm run build` and keep
`node_modules/.bin/next start --port 8788 --hostname 127.0.0.1` running with any process manager.

## Day to day
| Task | Command (on the server) |
|---|---|
| Is it running? | `slipway info cr-assistant` |
| App logs (live) | `docker logs -f slip-cr-assistant` |
| Why did a deploy fail? | `slipway build-log cr-assistant` |
| Restart, after a change to `.env` | `slipway restart cr-assistant` |
| Back to the previous version | `slipway rollback cr-assistant` |
| Which version is live? | `git -C ~/cr-assistant log --oneline -1` |
| Back up right now | `sudo systemctl start cr-assistant-backup` |

**Deploying a change** = pushing to `main`. Don't edit code on the server: the app
runs what is on `main`. `.env` and `data/` are git-ignored and safe.

**Restore a backup:**
```bash
slipway stop cr-assistant
gunzip -c ~/backups/cr-assistant/cr-assistant-2026-11-20.db.gz > ~/cr-assistant/data/cr-assistant.db
slipway start cr-assistant
```

Next: set up the phone Shortcut, see [SHORTCUT.md](SHORTCUT.md).
