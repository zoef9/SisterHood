# Ummi Circle

## Overview

Ummi Circle is a social networking platform designed as a safe, warm space for women to connect, support each other, and grow through every phase of life. The application allows users to create profiles indicating their life phase (pregnancy, motherhood, career, menopause, etc.), discover and connect with other women in similar phases, exchange messages, and participate in weekly community questions.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state caching and synchronization
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom warm/feminine theme (peach, sage, rose colors)
- **Fonts**: Cormorant Garamond (display) and Plus Jakarta Sans (body)
- **Path Aliases**: `@/` maps to `client/src/`, `@shared/` maps to `shared/`

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **HTTP Server**: Node.js HTTP server (supports potential WebSocket integration)
- **Build Tool**: esbuild for server bundling, Vite for client bundling
- **API Pattern**: RESTful endpoints under `/api/*` prefix
- **Authentication**: Replit Auth (OpenID Connect integration)
- **Session Management**: express-session with PostgreSQL store (connect-pg-simple)

### Data Storage
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM with drizzle-zod for schema validation
- **Schema Location**: `shared/schema.ts` and `shared/models/auth.ts`
- **Key Tables**: users, sessions, profiles, connections, messages, questions, answers

### Authentication & Authorization
- **Provider**: Replit Auth (OIDC-based)
- **Session Storage**: PostgreSQL sessions table
- **Protected Routes**: `isAuthenticated` middleware guards API endpoints
- **User Flow**: Landing → Replit OAuth → Setup Profile (if new) → Home

### API Structure
- Centralized route definitions in `shared/routes.ts` with Zod schemas for request/response validation
- Endpoints organized by resource: profiles, connections, messages, questions, answers
- Type-safe API contract shared between frontend and backend

## External Dependencies

### Database
- **PostgreSQL**: Primary database accessed via `DATABASE_URL` environment variable
- **Drizzle Kit**: Database migrations stored in `/migrations` directory

### Authentication
- **Replit Auth**: OIDC provider at `https://replit.com/oidc`
- **Required Environment Variables**: `REPL_ID`, `SESSION_SECRET`, `ISSUER_URL` (optional)

### Third-Party Libraries
- **Radix UI**: Accessible component primitives for dialogs, menus, forms
- **date-fns**: Date formatting for messages and activity feeds
- **Zod**: Runtime type validation for API contracts
- **react-hook-form**: Form state management with Zod resolver

### Development Tools
- **Vite**: Development server with HMR
- **Replit Plugins**: Runtime error overlay, cartographer, dev banner (development only)