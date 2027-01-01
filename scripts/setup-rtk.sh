#!/usr/bin/env bash
# RTK OSS for Linux x86_64 cloud environments (not a Windows installer).
set -euo pipefail

version=v1.4.0
asset=rtk-oss-x86_64-unknown-linux-musl.tar.gz
digest=73a40ba6c7a1c4d2dc92f59976dfb043203e52d714d20efc906297a254a7a838
bin_dir="${1:-$HOME/.local/share/kringlan-rtk/bin}"
if [[ "$(uname -s)" != Linux || "$(uname -m)" != x86_64 ]]; then
  echo "RTK pilot supports only Linux x86_64; no installation performed." >&2
  exit 1
fi

# Versioned release, not a rolling installer. Use a dedicated directory.
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
curl --fail --silent --show-error --location --retry 2 --connect-timeout 15 --max-time 120 \
  "https://github.com/rtk-ai/rtk/releases/download/$version/$asset" \
  --output "$tmp/$asset"
printf '%s  %s\n' "$digest" "$tmp/$asset" | sha256sum --check --status
echo "RTK OSS $version: archive checksum verified."
# Extract just the known member to a temporary file, never arbitrary archive paths.
tar -xOzf "$tmp/$asset" rtk > "$tmp/rtk"
chmod 755 "$tmp/rtk"
export RTK_TELEMETRY_DISABLED=1 RTK_RECALL=0 RTK_SUPPRESS_HOOK_WARNING=1
"$tmp/rtk" --version
"$tmp/rtk" gain
mkdir -p "$bin_dir"
install -m 0755 "$tmp/rtk" "$bin_dir/rtk"
printf 'Installed: %s/rtk\n' "$bin_dir"
