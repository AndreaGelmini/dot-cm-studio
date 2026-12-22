# Contributing to DOT CM Studio

Read the product brief, architecture, roadmap and AGENTS.md as needed. This is a local-first alpha, not production software.

```sh
npm ci
npm run dev
npm test
npm run typecheck:core
npm run build
```

See the release checklist for the existing browser checks. Use copies, not important data.

- Maintain schema compatibility; document and verify migrations.
- Keep domain rules outside presentation; prefer cohesive deep modules.
- Use English for code comments, documentation and support files. Add user-facing label translations in src/i18n; preserve data and stable keys.
- Do not add mandatory cloud services, telemetry, implicit requests or permissions.
- Never commit private projects, assets, node_modules, dist, archives or credentials.
- Review new dependency and asset licenses; update notices after changing the lockfile.
- Report issues with the app version, browser/OS, steps, expected and actual behavior, and a sanitized example.
