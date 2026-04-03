# Design System Documentation

## Overview

The daily-schedule-app uses a **theme-aware HSL CSS variable system** for consistent, maintainable UI styling. This approach enables seamless light/dark mode support and ensures visual cohesion across all pages.

---

## Color Variables

All colors are defined in `app/globals.css` as HSL values. This provides:
- **Semantic naming** (primary, background, muted-foreground, etc.)
- **Theme awareness** (light/dark mode)
- **Easy customization** (adjust values in one place)
- **Accessibility** (proper contrast ratios)

### Core Variables

| Variable | Light Mode | Dark Mode | Usage |
|----------|-----------|-----------|-------|
| `--background` | 0 0% 100% | 240 10% 3.9% | Main page background |
| `--foreground` | 240 10% 3.9% | 0 0% 100% | Primary text |
| `--card` | 0 0% 100% | 240 10% 13.8% | Card/container background |
| `--card-foreground` | 240 10% 3.9% | 0 0% 100% | Card text |
| `--primary` | 240 5.9% 10% | 0 0% 100% | Primary accent color |
| `--primary-foreground` | 0 0% 100% | 240 5.9% 10% | Text on primary |
| `--secondary` | 240 4.8% 97% | 240 5.7% 10% | Secondary accent |
| `--secondary-foreground` | 240 5.9% 10% | 0 0% 100% | Text on secondary |
| `--muted` | 240 2.7% 90.8% | 240 3.7% 15.9% | Muted backgrounds |
| `--muted-foreground` | 215 16.3% 47% | 215 13.8% 60% | Muted text |
| `--border` | 215 13.8% 90% | 215 13.8% 20% | Borders/dividers |
| `--accent` | 17.6 91.4% 53.3% | 17.6 91.4% 53.3% | Highlight/accent |
| `--accent-foreground` | 0 0% 0% | 0 0% 100% | Text on accent |
| `--destructive` | 0 84.2% 60.2% | 0 84.2% 60.2% | Error/danger colors |
| `--input` | 215 13.8% 90% | 215 13.8% 20% | Form input backgrounds |

---

## Tailwind Integration

The `tailwind.config.ts` maps these HSL variables to Tailwind classes:

```typescript
colors: {
  background: "hsl(var(--background))",
  foreground: "hsl(var(--foreground))",
  card: "hsl(var(--card))",
  primary: {
    DEFAULT: "hsl(var(--primary))",
    foreground: "hsl(var(--primary-foreground))",
  },
  // ... other colors
}
```

### Usage Examples

```tsx
// Background containers
<main className="bg-background text-foreground">

// Card elements
<div className="bg-card border border-border rounded-lg">

// Semantic colors
<button className="bg-primary text-primary-foreground hover:bg-primary/90">
<span className="text-destructive">Error</span>

// Muted elements
<p className="text-muted-foreground">Secondary text</p>
```

---

## Component Patterns

### Card Pattern
```tsx
<div className="bg-card border border-border rounded-lg shadow-sm hover:shadow-md transition-shadow p-6">
  <h3 className="text-foreground font-bold">Title</h3>
  <p className="text-muted-foreground">Description</p>
</div>
```

### Button Patterns
```tsx
// Primary button
<button className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg">

// Secondary/muted button
<button className="bg-muted text-muted-foreground hover:bg-muted/80 rounded-lg">

// Destructive button
<button className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
```

### Status Badges
```tsx
// Success (using semantic colors)
<span className="bg-primary/10 text-primary border border-primary/30">✓ Completed</span>

// Warning
<span className="bg-accent/10 text-accent border border-accent/30">⚠ In Review</span>

// Error
<span className="bg-destructive/10 text-destructive border border-destructive/30">✗ Failed</span>
```

### Progress Indicators
```tsx
<div className="w-full bg-muted rounded-full h-3 overflow-hidden">
  <div
    className="bg-primary h-3 rounded-full transition-all duration-500"
    style={{ width: `${percentage}%` }}
  />
</div>
```

