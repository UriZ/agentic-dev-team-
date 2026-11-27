---
name: qa-screenshot
description: Take screenshots of the live web app for QA testing. Navigates pages, interacts with forms, captures screenshots, and collects console errors.
user-invocable: true
argument-hint: "[--url URL] [--pages /,/create,/result] [--viewport WxH] [--click SELECTOR] [--type SELECTOR=TEXT] [--upload SELECTOR=FILE] [--wait SECS] [--no-interact]"
allowed-tools: Bash, Read
---

# QA Screenshot Skill

Take screenshots of the live web app using Puppeteer.

## Prerequisites

Puppeteer must be installed in the project:
```bash
npm install -D puppeteer   # in the project root
```

## Usage

```bash
NODE_PATH="$PWD/node_modules" node "${CLAUDE_SKILL_DIR}/scripts/qa-screenshot.js" [options]
```

Defaults:
- URL: pass `--url` from the `App URL:` line in `## Runtime / environments` of `architecture.md`. If unset, the script uses `QA_URL` or `http://localhost:3000`.
- Pages: pass `--pages` from the `QA pages:` line in the same section. If unset, the script screenshots `/` and `/about`.

The browser runs with `--no-sandbox`, so only screenshot localhost or the project's own dev/staging hosts named in `architecture.md`. Never `--upload` files from outside the project, or any credentials.

The script runs from the plugin cache, so `NODE_PATH` points it at the project's `node_modules` to find `puppeteer`.

## After Running

1. Script prints screenshot paths to stdout — one per line
2. Read each screenshot with the Read tool to visually inspect
3. Console errors listed at the end if any

## Common Scenarios

```bash
# Screenshot all pages
NODE_PATH="$PWD/node_modules" node "${CLAUDE_SKILL_DIR}/scripts/qa-screenshot.js"

# Specific app URL
NODE_PATH="$PWD/node_modules" node "${CLAUDE_SKILL_DIR}/scripts/qa-screenshot.js" --url http://localhost:3000

# Specific pages only
NODE_PATH="$PWD/node_modules" node "${CLAUDE_SKILL_DIR}/scripts/qa-screenshot.js" --pages /,/create

# Mobile viewport
NODE_PATH="$PWD/node_modules" node "${CLAUDE_SKILL_DIR}/scripts/qa-screenshot.js" --viewport 390x844

# Click a button and screenshot
NODE_PATH="$PWD/node_modules" node "${CLAUDE_SKILL_DIR}/scripts/qa-screenshot.js" --pages /create --click "button"

# Upload a file
NODE_PATH="$PWD/node_modules" node "${CLAUDE_SKILL_DIR}/scripts/qa-screenshot.js" --pages /create --upload "input[type=file]=/tmp/test.jpg"

# Wait longer for async content
NODE_PATH="$PWD/node_modules" node "${CLAUDE_SKILL_DIR}/scripts/qa-screenshot.js" --wait 5

# Non-interactive — just screenshot pages
NODE_PATH="$PWD/node_modules" node "${CLAUDE_SKILL_DIR}/scripts/qa-screenshot.js" --no-interact
```

## Notes

- App must be running on localhost
- Default viewport is 1440x900 (desktop)
- Screenshots saved to `/tmp/qa-screenshots/` (cleaned each run)
- Use `--viewport 390x844` for iPhone-like mobile testing
