# gVisor runtime

xSphere 0.4.0 uses [release-20261229.0-xsphere.1](https://github.com/Axpz/gvisor/releases/tag/release-20261229.0-xsphere.1).
It includes the containerd shim restore hook and experimental ARM64 systrap
pointer authentication state preservation. Check the source revisions,
archive SHA-256 and individual file digests in [release.json](../release.json).
The chart expects an existing node runtime.

Download the matching gvisor-linux-ARCH.tar.zstd, .tar.zstd.sha256 and
.SHA256SUMS files from the gVisor release. Verify the archive in its download
directory. Extract into a new directory and verify all its binaries.
For example, on Linux AMD64 run

```sh
sha256sum -c gvisor-linux-amd64.tar.zstd.sha256
mkdir runtime
tar --zstd -xf gvisor-linux-amd64.tar.zstd -C runtime
(cd runtime && sha256sum -c ../gvisor-linux-amd64.SHA256SUMS)
```

Keep runsc, its shim and gvisor-bin together. Keep the previous version for
rollback. Start with fresh snapshots on the same node and exact build.
The experimental ARM64 patch changes checkpoint serialization. Restrict host
checkpoint paths to trusted workloads and protect snapshots as secrets.

## Validation on 2026-12-29

[Native CI](https://github.com/Axpz/agent-sandbox/actions/runs/52497861514)
built both Linux archives and tested the shim and systrap. On K3s v1.37.2+k3s1
an AMD64 Pod retained an in-memory counter across recreation (34 to 38).
On a PAC-capable ARM64 host, an isolated instance of K3s containerd passed
a CRI restore with a five-instruction PAC probe (6 to 9). Both rejected a
missing checkpoint. The full API workflow below was tested on AMD64 only.

On a separate AMD64 RuntimeClass with a fresh PVC, the workspace SDK started a
process through envd. Pause returned 204 and removed the Pod. Resume returned
201 with a different Pod UID. The counter advanced from 8 to 20 and then 24.
The process retained its random value. Deletion returned 204. A process started
via kubectl exec stopped advancing after restore. Use the application launch
path for validation and check live progress after the Pod is ready.

## Deployment checks

The default workflow preserves the PVC. For opt-in memory restore follow the
[lifecycle guide](../docs/lifecycle.md). When the chart also manages the
runtime template, pin runtime.image by digest, set nodeSelector's
`kubernetes.io/hostname` to api.checkpoint.nodeName, and match runtime.runtimeClassName
to api.checkpoint.runtimeClassName. Apply the same constraints to externally
managed templates. The runtime image needs the envd supervisor and recovery
hook. The supervisor discovers optional command-line flags at startup.

## Future runtime updates

[The CI source lock](candidate.json) identifies the revision tested in an
isolated handler. Its upstream SHA-512 values apply only to Google's archives.
To reproduce the patch digests at this revision, run

```sh
git diff --full-index --binary release-20261229.0 HEAD -- pkg/shim | sha256sum
git diff --full-index --binary release-20261229.0 HEAD -- pkg/abi pkg/cpuid pkg/sentry test/syscalls/linux/pointer_auth.cc | sha256sum
```

For each change, build both native archives, run the PAC checks on capable
hardware and test the API lifecycle on a separate pool. Update release.json
with the verified build and publish a new tag only after validation.
