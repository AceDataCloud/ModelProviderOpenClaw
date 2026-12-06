# Publishing the stable model provider

A successful push build on `main` starts [Publish stable model provider](https://github.com/AceDataCloud/ModelProviderOpenClaw/actions/workflows/publish-provider.yml). The workflow compares the tested provider archive with the last stable GitHub release. Service-only changes reuse the existing release. A change to the provider's packaged code, manifest, assets or documentation receives a new `YYYY.M.D` version. The version is the latest of the source's calendar date, its declared version and the day after the previous release. Multiple releases on one date can advance the version past today's date.

CI checks the provider at the source commit. The publisher projects the allocated version into both package manifests, compares the resulting contents with CI, and records the exact commit in the release tag. Each registry job uses the same immutable GitHub archive. GitHub Actions reports each outcome, npm verifies public tarball bytes and ClawHub verifies the public version, commit and archive digest. The independent service workflows retain their existing owners.

## Publisher identity

| Registry | Configuration for `@acedatacloud/openclaw-provider` |
| --- | --- |
| npm | The publish step reads the AceDataCloud organization Actions secret `NPM_TOKEN`. Rotate it with an npm granular token granting direct package publishing to the `@acedatacloud` scope, and preserve the secret's repository access. The package also supports token-free [trusted publishing](https://docs.npmjs.com/trusted-publishers/) for GitHub Actions using `AceDataCloud/ModelProviderOpenClaw`, workflow `publish-provider.yml`, no environment and direct publish permission. |
| ClawHub | Bind the same repository and workflow filename to the existing scoped package. The CI completion event dispatches this workflow so ClawHub can verify the GitHub OIDC identity. [ClawHub trusted publishing](https://docs.openclaw.ai/clawhub/publishing#trusted-publishing-for-packages) |

## Retry a release

Run the following after resolving a registry permission or availability problem. Both jobs verify the version independently. A registry with the correct public archive skips its upload. A different digest for the same version fails the run. Repairing an older stable release uses a separate backfill tag for any missing publication.

```sh
gh workflow run publish-provider.yml --repo AceDataCloud/ModelProviderOpenClaw --ref main -f version=2026.12.8
```

To resume a new release, rerun the failed workflow with its original successful main CI run ID. The resulting tag and committed source can also be used to inspect the prior stable version or pin a client while upgrading.
