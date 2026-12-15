# Security self-assessment

Last reviewed: 2026-12-07

This assessment is the threat model and attack surface analysis of the wasmCloud/wasmcloud.com
repository: the website, its CI, its deploys and its offline docs releases. How the repository
works, and the site's interfaces, are in [ARCHITECTURE.md](ARCHITECTURE.md).

The software the docs describe is covered by the wasmCloud
[self-assessment](https://github.com/wasmCloud/wasmCloud/blob/main/SELF_ASSESSMENT.md) and
[threat model](https://github.com/wasmCloud/wasmCloud/blob/main/THREAT_MODEL.md).

## What is at stake

The site holds no user accounts or data, so the main risk is to readers: anything wrong in the
site reaches everyone who reads it. Readers copy commands from the docs and run them, and
`wasmcloud.com/sh` and `/ps1` redirect to the wasmCloud install scripts, so a changed redirect or
install command could have readers run someone else's code. JavaScript added to the site runs in
every reader's browser.

Assets that should be watched closely:

- the content, the site's code and `package-lock.json`
- [routes.toml](cloudflare/routes.toml), which sets every redirect, including the install-script
  ones, and the response headers
- the Cloudflare account and the `CLOUDFLARE_API_TOKEN` secret that deploys the site
- the Google Tag Manager container and the HubSpot account, which control scripts that run on
  every page, and the repository variables that name them
- the `docs-v*` tags, the release assets and the `ghcr.io/wasmcloud/docs` image
- the GitHub Actions workflows, the octo-sts trust policies and the tokens they hand out, all of
  which carry `contents: write`
- the repository settings and the `main` ruleset

## Attack surface analysis

These are the ways code or data from outside reaches those assets, from least to most privileged:

- **Pull requests from forks.** CI, CodeQL, dependency review and the Cloudflare build run their
  code with a read-only token and no secrets, on fresh GitHub-hosted runners. A pull request's
  `npm ci` and build run there too, and so does its MDX, which is code: it can render any
  component and script into a page.
- **npm packages**, installed from `package-lock.json` in CI, in the offline image and on
  contributors' machines. Their code runs at build time, and much of it ends up in the JavaScript
  that readers' browsers run.
- **Pull requests from branches in this repository**, which only holders of `contents: write`
  can push: people with write access and the four octo-sts identities, one of them in
  wasmCloud/wasmCloud. Anyone can open a pull request from such a branch. The Cloudflare workflow
  also uploads its build as a preview version, so the job that runs its code later gets the
  Cloudflare token.
- **Pushes to `main`.** They deploy the site to production with the Cloudflare token. GitHub
  scopes caches to the branch that wrote them, so a pull request can't plant a cache these runs
  restore.
- **Third-party scripts** that the site loads in readers' browsers: Google Tag Manager and
  Analytics, HubSpot, Reo and Algolia. Whoever controls those services controls what the scripts
  do. Tags added in the Tag Manager container run on every page without a pull request; the
  Facebook, LinkedIn, Apollo, LiveIntent and Ahrefs hosts in the Content Security Policy come from
  such tags.
- **The weekly baseline scan**, which gets an OIDC token. It runs as a dry run and publishes
  nothing until grc.store trusts this repository as a publisher.
- **The offline docs release.** wasmCloud's `release-tag.yml` sends the dispatch that opens the
  version-bump pull request. Merging it starts `tag-after-merge.yml`, which runs from `main` on
  `pull_request_target`. It never checks out the pull request, reads only its title, through an
  environment variable, and accepts it only as a version number. It pushes the `docs-v*` tag with
  an octo-sts token, and the tag starts `release-docs.yml`, whose `release` and `attest-image` jobs
  are the only ones that can sign.
- **`docs-v*` tags.** No ruleset protects them, so any holder of `contents: write` can push one,
  or move one that exists, and start `release-docs.yml`. That includes wasmCloud's
  `release-tag.yml`, whose dispatch token needs `contents: write`.

The critical paths are therefore the merge into `main`, which the ruleset guards, the Cloudflare
token, the `docs-v*` tags, and the release jobs.

## Threats and mitigations

### Malicious or mistaken content merged into the site

- Every change goes through a pull request: the `main` ruleset blocks direct pushes, force pushes
  and deletion. Organization admins can bypass it; nobody else can.
- A code owner who didn't push the last commit must approve, and a new push dismisses earlier
  approvals.
- CodeQL analyzes every pull request, and a change that adds a high or critical alert can't merge.
- The site, the offline image and the Worker are built and tested on every pull request, and the
  deploy smoke-tests production against the routing table.

### A compromised or vulnerable npm dependency

- `package-lock.json` is committed, and CI installs from it with `npm ci`.
- `.npmrc` sets `min-release-age=7`, and Dependabot waits 7 days before proposing a version, so a
  malicious release has time to be caught and pulled.
- Dependency review fails a pull request that adds a dependency version with a known
  vulnerability, or one listed as malware. It isn't a required check, so reviewers don't approve a
  pull request while it fails.
- Dependabot alerts have fix deadlines, in [CONTRIBUTING.md](CONTRIBUTING.md#vulnerable-dependencies).
- Each offline release attaches an SPDX SBOM of the build's dependencies.

### A compromised CI workflow

- Only `tag-after-merge.yml` runs on `pull_request_target`, and it runs the workflow file from
  `main` without checking out the pull request. No workflow runs on `workflow_run`.
- Workflows grant no token permissions, or only `contents: read`, at the top level, and each job
  asks for what it uses. The exception is `ci_structured_data.yml`, which grants
  `pull-requests: write` at the top level for its pull request comment.
- Checkouts don't persist credentials.
- Every action is pinned to a full commit SHA, except the OSPS Baseline publishing workflow, which
  grc.store requires by tag. `wrangler` is pinned to an exact version.
- Untrusted values reach shell steps through environment variables, not `${{ }}` expansion.
  Version strings from dispatches and pull request titles are checked against a semver pattern
  before use.
- zizmor and CodeQL audit the workflows on every pull request.
- The octo-sts tokens are issued only to the one workflow on `main` that each trust policy names,
  with only the permissions it lists. Every one of them has `contents: write`, which can push any
  branch or tag except `main`, but not change workflow files.

### A stolen Cloudflare token

- The token has Workers Scripts: Edit on the account and Workers Routes: Edit on wasmcloud.com. It
  can replace any Worker in the account, including `wasmcloud-slack`, and deploying a Worker with a
  custom domain creates or deletes that hostname's DNS record. It has no other DNS or account
  permissions.
- It's a repository secret, passed only to the steps that publish, and pull requests from forks
  never get it.
- A bad deploy can be undone with `wrangler rollback`.

### A tampered offline release

- Releases are cut only by [release-docs.yml](.github/workflows/release-docs.yml), from `main` or a
  `docs-v*` tag. Its version job refuses any other ref, and any commit that isn't in `main`'s
  history, so a tag on an unreviewed commit doesn't publish.
- The tarball is built in a job with read-only access, and the image in one that can push packages
  but not sign. No npm code runs in a job that can sign.
- The tarball, its checksum, the SBOM, the VEX document and the image carry Sigstore-signed SLSA
  provenance. The [README](README.md#verifying-a-release) shows how to verify it, including that
  `release-docs.yml` signed it.

### Secrets committed to the repository

- The repository stores two secrets, both for the Cloudflare deploy. The
  [secrets policy](SECURITY.md#secrets-and-credentials) covers how they're scoped and rotated.
- Secret scanning and push protection block a push with a detected secret.

## Secure design principles

How the repository applies the
[Saltzer and Schroeder](https://web.mit.edu/Saltzer/www/publications/protection/) principles:

- **Least privilege.** Each job asks only for the token permissions it uses. Only the release jobs
  can write to the repository's releases and packages, and only the deploy steps get the
  Cloudflare token.
- **Fail-safe defaults.** A missing or failed required check blocks the merge, and dependency
  review fails on a vulnerability of any severity. The deploy does nothing if its secrets are
  missing.
- **Complete mediation.** Every change to `main` goes through the ruleset and its required checks.
  Only organization admins can bypass them.
- **Separation of privilege.** A change needs approval from a code owner who didn't push its last
  commit.
- **Economy of mechanism.** The site is static files behind one Worker, with no server-side state.
- **Least common mechanism.** CI jobs run on fresh GitHub-hosted runners, and caches don't cross
  branches.
- **Open design.** Everything, including the workflows and this assessment, is public, and
  releases can be verified with `gh attestation verify`.
- **Psychological acceptability.** Contributors need only `npm ci` and `npm run build`, and
  verifying a release is one command.

## Common weaknesses countered

The weaknesses from the [CWE Top 25](https://cwe.mitre.org/top25/) and the
[OWASP Top 10](https://owasp.org/Top10/) that apply to this repository, and how they're countered:

- **Injection in workflows (CWE-78, CWE-94).** Untrusted values reach shell steps only through
  environment variables; zizmor and CodeQL check every workflow on every pull request.
- **Cross-site scripting (CWE-79).** Pages are rendered at build time by React, which escapes
  text. Content that adds scripts goes through code-owner review.
- **Open redirect (CWE-601).** Every redirect target is fixed in `routes.toml`; none comes from
  the request.
- **Clickjacking (CWE-1021).** The Worker sends `X-Frame-Options: SAMEORIGIN` and
  `frame-ancestors 'self'`, along with `X-Content-Type-Options: nosniff`, a referrer policy and
  HSTS on every response.
- **Vulnerable and malicious dependencies (CWE-1395, OWASP A03:2025).** The lockfile, the 7-day
  release age, dependency review, the malware check, Dependabot and fix deadlines, described
  above.
- **Download of code without an integrity check (CWE-494).** The lockfile pins npm packages with
  integrity hashes, actions are pinned to full commit SHAs, and releases carry Sigstore-signed
  provenance.
- **Hard-coded credentials (CWE-798).** No credential is in the repository; secret scanning and
  push protection block a push with a detected secret.

## Known gaps

- Offline releases up to `docs-v2.12.3` were cut before releases carried provenance. Their SBOMs
  were attached afterwards and aren't signed.
- Organization admins can bypass the `main` ruleset.
- Dependency review isn't a required check, so a pull request it fails can still be merged.
- No ruleset protects `docs-v*` tags, and releases aren't immutable: a holder of
  `contents: write` can push or move a tag, and a rerun replaces a release's assets. The version
  job's check that the commit is in `main`'s history doesn't stop a tag on a commit based on one
  from before that check existed.
- The Content Security Policy is report-only, and Tag Manager tags change what runs on the site
  without a pull request.

## Vulnerabilities

- Report a vulnerability as described in the [security policy](SECURITY.md).
- Fixed vulnerabilities are published as
  [GitHub Security Advisories](https://github.com/wasmCloud/wasmcloud.com/security/advisories) in
  this repository.
- Advisories that don't affect the site are recorded in [vex.openvex.json](vex.openvex.json),
  which each offline release attaches.
