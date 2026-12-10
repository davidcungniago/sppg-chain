#!/usr/bin/env bash
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y ca-certificates curl python3 unzip xz-utils docker.io docker-compose-v2
systemctl enable --now docker
install -d -m 700 /opt/sppg-chain
# Host tooling only. Application dependencies still come from the existing lockfiles.
NODE_VERSION=$(python3 -c 'import json,urllib.request; print(next(v["version"] for v in json.load(urllib.request.urlopen("https://nodejs.org/dist/index.json")) if v["version"].startswith("v22.")))')
test -n "$NODE_VERSION"
NODE_ARCHIVE="node-${NODE_VERSION}-linux-x64.tar.xz"
curl --fail --location --retry 3 "https://nodejs.org/dist/${NODE_VERSION}/${NODE_ARCHIVE}" -o "/tmp/${NODE_ARCHIVE}"
curl --fail --location --retry 3 "https://nodejs.org/dist/${NODE_VERSION}/SHASUMS256.txt" -o /tmp/node-shasums.txt
(cd /tmp && grep " ${NODE_ARCHIVE}$" node-shasums.txt | sha256sum --check -)
tar -xJf "/tmp/${NODE_ARCHIVE}" -C /usr/local --strip-components=1
rm "/tmp/${NODE_ARCHIVE}" /tmp/node-shasums.txt
if ! snap list amazon-ssm-agent >/dev/null 2>&1; then snap install amazon-ssm-agent --classic; fi
snap start amazon-ssm-agent
node --version
docker compose version
touch /opt/sppg-chain/bootstrap-ready
