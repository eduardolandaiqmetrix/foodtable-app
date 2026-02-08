# Material UI Migration Guide

## ✅ Completed

### 1. Core Setup

- ✅ Installed Material UI dependencies (@mui/material, @emotion/react, @emotion/styled, @mui/icons-material)
- ✅ Created theme configuration (`/src/lib/theme.ts`)
- ✅ Set up ThemeProvider in root layout (`/src/app/[locale]/layout.tsx`)
- ✅ Configured MUI theme with primary colors matching the existing design

### 2. Converted Pages

The following pages have been fully converted to Material UI:

#### Admin Pages

- ✅ `/src/app/[locale]/admin/fees/page.tsx` - Fee management with Material UI components
- ✅ `/src/app/[locale]/admin/taxes/page.tsx` - Tax management with Material UI components

#### Authentication

- ✅ `/src/app/[locale]/login/page.tsx` - Login page with Material UI components

## 📋 Remaining Pages to Convert

### Admin Section

- `/src/app/[locale]/admin/page.tsx` - Admin dashboard
- `/src/app/[locale]/admin/menu/page.tsx` - Menu management
- `/src/app/[locale]/admin/orders/page.tsx` - Order management
- All other admin pages

### Customer-Facing Pages

- `/src/app/[locale]/r/[restaurantId]/t/[qrToken]/menu/page.tsx` - Customer menu view
- `/src/app/[locale]/r/[restaurantId]/t/[qrToken]/cart/page.tsx` - Shopping cart
- `/src/app/[locale]/r/[restaurantId]/t/[qrToken]/orders/page.tsx` - Customer orders view

### Kitchen Section

- `/src/app/[locale]/kitchen/page.tsx` - Kitchen dashboard

### Super Admin Section

- `/src/app/[locale]/super-admin/page.tsx` - Super admin dashboard
- `/src/app/[locale]/super-admin/restaurants/page.tsx` - Restaurant listing
- `/src/app/[locale]/super-admin/restaurants/[id]/page.tsx` - Restaurant details
- All other super admin pages

### Components

- `/src/components/LanguagePicker.tsx`
- `/src/components/CustomerNameModal.tsx`
- All other shared components

## 🎨 Material UI Component Mapping

Use this guide to convert Tailwind CSS to Material UI:

### Layout Components

| Tailwind                      | Material UI                                         |
| ----------------------------- | --------------------------------------------------- |
| `<div className="container">` | `<Container maxWidth="lg">`                         |
| `<div className="flex">`      | `<Stack direction="row">` or `<Box display="flex">` |
| `<div className="grid">`      | `<Grid container>` with `<Grid item>`               |

### Typography

| Tailwind                                | Material UI                                           |
| --------------------------------------- | ----------------------------------------------------- |
| `<h1 className="text-3xl font-bold">`   | `<Typography variant="h4" fontWeight="bold">`         |
| `<p className="text-sm text-gray-600">` | `<Typography variant="body2" color="text.secondary">` |

### Buttons

| Tailwind                              | Material UI                    |
| ------------------------------------- | ------------------------------ |
| `<button className="bg-primary-600">` | `<Button variant="contained">` |
| `<button className="border">`         | `<Button variant="outlined">`  |
| `<button className="text-blue-600">`  | `<Button variant="text">`      |

### Form Inputs

| Tailwind                                 | Material UI     |
| ---------------------------------------- | --------------- |
| `<input type="text" className="border">` | `<TextField />` |
| `<input type="checkbox">`                | `<Checkbox />`  |
| `<select>`                               | `<Select>`      |

### Cards and Containers

| Tailwind                                                 | Material UI                |
| -------------------------------------------------------- | -------------------------- |
| `<div className="bg-white rounded shadow">`              | `<Card><CardContent>`      |
| `<div className="bg-red-100 text-red-700">`              | `<Alert severity="error">` |
| `<div className="fixed inset-0 bg-black bg-opacity-50">` | `<Dialog open={true}>`     |

### Status Indicators

| Tailwind                                         | Material UI                                            |
| ------------------------------------------------ | ------------------------------------------------------ |
| `<span className="bg-green-100 text-green-700">` | `<Chip label="Active" color="success" size="small" />` |
| Loading spinner                                  | `<CircularProgress />`                                 |

