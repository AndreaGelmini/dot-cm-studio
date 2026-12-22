# Changelog

## 0.1.0-alpha.7
- Refine the original mark with cleaner curves and distinct echoes.
- Centralize editable logo and palette in brand/. Regenerate all vector/raster assets, favicon and UI tokens with one command.
- Reuse the generated mark in the animated startup splash; no duplicated logo paths.
- Preserve the existing editor, project schema and licensing.

## 0.1.0-alpha.6
- License original software under AGPL v3 only, with project attribution and a separate official-brand use policy.
- Add About dialog and generate a corresponding source snapshot and legal notices on npm dev/build.
- No change to editor or project schema.

## 0.1.0-alpha.5
- Adopt DOT CM Studio as the public brand while preserving the original detihnnt identifiers and JSON schema.
- Add vector logo, favicon, app icons and social card. Apply the blue/amber palette to the editor chrome without changing project artwork.
- Add a startup animation that dismisses on workspace readiness, plus explicit header replay and reduced-motion support.
- Document the visual system in DESIGN.md.

## 0.1.0-alpha.4
- Replace the folder association confirmation with an in-app dialog.
- Check external changes when the app returns to view; retain polling and manual reload.
- Add English/Italian interface localization and saved language preference.
- English documentation, comments and compact agent instructions, including an example-folder AGENTS.md and published llms.txt.
- Add a manually triggered GitHub Pages workflow and publication guide. Keep the existing CI suite.
- Retain schema 1 and existing editor/batch capabilities.

## 0.1.0-alpha.3
- Separate workspace, domain, storage, folder connector, renderer, batch and panels.
- Strengthen validation, queued persistence, archive recovery and conflict handling.
- Correct multi-selection drag, text variable insertion and invalid numeric fields.
- Validate images, resolve used assets only, fail on missing export resources.
- Resolve batch filename collisions; preserve empty CSV fields; support cooperative cancellation.
- Add browser regressions, module tests, lockfile, CI, third-party notices and separate React/Konva build chunks.

## 0.1.0-alpha.2
- Shared JSON folder, watch, batch with CSV/JSON and dynamic raster resources.
- PNG, JPEG, WebP and transparent background.
- Blog Casa example.

## 0.1.0-alpha.1
- Multi-project workspace, campaigns, duplicate/copy scenes, variants, layers, groups, alignment and bulk background.
