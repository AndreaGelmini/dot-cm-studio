# Architecture

## Product decision

Local-first studio for static design, templates and batch output. The editor and agent share a versioned JSON document. No required backend, service, account or remote transport. MCP, WebMCP, REST and motion are optional future adapters.

## Deep modules

Each module hides complexity behind a small coherent interface; do not split solely by line count.

| Module | Interface / responsibility | Hidden complexity |
| --- | --- | --- |
| `src/core/model.ts`, `actions.ts` | validation, parsing, document commands | identity, bindings, geometry, groups |
| `src/core/store.ts` | commit, undo, redo, state | atomic validation and in-memory history |
| `src/application/workspace.js` | open, commit, undo, redo, subscribe, recovery | project selection, queued persistence, snapshots |
| `src/storage/archive.ts` | archive, saveProject | IndexedDB, migration, transactions |
| `src/storage/folder.js` | readFolder, writeFolder, localAsset | authorized I/O, parsing, optimistic conflict checks |
| `src/application/folder-session.js` | dirty, request, close | operation queue, reload, conflicts |
| `src/application/use-folder.jsx` | connect, approval, save, reload, detach | picker lifecycle, confirmation, polling, visibility/focus |
| `src/rendering/raster.js` | createRasterRenderer → prepare, mount, render | Konva, image resolution/cache, canvas and cleanup |
| `src/automation/batch.js` | prepareBatch, runBatch | limits, filenames, manifest, ZIP and cancellation |
| `src/panels/*`, `src/editor/Batch.jsx` | React panels | presentation and gestures |
| `src/i18n/` | t, getLanguage, setLanguage, subscribeLanguage | language preference, Italian dictionary, English fallback |
| `src/main.jsx` | composition root | current scene, selection, dialogs and actions |

```text
React panels -> Workspace -> ProjectStore -> core model/actions
                    |-> storage/archive (IndexedDB)
             -> FolderSession -> storage/folder -> project.json / assets/
             -> Batch -> Raster renderer -> Konva
                      -> ZIP + manifest
```

The dependency direction points toward the domain. Do not import React, Konva or browser storage into core. React hooks own lifecycle, application modules own synchronization behavior. The renderer loads only assets used by a scene; missing assets are reported, not silently exported. Translation happens at the UI boundary; domain errors and internal control keys are English. User data is never translated.

## Persistence and compatibility

Project → Campaign → Scene → Element, with shared resources by ID. Schema 1 is validated on import, mutation and folder I/O. IndexedDB persists workspace documents per origin; undo/redo history is in memory. Assets are embedded raster data or paths below assets/. Rendering a batch never mutates its design. Folder synchronization uses content equality and a serialized operation queue; it is not an interprocess lock.

## Distribution

Vite builds static files with a relative base. React, Konva, Tailwind and adapted shadcn/Radix components are the UI stack. The public directory is copied verbatim into dist; keep only public documents and notices there, never real user projects. GitHub Pages is optional. No user-data backend is required.
