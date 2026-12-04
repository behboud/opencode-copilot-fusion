# Publishing

The `publish git distribution` workflow builds and tests every push to `main`, then publishes the prebuilt package to the fork's `distribution` branch. It can also be started manually from GitHub Actions. The branch is generated and must not be edited directly.

The published package has no build lifecycle scripts or development dependencies. OpenCode can install it from Git without running Git dependency preparation, while npm still installs its runtime dependencies. The branch advances only after the build and tests pass.

The separate release workflow publishes a tarball for each `v*` tag. To release a version, update the version with `npm version`, then push the commit and tag to the fork. The workflow can also be run manually with an existing tag.
