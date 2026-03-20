# AgriGeo Dashboard - Product Requirements Document

## Original Problem Statement
Project Dashboard with Geo Drilldown (India → Village Level) - A smart dashboard to manage and visualize multiple agricultural sustainability projects including Biochar, Varri, Agroforestry, and Biodigester with hierarchical map drilldown navigation.

## Architecture
- **Frontend**: React with Leaflet maps, Tailwind CSS, Shadcn UI
- **Backend**: FastAPI (Python)
- **Database**: MongoDB
- **Authentication**: Emergent Google OAuth

## User Personas
1. **Project Managers**: Track and monitor agricultural projects at various geo levels
2. **Sustainability Officers**: Analyze aggregated data across states and districts
3. **Government Officials**: Overview of rural sustainability initiatives

## Core Requirements (Static)
- [x] Project summary dashboard with cards for 4 project types
- [x] Interactive map with hierarchical drilldown (India → State → District → Sub-District → Village)
- [x] Aggregated statistics at each geo level
- [x] Village-level project details with farmer info and land boundaries
- [x] Season filters (Kharif, Rabi)
- [x] Project type filters
- [x] Location search functionality
- [x] Google Authentication

## What's Been Implemented (Jan 2026)

### Landing Page
- Hero section with stats and CTA
- Feature cards for 4 project types
- Google OAuth login integration

### Dashboard
- Overview stats (total projects, land area, farmers, active/completed/pending)
- Project type cards with counts
- Navigation to map view
- Seed data functionality for demo

### Map View
- Leaflet map centered on India
- Hierarchical drilldown (5 levels)
- Marker clustering for performance
- Project polygons at village level
- Filter panel (project type, season)
- Search functionality
- Breadcrumb navigation
- Reset view button
- Stats panel and legend
- Project detail sheet/drawer

### Backend APIs
- Auth endpoints (session exchange, /me, logout)
- Project CRUD endpoints
- Stats aggregation endpoints (overview, by-state, by-district, by-subdistrict, by-village)
- Search endpoint
- Seed data endpoint with 24 sample projects

## Prioritized Backlog
### P0 (Critical)
- All core features implemented ✓

### P1 (High Priority)
- [ ] Real GeoJSON boundaries for states/districts
- [ ] Export project data to CSV/PDF
- [ ] Project creation/edit forms

### P2 (Medium Priority)
- [ ] Dark mode (Night Forest theme)
- [ ] Mobile responsive improvements
- [ ] Timeline/history view for projects
- [ ] Image upload for project photos

### P3 (Nice to have)
- [ ] Email notifications
- [ ] Multi-user roles (admin, viewer)
- [ ] Offline mode support

## Next Tasks
1. Add real India GeoJSON boundary data for better state/district visualization
2. Implement project creation form
3. Add data export functionality
4. Implement mobile-responsive sidebar

## Tech Stack Details
- React 19.0.0
- FastAPI 0.110.1
- MongoDB with Motor driver
- Leaflet + react-leaflet
- Tailwind CSS 3.4.17
- Shadcn UI components
