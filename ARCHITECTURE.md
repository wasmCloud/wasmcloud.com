# Architecture

This repository holds wasmcloud.com: the wasmCloud homepage, documentation, blog and community
pages, built with [Docusaurus](https://docusaurus.io/). It ships two things:

- the live site at <https://wasmcloud.com>, served by a Cloudflare Worker and deployed from `main`
- an offline copy of the docs for each wasmCloud release: a tarball on
  [GitHub Releases](https://github.com/wasmCloud/wasmcloud.com/releases) and the
  `ghcr.io/wasmcloud/docs` image

This document covers who and what acts on the repository, how a change reaches the site and the
offline releases, and the site's external interfaces. The threats to all of it are in the
[security self-assessment](SECURITY_ASSESSMENT.md). wasmCloud itself is covered by wasmCloud's own
[threat model](https://github.com/wasmCloud/wasmCloud/blob/main/THREAT_MODEL.md).

## Layout

- `docs/`, `versioned_docs/`, `blog/`, `community/`, `src/` and `static/`: the content and pages.
- `packages/`: local Docusaurus plugins, installed as npm workspaces. `plugins/` holds a few more,
  loaded by path.
- `scripts/`: build-time generators, the structured-data validator and the dependency tests.
- `cloudflare/`: the Worker that serves the site, its routing table (`routes.toml`) and its tests.
  `cloudflare/slack/` is the separate Worker behind slack.wasmcloud.com.
- `Dockerfile` and `nginx.conf`: the offline image.
- `.github/workflows/`: CI, deploys, releases and scans. `.github/chainguard/` holds the octo-sts
  trust policies.

## Actors

- **Contributors** open pull requests, often from forks. Every commit must be signed off (DCO).
- **Maintainers**, the [`@wasmCloud/docs-maintainers`](MAINTAINERS.md) team, review and merge pull
  requests and manage the repository settings. They own every path in
  [CODEOWNERS](.github/CODEOWNERS).
- **Dependabot** opens pull requests for npm and GitHub Actions updates. They're reviewed and
  merged like any other pull request.
- **GitHub Actions workflows** build, test, scan, deploy and release the repository. Each
  workflow grants no permissions or read-only ones at the top level, except
  `ci_structured_data.yml`, and each job asks for anything more it needs.
- **octo-sts** gives three workflows a short-lived GitHub App token, which they need because a
  push or pull request made with `GITHUB_TOKEN` doesn't start other workflows. Each
  [trust policy](.github/chainguard) names the one workflow on `main` that may get the token, and
  its permissions. `update-version.yml` and `agenda.yml` get `contents: write` and
  `pull_requests: write`, and use them to push a branch and open a pull request;
  `tag-after-merge.yml` gets `contents: write` and uses it to push a `docs-v*` tag.
- **wasmCloud's release workflow**, `release-tag.yml` in wasmCloud/wasmCloud on `main`, starts the
  offline docs release after each stable wasmCloud release. Its
  [trust policy](.github/chainguard/wasmcloud-release-dispatch.sts.yaml) gives only that workflow a
  token here, with `contents: write`, which sending the `wasmcloud-release` dispatch requires.
- **Cloudflare** hosts the Workers. The deploy workflow publishes with the `CLOUDFLARE_API_TOKEN`
  repository secret.
- **Readers** browse the site; search engines and AI agents crawl it. Offline users download a
  tarball or pull the image.

## Actions

### Changing the repository

1. A contributor opens a pull request against `main`.
2. These workflows run on it:
   - **CI** builds the site, runs the dependency tests and validates the structured data. It
     builds the offline image and smoke-tests it, and audits the workflows with zizmor.
   - **Deploy - Cloudflare** builds the site, assembles the Worker's assets and routing table,
     runs the Worker tests, and bundles the Worker without publishing it. For a branch in this
     repository it also uploads a preview version that takes no traffic.
   - **CodeQL** analyzes the TypeScript, JavaScript and workflow sources.
   - **Dependency review** fails on dependency versions with known vulnerabilities or malware.
   - **DCO** checks that every commit is signed off.
3. A code owner who didn't push the last commit approves it.
4. The `main` ruleset requires the checks to pass and allows rebase merges only. It blocks force
   pushes and deletion of `main`, and blocks merging a change that adds a high or critical CodeQL
   alert. Organization admins can bypass it.

### Deploying the site

[deploy-cloudflare.yml](.github/workflows/deploy-cloudflare.yml) runs on every push to `main`. It
builds the site, publishes the `wasmcloud-www` Worker with its assets, then smoke-tests
wasmcloud.com against the routing table it was built from. A bad deploy is undone with
`wrangler rollback`. The `wasmcloud-slack` Worker is deployed by hand, only when the Slack invite
link changes.

### Releasing the offline docs

1. After a stable wasmCloud release, the `wasmcloud-release` dispatch starts
   [update-version.yml](.github/workflows/update-version.yml), which opens a pull request that
   updates the wasmCloud version the docs show.
2. When a maintainer merges it, [tag-after-merge.yml](.github/workflows/tag-after-merge.yml)
   pushes the `docs-vX.Y.Z` tag.
3. The tag starts [release-docs.yml](.github/workflows/release-docs.yml), which builds the offline
   site, generates its SBOM, publishes the GitHub Release and the image, and signs SLSA provenance
   for all of them with Sigstore.

The [README](README.md#offline-docs-releases) lists the release assets and how to verify them.

### Scheduled and manual workflows

- [publish-results.yml](.github/workflows/publish-results.yml) evaluates the repository against
  the OSPS Baseline every week and publishes the signed result to
  [grc.store](https://grc.store/targets/wasmcloud/wasmcloud.com).
- CodeQL also runs weekly, and the structured-data validation nightly.
- [agenda.yml](.github/workflows/agenda.yml), run by hand, opens a pull request with the next
  community meeting's agenda.

## External interfaces

The site is static: every page is built ahead of time, and nothing a reader sends changes what
the site serves. The Worker records requests from AI agents in Workers Analytics Engine and
samples a tenth of all requests into Workers Logs, and HubSpot forms send what readers enter to
HubSpot. Its interfaces are:

- **HTTPS** on wasmcloud.com. The Worker redirects plain HTTP to HTTPS,
  `www.wasmcloud.com` to the bare domain, and `docs.wasmcloud.com` to `/docs/`, then applies the
  redirect rules in [routes.toml](cloudflare/routes.toml) and serves the built files.
- **Markdown for AI agents.** A request whose User-Agent is listed in
  [agents.json](cloudflare/worker/agents.json), or that sends `Accept: text/markdown`, gets the
  page as Markdown instead of HTML.
- **Machine-readable files:** `sitemap.xml`, `robots.txt`, `llms.txt` and `llms-full.txt`, the
  blog's `rss.xml` and `atom.xml`, `opensearch.xml`, the JSON-LD structured data in each page,
  and `/.well-known/wasm-pkg/registry.json`, which tells `wkg` that wasmCloud's WIT packages are
  at `ghcr.io/wasmcloud/interfaces/`.
- **slack.wasmcloud.com** serves one page that forwards to the Slack invite.
- **Third-party services** that pages load in the reader's browser: Algolia DocSearch for search,
  Google Tag Manager, Google Analytics, HubSpot and Reo for analytics, along with the tags added in
  the Tag Manager container outside this repository, HubSpot forms with reCAPTCHA on the contact
  and event pages, YouTube embeds, Google Fonts, and the GitHub API for star counts. The offline
  build drops the analytics tags, search, Google Fonts and star counts; pages with a HubSpot form
  or a YouTube embed still load them.
- **The offline docs:** the tarball is the same static files, for any web server. The image serves
  them with nginx on port 80.
