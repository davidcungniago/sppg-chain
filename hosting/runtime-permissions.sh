#!/usr/bin/env bash
# Linux server only: bind-mounted public files and node keys must be readable by Besu's user.
# File contents, consensus parameters and secret key bytes remain unchanged.
set -euo pipefail
test "$(id -u)" = 0
cd "$(dirname "$0")/.."
node -e "const c=require('./.runtime/demo/config.json');if(c.variant!=='demo'||c.chainId!==20261201)process.exit(1)"
image='hyperledger/besu@sha256:19d6cf7fffda207c814778b301b9d4eb8f6f2d7acaad7e4ca4a974784b4f8554'
node_uid=$(docker run --rm --entrypoint id "$image" -u besu)
node_gid=$(docker run --rm --entrypoint id "$image" -g besu)
chmod 0444 .runtime/demo/genesis.json .runtime/demo/rpc-public.pem .runtime/demo/observer-gateway.cjs
for name in bgn pemda inspektorat kemendikdasmen observer; do
  chmod 0444 ".runtime/demo/${name}/static-nodes.json"
  chown "${node_uid}:${node_gid}" ".runtime/demo/secrets/${name}.key" ".runtime/demo/${name}/permissions_config.toml"
  chmod 0600 ".runtime/demo/secrets/${name}.key" ".runtime/demo/${name}/permissions_config.toml"
done
