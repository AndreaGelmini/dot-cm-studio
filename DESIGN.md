# DOT CM Studio — Visual identity

## Name

Display **DOT CM Studio** in prose, **dot cm studio.** in the lowercase wordmark. The final dot is part of the visual identity. The project originated as detihnnt; retain existing local data identifiers, JSON schema 1 and .detihnnt directories.

D = Design, O = Motion, T = Batch, CM = Campaign Management.
Primary tagline: **Design once. Create many.**
Supporting description: Local-first · Agent-ready. Motion is a roadmap item, not an implemented editor capability.

## Colors

| Token | Hex | Role |
|---|---|---|
| Ink | #10161E | main dark background |
| Slate | #303B49 | borders and secondary surfaces |
| Creative Blue | #5CA4FF | principal logo, primary actions |
| Motion Amber | #FFB75C | brand dot, focus and limited highlights |
| Canvas | #F3F6FA | foreground and light background |

The WCAG contrast ratios on Ink are approximately 7.10:1 for Creative Blue, 10.54:1 for Motion Amber and 16.77:1 for Canvas. These meet AAA contrast for normal text; they do not establish full app accessibility. Do not put blue text on amber or amber text on blue; the contrast between the accents is about 1.48:1. Prefer Ink text on bright buttons and Canvas text on Slate. Palette changes affect the UI only, not saved designs or template colors.

## Logo

A curved lowercase d, two offset trailing shapes that represent multiple frames and batch motion, and a detached amber accent. The primary mark has two echoes; the compact icon has one. Preserve the proportions and separation. White and Ink variants are available. Do not stretch, add shadows or add decorative gradients. Keep the brand dot amber in full color.

- `public/brand/mark.svg`: primary mark.
- `public/brand/mark-white.svg`, `mark-ink.svg`: monochrome.
- `public/brand/logo-dark.svg`, `logo-light.svg`: horizontal lockups for dark/light backgrounds, with outlined wordmarks.
- `public/favicon.svg`, `favicon.png`, `favicon.ico`: browser identity.
- `public/brand/icon-{16,32,48,192,512}.png`: raster sizes for browser/app uses (PWA is not implemented).
- `public/brand/social-card.png`: 1200×630 preview, with vector source in the same directory.
- `brand/logo.svg`: editable, canonical vector mark; use Inkscape or another SVG editor.
- `brand/brand.json`: canonical brand names, taglines and palette.
- `scripts/brand-assets.mjs`: generator for every official mark, lockup, raster icon, favicon, social card and `src/brand/tokens.css`.

## Edit and regenerate

Edit only the two source files under `brand/` (and this design document when changing design rules). Keep the master SVG viewBox at `0 0 240 214` and preserve element IDs `echo1`, `echo2`, `main-mark` and `amber` for recoloring, the compact variant and animation. Inkscape's Object Properties can display/edit these IDs. Palette values in brand.json override fills in generated marks; use ordinary filled paths, not strokes or custom important fill overrides. The editable SVG's own fills are a preview. The generator preserves SVG groups and transforms.

Run the following command at the project root:

```sh
npm run brand:generate
```

This optional authoring step requires Inkscape, ImageMagick (magick or, on Unix, convert), and DejaVu Sans installed locally. Ensure they are on PATH; on Windows, WSL with the tools installed also works. No graphics tools are required for normal npm ci, dev, build or Pages deployment. Keep generated outputs committed; never edit them by hand. Restart the dev server after changing the brand and regenerating. Re-run the build before publishing.

The wordmark and social artwork are exported with text outlined by Inkscape, so their distribution does not require the font. UI typography stays system sans. The startup splash inlines the same generated mark used by the workspace header via the Vite HTML transform; the animation targets the four IDs. The palette CSS exposes brand tokens to the app chrome only. Saved projects, independent UI neutrals and template artwork are not recolored. Longer replacement names/taglines may require adapting the existing graphic layouts in the generator. Changing the public product name in legal or documentation text is a separate editorial task.

## Startup motion

Animate the two echoes, main d, amber point and wordmark in that order. Complete replay lasts about 1.45 seconds. Startup dismisses as soon as the workspace mounts; it never imposes a minimum delay. Click the header brand to replay; click the replay overlay or press Escape to dismiss early. Reduced-motion preferences disable animations and transitions. No audio or external media.

## Scope

The public identity is applied to chrome and documentation, not the user's projects. A full interface redesign is a later milestone. The original software is AGPL-3.0-only; official identity has separate permissions in BRAND-LICENSE.md. No registered trademark is claimed.
