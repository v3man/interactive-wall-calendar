# Interactive Wall Calendar Component

A responsive, high-fidelity React calendar component built to fulfill frontend assessment requirements. The project focuses on recreating the physical aesthetic of a wall calendar while implementing robust state management for date ranges and local persistence.

## Overview

This project was developed strictly as a frontend application without reliance on a backend or external APIs. It emphasizes CSS architecture, component structure, and user experience subtleties.

Key functionality includes:
* **Familiar Form Factor:** Incorporates a spiral binding visual, hero image, and side-by-side notes panel mimicking a physical calendar.
* **Date Range Selection:** Interactive calendar grid supporting start and end date selection with clear visual indicators for the active range.
* **Persistent State:** Uses `localStorage` to save notes. Note states are dynamically scoped to either the active month or the specific selected date range.
* **Responsive Layout:** CSS Flexbox and Grid implementation that gracefully collapses from a dual-panel desktop view to a vertically stacked mobile view.

## UX & Micro-Interactions

Beyond the core requirements, several features were added to refine the user experience:

* **Theme Switching:** The primary CSS variables and hero image transition seamlessly based on the active month.
* ** hardware-accelerated Animations:** Implements a 3-dimensional page flip transition utilizing CSS `@keyframes` and `rotateX` transforms when navigating between months.
* **Accessibility & Navigation:** Supports keyboard navigation (arrow keys) and includes functional ARIA attributes.
* **Dark Mode:** A localized theme toggle utilizing advanced CSS `color-mix()` for consistent contrast ratios.
* **Mobile Enhancements:** Implements touch-swipe event listeners for month navigation on mobile devices.

## Technical Decisions

* **Vanilla CSS over Frameworks:** CSS Custom Properties (variables) and standard CSS were used instead of Tailwind or component libraries. This demonstrates a fundamental understanding of the cascade, layout mechanisms, and modern CSS features.
* **Optimized Rendering:** Utilizing React's `useMemo` for grid generation ensures that the calendar cells are only recalculated when the month actually changes, preventing unnecessary re-renders during state updates like note typing.
* **Date Handling:** `date-fns` was chosen over native `Date` object manipulation to ensure robust and edge-case-free date calculations (leap years, month boundaries, etc.) while keeping the bundle size minimal.
* **Data Persistence:** Adhering to the strictly-frontend requirement, state persistence is handled entirely via the browser's native `localStorage` API.

## Project Setup

### Prerequisites
* Node.js (v16 or higher recommended)
* npm or yarn

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Build for production:
```bash
npm run build
```

## Stack

* **Core:** React 18
* **Build Tool:** Vite
* **Styling:** Vanilla CSS
* **Date Utilities:** date-fns
* **Icons:** lucide-react
