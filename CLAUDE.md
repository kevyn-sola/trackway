# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Kaliban is a Kanban board & client roadmap management application. It allows teams to manage boards with tasks and share read-only roadmaps with clients via unique URLs.

## Commands

### Infrastructure
```bash
docker compose up -d          # Start PostgreSQL (required before backend)
```

### Backend (Java 21 / Spring Boot 3.4 / Maven)
```bash
cd backend
./mvnw spring-boot:run        # Run on :8080
./mvnw test                   # Run all tests
./mvnw test -Dtest=ClassName  # Run single test class
./mvnw compile                # Compile only
```

### Frontend (Angular 18 / TypeScript)
```bash
cd frontend
npx ng serve                  # Dev server on :4200
npx ng build                  # Production build
npx ng test                   # Run Karma tests
```

## Architecture

### Backend (`backend/src/main/java/com/kaliban/`)

Spring Boot REST API with stateless JWT authentication. No sessions — every request carries a Bearer token.

- **Security flow**: `JwtAuthenticationFilter` extracts the token from the `Authorization` header, `JwtService` validates it, and Spring Security sets the authentication context. Route-level rules are in `SecurityConfig`.
- **Route security rules** (defined in `SecurityConfig`):
  - `/api/auth/**` — public
  - `/api/shared/**` (GET) — public (read-only client roadmap links)
  - `/api/admin/**` — requires `ROLE_ADMIN`
  - Everything else — requires authentication
- **Entity model**: `User` implements `UserDetails` directly (no separate adapter). Role is an enum (`ADMIN`, `MANAGER`, `MEMBRE`) stored as string in PostgreSQL.
- **Lombok** is used throughout entities and services (`@Data`, `@Builder`, `@RequiredArgsConstructor`).
- **Schema management**: Hibernate `ddl-auto: update` (no migration tool yet).

### Frontend (`frontend/src/app/`)

Angular 18 standalone components with lazy loading. No NgModules.

- **Auth mechanism**: `AuthService` stores the JWT in `localStorage`. The functional `jwtInterceptor` (registered in `app.config.ts`) attaches the Bearer header to all outgoing HTTP requests.
- **Route guards** (functional, in `shared/guards/auth.guard.ts`): `authGuard`, `adminGuard`, `guestGuard`.
- **Layout**: Authenticated routes are children of `LayoutComponent` (navbar + router-outlet). Auth pages (login/register) render outside the layout.
- **UI**: Angular Material with custom SCSS theme.

### Communication

Frontend calls backend at `http://localhost:8080/api` (configured in `environments/environment.ts`). CORS is configured in `SecurityConfig` to allow `http://localhost:4200`.

## Conventions

- Backend package structure: `entity`, `repository`, `service`, `controller`, `dto`, `security`, `config`
- DTOs are separate from entities — never expose entities directly in API responses
- Frontend services go in `shared/services/`, guards in `shared/guards/`
- All Angular components use inline templates and styles (no separate .html/.css files)
- French language for UI text and error messages
