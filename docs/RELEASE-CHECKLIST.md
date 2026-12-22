# Release checklist

## Previous alpha.3 verification — 18 December 2026

The prior candidate passed a clean npm installation, 22 Node tests, strict core typecheck, Vite build and three Chromium regression suites. Dependency audit reported zero known vulnerabilities at that time, not a security guarantee. Browser coverage included editor operations, multiselect drag, data variants, archive persistence, PNG/JPEG/WebP pixel checks, batch manifest, OPFS-based folder synchronization/conflict detection, responsive smoke checks and no external HTTP requests in tested flows. Native desktop folder permission was outside automated coverage.

## Alpha.4 — maintainer feedback

- [x] Maintainer confirmed native folder association and an agent update from the Windows/WSL workflow, including a batch dataset with ten records.
- [x] Implement the requested confirmation dialog, language selection, documentation and agent instructions.
- [x] Maintainer confirmed AGPL v3 for software and separate official-brand use policy.
- [ ] Push to GitHub and inspect the existing Verify release workflow.
- [ ] Enable GitHub Pages and run its deployment workflow.
- [ ] Publish the first prerelease with the actual version tag.

The maintainer requested no further local functional testing. The alpha.3 results are historical; they are not a claim that alpha.4 has passed its full regression suite. Existing checks remain available in CI.

## Alpha.5 — branding

- [x] Add DOT CM Studio brand, favicon and splash screen.
- [x] Preserve project identifiers and schema.
- [ ] Maintainer local preview of the new splash and branding.
- [x] License and brand terms confirmed; no registered trademark claimed.

## Known limitations

Optimistic synchronization has no interprocess lock or merge; avoid concurrent editing and reconnect after a refresh. Background tabs and WSL/Windows may delay polling. Path-based backups need the entire asset directory. No headless CLI, MCP/WebMCP/REST, vector exports, font manager, motion or video yet. History is in memory; batch limits are 100 records, 1000 outputs, 100 megapixels and 256 MB encoded images. GIF imports render statically. Full browser compatibility, touch and accessibility have not been audited.

## Existing checks (for CI or optional future reproduction)

```sh
npm ci
npm test
npm run typecheck:core
npm run build
npm audit
```

For browser checks only, install Python dependencies:

```sh
pip install -r tests/requirements.txt
python -m playwright install chromium
python -m http.server 5174 -d dist
# In another terminal:
python tests/smoke.py
python tests/automation_browser.py
python tests/editor_browser.py
```

CHROMIUM_PATH can point to an existing binary. Python is not required by the app.
