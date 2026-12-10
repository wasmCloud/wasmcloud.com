# Contributing to wasmcloud.com

Thanks for helping improve the wasmCloud website and documentation. wasmCloud is a CNCF project;
the [project governance](https://github.com/wasmCloud/wasmCloud/blob/main/GOVERNANCE.md) and
[code of conduct](https://github.com/cncf/foundation/blob/main/code-of-conduct.md) apply here.

## Reporting Problems

Report errors in the docs or the site as [GitHub issues](https://github.com/wasmCloud/wasmcloud.com/issues).
Report problems with wasmCloud itself in [wasmCloud/wasmCloud](https://github.com/wasmCloud/wasmCloud/issues).

Don't report security vulnerabilities as issues. Follow the
[security policy](https://github.com/wasmCloud/wasmcloud.com/security/policy) to report them privately.

## Escalating to the CRA Steward

The wasmCloud security team escalates two kinds of event to the Linux Foundation, wasmCloud's CRA
steward, at steward@linuxfoundation.org:

- **Actively exploited vulnerabilities:** a vulnerability in the site or its build for which the
  security team has reliable evidence that a malicious actor has exploited it.
- **Severe incidents:** a security compromise of the project's own infrastructure, such as its
  GitHub organization, the site's hosting and deploy pipeline, or published artifacts.

A vulnerability with no evidence of exploitation is not an escalation event and follows the normal
process in the [security policy](https://github.com/wasmCloud/wasmcloud.com/security/policy).
Remediation never waits on the escalation decision. The same policy covers all of wasmCloud; see
[wasmCloud's CONTRIBUTING.md](https://github.com/wasmCloud/wasmCloud/blob/main/CONTRIBUTING.md#escalating-to-the-cra-steward).

## Making Changes

The [Documentation Contribution Guide](https://wasmcloud.com/docs/contributing/documentation) covers
local setup, the style guide, MDX conventions and diagram assets in detail. In short:

1. Run the site locally as the [README](README.md#running-the-site-locally) describes, and check
   that `npm run build` succeeds.
2. Edit the current docs under `docs/`. `versioned_docs/` holds the docs for earlier releases.
3. Follow the style rules in `writing-styles/`, which [Vale](https://vale.sh) reads through
   `.vale.ini`.
4. Sign off every commit with `git commit -s` to certify the
   [Developer Certificate of Origin](https://developercertificate.org/).
5. Open a pull request against `main`. CI builds the site and validates its structured data.
   For a branch in this repository it also uploads a Cloudflare preview version, whose URL is
   in the [deploy workflow's](.github/workflows/deploy-cloudflare.yml) job log. A pull request
   from a fork gets the build and a dry run of the deploy, but no preview.

### Reviews

[`@wasmCloud/docs-maintainers`](MAINTAINERS.md) own every path, as set in
[`CODEOWNERS`](.github/CODEOWNERS). The `main` ruleset enforces these for every pull request:

- An approving review from a code owner, given after the last push by someone other than its
  author. A new push dismisses earlier approvals.
- Every required status check passes, including DCO sign-off on every commit. Dependency review
  isn't required, but reviewers don't approve a pull request it fails.
- Commits are rebased onto `main`; merge commits aren't allowed.

Reviewers check that the change is accurate and in scope for the site, follows the style rules,
and adds the tests the [test policy](#test-policy) asks for. Changes to commands readers will run,
to [routes.toml](cloudflare/routes.toml), to workflows or to dependencies are also checked against
the [security self-assessment](SECURITY_ASSESSMENT.md).

## Testing

Run these before opening a pull request:

```bash
npm ci
npm run build                     # fails on broken links and anchors
npm run test:dependency-security  # checks the npm overrides still hold
npm run validate:structured-data  # checks each page's JSON-LD
```

To test the Worker that serves the site, build the site first, then, with Python 3.11 or later
and `rsync` installed:

```bash
cd cloudflare
make cf       # assembles the Worker's assets and routing table
make cf-test  # runs the Worker's routing tests
```

CI runs all of these on every pull request:

- **CI** ([ci_.yml](.github/workflows/ci_.yml)) builds the site and runs the dependency tests. It
  validates the structured data of the pages the pull request changes, and of every page
  nightly. It builds the offline image and checks that it serves a few known pages.
- **Deploy - Cloudflare** ([deploy-cloudflare.yml](.github/workflows/deploy-cloudflare.yml))
  builds the site, runs `make cf` and `make cf-test`, and bundles the Worker. After each deploy to
  production it smoke-tests wasmcloud.com against the routing table.

### Test policy

- A change to the Worker or `routes.toml` comes with a routing test in
  [cloudflare/worker/test](cloudflare/worker/test), in the same pull request.
- A new npm override comes with a test in
  [dependency-security.test.mjs](scripts/dependency-security.test.mjs) that shows the patched
  version is the one used. Remove the test with the override.
- A bug fix in the site's code, the Worker or a script comes with a test that fails without the
  fix, where one of the suites above can express it.
- A change to how the site builds or is served, such as a new plugin, a new build step or a change
  to the offline image, must keep `npm run build` and the CI checks passing, and update the smoke
  tests if it changes what they check.
- Reviewers don't approve a change that's missing the tests it needs.

## Dependencies

The site is an npm workspace: the root package and the local Docusaurus plugins in `packages/`, with
all their dependencies pinned in the committed `package-lock.json`.

### Selecting dependencies

Before adding a dependency, check that it:

- is needed: prefer what Docusaurus, React or the platform already provides
- is actively maintained and widely used
- has an [OSI-approved](https://opensource.org/licenses) license compatible with Apache-2.0
- adds as few transitive dependencies as possible

### Obtaining dependencies

- npm packages come from the npm registry, at the versions pinned in `package-lock.json`.
- GitHub Actions are pinned to a full commit SHA, with the version in a comment. The one exception
  is the OSPS Baseline scan's reusable workflow, which grc.store requires by tag.
- The [Dockerfile](Dockerfile) builds on the `node:24-alpine` and `nginx:alpine` images from Docker
  Hub, pinned by digest with the tag in the same line.

### Tracking dependencies

- [Dependabot](.github/dependabot.yml) opens weekly version updates for npm and the Dockerfile's base
  images, and daily ones for the GitHub Actions, after a 7-day cooldown so new releases have time
  to settle.
- Dependabot alerts and security updates cover `package-lock.json`.
- Each docs release attaches an SPDX SBOM of the build's dependencies; see the
  [README](README.md#offline-docs-releases).

### Vulnerable dependencies

Vulnerabilities in dependencies, reported as Dependabot alerts on `main`, must be fixed, or
dismissed with a stated reason, within 7 days for critical, 14 days for high and 90 days for medium
severity. Low severity alerts are fixed on a best-effort basis.

[Dependency review](.github/workflows/dependency-review.yml) checks every pull request against the
GitHub Advisory Database. A pull request that adds or updates a dependency to a version with a known
vulnerability, of any severity, can't merge until it uses a fixed version. One that adds an npm
package version the database lists as malware can't merge at all. An advisory that doesn't affect
the docs can be allowed by adding its ID to `allow-ghsas` in that workflow.

Every advisory that doesn't affect the docs, whether its alert is dismissed or its ID is allowed,
gets a `not_affected` statement in [vex.openvex.json](vex.openvex.json), with a
[justification](https://github.com/openvex/spec/blob/main/OPENVEX-SPEC.md#status-justifications)
saying why. Add it as the [README](README.md#updating-the-vex-document) describes, in a pull request
opened when the alert is dismissed or the ID is allowed.

Each docs release starts when a maintainer merges the version-bump pull request that
[update-version.yml](.github/workflows/update-version.yml) opens. Before merging it:

- A dependency whose license is not OSI-approved must be removed.
- Critical and high severity vulnerabilities found by dependency review or Dependabot must be fixed
  or dismissed.

## Code Scanning

[CodeQL](.github/workflows/codeql.yml) analyzes the site's TypeScript and JavaScript and the GitHub
Actions workflows on every pull request, on every push to `main`, and weekly. Its alerts appear in
the repository's Security tab.

- A pull request that adds a high or critical severity CodeQL alert is blocked from merging until
  the alert is fixed or dismissed with a stated reason.
- Alerts open on `main` must be fixed, or dismissed with a stated reason, within 7 days for
  critical, 14 days for high and 90 days for medium severity. Low severity alerts are fixed on a
  best-effort basis.

## Licensing

Content is licensed under [CC-BY-4.0](LICENSE) and code under [Apache-2.0](LICENSE-CODE).
