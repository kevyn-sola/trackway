#!/bin/bash
# Trackway - Script d'arrêt des services

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "Arrêt de PostgreSQL..."
docker compose -f "$SCRIPT_DIR/docker-compose.yml" down

echo "Services arrêtés."
