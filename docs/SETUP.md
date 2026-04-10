# Kaliban - Guide de mise en place

## Prerequis

| Outil | Version minimale |
|-------|-----------------|
| Java | 21 |
| Node.js | 22+ |
| Docker & Docker Compose | recent |
| Maven | 3.9+ (ou utiliser le wrapper `./mvnw`) |

---

## 1. Base de donnees (PostgreSQL)

Lancer PostgreSQL via Docker Compose depuis la racine du projet :

```bash
docker compose up -d
```

Cela demarre une instance PostgreSQL 16 sur le port `5432` avec :
- **Base** : `kaliban`
- **User** : `kaliban`
- **Password** : `kaliban`

Les donnees sont persistees dans un volume Docker `pgdata`.

**Verification :**
```bash
docker compose ps
# Le service postgres doit etre "running"

# Connexion directe (optionnel)
docker compose exec postgres psql -U kaliban -d kaliban
```

---

## 2. Backend (Spring Boot)

### Structure du projet

```
backend/
├── pom.xml
├── mvnw                                   # Maven wrapper
├── src/main/java/com/kaliban/
│   ├── KalibanApplication.java            # Point d'entree
│   ├── config/
│   │   ├── SecurityConfig.java            # Spring Security + CORS + JWT filter
│   │   ├── UserDetailsServiceConfig.java  # Chargement user depuis BDD
│   │   ├── GlobalExceptionHandler.java    # Gestion centralisee des erreurs
│   │   └── DataInitializer.java           # Seed admin au premier lancement
│   ├── controller/
│   │   ├── AuthController.java            # POST /api/auth/register, /api/auth/login
│   │   ├── UserController.java            # GET /api/users/me, CRUD /api/admin/users
│   │   ├── BoardController.java           # CRUD boards, colonnes, labels
│   │   ├── TaskController.java            # CRUD taches, deplacement drag & drop
│   │   ├── RoadmapController.java         # CRUD roadmaps, items, liaison taches
│   │   ├── SharedLinkController.java      # CRUD liens de partage (authentifie)
│   │   ├── SharedController.java          # Acces public roadmap partagee (GET/POST /api/shared)
│   │   ├── ActivityController.java        # Historique d'activite par board
│   │   └── NotificationController.java    # Notifications utilisateur (CRUD, lu/non lu)
│   ├── dto/
│   │   ├── RegisterRequest / LoginRequest / AuthResponse
│   │   ├── UserResponse / UpdateRoleRequest
│   │   ├── BoardRequest / BoardResponse
│   │   ├── ColumnRequest / ColumnResponse / ColumnReorderRequest
│   │   ├── TaskRequest / TaskResponse / TaskMoveRequest
│   │   ├── LabelRequest / LabelResponse
│   │   ├── RoadmapRequest / RoadmapResponse
│   │   ├── RoadmapItemRequest / RoadmapItemResponse
│   │   ├── LinkTasksRequest
│   │   ├── SharedLinkRequest / SharedLinkResponse
│   │   ├── SharedLinkAccessRequest
│   │   ├── ActivityLogResponse
│   │   └── NotificationResponse
│   ├── entity/
│   │   ├── User.java                      # Entity JPA (implemente UserDetails)
│   │   ├── Role.java                      # Enum ADMIN, MANAGER, MEMBRE
│   │   ├── Board.java                     # Board Kanban (owner + members + logo)
│   │   ├── BoardColumn.java               # Colonne d'un board (position, WIP limit)
│   │   ├── Task.java                      # Tache/carte (priorite, assignes, labels)
│   │   ├── Label.java                     # Label colore associe a un board
│   │   ├── Priority.java                  # Enum BASSE, MOYENNE, HAUTE, CRITIQUE
│   │   ├── Roadmap.java                   # Roadmap client (clientName, logo, owner)
│   │   ├── RoadmapItem.java              # Item de roadmap (titre, dates, taches liees)
│   │   ├── RoadmapItemStatus.java         # Enum PLANIFIE, EN_COURS, LIVRE
│   │   ├── RoadmapItemCategory.java       # Enum FONCTIONNALITE, AMELIORATION, CORRECTIF
│   │   ├── SharedLink.java               # Lien de partage (token UUID, expiration, password)
│   │   ├── ActivityLog.java              # Log d'activite sur un board
│   │   ├── ActivityType.java             # Enum des types d'activite
│   │   └── Notification.java             # Notification utilisateur
│   ├── repository/
│   │   ├── UserRepository.java
│   │   ├── BoardRepository.java
│   │   ├── BoardColumnRepository.java
│   │   ├── TaskRepository.java
│   │   ├── LabelRepository.java
│   │   ├── RoadmapRepository.java
│   │   ├── RoadmapItemRepository.java
│   │   ├── SharedLinkRepository.java
│   │   ├── ActivityLogRepository.java
│   │   └── NotificationRepository.java
│   ├── security/
│   │   ├── JwtService.java                # Generation / validation des tokens
│   │   └── JwtAuthenticationFilter.java   # Filtre HTTP extraction JWT
│   └── service/
│       ├── AuthService.java               # Inscription + connexion
│       ├── UserService.java               # CRUD utilisateurs + roles
│       ├── BoardService.java              # CRUD boards, colonnes, labels + controle d'acces
│       ├── TaskService.java               # CRUD taches + deplacement (drag & drop)
│       ├── RoadmapService.java            # CRUD roadmaps, items, liaison taches, progression
│       ├── SharedLinkService.java         # Generation, validation, revocation liens partage
│       ├── ActivityService.java          # Logging d'activite + creation notifications
│       └── NotificationService.java      # Lecture, marquage lu, comptage non lus
└── src/main/resources/
    └── application.yml                    # Configuration Spring Boot
```

