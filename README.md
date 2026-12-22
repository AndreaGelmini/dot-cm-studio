# DOT CM Studio

![DOT CM Studio](public/brand/social-card.png)

**D**esign + m**O**tion + ba**T**ch + **C**ampaign **M**anagement.

Design once. Create many.

Originally developed as **detihnnt**. Existing storage identifiers, project directories and JSON schema are deliberately unchanged.

A personal, local-first, agent-ready creative automation studio for static design, dynamic templates, project and campaign management, and single or batch image generation. Motion and video are future milestones.

## Start

Requires Node.js 22.12+ and npm for development only.

```sh
npm ci
npm run dev
```

Open the localhost URL printed by Vite. To create a static distribution:

```sh
npm run build
npm run preview
```

No backend, account, Python, or Node.js is needed by users of the deployed app. The Vite relative base supports subdirectory hosting. See [GitHub publishing](docs/GITHUB.md).

## Use the editor

- Manage projects, campaigns and scenes. Create a scene from scratch or copy an existing scene with new dimensions; copy/paste between campaigns. The final scene cannot be deleted.
- Manage shared data and named variants (for example `it-A` / `en-B`). Variants override values, not the layout. They do not automatically translate content or measure A/B performance.
- Select multiple objects with Shift or Multi; group, reorder, hide, align and distribute them. Undo/redo is in memory. Change the background across a campaign or project using Properties → Bulk background.
- Export PNG, JPEG or WebP at scene size. PNG/WebP support transparent backgrounds; JPEG uses the scene's background color. Vector SVG, PDF, professional print and video are not yet supported.
- Click the brand in the header to replay the startup animation. The app does not wait for the animation during initialization. Reduced-motion preferences are respected.
- Choose English or Italian in the header. The browser language initializes the preference; the setting is saved locally. Project content and identifiers are not translated.

## Connect an agent

1. Open a terminal in your own project's folder (or use `examples/blog-casa` for the supplied example). Start OpenCode or Codex there.
2. Ask the agent to read the nearest [AGENTS.md](AGENTS.md) and prepare or modify `project.json` using [the JSON contract](docs/JSON-CONNECTOR.md).
3. In DOT CM Studio, choose **Link folder** and select the directory directly containing `project.json`. Confirm the folder and project in the dialog.
4. The open app checks for external changes every 1.2 seconds and when it returns to view. Valid changes load when the editor is clean. Reload explicitly if needed. Use **Save file** to write editor changes to disk. Do not write simultaneously; conflicts are not merged or silently overwritten.
5. Open **Batch**, choose a scene or all scenes, preview records and generate a ZIP with a manifest. Use Save records to persist the dataset.

The example contains five blog records and original illustrative raster assets. A portable embedded version is also available in `examples/blog-casa-portabile.json`; `examples/record-blog.csv` is an alternative dataset.

Folder access requires Chrome/Edge/Chromium on localhost or HTTPS and explicit browser permission. Reconnect after refreshing. In other browsers, use Open and Backup. WSL/Windows file bridging and background browser throttling may delay polling. The agent cannot grant browser permissions or render through a CLI yet.

## Data and limits

- Documents remain in IndexedDB by browser origin/profile. Back up before replacing a version, changing origin/port or clearing browser data. Import creates a new project ID. The schema remains version 1.
- JSON backups with local resource paths require the associated `assets/` directory.
- Every batch is bounded to 100 records, 1000 outputs, 100 total megapixels and 256 MB of encoded images; ZIP is assembled in memory.
- Missing fields inherit base/variant data; empty text overrides it. Image binding uses an existing local resource ID, unique name or path. Missing or ambiguous resources stop export. Review text overflow.
- Fonts are currently browser/system fonts; font management, vector exports, PWA/offline installation, motion and video remain future work.

## Documentation

- [Visual identity and one-command brand regeneration](DESIGN.md)
- [JSON connector](docs/JSON-CONNECTOR.md)
- [Product brief](docs/PRODUCT.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Roadmap](docs/ROADMAP.md)
- [Release checklist](docs/RELEASE-CHECKLIST.md)
- [Changelog](CHANGELOG.md)
- [Contributing](CONTRIBUTING.md)
- [Agent instructions](AGENTS.md) and [llms.txt](public/llms.txt)

## Licenses and attribution

- **Code:** [GNU AGPL v3 only](LICENSE), with the attribution and origin notices in [NOTICE](NOTICE). Commercial use is permitted under the license; distributing derivatives and offering modified versions over a network trigger the applicable source-sharing obligations. Upstream pull requests are welcome, not mandatory.
- **Official identity:** [Brand use policy](BRAND-LICENSE.md). The software license does not grant permission to use the official logo or name as a separate product's identity.
- **Dependencies:** [Third-party notices](public/THIRD_PARTY_NOTICES.txt). Regenerate on dependency changes. Review Etro.js licensing before integrating it.
- **User assets:** the software license does not automatically apply to user-created artwork or exported images. Rights in third-party content remain with their respective holders.

The About dialog exposes these terms and the corresponding source ZIP. The normal npm build creates a fresh local source snapshot; do not deploy an outdated generated source archive. The GitHub workflow uses this build path.

Project conceived and maintained by Andrea Gelmini.