---

## Animation System

Configured animations in `tailwind.config.ts`:

| Animation | Duration | Use Case |
|-----------|----------|----------|
| `fade-in` | 0.5s | Page/component entrance |
| `slide-up` | 0.5s | Staggered list items |
| `slide-down` | 0.5s | Dropdown/reveal |
| `scale-in` | 0.3s | Modal/popup entrance |
| `bounce-in` | 0.5s | Playful interactions |
| `pulse-slow` | 3s | Loading indicators |
| `shimmer` | 2s | Skeleton screens |
| `float` | 3s | Floating elements |
| `wiggle` | 1s | Attention grabbers |

### Animation Usage
```tsx
// Page entrance
<main className="animate-fade-in">

// Staggered list (with animation-delay)
{items.map((item, i) => (
  <div
    key={i}
    className="animate-slide-up"
    style={{ animationDelay: `${i * 100}ms` }}
  >
    {item}
  </div>
))}

// Loading spinner
<Loader className="animate-spin" />
```

---

## Dark Mode

Dark mode is enabled via `darkMode: 'class'` in Tailwind config. Users can toggle by:
1. Adding/removing `dark` class on `<html>` element
2. System preference detection (via middleware)

All HSL variables automatically adjust for dark mode:
```css
:root {
  /* Light mode (default) */
}

@media (prefers-color-scheme: dark) {
  :root {
    /* Dark mode overrides */
  }
}

.dark {
  /* Explicit dark mode class */
}
```

---

## Pages Using This System

### Fully Aligned ✅
- `/leaderboard` - Trophy rankings with tier styling
- `/analytics` - Performance dashboard with score breakdowns
- `/achievements` - Achievement tiers with semantic badges
- `/social` - User discovery and friend management
- `/plans` - Plan import and browser interface
- `/collaborations` - Active/completed collaboration tracking

### Recommended Patterns

1. **Always use semantic variables** instead of hardcoded colors
   - ✅ `text-primary`, `bg-muted`
   - ❌ `text-blue-600`, `bg-gray-50`

2. **Use opacity modifiers** for subtle variations
   - ✅ `bg-primary/10` (10% opacity)
   - ❌ `bg-primary-lighter`

3. **Apply transitions** for smooth interactions
   - ✅ `hover:bg-primary/90 transition-colors`
   - ❌ `hover:bg-primary-dark` (no transition)

4. **Group styles** in logical sections
   ```tsx
   {/* Header */}
   <header className="...">
   
   {/* Content */}
   <div className="...">
   
   {/* Footer */}
   <footer className="...">
   ```

5. **Animate entrances** for visual polish
   - Main content: `animate-fade-in`
   - Lists: `animate-slide-up` with `animationDelay`
   - Modals: `animate-scale-in`

---

## Adding New Pages

When creating a new page:

1. **Import required icons** from lucide-react
2. **Wrap in `<main>`** with theme classes:
   ```tsx
   <main className="min-h-screen bg-background text-foreground p-8 transition-colors duration-300">
   ```
3. **Use semantic colors** for all elements
4. **Add animations** for entrance effects
5. **Test in dark mode** for contrast/readability

---

## Customization

To change the global color scheme:

1. Edit `/app/globals.css` - Modify HSL values in `:root` and `@media (prefers-color-scheme: dark)`
2. All components automatically update
3. No changes needed in component files

---

## Resources

- **Tailwind CSS**: https://tailwindcss.com/docs
- **HSL Colors**: https://en.wikipedia.org/wiki/HSL_and_HSV
- **shadcn/ui** (reference design system): https://ui.shadcn.com
- **Lucide Icons**: https://lucide.dev

---

**Last Updated**: 2026-04-03  
**Aligned Pages**: 6/6  
**Build Status**: ✅ Passing
