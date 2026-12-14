#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
cargo build-sbf --manifest-path chain/programs/dropsafe/Cargo.toml --sbf-out-dir "$PWD/chain/target/deploy"
sha256sum chain/target/deploy/dropsafe.so chain/artifacts/dropsafe-devnet.so
cmp chain/target/deploy/dropsafe.so chain/artifacts/dropsafe-devnet.so