### Lancement

```bash
cd backend
./mvnw spring-boot:run
```

L'API demarre sur **http://localhost:8080**.

> Au premier lancement, Hibernate cree automatiquement les tables (`ddl-auto: update`).
> Un compte admin est cree automatiquement si la base est vide (voir section "Compte admin par defaut").

### Configuration (application.yml)

| Propriete | Description | Valeur par defaut |
|-----------|-------------|-------------------|
| `spring.datasource.url` | URL JDBC PostgreSQL | `jdbc:postgresql://localhost:5432/kaliban` |
| `spring.datasource.username` | User BDD | `kaliban` |
| `spring.datasource.password` | Password BDD | `kaliban` |
| `jwt.secret` | Cle secrete JWT (Base64, min 256 bits) | Cle de dev pre-generee |
| `jwt.expiration` | Duree du token en ms | `86400000` (24h) |

### Endpoints API

#### Authentification (publics)

| Methode | URL | Description | Body |
|---------|-----|-------------|------|
| POST | `/api/auth/register` | Inscription | `{ firstName, lastName, email, password }` |
| POST | `/api/auth/login` | Connexion | `{ email, password }` |

**Reponse (200/201) :**
```json
{
  "token": "eyJhbGciOi...",
  "id": 1,
  "email": "user@example.com",
  "firstName": "Jean",
  "lastName": "Dupont",
  "role": "MEMBRE"
}
```

#### Utilisateur connecte (authentifie)

| Methode | URL | Description |
|---------|-----|-------------|
| GET | `/api/users/me` | Profil de l'utilisateur connecte |

#### Administration (role ADMIN requis)

| Methode | URL | Description | Body |
|---------|-----|-------------|------|
| GET | `/api/admin/users` | Liste tous les utilisateurs | - |
| GET | `/api/admin/users/{id}` | Detail d'un utilisateur | - |
| PUT | `/api/admin/users/{id}/role` | Changer le role | `{ "role": "MANAGER" }` |
| DELETE | `/api/admin/users/{id}` | Supprimer un utilisateur | - |

#### Boards Kanban (authentifie)

