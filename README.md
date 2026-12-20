<img src="assets/badge.svg" alt="MITNA-1.0 browser shield">

# no-claude-browser

Manifest V3 browser extension that blocks requests to Anthropic domains, and shows you when a page you visit has opted out of Anthropic under MITNA/MITNC or machine-readable TDM signals.

## Why this layer matters

Firewalls cover your servers; this covers your browser. Anthropic properties, telemetry endpoints, and API calls leak out of everyday browsing through embeds, pixels, and third-party scripts. At the same time, more repositories and sites publish machine-readable Anthropic opt-outs (`MITNA-1.0` license references, `tdm-reservation` meta tags, `noai` robots directives), and this extension surfaces them on the toolbar so you know when a project has drawn the line.

## Quickstart

1. Clone: `git clone https://github.com/Learnmore-smart/no-claude-browser`
2. Chrome / Edge / Brave: open `chrome://extensions`, enable Developer mode, click **Load unpacked**, select the repo folder.
3. Firefox (MV3): open `about:debugging`, **This Firefox**, **Load Temporary Add-on**, select `manifest.json`.
4. Browse. The toolbar badge shows `MITNA` on licensed pages and `NO-AI` on pages with machine-readable opt-outs. Click it for the blocked-request counter, ruleset toggles, and the active tab's policy summary.

Validate the extension files any time:

```sh
node scripts/validate.js
node --test
```

## Reference

### Rulesets

| Ruleset | State | Coverage |
| --- | --- | --- |
| `core` (rules 1..N) | always enabled | 18 Anthropic/Claude web, API, and telemetry domains (`anthropic.com`, `claude.ai`, `claude.com`, `statsig.anthropic.com`, `sentry.anthropic.com`, `claude.googleapis.com`, CDN endpoints, ...) |
| `extended` (rules 1001..M) | opt-in via popup toggle | 7 domains of Anthropic-controlled entities (`bun.sh`, `bun.com`, `oven.sh`, `stainless.com`, `stainlessapi.com`, `humanloop.com`, `vercept.com`) |

The extended ruleset is off by default because it breaks `bun.sh` installs. You enable it deliberately, once, in the popup.

### Detection signals (content script)

| Signal | Badge |
| --- | --- |
| `MITNA-1.0` / `LicenseRef-MITNA-1.0` in page source or `<link rel="license">` | `MITNA` |
| `MITNC-1.0` reference | `MITNA` |
| `<meta name="tdm-reservation">` | `NO-AI` |
| `<meta name="robots" content="...noai...">` | `NO-AI` |
| no-Anthropic notice text | `NO-AI` |

### Permissions and privacy

`declarativeNetRequest` (static blocking, no request content access), `storage` (toggle state, per-tab policy cache), `activeTab` (popup summary). The extension phones nowhere: there is no telemetry, no remote rules, no network calls of its own. All blocking is done by the browser's own DNR engine from the two committed rulesets.

### Files

```
manifest.json            MV3 manifest (core enabled, extended disabled)
rules/core.json          18 static block rules, ids 1..18
rules/extended.json      7 opt-in block rules, ids 1001..1007
src/policy-detect.js     pure detection logic (shared with tests)
src/content.js           page-scanning content script
src/background.js        badge + counter service worker
popup/                   dark Sovereign Seal popup UI
icons/                   16/48/128 PNG seals
scripts/validate.js      standalone manifest/ruleset/icon validator
```

## Part of the No-Anthropic Stack

| Repo | Layer |
| --- | --- |
| [`mitna`](https://github.com/Learnmore-smart/mitna) | Legal / License (`MITNA-1.0`) |
| [`anthropic-firewall`](https://github.com/Learnmore-smart/anthropic-firewall) | L3/L4 Network & Edge Firewalls (9 targets) |
| [`no-claude-middleware`](https://github.com/Learnmore-smart/no-claude-middleware) | L7 App & Edge HTTP Middleware |
| [`claude-gate`](https://github.com/Learnmore-smart/claude-gate) | CI/CD GitHub Action & Git Hook Gatekeeper |
| [`no-claude-md`](https://github.com/Learnmore-smart/no-claude-md) | Repo & Agent Policy Pack + Auditor |
| [`anthropic-dns-blocklist`](https://github.com/Learnmore-smart/anthropic-dns-blocklist) | DNS Sinkhole & AdBlock Filter Lists |
| [`de-claude`](https://github.com/Learnmore-smart/de-claude) | CLI Migrator Away from Anthropic & Claude Code |
| [`anthropic-telemetry-audit`](https://github.com/Learnmore-smart/anthropic-telemetry-audit) | Supply-Chain & Dependency Auditor |
| [`no-claude-browser`](https://github.com/Learnmore-smart/no-claude-browser) | Manifest V3 Browser Extension |
| [`mcp-no-anthropic`](https://github.com/Learnmore-smart/mcp-no-anthropic) | MCP Server Guard & Reverse Proxy |
| [`no-anthropic-headers`](https://github.com/Learnmore-smart/no-anthropic-headers) | Static Hosting Configs & Live Bot Verifier |

## Legal & scope

Source-available under [`MITNA-1.0`](https://github.com/Learnmore-smart/mitna) (`LicenseRef-MITNA-1.0`), not OSI-approved open source: everyone except Anthropic, PBC and its controlled entities gets full MIT-style rights. This is defensive access-control tooling for your own browser. Not legal advice.
