#!/bin/bash
# Trackway - Backup & Restore de la base de donnees PostgreSQL

BACKUP_DIR="$(dirname "$0")/backups"
COMPOSE_FILE="$(dirname "$0")/docker-compose.yml"
CONTAINER_NAME="trackway-postgres-1"
DB_NAME="trackway"
DB_USER="trackway"

mkdir -p "$BACKUP_DIR"

dump() {
    if ! docker compose -f "$COMPOSE_FILE" ps --status running | grep -q postgres; then
        echo "Erreur : le conteneur PostgreSQL n'est pas lance."
        echo "Lancez d'abord : docker compose up -d"
        exit 1
    fi

    TIMESTAMP=$(date +%Y%m%d_%H%M%S)
    DUMP_FILE="$BACKUP_DIR/trackway_${TIMESTAMP}.sql"

    echo "Dump de la base en cours..."
    docker exec "$CONTAINER_NAME" pg_dump -U "$DB_USER" "$DB_NAME" > "$DUMP_FILE"

    if [ $? -eq 0 ]; then
        echo "Backup cree : $DUMP_FILE"
        echo "Taille : $(du -h "$DUMP_FILE" | cut -f1)"
    else
        echo "Erreur lors du dump."
        rm -f "$DUMP_FILE"
        exit 1
    fi
}

restore() {
    DUMP_FILE="$1"

    if [ -z "$DUMP_FILE" ]; then
        # Lister les backups disponibles
        BACKUPS=($(ls -t "$BACKUP_DIR"/trackway_*.sql 2>/dev/null))
        if [ ${#BACKUPS[@]} -eq 0 ]; then
            echo "Aucun backup trouve dans $BACKUP_DIR/"
            exit 1
        fi

        echo "Backups disponibles :"
        for i in "${!BACKUPS[@]}"; do
            FILE=$(basename "${BACKUPS[$i]}")
            SIZE=$(du -h "${BACKUPS[$i]}" | cut -f1)
            echo "  $((i+1)). $FILE ($SIZE)"
        done

        read -p "Numero du backup a restaurer (ou 'q' pour quitter) : " CHOICE
        if [ "$CHOICE" = "q" ]; then
            exit 0
        fi

        IDX=$((CHOICE-1))
        if [ $IDX -lt 0 ] || [ $IDX -ge ${#BACKUPS[@]} ]; then
            echo "Choix invalide."
            exit 1
        fi
        DUMP_FILE="${BACKUPS[$IDX]}"
    fi

    if [ ! -f "$DUMP_FILE" ]; then
        echo "Fichier non trouve : $DUMP_FILE"
        exit 1
    fi

    if ! docker compose -f "$COMPOSE_FILE" ps --status running | grep -q postgres; then
        echo "Erreur : le conteneur PostgreSQL n'est pas lance."
        echo "Lancez d'abord : docker compose up -d"
        exit 1
    fi

    echo "Restauration de $(basename "$DUMP_FILE")..."
    read -p "Cela va ecraser la base actuelle. Continuer ? (o/N) : " CONFIRM
    if [ "$CONFIRM" != "o" ] && [ "$CONFIRM" != "O" ]; then
        echo "Annule."
        exit 0
    fi

    # Drop et recree la base
    docker exec "$CONTAINER_NAME" psql -U "$DB_USER" -d postgres -c "DROP DATABASE IF EXISTS $DB_NAME;"
    docker exec "$CONTAINER_NAME" psql -U "$DB_USER" -d postgres -c "CREATE DATABASE $DB_NAME OWNER $DB_USER;"

    # Restaurer
    docker exec -i "$CONTAINER_NAME" psql -U "$DB_USER" -d "$DB_NAME" < "$DUMP_FILE"

    if [ $? -eq 0 ]; then
        echo "Restauration terminee."
    else
        echo "Erreur lors de la restauration."
        exit 1
    fi
}

list() {
    BACKUPS=($(ls -t "$BACKUP_DIR"/trackway_*.sql 2>/dev/null))
    if [ ${#BACKUPS[@]} -eq 0 ]; then
        echo "Aucun backup."
        return
    fi
    echo "Backups disponibles :"
    for f in "${BACKUPS[@]}"; do
        FILE=$(basename "$f")
        SIZE=$(du -h "$f" | cut -f1)
        echo "  - $FILE ($SIZE)"
    done
}

usage() {
    echo "Usage : $0 <commande>"
    echo ""
    echo "Commandes :"
    echo "  dump       Creer un backup de la base"
    echo "  restore    Restaurer un backup (choix interactif ou chemin en argument)"
    echo "  list       Lister les backups disponibles"
    echo ""
    echo "Exemples :"
    echo "  $0 dump"
    echo "  $0 restore"
    echo "  $0 restore backups/trackway_20260410_120000.sql"
}

case "${1:-}" in
    dump)    dump ;;
    restore) restore "$2" ;;
    list)    list ;;
    *)       usage ;;
esac
