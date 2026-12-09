#!/bin/sh
# SPDX-License-Identifier: Apache-2.0
set -eu

release=$(CDPATH= cd "$(dirname "$0")" && pwd)
lot=$(CDPATH= cd "$release/../.." && pwd)
export MC_LOT="${MC_LOT:-$lot}"
exec "${MC_NODE:-node}" "$release/../migration-109d029d/update.cjs" --manifest "$release/migration.json" "$@"
