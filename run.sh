#!/bin/bash
# Trackway - Script de démarrage avec chargement des variables d'environnement

set -euo pipefail

# Couleurs
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKUP_DIR="$SCRIPT_DIR/backups"

# Charger les variables d'environnement depuis .env
if [ -f "$SCRIPT_DIR/.env" ]; then
    echo -e "${GREEN}✓${NC} Chargement du fichier .env"
    set -a
    source "$SCRIPT_DIR/.env"
    set +a
else
    echo -e "${YELLOW}⚠${NC} Fichier .env non trouvé"
    echo "  Créez un fichier .env en vous basant sur .env.example"
    echo "  cp .env.example .env"
    exit 1
fi

# Valider que les variables requises sont définies
REQUIRED_VARS=("DB_PASSWORD" "JWT_SECRET")
for var in "${REQUIRED_VARS[@]}"; do
    if [ -z "${!var:-}" ]; then
        echo -e "${RED}✗${NC} Variable d'environnement requise non définie: $var"
        exit 1
    fi
done

echo -e "${GREEN}✓${NC} Variables d'environnement chargées"

# Démarrer Docker Compose
echo -e "${GREEN}Démarrage de PostgreSQL...${NC}"
docker compose -f "$SCRIPT_DIR/docker-compose.yml" up -d

# Attendre que PostgreSQL soit prêt
echo -e "${YELLOW}Attente du démarrage de PostgreSQL...${NC}"
CONTAINER_NAME="${COMPOSE_PROJECT_NAME:-trackway}-postgres-1"
for i in {1..30}; do
    if docker exec "$CONTAINER_NAME" pg_isready -U "${DB_USER:trackway}" -h localhost > /dev/null 2>&1; then
        echo -e "${GREEN}✓${NC} PostgreSQL est prêt"
        break
    fi
    echo -n "."
    sleep 1
done

# Vérifier si la base est vide (pas de tables)
echo ""
echo "Vérification de l'état de la base de données..."
TABLE_COUNT=$(docker exec "$CONTAINER_NAME" psql -U "${DB_USER:trackway}" -d "${DB_NAME:trackway}" -t -c "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public';" 2>/dev/null | tr -d ' ') || TABLE_COUNT="0"

if [ "$TABLE_COUNT" = "0" ] || [ -z "$TABLE_COUNT" ]; then
    echo -e "${YELLOW}Base de données vide${NC}"

    # Vérifier si des backups sont disponibles
    mkdir -p "$BACKUP_DIR"
    mapfile -t BACKUPS < <(find "$BACKUP_DIR" -maxdepth 1 -name "trackway_*.sql" -type f -printf '%T@ %p\n' | sort -rn | cut -d' ' -f2-)

    if [ ${#BACKUPS[@]} -gt 0 ]; then
        echo ""
        echo "Des backups sont disponibles :"
        for i in "${!BACKUPS[@]}"; do
            FILE=$(basename "${BACKUPS[$i]}")
            SIZE=$(du -h "${BACKUPS[$i]}" | cut -f1)
            echo "  $((i+1)). $FILE ($SIZE)"
        done
        echo "  0. Démarrer avec une base vide"
        echo ""
        read -p "Restaurer un backup ? (numero ou 0) : " CHOICE

        if [ "$CHOICE" != "0" ] && [ -n "$CHOICE" ]; then
            IDX=$((CHOICE-1))
            if [ $IDX -ge 0 ] && [ $IDX -lt ${#BACKUPS[@]} ]; then
                echo -e "${GREEN}Restauration de $(basename "${BACKUPS[$IDX]}")...${NC}"
                docker exec "$CONTAINER_NAME" psql -U "${DB_USER:trackway}" -d "${DB_NAME:trackway}" -c "DROP DATABASE IF EXISTS \"${DB_NAME:trackway}\";" || true
                docker exec "$CONTAINER_NAME" psql -U "${DB_USER:trackway}" -d postgres -c "CREATE DATABASE \"${DB_NAME:trackway}\" OWNER \"${DB_USER:trackway}\";" || true
                docker exec -i "$CONTAINER_NAME" psql -U "${DB_USER:trackway}" -d "${DB_NAME:trackway}" < "${BACKUPS[$IDX]}" > /dev/null 2>&1
                echo -e "${GREEN}✓${NC} Restauration terminée"
            else
                echo -e "${YELLOW}Choix invalide, démarrage avec base vide${NC}"
            fi
        else
            echo "Démarrage avec base vide"
        fi
    fi
else
    echo -e "${GREEN}✓${NC} Base existante détectée ($TABLE_COUNT tables)"
fi

# Menu
echo ""
echo "==================================="
echo "   Trackway - Infrastructure prête"
echo "==================================="
echo ""
echo "Sélectionnez ce que vous voulez faire:"
echo "  1) Démarrer le backend (Java)"
echo "  2) Démarrer le frontend (Angular)"
echo "  3) Démarrer les deux (ouvrez 2 terminaux)"
echo "  4) Quitter (garder Docker actif)"
echo ""
read -p "Choix (1-4): " CHOICE

case "$CHOICE" in
    1)
        echo -e "${GREEN}Démarrage du backend...${NC}"
        cd "$SCRIPT_DIR/backend"
        ./mvnw spring-boot:run
        ;;
    2)
        echo -e "${GREEN}Démarrage du frontend...${NC}"
        cd "$SCRIPT_DIR/frontend"
        npx ng serve
        ;;
    3)
        echo -e "${GREEN}Backend et frontend prêts à démarrer${NC}"
        echo ""
        echo "Terminal 1 - Backend:"
        echo "  cd $SCRIPT_DIR/backend"
        echo "  ./mvnw spring-boot:run"
        echo ""
        echo "Terminal 2 - Frontend:"
        echo "  cd $SCRIPT_DIR/frontend"
        echo "  npx ng serve"
        ;;
    *)
        echo "Services actifs, vous pouvez démarrer le backend et/ou frontend manuellement"
        exit 0
        ;;
esac
