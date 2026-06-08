# Trackway

Application de gestion Kanban et roadmap client.

## Prérequis

- Java 21
- Node.js 18+
- Docker & Docker Compose
- PostgreSQL (via Docker)

## Installation

### 1. Base de données

```bash
docker compose up -d
```

### 2. Configuration du backend

Le fichier `backend/src/main/resources/application.yml` contient des secrets (clé JWT) et est ignoré par Git.

Pour configurer votre environnement local :

```bash
# Copier le template de configuration
cp backend/src/main/resources/application-dev.yml backend/src/main/resources/application.yml

# Éditer le fichier et remplacer VOTRE_CLE_SECRETE_ICI par une vraie clé
# Vous pouvez en générer une avec :
openssl rand -base64 32
```

Collez la clé générée dans le champ `jwt.secret` du fichier `application.yml`.

### 3. Lancer le backend

```bash
cd backend
./mvnw spring-boot:run
```

Le serveur démarre sur http://localhost:8080.

### 4. Lancer le frontend

```bash
cd frontend
npm install
npx ng serve
```

L'application est accessible sur http://localhost:4200.
