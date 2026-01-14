# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Agentova is a Webflow website project consisting of custom CSS stylesheets (embedded in HTML files) and JavaScript that extends Webflow's native functionality. These files are typically embedded via Webflow's custom code feature.

## Quality Standards

**These requirements are non-negotiable:**

- **Fluidity** - All animations and transitions must be smooth (60fps). Use `will-change` sparingly, prefer `transform` and `opacity` for animations.
- **Performance** - No layout thrashing, minimize repaints/reflows. Debounce resize handlers, use IntersectionObserver over scroll listeners.
- **Zero visual bugs** - Every component must render correctly across ALL breakpoints (Desktop, Tablet, Mobile Landscape, Mobile Portrait) and ALL operating systems (macOS, Windows, iOS, Android). Test thoroughly before considering any feature complete.

## Architecture

### File Structure

- **css--*.html** - CSS stylesheets wrapped in `<style>` tags for Webflow embed
- **js---custom.js** - Main JavaScript file containing all custom functionality
- **webflow.css** - Auto-generated CSS from Webflow Designer (DO NOT MODIFY - reference only for debugging context)

### CSS Organization

| File | Purpose |
|------|---------|
| `css--global.html` | Base reset, Lenis smooth scroll, selection styles, utility classes |
| `css--font.html` | Fluid typography system with responsive scaling |
| `css--custom.html` | Component-specific styles (navbar, buttons, modals, animations) |
| `css--spacing.html` | Margin, gap utilities and main-container padding system |
| `css--form.html` | Form input, radio, checkbox styling |
| `css--richtext.html` | CMS rich text formatting |
| `css--prevent.html` | FOUC prevention and Webflow designer overrides |

### CSS Variable System

The project uses CSS custom properties defined in Webflow. Key prefixes:
- `--_theme---*` - Theme colors (background, text, border)
- `--_typography---*` - Font families, weights, line heights
- `--_responsive---*` - Responsive font sizes and padding
- `--_layout---spacing--*` - Spacing scale (2, 4, 8, 12, 16, 20, 24, 32, 40, 48)

### JavaScript Architecture

`js---custom.js` follows this structure:

1. **Constants** - GSAP registration, custom easings, durations, breakpoints
2. **Utilities** - `$`, `$$`, `has` selectors, debounce functions
3. **Global Functions** - Disposables system, Observer hub, page visibility
4. **Common Functions** - Lenis init, mobile menu, current year
5. **Page-Specific Functions** - Text split, FAQ accordion, modal system, form validation
6. **Init Functions** - `initGlobalScripts()`, `initPageScripts()`
7. **Application Run** - `main()` entry point

### Key Libraries (loaded via Webflow)

- **GSAP** with ScrollTrigger, SplitText, CustomEase plugins
- **Lenis** for smooth scrolling
- **Quicklink** for prefetching

### Data Attributes Convention

Components are controlled via data attributes:
- `data-split` - Text splitting (lines, words, chars)
- `data-dropdown` - FAQ/accordion items
- `data-modal` - Modal system (group, trigger, target, close)
- `data-form` - Form validation (group, validate, submit)
- `data-load` - Page load animations
- `data-theme-nav` - Navbar theme switching (base, invert)
- `data-bt/bb/bl/br/bx/by/b` - Border utilities

### Animation Timing

```javascript
durations = { xs: 0.3, s: 0.45, m: 0.6, l: 0.8, xl: 1, stagger: 0.05 }
easings = { smooth: 'smooth-ease', elastic: 'elastic-ease' }
```

### Responsive Breakpoints

- Desktop: >= 992px
- Tablet: 768px - 991px
- Mobile Landscape: 480px - 767px
- Mobile Portrait: < 480px

### Fluid Typography

The font system uses a fluid scaling approach based on viewport width, with min/max constraints per breakpoint defined in `css--font.html`.
