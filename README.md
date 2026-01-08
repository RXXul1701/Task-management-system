# Mini Project Management System

A small multi-tenant project manager built with Django + GraphQL on the backend and React + TypeScript + Apollo Client + TailwindCSS on the frontend.

## Tech
- Backend: Django 4, Graphene-Django (GraphQL), PostgreSQL (SQLite fallback for quick dev)
- Frontend: React 18, TypeScript, Vite, Apollo Client, TailwindCSS

## Quickstart

### Backend
```bash
cd backend
python -m venv .venv
.\.venv\Scripts\activate  # Windows
pip install -r requirements.txt
cp env.example .env       # adjust values
python manage.py migrate
python manage.py runserver
```
GraphQL endpoint: `http://localhost:8000/graphql` (graphiql enabled).

### Frontend
```bash
cd frontend
npm install
cp env.example .env
npm run dev
```
Vite dev server defaults to `http://localhost:5173`.

## GraphQL overview
- Queries
  - `projects(organizationSlug)` – list projects for an org
  - `tasks(organizationSlug, projectId)` – list tasks scoped to an org (and project)
  - `projectStats(organizationSlug)` – counts + completion rate
  - `taskComments(taskId)` – comments for a task
- Mutations
  - `createProject`, `updateProject`
  - `createTask`, `updateTask`
  - `addTaskComment`
- Multi-tenancy: every query/mutation requires `organizationSlug`; resolvers filter by organization to ensure isolation. Frontend also sends an `x-organization-slug` header.

Example query:
```graphql
query Projects($slug: String!) {
  projects(organizationSlug: $slug) {
    edges { node { id name status dueDate taskCount completedTasks } }
  }
  projectStats(organizationSlug: $slug) { taskCount completedTasks completionRate }
}
```

Example mutation:
```graphql
mutation CreateProject($slug: String!, $name: String!) {
  createProject(organizationSlug: $slug, name: $name, status: "ACTIVE") {
    project { id name status }
  }
}
```

## Structure
- `backend/` Django project (`project_management/`) with `core` app for models + GraphQL schema.
- `frontend/` Vite React app with Apollo client setup, dashboard UI, optimistic updates for mutations, and Tailwind styling.

## Tests
Backend includes a minimal GraphQL test using `pytest` (`backend/core/tests.py`). Run with:
```bash
cd backend
pytest
```

## Future improvements
- Add authentication/authorization per organization
- Add subscriptions for real-time task updates
- Add richer filtering/search and pagination
- Containerize with Docker + docker-compose
- Expand automated tests across GraphQL operations and React components
