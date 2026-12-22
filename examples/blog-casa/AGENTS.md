# detihnnt project instructions

This directory contains a complete local creative project. OpenCode and Codex can edit it directly.

- Read `project.json`; it is the source of truth. Preserve `schemaVersion: 1`, all IDs, unknown fields, scene dimensions and existing layouts unless explicitly asked to change them.
- To generate more variations, edit only the chosen `campaigns[].records` array. Use 1–100 objects with string values; missing fields inherit shared values, empty strings clear text. Example keys: title, description, url, image, slug.
- Text binds via `{{title}}` etc. Image values must reference an existing resource ID, unique name or path. New assets belong in `assets/`; register them in `resources`, using the existing entries as the pattern.
- Recheck the file against the original bytes, increment revision, validate the structure, and replace via a temporary file and atomic rename. Stop if the user or another agent changed it concurrently. Never overwrite unrelated work.
- Do not upload data or invent article content. Report the changed campaign, record count, revision and any missing assets.
- Ask the user to link this directory in detihnnt, preview in Batch, then export. There is no remote MCP or CLI renderer. If editing a linked project, wait for the user to finish saving first.
