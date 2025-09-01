# Overview

Roof 3D Designer is a web application for creating accurate 3D rooftop models from minimal user input. The application supports two primary modes: rectangle/square mode for simple manual input of dimensions, and polygon mode for drawing complex roof shapes on satellite maps. Built as a full-stack TypeScript application with React frontend and Express backend, the system enables field users to quickly generate 3D models, place obstacles, and export their work in standard 3D formats.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
The client-side application is built using React with TypeScript and follows a component-based architecture. The UI leverages shadcn/ui components built on top of Radix UI primitives for consistent design patterns. State management is handled through React's built-in hooks with TanStack Query for server state management. The application uses Wouter for lightweight client-side routing and Tailwind CSS for styling with a custom design system.

## Backend Architecture
The server implements a REST API using Express.js with TypeScript. The architecture follows a layered approach with clear separation between routes, storage, and business logic. The storage layer implements an abstraction pattern with an in-memory implementation for development, designed to be easily swapped for database persistence. API routes handle CRUD operations for projects with proper validation using Zod schemas.

## Data Storage Solutions
The application uses Drizzle ORM configured for PostgreSQL as the primary database solution. The schema defines projects with JSONB fields for flexible roof data, obstacle configurations, and map center coordinates. The system includes migration support through Drizzle Kit. For development, an in-memory storage implementation provides rapid prototyping capabilities.

## Development Environment
The build system uses Vite for fast development with hot module replacement and optimized production builds. ESBuild handles server-side bundling for optimal performance. The development setup includes TypeScript checking, PostCSS for CSS processing, and integrated Replit-specific tooling for cloud development environments.

## 3D Rendering and Geometry
The application includes helper modules for 3D model generation and geodesic calculations. The system supports accurate distance measurements using the Haversine formula and coordinate transformations for map integration. 3D geometry generation handles both rectangular and polygon-based roof structures with configurable parapet walls and obstacle placement.

# External Dependencies

## UI Framework Stack
- **React 18** - Core UI framework with TypeScript support
- **Radix UI** - Headless component primitives for accessibility
- **shadcn/ui** - Pre-built component library with consistent design
- **Tailwind CSS** - Utility-first CSS framework for styling
- **Wouter** - Lightweight client-side routing

## Database and ORM
- **Drizzle ORM** - Type-safe database toolkit with PostgreSQL dialect
- **Neon Database** - Serverless PostgreSQL integration
- **Drizzle Kit** - Database migration and introspection tools

## Development Tools
- **Vite** - Build tool and development server
- **ESBuild** - Fast JavaScript bundler for production
- **TypeScript** - Static type checking and enhanced developer experience
- **TanStack Query** - Server state management and caching

## Map and Geospatial Services
- **Geodesic calculations** - Custom implementation for accurate distance measurements
- **Satellite map integration** - Coordinate transformation utilities for map overlays

## Form Handling and Validation
- **React Hook Form** - Form state management and validation
- **Zod** - Runtime type validation and schema definition
- **Hookform Resolvers** - Integration between React Hook Form and Zod

## Production Infrastructure
- **Express.js** - Server framework with middleware support
- **Connect-PG-Simple** - PostgreSQL session store for production deployments