# Kaliban - User Stories

## Epic 1 : Authentification & Gestion des utilisateurs

### US-1.1 : Inscription et connexion
**En tant qu'** utilisateur,
**je veux** pouvoir m'inscrire et me connecter a l'application,
**afin de** securiser l'acces a mes donnees.

**Criteres d'acceptation :**
- Inscription par email + mot de passe
- Connexion avec JWT
- Deconnexion avec invalidation du token
- Mot de passe hashe (bcrypt)

---

### US-1.2 : Gestion des roles
**En tant qu'** administrateur,
**je veux** pouvoir attribuer des roles aux utilisateurs (ADMIN, MANAGER, MEMBRE),
**afin de** controler les droits d'acces dans l'application.

**Criteres d'acceptation :**
- 3 roles : ADMIN, MANAGER, MEMBRE
- ADMIN : acces total
- MANAGER : gestion des boards et des roadmaps clients
- MEMBRE : lecture/ecriture sur les boards assignes

---

## Epic 2 : Gestion des boards Kanban

### US-2.1 : Creer un board
**En tant que** MANAGER ou ADMIN,
**je veux** pouvoir creer un board Kanban,
**afin d'** organiser le travail de l'equipe.

**Criteres d'acceptation :**
- Nom et description du board
- Colonnes par defaut : A faire, En cours, En revue, Termine
- Association a un ou plusieurs membres

---

### US-2.2 : Personnaliser les colonnes
**En tant que** MANAGER ou ADMIN,
**je veux** pouvoir ajouter, renommer, reordonner et supprimer des colonnes,
**afin d'** adapter le workflow a nos processus.

**Criteres d'acceptation :**
- Ajout/suppression de colonnes
- Drag & drop pour reordonner
- Renommage en place
- Limite WIP (Work In Progress) configurable par colonne

---

### US-2.3 : Creer et gerer des taches (cartes)
**En tant que** membre d'un board,
**je veux** pouvoir creer, editer et supprimer des taches,
**afin de** suivre l'avancement du travail.

**Criteres d'acceptation :**
- Titre, description, priorite (Basse, Moyenne, Haute, Critique)
- Assignation a un ou plusieurs membres
- Date d'echeance
- Labels/tags personnalisables
- Drag & drop entre colonnes et au sein d'une colonne

---

### US-2.4 : Filtrer et rechercher les taches
**En tant que** membre d'un board,
**je veux** pouvoir filtrer et rechercher les taches,
**afin de** retrouver rapidement l'information.

**Criteres d'acceptation :**
- Filtre par assignee, priorite, label, date d'echeance
- Recherche textuelle sur titre et description
- Combinaison de filtres

---

## Epic 3 : Roadmap client

### US-3.1 : Creer une roadmap client
**En tant que** MANAGER ou ADMIN,
**je veux** pouvoir creer une roadmap associee a un client,
**afin de** planifier et visualiser les livrables prevus.

**Criteres d'acceptation :**
- Nom du client, logo (optionnel)
- Vue timeline avec jalons et fonctionnalites planifiees
- Statuts des items : Planifie, En cours, Livre
- Association optionnelle a des taches d'un board Kanban

---

### US-3.2 : Gerer les items de la roadmap
**En tant que** MANAGER ou ADMIN,
**je veux** pouvoir ajouter, editer et supprimer des items sur la roadmap,
**afin de** maintenir la roadmap a jour.

**Criteres d'acceptation :**
- Titre, description, date de debut, date de fin estimee
- Categorie (fonctionnalite, amelioration, correctif)
- Progression (%) ou statut
- Reordonnement par drag & drop

---

### US-3.3 : Lier des taches Kanban a la roadmap
**En tant que** MANAGER,
**je veux** pouvoir lier des taches d'un board a un item de roadmap,
**afin de** suivre la progression reelle basee sur le Kanban.

**Criteres d'acceptation :**
- Lien N taches -> 1 item roadmap
- Calcul automatique de la progression (nb taches terminees / total)
- Indicateur visuel de progression sur la roadmap

---

## Epic 4 : Partage en lecture seule via URL

### US-4.1 : Generer un lien de partage
**En tant que** MANAGER ou ADMIN,
**je veux** pouvoir generer une URL unique de partage en lecture seule pour une roadmap client,
**afin de** permettre au client de consulter sa roadmap sans creer de compte.

**Criteres d'acceptation :**
- Generation d'un token unique (UUID) dans l'URL
- Aucune authentification requise pour acceder au lien
- Acces strictement en lecture seule
- Une roadmap peut avoir plusieurs liens actifs

---

### US-4.2 : Configurer le lien de partage
**En tant que** MANAGER ou ADMIN,
**je veux** pouvoir configurer les options du lien de partage,
**afin de** controler ce qui est visible et la duree de validite.

**Criteres d'acceptation :**
- Date d'expiration optionnelle
- Protection par mot de passe optionnelle
- Choix des sections visibles (masquer certaines categories ou items)
- Possibilite de revoquer un lien a tout moment

---

### US-4.3 : Vue lecture seule client
**En tant que** client accedant via un lien partage,
**je veux** voir la roadmap dans une vue claire et professionnelle,
**afin de** suivre l'avancement des travaux me concernant.

**Criteres d'acceptation :**
- Vue timeline lisible (pas d'actions d'edition)
- Affichage du nom du client et logo
- Indicateurs de progression par item
- Design responsive (mobile/tablette)
- Aucun element d'interface interne visible (pas de navigation vers les boards)

---

## Epic 5 : Notifications et activite

### US-5.1 : Historique d'activite
**En tant que** membre d'un board,
**je veux** voir l'historique des actions sur un board,
**afin de** suivre les modifications recentes.

**Criteres d'acceptation :**
- Log des actions : creation, deplacement, assignation, modification
- Filtre par type d'action et par membre
- Affichage chronologique

---

### US-5.2 : Notifications
**En tant que** membre assigne a une tache,
**je veux** etre notifie des changements importants,
**afin de** rester informe sans devoir verifier manuellement.

**Criteres d'acceptation :**
- Notification in-app (cloche)
- Notification sur : assignation, changement de statut, mention, echeance proche
- Marquage lu/non lu

---

## Stack technique

| Couche     | Technologie                          |
|------------|--------------------------------------|
| Frontend   | Angular 17+, Angular Material / CDK  |
| Backend    | Java 21, Spring Boot 3               |
| BDD        | PostgreSQL                           |
| Auth       | Spring Security + JWT                |
| API        | REST (OpenAPI/Swagger)               |
| Build      | Maven (back), Angular CLI (front)    |
| Conteneurs | Docker + Docker Compose              |