| Methode | URL | Description | Body |
|---------|-----|-------------|------|
| GET | `/api/boards` | Liste les boards de l'utilisateur | - |
| POST | `/api/boards` | Creer un board | `{ name, description, logo?, memberIds? }` |
| GET | `/api/boards/{id}` | Detail d'un board (colonnes + taches) | - |
| PUT | `/api/boards/{id}` | Modifier un board | `{ name, description, logo?, memberIds? }` |
| DELETE | `/api/boards/{id}` | Supprimer un board | - |

#### Colonnes (authentifie, acces au board requis)

| Methode | URL | Description | Body |
|---------|-----|-------------|------|
| POST | `/api/boards/{id}/columns` | Ajouter une colonne | `{ name, wipLimit? }` |
| PUT | `/api/boards/columns/{colId}` | Renommer / modifier WIP | `{ name, wipLimit? }` |
| DELETE | `/api/boards/columns/{colId}` | Supprimer une colonne | - |
| PUT | `/api/boards/{id}/columns/reorder` | Reordonner les colonnes | `{ columnIds: [3,1,2,4] }` |

#### Taches (authentifie, acces au board requis)

| Methode | URL | Description | Body |
|---------|-----|-------------|------|
| POST | `/api/boards/{id}/tasks` | Creer une tache | `{ title, description?, priority, columnId, dueDate?, assigneeIds?, labelIds? }` |
| PUT | `/api/boards/{id}/tasks/{taskId}` | Modifier une tache | idem creation |
| PUT | `/api/boards/{id}/tasks/{taskId}/move` | Deplacer (drag & drop) | `{ columnId, position }` |
| DELETE | `/api/boards/{id}/tasks/{taskId}` | Supprimer une tache | - |

#### Labels (authentifie, acces au board requis)

| Methode | URL | Description | Body |
|---------|-----|-------------|------|
| GET | `/api/boards/{id}/labels` | Labels du board | - |
| POST | `/api/boards/{id}/labels` | Creer un label | `{ name, color }` |
| DELETE | `/api/boards/labels/{labelId}` | Supprimer un label | - |

#### Roadmaps client (authentifie, MANAGER ou ADMIN)

| Methode | URL | Description | Body |
|---------|-----|-------------|------|
| GET | `/api/roadmaps` | Liste les roadmaps (ADMIN: toutes, autres: les siennes) | - |
| POST | `/api/roadmaps` | Creer une roadmap | `{ clientName, clientLogo?, description? }` |
| GET | `/api/roadmaps/{id}` | Detail avec tous les items | - |
| PUT | `/api/roadmaps/{id}` | Modifier une roadmap | `{ clientName, clientLogo?, description? }` |
| DELETE | `/api/roadmaps/{id}` | Supprimer une roadmap | - |

#### Items de roadmap (authentifie, acces a la roadmap requis)

