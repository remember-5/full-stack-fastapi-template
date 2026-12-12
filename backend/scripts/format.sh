#!/bin/sh -e
set -x

uv run ruff check app tests scripts --fix
uv run ruff format app tests scripts
