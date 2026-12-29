#!/bin/sh
set -eu

# Some workspace images omit Jupyter.
if [ -x /root/.jupyter/start-up.sh ]; then
    /root/.jupyter/start-up.sh &
fi

# envd builds differ in their optional flags. Probe once before supervision.
envd=/usr/local/bin/envd
help=$("$envd" -h 2>&1 || true)
set -- -isnotfc
for option in -no-cgroups -verbose; do
    if printf '%s\n' "$help" | grep -Eq "^[[:space:]]*$option([[:space:]]|$)"; then
        set -- "$@" "$option"
    fi
done
unset help

# gVisor's checkpoint saves the sentry and application memory but rebuilds the
# netstack on restore, so envd's edge-triggered netpoller never re-learns that
# the listener is ready and accept() blocks forever while the process still
# looks healthy. Only a fresh process image recovers: the postStart hook kills
# the wedged envd and this loop starts its replacement. Upstream e2b gets the
# same behaviour from systemd's Restart=always.
while :; do
	"$envd" "$@" || true
	# Keep a permanently failing envd from spinning the CPU.
	sleep 1
done
