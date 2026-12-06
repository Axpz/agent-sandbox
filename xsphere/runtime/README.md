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
