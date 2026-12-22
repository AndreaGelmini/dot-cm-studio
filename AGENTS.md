# DOT CM Studio agent instructions

DOT CM Studio is the public name of the original detihnnt project. Keep the existing schema, local storage keys and .detihnnt integration directories compatible. See DESIGN.md for the visual identity.

## Creating creative assets (OpenCode, Codex or other file-based agents)

- Work in a user-approved project folder containing `project.json` and optionally `assets/`. For a new document, copy the valid example at `examples/blog-casa/project.json` and its assets. In an external project, place it in a dedicated directory such as `.detihnnt/blog/`.
- Read [the JSON connector contract](docs/JSON-CONNECTOR.md) for precise fields and limits. Read only the target campaign/scene and relevant assets, not the whole source tree.
- Preserve schemaVersion 1, all existing IDs, unknown fields, user content and layout unless asked to change them. Set `campaigns[].records` to an array of string-valued objects. Text bindings use `{{key}}`; image bindings use `assetVariable` and an existing resource ID, unique name or path under `assets/`.
- Read the current file and revision; prepare and validate changes. Recheck that the file has not changed since reading; increment revision and write via a temporary file and atomic rename when available. Stop on conflicts. Never overwrite unrelated work.
- Do not upload local data or fetch external assets without permission. Do not render or delete anything without user intent.
- Report the folder, changed campaign, record count, missing resources and revision. The user links that folder in the browser, previews, then exports. There is no MCP, REST or headless rendering API in this version.

## Developing detihnnt

Read README and the relevant architecture/roadmap section, not all documentation by default. Keep the TypeScript domain independent of React, Konva, browser storage and transports. Preserve schema compatibility, local-first behavior and module boundaries. Use English for source comments, documentation and support files; UI strings use `src/i18n/`. Do not translate project data. Keep dependency licenses and third-party notices. Run existing checks when requested or appropriate; report actual results. Preserve AGPL-3.0-only, NOTICE, and separate BRAND-LICENSE.md. Do not change licensing or publish without maintainer approval.