| Methode | URL | Description | Body |
|---------|-----|-------------|------|
| POST | `/api/roadmaps/{id}/items` | Ajouter un item | `{ title, description?, category, status, startDate?, endDate? }` |
| PUT | `/api/roadmaps/items/{itemId}` | Modifier un item | idem creation |
| DELETE | `/api/roadmaps/items/{itemId}` | Supprimer un item | - |
| PUT | `/api/roadmaps/{id}/items/reorder` | Reordonner les items | `[3, 1, 2]` (liste d'IDs) |

#### Liaison taches Kanban <-> Items roadmap

| Methode | URL | Description | Body |
|---------|-----|-------------|------|
| PUT | `/api/roadmaps/items/{itemId}/tasks` | Lier des taches a un item | `{ taskIds: [1, 2, 3] }` |
| DELETE | `/api/roadmaps/items/{itemId}/tasks/{taskId}` | Delier une tache | - |

La reponse d'un `RoadmapItemResponse` inclut automatiquement :
- `totalTasks` : nombre de taches liees
- `completedTasks` : nombre de taches dans la colonne "Termine"
- `progressPercent` : pourcentage de progression calcule
- `linkedTasks` : liste `{ id, title, columnName }` de chaque tache liee

#### Liens de partage (authentifie, owner ou ADMIN)

| Methode | URL | Description | Body |
|---------|-----|-------------|------|
| POST | `/api/roadmaps/{id}/shared-links` | Generer un lien de partage | `{ expiresAt?, password? }` |
| GET | `/api/roadmaps/{id}/shared-links` | Lister les liens d'une roadmap | - |
| PUT | `/api/roadmaps/{id}/shared-links/{linkId}/revoke` | Revoquer un lien | - |
| DELETE | `/api/roadmaps/{id}/shared-links/{linkId}` | Supprimer un lien | - |

**Reponse (201) :**
```json
{
  "id": 1,
  "token": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "roadmapId": 5,
  "expiresAt": "2026-05-01T00:00:00",
  "hasPassword": true,
  "active": true,
  "createdAt": "2026-04-10T14:30:00"
}
```

#### Acces public roadmap partagee (pas d'authentification)

| Methode | URL | Description | Body |
|---------|-----|-------------|------|
| GET | `/api/shared/roadmap/{token}` | Acceder a une roadmap partagee | Query param `password` si protegee |
| POST | `/api/shared/roadmap/{token}` | Acceder avec mot de passe | `{ password }` |

**Comportement du GET :**
- Si le lien n'a pas de mot de passe : retourne directement la `RoadmapResponse`
- Si le lien a un mot de passe et qu'il n'est pas fourni : retourne `{ "passwordRequired": true }`
- Si le lien est revoque : erreur `"Ce lien a ete revoque"`
- Si le lien est expire : erreur `"Ce lien a expire"`
- Si le mot de passe est incorrect : erreur `"Mot de passe incorrect"`

#### Historique d'activite (authentifie, acces au board requis)

| Methode | URL | Description | Params |
|---------|-----|-------------|--------|
| GET | `/api/boards/{boardId}/activity` | Historique des actions sur le board | `type?` (enum ActivityType), `userId?`, `limit?` (defaut 50) |

**Types d'activite** : `TASK_CREATED`, `TASK_UPDATED`, `TASK_MOVED`, `TASK_DELETED`, `TASK_ASSIGNED`, `COLUMN_CREATED`, `COLUMN_DELETED`

**Reponse :**
```json
[
  {
    "id": 1,
    "type": "TASK_MOVED",
    "description": "Jean a deplace \"Fix bug\" de En cours vers Termine",
    "taskId": 12,
    "taskTitle": "Fix bug",
    "userFirstName": "Jean",
    "userLastName": "Dupont",
    "userId": 3,
    "createdAt": "2026-04-10T15:30:00"
  }
]
```

#### Notifications (authentifie)

| Methode | URL | Description | Params |
|---------|-----|-------------|--------|
| GET | `/api/notifications` | Notifications de l'utilisateur connecte | `limit?` (defaut 50) |
| GET | `/api/notifications/unread-count` | Nombre de notifications non lues | - |
| PUT | `/api/notifications/{id}/read` | Marquer une notification comme lue | - |
| PUT | `/api/notifications/read-all` | Marquer toutes les notifications comme lues | - |

**Reponse GET :**
```json
[
  {
    "id": 5,
    "type": "TASK_ASSIGNED",
    "message": "Jean a assigne \"Fix bug\"",
    "boardId": 1,
    "boardName": "Sprint 12",
    "taskId": 12,
    "taskTitle": "Fix bug",
    "actorFirstName": "Jean",
    "actorLastName": "Dupont",
    "read": false,
    "createdAt": "2026-04-10T15:30:00"
  }
]
```

**Evenements generant des notifications** :
- Creation de tache → notifie les membres du board
- Modification de tache → notifie les assignes + membres du board
- Deplacement de tache → notifie les assignes
- Suppression de tache → notifie les membres du board
- Assignation de tache → notifie les nouveaux assignes
- Creation/suppression de colonne → notifie les membres du board

> L'auteur de l'action n'est jamais notifie de sa propre action.

#### Authentification des requetes

Toutes les requetes authentifiees doivent inclure le header :
```
Authorization: Bearer <token_jwt>
```

### Controle d'acces

**Boards** — un utilisateur peut acceder a un board s'il est :
- **Owner** du board (createur)
- **Membre** du board (ajoute via `memberIds`)
- **ADMIN** (acces global)

**Roadmaps** — un utilisateur peut acceder a une roadmap s'il est :
- **Owner** de la roadmap (createur)
- **ADMIN** (voit toutes les roadmaps)

### Modele de donnees

```
users ──< board_members >── boards ──< board_columns ──< tasks
  │                           │                            │  │
  │                           └──< labels ─────────────────┘  │
  │                                          (task_labels)    │
  └───────────────────────────────────────────────────────────┘
                                              (task_assignees)

users ──< roadmaps ──< roadmap_items >──< roadmap_item_tasks >── tasks
              │
              └──< shared_links (token UUID, expiration, password, active)

boards ──< activity_logs >── users
users  ──< notifications (recipient) ──< users (actor)
```

- Un **Board** a N colonnes (ordonnees par `position`)
- Une **BoardColumn** a N taches (ordonnees par `position`)
- Une **Task** a N assignes (users) et N labels
- Un **Label** est lie a un board
- Priorites : `BASSE`, `MOYENNE`, `HAUTE`, `CRITIQUE`
- Une **Roadmap** a N items (ordonnees par `position`)
- Un **RoadmapItem** a N taches liees (relation ManyToMany vers Task)
- Categories : `FONCTIONNALITE`, `AMELIORATION`, `CORRECTIF`
- Statuts item : `PLANIFIE`, `EN_COURS`, `LIVRE`
- La progression d'un item est calculee dynamiquement : taches dans la colonne "Termine" / total taches liees
- Un **SharedLink** est un lien de partage lie a une roadmap (token UUID unique)
  - Expiration optionnelle (`expiresAt`)
  - Mot de passe optionnel (hashe BCrypt)
  - Peut etre revoque (`active = false`)
  - Une roadmap peut avoir plusieurs liens actifs simultanement
- Un **ActivityLog** represente une action sur un board
  - Lie a un board et a l'utilisateur qui a effectue l'action
  - Types : TASK_CREATED, TASK_UPDATED, TASK_MOVED, TASK_DELETED, TASK_ASSIGNED, COLUMN_CREATED, COLUMN_DELETED
  - Filtrable par type et par membre
  - Affichage chronologique
- Une **Notification** est envoyee a un utilisateur suite a une action le concernant
  - Lie au destinataire (recipient) et a l'auteur de l'action (actor)
  - Contient les references au board et a la tache concernes
  - Marquage lu/non lu
  - L'auteur de l'action n'est jamais notifie

### Securite

- **Mots de passe** : hashes avec BCrypt
- **Tokens JWT** : signes HMAC-SHA256, expiration 24h
- **CORS** : autorise `http://localhost:4200` uniquement
- **Sessions** : desactivees (stateless)
- **Roles** : controle via `@EnableMethodSecurity` et filtres de route Spring Security
- **Liens de partage** : token UUID, mot de passe hashe BCrypt, verification expiration/revocation
- **Routes publiques** : `/api/auth/**`, `/api/shared/**` (GET et POST)

---

## 3. Frontend (Angular)

### Structure du projet

```
frontend/
├── angular.json
├── package.json
├── src/
│   ├── environments/
│   │   ├── environment.ts                   # Dev : apiUrl = http://localhost:8080/api
│   │   └── environment.prod.ts              # Prod : apiUrl = /api
│   ├── app/
│   │   ├── app.component.ts                 # Composant racine (router-outlet)
│   │   ├── app.config.ts                    # Providers (router, http, interceptors)
│   │   ├── app.routes.ts                    # Routes avec lazy loading + guards
│   │   ├── models/
│   │   │   ├── user.model.ts                # Interfaces User, AuthResponse, enums
│   │   │   ├── board.model.ts               # Interfaces Board, Column, Task, Label, enums
│   │   │   └── roadmap.model.ts             # Interfaces Roadmap, RoadmapItem, enums
│   │   ├── auth/
│   │   │   ├── login/login.component.ts     # Page de connexion
│   │   │   └── register/register.component.ts # Page d'inscription
│   │   ├── admin/
│   │   │   └── users/users.component.ts     # Gestion des utilisateurs (admin)
│   │   ├── home/
│   │   │   └── home.component.ts            # Page d'accueil post-connexion
│   │   ├── boards/
│   │   │   ├── board-list/board-list.component.ts    # Liste des boards + creation
│   │   │   ├── board-detail/board-detail.component.ts # Vue Kanban (drag & drop)
│   │   │   ├── board-edit-dialog/board-edit-dialog.component.ts # Dialog edition board
│   │   │   └── task-dialog/task-dialog.component.ts  # Dialog creation/edition tache
│   │   ├── roadmaps/
│   │   │   ├── roadmap-list/roadmap-list.component.ts       # Liste des roadmaps client
│   │   │   ├── roadmap-detail/roadmap-detail.component.ts   # Vue timeline (items, progression)
│   │   │   ├── roadmap-item-dialog/roadmap-item-dialog.component.ts # Dialog creation/edition item
│   │   │   ├── link-tasks-dialog/link-tasks-dialog.component.ts    # Dialog liaison taches Kanban
│   │   │   ├── share-dialog/share-dialog.component.ts       # Dialog generation/gestion liens partage
│   │   │   └── roadmap-edit-dialog/roadmap-edit-dialog.component.ts # Dialog edition roadmap
│   │   ├── shared-roadmap/
│   │   │   └── shared-roadmap.component.ts  # Vue publique lecture seule (client, pas d'auth)
│   │   └── shared/
│   │       ├── guards/auth.guard.ts         # Guards : authGuard, adminGuard, guestGuard
│   │       ├── interceptors/jwt.interceptor.ts # Injection auto du Bearer token
│   │       ├── layout/
│   │       │   ├── layout.component.ts      # Layout principal (navbar + outlet)
│   │       │   └── navbar.component.ts      # Barre de navigation Material
│   │       └── services/
│   │           ├── auth.service.ts          # Login, register, logout, stockage JWT
│   │           ├── user.service.ts          # Appels API admin users
│   │           ├── board.service.ts         # Appels API boards, colonnes, taches, labels
│   │           ├── roadmap.service.ts       # Appels API roadmaps, items, liaison taches, liens partage
│   │           └── notification.service.ts # Appels API notifications, compteur non lus (polling)
```

### Lancement

```bash
cd frontend
npm install    # uniquement au premier lancement
npx ng serve
```

L'application demarre sur **http://localhost:4200**.

### Architecture technique

| Concept | Implementation |
|---------|---------------|
| **Framework** | Angular 18 standalone components |
| **UI** | Angular Material (theming custom) |
| **Drag & Drop** | Angular CDK `DragDropModule` |
| **Routing** | Lazy loading par composant |
| **Auth** | JWT stocke dans `localStorage` |
| **Interceptor** | `jwtInterceptor` ajoute le header `Authorization` a chaque requete |
| **Guards** | `authGuard` (connecte), `adminGuard` (ADMIN), `guestGuard` (non connecte) |

### Routes

| Path | Composant | Guard | Description |
|------|-----------|-------|-------------|
| `/shared/:token` | SharedRoadmapComponent | aucun | Vue publique lecture seule (client) |
| `/login` | LoginComponent | guestGuard | Connexion |
| `/register` | RegisterComponent | guestGuard | Inscription |
| `/` | HomeComponent | authGuard | Accueil |
| `/boards` | BoardListComponent | authGuard | Liste des boards |
| `/boards/:id` | BoardDetailComponent | authGuard | Vue Kanban d'un board |
| `/roadmaps` | RoadmapListComponent | authGuard | Liste des roadmaps client |
| `/roadmaps/:id` | RoadmapDetailComponent | authGuard | Vue timeline d'une roadmap |
| `/admin/users` | UsersComponent | authGuard + adminGuard | Gestion users |

### Page Admin (Utilisateurs)

- Tableau listant tous les utilisateurs
- Changement de role via dropdown (ADMIN, MANAGER, MEMBRE)
- Suppression d'un utilisateur (avec confirmation)
- Protection : impossible de se supprimer soi-meme
- Notifications snackbar sur succes/erreur

### Page Liste des Boards (`/boards`)

- Grille de cartes affichant les boards accessibles (avec logo si renseigne)
- Creation d'un board inline (nom, description, logo URL)
  - Option "Creer une roadmap client associee" : ajoute les champs nom du client, description roadmap
  - Le logo du board est automatiquement reutilise pour la roadmap associee
- Modification via dialog (nom, description, logo, membres) accessible depuis le menu contextuel
- Suppression via menu contextuel
- Clic sur une carte pour ouvrir la vue Kanban

### Vue Kanban (`/boards/:id`)

- **Colonnes** : affichees horizontalement, scrollables
  - Ajout via menu du board
  - Renommage par double-clic sur le titre
  - Suppression via menu contextuel de la colonne
  - Indicateur WIP (rouge si le nombre de taches depasse la limite)
- **Taches (cartes)** :
  - Drag & drop entre colonnes et au sein d'une colonne (CDK)
  - Affichage : titre, priorite (chip colore), labels, date d'echeance, avatars des assignes
  - Date d'echeance en rouge si depassee
  - Clic pour ouvrir le dialog d'edition
- **Filtres** (barre en haut) :
  - Recherche textuelle (titre + description)
  - Filtre par priorite
- **Dialog tache** (creation / edition) :
  - Titre, description, priorite, colonne, date d'echeance (datepicker), assignes
  - Bouton supprimer en mode edition

### Page Liste des Roadmaps (`/roadmaps`)

- Grille de cartes par client (logo ou avatar initial)
- Creation inline (nom client, description, URL logo)
- Modification via dialog (nom client, description, logo) accessible depuis le menu contextuel
- Suppression via menu contextuel
- Clic sur une carte pour ouvrir la vue timeline

### Vue Timeline Roadmap (`/roadmaps/:id`)

- **En-tete** : logo/avatar client, nom, description, bouton "Modifier" (ouvre le dialog d'edition)
- **Items** affiches en liste verticale, reordonnables par drag & drop
  - Marqueur colore par statut : gris (Planifie), bleu (En cours), vert (Livre)
  - Chips categorie (Fonctionnalite/Amelioration/Correctif) et statut
  - Dates debut/fin
  - **Barre de progression** calculee automatiquement :
    - Basee sur le ratio taches terminees / total taches liees
    - Affichage `X/Y taches terminees (Z%)`
    - Couleur accent si 100%
  - Liste des taches liees avec icone check/uncheck selon leur colonne Kanban
- **Dialog item** (creation / edition) :
  - Titre, description, categorie, statut, date debut, date fin
  - Bouton supprimer en mode edition
- **Dialog liaison taches** :
  - Selection d'un board dans un dropdown
  - Chargement des taches du board
  - Recherche textuelle
  - Checkboxes pour selectionner/deselectionner les taches
  - Taches deja liees pre-cochees
- **Bouton "Partager"** : ouvre le dialog de gestion des liens de partage
- **Bouton historique** (icone horloge) : ouvre/ferme le panneau d'activite lateral

### Panneau d'activite (dans la vue Kanban)

Panneau lateral droit dans la vue board, accessible via le bouton historique.

- **Filtres** :
  - Par type d'action (creation, modification, deplacement, assignation, suppression, colonne)
  - Par membre du board
- **Liste chronologique** des actions avec :
  - Avatar de l'auteur
  - Description de l'action en francais
  - Temps relatif ("il y a 5min", "il y a 2h", "il y a 3j")
- Le panneau se met a jour a chaque ouverture

### Notifications (cloche dans la navbar)

Systeme de notifications in-app accessible depuis toutes les pages authentifiees.

- **Cloche avec badge** : affiche le nombre de notifications non lues
  - Badge rouge avec compteur
  - Polling automatique toutes les 30 secondes
- **Menu deroulant** au clic sur la cloche :
  - Bouton "Tout marquer lu" si des non lues existent
  - Liste des notifications avec :
    - Message de l'action
    - Nom du board concerne
    - Temps relatif
    - Point bleu pour les non lues (fond bleu clair)
  - Clic sur une notification : marque comme lu et navigue vers le board
- **Evenements notifies** : assignation, deplacement, modification, creation, suppression de taches et colonnes
- L'auteur d'une action ne recoit pas de notification pour sa propre action

### Dialog de partage (`/roadmaps/:id` > bouton Partager)

- **Generation de lien** :
  - Date d'expiration optionnelle (datepicker)
  - Mot de passe optionnel
  - Le lien est copie automatiquement dans le presse-papiers a la creation
- **Liste des liens existants** :
  - URL du lien (clic pour copier)
  - Indicateurs : protege par mot de passe, date d'expiration, statut revoque
  - Actions : revoquer (desactiver sans supprimer), supprimer definitivement

### Vue publique client (`/shared/:token`)

Vue en lecture seule accessible sans authentification, destinee aux clients.

- **Page mot de passe** : si le lien est protege, formulaire de saisie du mot de passe
- **Page erreur** : si le lien est invalide, revoque ou expire
- **Vue roadmap** :
  - En-tete avec logo/avatar et nom du client
  - Timeline verticale des items avec marqueurs de statut colores
  - Chips categorie et statut
  - Dates de debut/fin
  - Barres de progression basees sur les taches liees
  - Aucun element d'interface interne (pas de navbar, pas de boutons d'edition, pas de drag & drop)
  - Design responsive (mobile/tablette)
  - Footer "Roadmap partagee en lecture seule"

---

## 4. Demarrage rapide

### Methode automatique (recommandee)

```bash
./start.sh
```

Ce script :
1. Demarre PostgreSQL via Docker Compose
2. Attend que la base soit prete
3. Si la base est vide et des backups existent, propose une restauration interactive
4. Affiche les instructions pour lancer le backend et le frontend

### Methode manuelle

```bash
# 1. Demarrer la base de donnees
docker compose up -d

# 2. Demarrer le backend (terminal 1)
cd backend
./mvnw spring-boot:run

# 3. Demarrer le frontend (terminal 2)
cd frontend
npm install
npx ng serve

# 4. Ouvrir http://localhost:4200
```

### Compte admin par defaut

Au premier lancement (base vide), un compte admin est cree automatiquement :

| Champ | Valeur |
|-------|--------|
| Email | `admin@kaliban.com` |
| Mot de passe | `admin123` |
| Role | ADMIN |

> Ce seed ne s'execute que si la table `users` est vide. Voir `DataInitializer.java`.

---

## 5. Backup & Restauration

Les donnees PostgreSQL sont persistees dans un volume Docker `pgdata`. En cas de suppression du volume (`docker compose down -v`), les donnees sont perdues. Le script `db-backup.sh` permet de sauvegarder et restaurer la base.

### Commandes

```bash
# Creer un backup (dump SQL horodate)
./db-backup.sh dump

# Lister les backups disponibles
./db-backup.sh list

# Restaurer un backup (choix interactif)
./db-backup.sh restore

# Restaurer un backup specifique
./db-backup.sh restore backups/kaliban_20260410_120000.sql
```

Les backups sont stockes dans le dossier `backups/` a la racine du projet (fichiers `kaliban_YYYYMMDD_HHMMSS.sql`).

### Restauration au demarrage

Le script `start.sh` detecte automatiquement si la base est vide. Si des backups existent, il propose une restauration interactive avant de demarrer.

---

## 6. Production (a prevoir)

- [ ] Changer `jwt.secret` par une cle forte (min 256 bits, Base64)
- [ ] Passer `ddl-auto` de `update` a `validate` et utiliser Flyway/Liquibase pour les migrations
- [ ] Configurer les CORS pour le domaine de production
- [ ] Ajouter HTTPS
- [ ] Externaliser les secrets (variables d'environnement ou vault)
- [ ] Builder le frontend en production (`ng build --configuration=production`) et le servir via Nginx ou Spring Boot
- [ ] Changer le mot de passe admin par defaut ou desactiver le seed
