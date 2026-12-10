# Security Policy

This policy covers the wasmcloud.com repository: the website, its CI, its deploys and its offline
docs releases. Reporting and disclosure follow the
[wasmCloud security policy](https://github.com/wasmCloud/.github/blob/main/SECURITY.md) and the
[wasmCloud Security Process and Policy](https://github.com/wasmCloud/wasmCloud/blob/main/SECURITY.md).
This file adds how this repository manages its credentials.

## Report a Vulnerability

Don't report security vulnerabilities as public issues, discussions or pull requests. Report them
privately in either of these ways:

- Email the private security list at **security@wasmcloud.com**.
- Use [private vulnerability reporting](https://github.com/wasmCloud/wasmcloud.com/security/advisories/new)
  in this repository's **Security** tab.

Reports go to the wasmCloud security team, and each one is acknowledged within 3 business days.
Fixed vulnerabilities are published as
[GitHub Security Advisories](https://github.com/wasmCloud/wasmcloud.com/security/advisories) in
this repository. The threats this repository guards against are in the
[security self-assessment](SECURITY_ASSESSMENT.md).

## Secrets and Credentials

### Prefer no stored secret

Use a short-lived credential whenever the service supports one:

- Release signing and provenance use Sigstore keyless signing with the workflow's GitHub OIDC
  identity.
- The OSPS Baseline scan will sign and publish its results with the workflow's OIDC token. Until
  grc.store trusts this repository as a publisher, it runs as a dry run.
- `update-version.yml`, `tag-after-merge.yml` and `agenda.yml` exchange their OIDC token with
  [octo-sts](https://github.com/octo-sts/app) for a short-lived GitHub App token. Each
  [trust policy](.github/chainguard) names the one workflow on `main` that may get it, and what it
  may do.
- Everything else uses the job's `GITHUB_TOKEN`. Each workflow grants the least it can at the top
  level, and each job asks only for the permissions it needs.
- Checkouts set `persist-credentials: false`, so the token isn't left in the workspace for later
  steps.

### Stored secrets

When a service offers no short-lived credential, the credential is stored as a GitHub Actions
secret. The repository stores two, `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`, for the
[Cloudflare deploy](.github/workflows/deploy-cloudflare.yml). The organization's secrets are visible
to the repository, but no workflow here references them.

- Secrets never go in the repository, release assets, build artifacts or logs. Secret scanning
  and push protection block a push with a detected secret.
- Each secret has the narrowest scope that works. The Cloudflare token has Workers Scripts: Edit on
  the account and Workers Routes: Edit on wasmcloud.com: it can replace any Worker in the account,
  and a Worker's custom domains bring their DNS records with them, but it has no other DNS or
  account permissions. A secret is passed only to the steps that use it.
- Only repository admins and org owners can create, update or delete secrets. Anyone with
  write access can run a workflow that reads repository secrets, so write access is limited to
  maintainers and the project's automation accounts.
- The pull request that adds a secret says what it's for and who owns it. A secret no workflow
  uses is deleted.

### Privileged workflows

- [deploy-cloudflare.yml](.github/workflows/deploy-cloudflare.yml) publishes the site with the
  Cloudflare token: to production on a push to `main`, and as a preview that takes no traffic for
  a pull request from a branch in this repository. Pull requests from forks don't get the token.
- [release-docs.yml](.github/workflows/release-docs.yml) is the only workflow that signs release
  assets and publishes releases and the image. It runs only from `main` or a `docs-v*` tag on a
  commit in `main`'s history, and builds the site in separate jobs that can't sign.
- [tag-after-merge.yml](.github/workflows/tag-after-merge.yml) runs on `pull_request_target` after
  a version-bump pull request merges. It runs the workflow file from `main`, never checks out the
  pull request, and reads only its title, as a version number.
- [update-version.yml](.github/workflows/update-version.yml) runs on the `wasmcloud-release`
  dispatch and checks that the version it's given is semver before it uses it.

### Rotation

A secret is rotated:

- immediately, if it may have been exposed
- when someone who held its value, or a repository admin or org owner, loses that access
- at least once a year, for any credential that doesn't expire on its own

If a secret is exposed, report it as a vulnerability. Maintainers revoke and rotate it right away,
then review its use in the audit log and the workflow runs.
