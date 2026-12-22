# Publish on GitHub

The maintainer approved AGPL v3 for the original software and separate brand terms. Keep LICENSE, NOTICE and BRAND-LICENSE.md with each release. The normal npm build includes the corresponding application source ZIP and legal notices; do not remove them. Do not upload real projects, private assets, node_modules, dist or credentials.

## Source and CI

Create a repository in GitHub (proposed name: dot-cm-studio) and push the source to its main branch. The existing `.github/workflows/ci.yml` workflow runs on pushes and pull requests. In the repository, open **Actions → Verify release → latest run**. Inspect the job and individual steps: a green check indicates success, a red cross indicates a failure. The first run is the actual platform verification, not the previous local results.

## Static deployment

1. In GitHub, open **Settings → Pages**.
2. Under **Build and deployment**, choose **GitHub Actions** as the source.
3. Open **Actions → Deploy to GitHub Pages → Run workflow** on main. This workflow is manual so it does not deploy before you enable Pages.
4. When the workflow succeeds, use the deployed URL shown by Pages or the deployment job; repository project sites typically use `https://<owner>.github.io/<repository>/`.
5. The published app runs in the browser without a backend; data is stored per origin. Existing localhost projects do not appear automatically. Import an existing backup or link a local project folder. Use a supported Chromium browser for local folder access.

The public folder contains static resources and documentation. Vite copies it into dist without bundling or changing filenames. Anything placed there becomes downloadable on Pages: do not store private projects there.

## Release

Create a GitHub Release for tag `v0.1.0-alpha.7`, mark it as a prerelease, and list the actual scope and known limitations. Include a source ZIP if desired. Neither CI nor deployment is verified until those workflows have actually run on GitHub.