## 🔧 Common Patterns

### Converting a Modal/Dialog

```tsx
// Before (Tailwind)
{
  showModal && (
    <div className="fixed inset-0 bg-black bg-opacity-50">
      <div className="bg-white rounded-lg p-6">
        <h2>Title</h2>
        <form>...</form>
      </div>
    </div>
  );
}

// After (Material UI)
<Dialog
  open={showModal}
  onClose={() => setShowModal(false)}
  maxWidth="sm"
  fullWidth
>
  <DialogTitle>Title</DialogTitle>
  <DialogContent>
    <form>...</form>
  </DialogContent>
  <DialogActions>
    <Button onClick={() => setShowModal(false)}>Cancel</Button>
    <Button variant="contained">Submit</Button>
  </DialogActions>
</Dialog>;
```

### Converting a Card List

```tsx
// Before (Tailwind)
<div className="grid gap-4">
  {items.map(item => (
    <div key={item.id} className="bg-white rounded shadow p-4">
      <h3>{item.name}</h3>
    </div>
  ))}
</div>

// After (Material UI)
<Stack spacing={2}>
  {items.map(item => (
    <Card key={item.id}>
      <CardContent>
        <Typography variant="h6">{item.name}</Typography>
      </CardContent>
    </Card>
  ))}
</Stack>
```

### Converting Form Fields

```tsx
// Before (Tailwind)
<div>
  <label className="block text-sm font-medium mb-1">Email</label>
  <input
    type="email"
    className="w-full px-3 py-2 border rounded"
    value={email}
    onChange={(e) => setEmail(e.target.value)}
  />
</div>

// After (Material UI)
<TextField
  fullWidth
  label="Email"
  type="email"
  value={email}
  onChange={(e) => setEmail(e.target.value)}
/>
```

## 📦 Required Imports

For each converted page, you'll typically need:

```tsx
import {
  Box,
  Container,
  Typography,
  Button,
  Card,
  CardContent,
  TextField,
  Stack,
  // ... other components as needed
} from "@mui/material";

// Icons (as needed)
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
```

## 🎯 Conversion Steps for Each Page

1. **Add Material UI imports** at the top of the file
2. **Replace layout components** (divs with flex/grid → Stack/Box/Grid)
3. **Replace typography** (h1/h2/p → Typography)
4. **Replace buttons** (button → Button)
5. **Replace form inputs** (input → TextField)
6. **Replace cards** (div.bg-white → Card/CardContent)
7. **Replace modals** (fixed div → Dialog)
8. **Replace alerts** (colored divs → Alert)
9. **Replace badges** (colored spans → Chip)
10. **Test functionality** to ensure nothing is broken

## 🚀 Next Steps

1. Convert remaining admin pages
2. Convert customer-facing pages (menu, cart, orders)
3. Convert super admin pages
4. Convert kitchen pages
5. Convert shared components
6. Remove Tailwind CSS dependencies (optional)
7. Test entire application thoroughly

## ⚠️ Important Notes

- Material UI and Tailwind CSS can coexist during the migration
- Test each page after conversion to ensure functionality is preserved
- The theme is configured to match the existing color scheme
- All existing functionality should work the same way
- Responsive design is maintained through MUI's responsive props (xs, sm, md, lg, xl)

## 💡 Tips

- Use `sx` prop for custom styling when needed: `<Box sx={{ mt: 2, p: 3 }}>`
- Spacing units in MUI: 1 unit = 8px, so `spacing={2}` = 16px
- Use Material UI icons for consistency: `@mui/icons-material`
- Leverage MUI's built-in responsive props: `<Button fullWidth sx={{ display: { xs: 'flex', sm: 'inline-flex' } }}>`

## 🔍 Testing Checklist

After converting each page, verify:

- [ ] Page renders without errors
- [ ] All buttons work correctly
- [ ] Forms submit properly
- [ ] Modals/dialogs open and close
- [ ] Data loads and displays correctly
- [ ] Responsive design works on mobile
- [ ] No console errors
- [ ] Visual appearance is acceptable
