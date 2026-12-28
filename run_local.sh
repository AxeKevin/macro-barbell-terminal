#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export PYTHONPATH=scripts PYTHONDONTWRITEBYTECODE=1
uv run --no-project --python 3.11 --with-requirements requirements.txt python scripts/fetch_macro_data.py
uv run --no-project --python 3.11 python scripts/build_site.py
node tests/public.cjs
if [[ "$OSTYPE" == darwin* ]]; then open dist/index.html; fi
