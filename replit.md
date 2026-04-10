# Workspace

## Overview

Odoo POS Staged Launch — a mission-control dashboard for managing the phased rollout of Odoo POS across multiple store locations.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite + Tailwind CSS + shadcn/ui

## Features

- **Mission Control Dashboard**: Overall progress, phase progress, location status breakdown, recent activity feed
- **Phases Management**: Create and manage rollout phases (Pilot, Regional Expansion, National Rollout) with dates and status
- **Locations Management**: Track store locations per phase with status (pending, in progress, completed, on hold), go-live dates
- **Tasks Management**: Checklist items per phase/location with categories (hardware, software, training, data migration, testing, go-live), priorities, assignees
- **Team Directory**: Manage team members with roles (project manager, implementer, trainer, support, admin)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Database Schema

- `phases` — rollout phases with ordering, dates, status
- `locations` — store locations linked to phases
- `tasks` — checklist items linked to phases/locations/team members
- `team_members` — project team with roles
- `activity_log` — audit trail for dashboard activity feed

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
