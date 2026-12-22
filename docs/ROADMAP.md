# Roadmap

## v0.1 — Design & automation

- [x] TypeScript domain, schema validation, undo/redo, data bindings.
- [x] Multi-project workspace, campaigns, scene copy/duplicate/delete, variants.
- [x] Basic raster asset support, rectangles, ellipses, triangles, stars, opacity, layers, groups, shortcuts, alignment/distribution and bulk background.
- [x] Local JSON connector, polling, explicit save, conflict detection, relative or embedded raster assets.
- [x] CSV/JSON dataset, per-record previews, dynamic images, single/all scenes, ZIP with manifest and cancellation.
- [x] PNG/JPEG/WebP, PNG/WebP alpha.
- [x] Core/UI separation, existing CI checks.
- [x] Folder association dialog, English/Italian UI, compact agent instructions.
- [ ] Public prerelease, confirmed license, GitHub CI and Pages deployment.
- [ ] Block-based/dockable inspector and panels.
- [ ] Font manager, optional Google Fonts/Fontsource catalog, local font import and license tracking.
- [ ] More shapes, strokes, corners, SVG paths, automatic text fitting/overflow, vector SVG/PDF and print dimensions.
- [ ] Brand kit, reusable resource library, ZIP backups with assets, persisted history, PWA/offline and improved touch/accessibility.
- [ ] Consider JSON-driven terminal export reusing the existing model/renderer before introducing new transports.

## v0.2 — Motion & video

- [ ] Composition → scene → element → property/keyframe timelines, entrance/emphasis/exit and concurrent/sequential effects.
- [ ] Evaluate Etro.js, preview/output compatibility with Konva, licensing and bundle size before integration.
- [ ] Video/audio clips, trimming, transitions, recorded/imported speech, subtitles, mixing and video/audio export.
- [ ] Drawn/whiteboard SVG paths, handwriting/reveal, stroke order and optional customizable hand/pen.
- [ ] Evaluate WebMCP and optional TypeScript MCP adapter only for actual integration requirements.

Gate: six-second scene with independently animated elements, drawn logo, speech and music. Scrub and export must match, including audio synchronization.

## v0.3 — Advanced

- [ ] Pen tool, Bézier nodes, booleans, masks, professional vector and print.
- [ ] Evaluate local TTS, transcription and automatic captions with license review.
- [ ] Advanced automation, performance and multi-channel export.
