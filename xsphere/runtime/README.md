# gVisor runtime

xSphere 0.3.0 uses [release-20261130.0-xsphere.1](https://github.com/Axpz/gvisor/tree/release-20261130.0-xsphere.1).
The tag pins upstream `release-20261130.0` plus the shim changes for restoring
from a host checkpoint. The release manifest records both source commits and
the SHA-256 of each installed runtime binary on Linux amd64 and arm64.

Use the checksum file for the node architecture from the xSphere release.
Run `sha256sum -c /path/to/gvisor-linux-arm64.SHA256SUMS` from the runtime
directory on an arm64 node. The checks cover runsc, the containerd shim and
the executables in `gvisor-bin/`. The runtime class is `gvisor-x`.

For checkpoint prerequisites and restore behavior, see the
[lifecycle guide](../docs/lifecycle.md). For older binaries and hashes, use
the [1103.1 manifest](https://github.com/Axpz/agent-sandbox/blob/1103.1/xsphere/release.json).

## Runtime candidate for release-20261229.0

[The source lock](candidate.json) tracks the port of the shim restore hook
and the experimental ARM64 systrap PAC state changes. The published runtime in
[release.json](../release.json) stays active until both native builds pass the
checks below. The candidate is for an isolated test node or a separate runtime
handler. The chart does not install a node runtime.

Use the upstream SHA-512 values only to verify the official gvisor.tar.zstd
archives for x86_64 and aarch64. Those binaries lack the downstream patches.
From the pinned Axpz/gvisor commit, reproduce the patch hashes with

```sh
git diff --full-index --binary release-20261229.0 HEAD -- pkg/shim | sha256sum
git diff --full-index --binary release-20261229.0 HEAD -- pkg/abi pkg/cpuid pkg/sentry test/syscalls/linux/pointer_auth.cc | sha256sum
```

1. Verify each downstream archive separately. Keep runsc, its containerd
   shim and gvisor-bin helpers together. Run the shim and systrap tests on
   both architectures and PAC tests on a PAC-capable ARM64 machine.
2. Use a separate handler and RuntimeClass named gvisor-x-candidate. Allow
   the restore annotation only for trusted workloads. Configure a separate
   test release with its own pool and a fresh PVC. The chart override is
   `--set runtime.runtimeClassName=gvisor-x-candidate` for an enabled template.
3. Follow the [memory workflow](../docs/lifecycle.md). Verify that a process
   retains its in-memory counter after Pod recreation and that a missing
   checkpoint fails without cold-starting. Use snapshots from the same
   runtime build and node. Protect checkpoint files as secrets.
4. Record the downstream archive and per-file checksums after both native
   tests pass. Keep the old handler for existing workloads and recovery.
