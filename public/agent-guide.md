# JSON connector

The shared document is the local integration contract. No REST, WebMCP, MCP server or account is required.

## Folder structure

```text
my-project/
  .detihnnt/
    blog/
      AGENTS.md
      project.json
      assets/
        living-room.png
        kitchen.png
```

Link the directory that directly contains `project.json`. The user must approve native browser file access and the in-app association dialog. A directory without a project file can be initialized with the current document. Existing files are not deleted. Reconnect after a refresh.

## Document contract

- `schemaVersion: 1`, stable project `id`, integer `revision` incremented for each mutation.
- `campaigns[].variables`: string-valued base fields.
- `campaigns[].variants`: named overrides of base values (e.g. "it-A", "en-B").
- `campaigns[].records`: persisted array of up to 100 string-valued objects; an empty array is allowed in the document.
- `campaigns[].scenes[].elements[].text`: placeholders such as `{{title}}`.
- `resources[]`: unique IDs, image assets with MIME type and a relative `path` under `assets/` or an embedded `dataUrl`. No automatic remote URL fetching.
- Image elements retain `assetId` as fallback and may use `assetVariable: "image"`. A nonempty bound value resolves to a registered ID, unique name or path; missing or ambiguous resources stop rendering. Empty uses the fallback.
- `scenes[].transparent: true` enables alpha in PNG/WebP; JPEG uses `background`.
- Start from the complete valid example rather than constructing an incomplete fragment. Preserve unknown fields, references and IDs. See `src/core/model.ts` for validation. Do not use Konva's internal JSON.

Example records (not a complete project):

```json
[
  {
    "title": "A welcoming living room",
    "description": "Warm materials and ideas for everyday living.",
    "url": "home.example/blog/living-room",
    "image": "soggiorno.png",
    "slug": "living-room"
  },
  {
    "title": "A more functional kitchen",
    "description": "Organize your space.",
    "url": "home.example/blog/kitchen",
    "image": "cucina.png",
    "slug": "kitchen"
  }
]
```

Precedence: base → active variant → record. Missing fields inherit; empty text becomes empty. CSV accepts comma or semicolon, a header row and quoted fields with separators or newlines. Present CSV columns contain strings, including empty cells. The batch keeps the original template unchanged; filenames include record number, scene, and slug/title. The ZIP includes a manifest. Save records persists the dataset.

## Safe agent and editor workflow

1. Back up the project and assets. The user links the directory.
2. Read the file, revision and requested scope. Use authorized local assets and relative paths.
3. Prepare the replacement in a temporary file in the same directory. Validate against the model, preserve fields, recheck original bytes, increment revision and atomically rename where supported. Do not do partial writes.
4. The app polls approximately every 1.2 seconds while open, and checks when it returns to the foreground. An external valid change reloads if clean. Input editing or an open dialog can defer reload. WSL/Windows and background throttling may add delay; use Reload after closing the dialog or leaving the input. If assets change without JSON metadata changes, increment revision too.
5. Editor changes remain in IndexedDB until **Save file**. The agent then rereads the file.
6. If both sides changed, export Backup, preserve both versions and reconcile manually. Reload asks before discarding local modifications.
7. Open Batch, select template and format, review previews and generate the ZIP.

Conflict detection is optimistic, not an atomic interprocess lock. Work in turns; do not edit the same document simultaneously. Invalid or incomplete JSON does not replace the editor. A path-based JSON backup alone does not include physical assets.

## Example prompt

> Use detihnnt to prepare blog OG images in `.detihnnt/blog/`. Preserve IDs, layout and dimensions in an existing project. Otherwise copy the valid example and necessary assets. Identify the target campaign. Extract real title, description, url, image and slug strings from the articles. Populate records without duplicating scenes. Register local image resources using stable IDs and relative paths. Recheck the source bytes and increment revision before replacing the JSON. Report the path, record count and missing values. Do not invent content, download assets without permission or change the template. Leave the user to link the folder, preview and export.

## Scope

This is collaborative file-based preparation, not real-time editing. No headless render CLI or agent transport exists yet. The user remains responsible for confirming browser access, previewing and exporting.
