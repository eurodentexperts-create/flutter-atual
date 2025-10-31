# GSA Automotive - Spacing System Documentation

## Overview
This document defines the standardized spacing system for the GSA Automotive application to ensure consistent UI/UX across all modules.

## Spacing Standards

### Card Layouts

#### Gap Between Cards
- **Desktop (lg+)**: `gap-6` (24px) - More breathing room on larger screens
- **Mobile**: `gap-4` (16px) - Compact but readable on small screens

```tsx
// Example
<div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 lg:gap-6">
  <Card>...</Card>
</div>
```

#### Internal Card Padding
- **Standard**: `p-6` (24px) - Balanced padding for content
- **Compact**: `p-4` (16px) - Use only for very dense layouts (e.g., calendar cells)
- **Spacious**: `p-8` (32px) - Use only for empty states or special emphasis

```tsx
// Standard card
<CardContent className="p-6">
  ...
</CardContent>

// Compact card (rare use case)
<CardContent className="p-4">
  ...
</CardContent>
```

### Page Layouts

#### Page Container Padding
- **Desktop**: `lg:p-0` - No padding (content within grid)
- **Mobile**: `p-4` - Consistent edge spacing
- **Bottom**: `pb-24` - Space for bottom navigation on mobile

```tsx
<div className="p-4 lg:p-0 pb-24 lg:pb-0">
  ...
</div>
```

#### Section Spacing
- **Between major sections**: `my-8` (32px) or `space-y-8` (32px)
- **Between minor sections**: `my-6` (24px) or `space-y-6` (24px)

```tsx
// Major sections
<div className="space-y-8">
  <section>...</section>
  <section>...</section>
</div>

// Minor sections
<div className="space-y-6">
  <div>...</div>
  <div>...</div>
</div>
```

### Form Layouts

#### Form Field Spacing
- **Standard**: `space-y-4` (16px) - Between form fields
- **Form groups**: `space-y-6` (24px) - Between logical field groups

```tsx
// Form with standard spacing
<form className="space-y-4">
  <div className="space-y-2">
    <Label>Name</Label>
    <Input />
  </div>
  <div className="space-y-2">
    <Label>Email</Label>
    <Input />
  </div>
</form>

// Form with groups
<form className="space-y-6">
  <div className="space-y-4">
    {/* Personal info group */}
  </div>
  <div className="space-y-4">
    {/* Contact info group */}
  </div>
</form>
```

#### Grid Layouts in Forms
- **Desktop**: `md:grid-cols-2 gap-4 md:gap-6`
- **Mobile**: Single column with `space-y-4`

```tsx
<div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
  <div className="space-y-2">
    <Label>First Name</Label>
    <Input />
  </div>
  <div className="space-y-2">
    <Label>Last Name</Label>
    <Input />
  </div>
</div>
```

### Component-Specific Spacing

#### Buttons
- **Button groups**: `gap-2` (8px) or `gap-3` (12px)
- **Icon + text**: `gap-2` (8px)

```tsx
// Button group
<div className="flex gap-2">
  <Button>Cancel</Button>
  <Button>Save</Button>
</div>

// Icon button
<Button className="gap-2">
  <Plus className="h-4 w-4" />
  Add New
</Button>
```

#### Lists & Tables
- **List items**: `space-y-3` (12px) for compact lists
- **List items with details**: `space-y-4` (16px)
- **Table rows**: Built-in spacing via borders

```tsx
// Compact list
<div className="space-y-3">
  {items.map(item => <div key={item.id}>...</div>)}
</div>

// Detailed list
<div className="space-y-4">
  {items.map(item => (
    <Card key={item.id}>
      <CardContent className="p-6">...</CardContent>
    </Card>
  ))}
</div>
```

#### Info Grids
- **2-column grid**: `gap-3` (12px) - Compact info display
- **3+ column grid**: `gap-4` (16px) or `gap-6` (24px) on desktop

