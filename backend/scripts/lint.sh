#!/usr/bin/env bash

set -e
set -x

uv run mypy app tests
uv run ty check app tests
uv run ruff check app tests
uv run ruff format app tests --check
