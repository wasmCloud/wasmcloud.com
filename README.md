# wasmCloud.com

Repository for the wasmCloud homepage including our community, team, docs, links, and as an ingress point for interested developers. This site is built with [Docusaurus](https://docusaurus.io/).

## Running the site locally

Use Node.js 24, matching the CI and release builds.

```bash
npm ci
npm run start
```

This command starts a local development server and opens up a browser window. Most changes are reflected live without having to restart the server.

### Dependency security

Run `npm audit` and `npm run test:dependency-security` after dependency updates.
The root npm overrides select patched Tinypool and serialize-javascript releases
for the Docusaurus build, minimatch for the LLM plugin, and the CommonJS-compatible
UUID 11 release for SockJS. Upstream consumers still request vulnerable versions;
remove each override when their supported ranges include the security fixes.

Deepmerge has no patched upstream release. Its root file dependency and override
use a [locally hardened copy](vendor/deepmerge/README.md), with regression tests
covering both ReactPlayer and SVGR. Keep the vendored directory available during
installation, including in Docker's dependency layer.

### Build

```bash
npm run build
```

This command generates static content into the `build` directory and can be served using any static contents hosting service.

#### Offline Docker image

```bash
docker build -t wasmcloud-docs:test .
docker run --rm -p 127.0.0.1:8080:80 wasmcloud-docs:test
```

Open <http://127.0.0.1:8080> to view the offline site. CI builds this same Dockerfile and checks that the image serves the homepage, docs, and blog. The build runs on `node:24-alpine` without Git, and `Dockerfile.dockerignore` excludes `.git`, so this check catches last-update metadata readers that require a Git worktree. Running `OFFLINE_BUILD=1 npm run build` in a checkout does not exercise those conditions.

#### Serving static content

To serve the generated static content:

```bash
npm run serve
```

### Workflow security checks

CI runs [zizmor](https://docs.zizmor.sh/) on all GitHub Actions workflows and blocks findings at every severity. To run the same checks locally with zizmor 1.31.1 installed:

```bash
zizmor .github/workflows
```

Set `GH_TOKEN` to enable online audits, or add `--offline` for local checks without GitHub access.

### Diagram workflow

The wasmCloud docs use [Excalidraw](https://excalidraw.com/) for diagrams. Source `.excalidraw` files live in `versioned_docs/version-next/images/` alongside the exported PNGs.

#### Brand colors and the wasmCloud Excalidraw library

Colors, typography, and the official wasmCloud Excalidraw library are defined in the [`brand-guidelines` skill](https://github.com/cosmonic-labs/skills/tree/main/brand-guidelines). The skill is open source and donated by Cosmonic — for this repository, use the **wasmCloud** sections.

The wasmCloud palette in brief:

| Color       | Hex       | Use                                |
|-------------|-----------|-------------------------------------|
| Green Aqua  | `#00C389` | Primary brand color, main elements |
| Space Blue  | `#002E5D` | Dark backgrounds, outlines         |
| Gunmetal    | `#253746` | Text, secondary backgrounds        |
| Light Gray  | `#768692` | Secondary text                     |
| Gainsboro   | `#D9E1E2` | Light backgrounds, borders         |
| Yellow      | `#FFB600` | Highlights, CTAs                   |

The `brand-guidelines` skill is the canonical source; defer to it when the palette here conflicts with the skill content.

To load the [wasmCloud and Wasm Excalidraw library](https://excalidraw.com/?addLibrary=https%3A%2F%2Fraw.githubusercontent.com%2Fexcalidraw%2Fexcalidraw-libraries%2Fricochet-wasmcloud-and-wasm-1770917744834%2Flibraries%2Fricochet%2Fwasmcloud-and-wasm.excalidrawlib%3Fraw%3Dtrue) in the Excalidraw web UI, click the link and confirm the library install.

#### Installing the brand-guidelines skill locally

The skill ships as a project-level Claude Code skill, pinned in `skills-lock.json`. To install or restore it on a fresh checkout:

```bash
npx skills experimental_install
```

If you prefer to add the skill manually (or to a different agent):

```bash
npx skills add cosmonic-labs/skills --skill brand-guidelines --agent claude-code
```

The installed skill content is gitignored; only `skills-lock.json` is committed.

#### Editing existing diagrams

Two options:

1. **VS Code Excalidraw extension** — install the [Excalidraw extension](https://marketplace.visualstudio.com/items?itemName=pomdtr.excalidraw-editor) and open `.excalidraw` files directly in VS Code.
2. **excalidraw.com** — open [excalidraw.com](https://excalidraw.com/) and drag-and-drop the `.excalidraw` file onto the canvas. Save by downloading the file back (hamburger menu > Save to disk).

#### Creating new diagrams with Claude Code

With the `brand-guidelines` skill installed, ask Claude Code to create a diagram and the skill will surface the wasmCloud palette, typography, and Excalidraw library to use. For example:

```
Create an Excalidraw flowchart showing the component deployment pipeline, using the brand-guidelines skill.
```

#### Exporting to PNG

Diagrams must be exported as **transparent PNGs at 3x scale** before committing.

##### Automated export (Playwright)

One-time setup:

```bash
cd scripts
npm install
npx playwright install chromium
```

Export a diagram:

```bash
node export-excalidraw-png.js <input.excalidraw> [output.png]
```

If no output path is given, the PNG is written next to the `.excalidraw` file with the same name.

##### Manual export (no Playwright)

If you don't want to install Playwright:

1. Open the `.excalidraw` file at [excalidraw.com](https://excalidraw.com/)
2. Select all elements (Ctrl+A / Cmd+A)
3. Open the export dialog (hamburger menu > Export image)
4. Toggle **Background** off
5. Set **Scale** to **3x**
6. Click **Copy to clipboard** or **Save as PNG**

## Offline docs releases

Each `docs-vX.Y.Z` [release](https://github.com/wasmCloud/wasmcloud.com/releases) is cut by [release-docs.yml](.github/workflows/release-docs.yml) and publishes the `ghcr.io/wasmcloud/docs:X.Y.Z` image and these assets, all named after the release:

- `wasmcloud-docs-X.Y.Z.tar.gz`, the offline docs
- `wasmcloud-docs-X.Y.Z.spdx.json`, an SPDX SBOM of the build's dependencies, generated by Syft from `package-lock.json`. The tarball itself is static HTML and the JavaScript bundled from them, so scanners will match advisories in build-only packages such as webpack; the VEX document is where those are marked not affecting.
- `wasmcloud-docs-X.Y.Z.openvex.json`, the [OpenVEX document](vex.openvex.json) of advisories that don't affect the docs
- `wasmcloud-docs-X.Y.Z.tar.gz.sha256`, the tarball's checksum
- Sigstore bundles for the SLSA build provenance and the SBOM attestation

The image carries a BuildKit SBOM of each platform, which covers the `nginx:alpine` packages it serves the site with.

Releases up to `docs-v2.12.3` carry only the tarball and its checksum.

### Verifying a release

The tarball, its checksum, the SBOM, the VEX document and the image carry SLSA build provenance signed by the release workflow. Verify them with the [GitHub CLI](https://cli.github.com/):

```bash
gh attestation verify wasmcloud-docs-X.Y.Z.tar.gz \
  --repo wasmCloud/wasmcloud.com \
  --signer-workflow wasmCloud/wasmcloud.com/.github/workflows/release-docs.yml

gh attestation verify oci://ghcr.io/wasmcloud/docs:X.Y.Z \
  --repo wasmCloud/wasmcloud.com \
  --signer-workflow wasmCloud/wasmcloud.com/.github/workflows/release-docs.yml
```

To check the SBOM attestation:

```bash
gh attestation verify wasmcloud-docs-X.Y.Z.tar.gz \
  --repo wasmCloud/wasmcloud.com \
  --signer-workflow wasmCloud/wasmcloud.com/.github/workflows/release-docs.yml \
  --predicate-type https://spdx.dev/Document/v2.3
```

The workflow publishes only from `main` or a `docs-v*` tag.

### Updating the VEX document

When an advisory matches a package in the SBOM but doesn't affect the docs, add an [OpenVEX statement](https://github.com/openvex/spec/blob/main/OPENVEX-SPEC.md#statement) to [vex.openvex.json](vex.openvex.json), and bump its `version` and `timestamp` in the same change. Each release copies the document as it stands, so the `@id` and `version` together name the copy a release carries.