```tsx
// 2-column info grid
<div className="grid grid-cols-2 gap-3">
  <div>...</div>
  <div>...</div>
</div>

// 3-column grid
<div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
  <div>...</div>
  <div>...</div>
  <div>...</div>
</div>
```

## Responsive Patterns

### Mobile-First Approach
Always start with mobile spacing and enhance for larger screens:

```tsx
// ✅ CORRECT - Mobile first
<div className="gap-4 lg:gap-6">

// ❌ WRONG - Desktop first
<div className="gap-6 lg:gap-4">
```

### Common Responsive Patterns

```tsx
// Page container
className="p-4 lg:p-0 space-y-6 lg:space-y-8 pb-24 lg:pb-0"

// Grid layout
className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 lg:gap-6"

// Card content
className="p-4 md:p-6"

// Flex layout
className="flex flex-col sm:flex-row gap-3 sm:gap-4"
```

## Quick Reference Table

| Use Case | Mobile | Desktop | Tailwind Class |
|----------|--------|---------|----------------|
| Card grid gap | 16px | 24px | `gap-4 lg:gap-6` |
| Card padding | 24px | 24px | `p-6` |
| Page container | 16px | 0px | `p-4 lg:p-0` |
| Section spacing | 24px | 32px | `space-y-6 lg:space-y-8` |
| Form fields | 16px | 16px | `space-y-4` |
| Form groups | 24px | 24px | `space-y-6` |
| Button groups | 8px | 12px | `gap-2 sm:gap-3` |
| List items | 12px | 16px | `space-y-3 lg:space-y-4` |
| Info grid (2-col) | 12px | 12px | `gap-3` |
| Info grid (3+col) | 16px | 24px | `gap-4 md:gap-6` |

## Common Mistakes to Avoid

### ❌ Inconsistent card padding
```tsx
// Don't mix different padding values
<CardContent className="p-4">  // Wrong
<CardContent className="p-8">  // Wrong
```

### ✅ Use standard padding
```tsx
<CardContent className="p-6">  // Correct
```

### ❌ Too much nesting of spacing utilities
```tsx
<div className="space-y-4">
  <div className="space-y-4">
    <div className="space-y-4"> // Too much nesting
```

### ✅ Group related elements logically
```tsx
<div className="space-y-6">
  <section className="space-y-4">
    <h2>Title</h2>
    <p>Content</p>
  </section>
</div>
```

### ❌ Hardcoded pixel values
```tsx
<div style={{ marginTop: '32px' }}> // Avoid inline styles
```

### ✅ Use Tailwind classes
```tsx
<div className="mt-8"> // Use Tailwind utilities
```

## Implementation Checklist

When creating or updating a component, verify:

- [ ] Card grids use `gap-4 lg:gap-6`
- [ ] Card content uses `p-6` (or `p-4` for compact layouts only)
- [ ] Page containers use `p-4 lg:p-0 pb-24 lg:pb-0`
- [ ] Major sections use `space-y-8` or `my-8`
- [ ] Forms use `space-y-4` between fields
- [ ] Button groups use `gap-2` or `gap-3`
- [ ] Responsive breakpoints follow mobile-first approach
- [ ] No hardcoded pixel values in styles

## Testing

To verify spacing consistency:

1. **Visual inspection**: Check spacing looks balanced at different screen sizes (mobile, tablet, desktop)
2. **Browser DevTools**: Inspect elements to verify correct Tailwind classes are applied
3. **Responsive testing**: Test at breakpoints (640px, 768px, 1024px, 1280px, 1536px)
4. **Component isolation**: Test components in Storybook or isolation to ensure they work standalone

## Related Files

- **Base styles**: `client/src/index.css`
- **Component library**: `client/src/components/ui/`
- **Modules**: 
  - `client/src/modules/producao/`
  - `client/src/modules/financeiro/`
  - `client/src/modules/relatorios/`

## Version History

- **v1.0.0** (2025-10-31): Initial spacing system documentation
