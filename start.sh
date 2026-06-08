#!/bin/bash
# Trackway - Script de demarrage avec proposition de restauration

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
BACKUP_DIR="$SCRIPT_DIR/backups"

echo "=== Trackway - Demarrage ==="
echo ""

# Demarrer PostgreSQL
echo "Demarrage de PostgreSQL..."
docker compose -f "$SCRIPT_DIR/docker-compose.yml" up -d

# Attendre que postgres soit pret
echo -n "Attente de PostgreSQL"
for i in $(seq 1 15); do
    if docker exec trackway-postgres-1 pg_isready -U trackway -q 2>/dev/null; then
        echo " OK"
        break
    fi
    echo -n "."
    sleep 1
done

# Verifier si la base est vide (pas de tables)
TABLE_COUNT=$(docker exec trackway-postgres-1 psql -U trackway -d trackway -t -c "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public';" 2>/dev/null | tr -d ' ')

if [ "$TABLE_COUNT" = "0" ] || [ -z "$TABLE_COUNT" ]; then
    # Base vide — proposer une restauration si des backups existent
    BACKUPS=($(ls -t "$BACKUP_DIR"/trackway_*.sql 2>/dev/null))

    if [ ${#BACKUPS[@]} -gt 0 ]; then
        echo ""
        echo "La base de donnees est vide. Des backups sont disponibles :"
        for i in "${!BACKUPS[@]}"; do
            FILE=$(basename "${BACKUPS[$i]}")
            SIZE=$(du -h "${BACKUPS[$i]}" | cut -f1)
            echo "  $((i+1)). $FILE ($SIZE)"
        done
        echo "  0. Demarrer avec une base vide"
        echo ""
        read -p "Restaurer un backup ? (numero ou 0) : " CHOICE

        if [ "$CHOICE" != "0" ] && [ -n "$CHOICE" ]; then
            IDX=$((CHOICE-1))
            if [ $IDX -ge 0 ] && [ $IDX -lt ${#BACKUPS[@]} ]; then
                echo "Restauration de $(basename "${BACKUPS[$IDX]}")..."
                docker exec -i trackway-postgres-1 psql -U trackway -d trackway < "${BACKUPS[$IDX]}" > /dev/null 2>&1
                echo "Restauration terminee."
            else
                echo "Choix invalide, demarrage avec base vide."
            fi
        else
            echo "Demarrage avec base vide."
        fi
    else
        echo "Base vide, aucun backup disponible. Demarrage initial."
    fi
else
    echo "Base existante detectee ($TABLE_COUNT tables)."
fi

echo ""
echo "=== Infrastructure prete ==="
echo ""
echo "Pour demarrer le backend :"
echo "  cd backend && ./mvnw spring-boot:run"
echo ""
echo "Pour demarrer le frontend :"
echo "  cd frontend && npx ng serve"
echo ""
echo "Pour creer un backup :"
echo "  ./db-backup.sh dump"
