# Internationalization (i18n) Setup

The FoodTable application now supports multiple languages for customers using the QR ordering system.

## Supported Languages

- **English** (default) - `en`
- **Spanish** - `es`
- **French** - `fr`
- **Japanese** - `ja`

## How It Works

### For Customers

1. When scanning a QR code, customers are automatically directed to the menu page
2. A language picker appears in the top-right corner of customer-facing pages (menu, cart, order)
3. Click the language picker to switch between available languages
4. The selected language persists as customers navigate between pages

### URL Structure

Customer-facing routes support language prefixes:

- `/r/[restaurantId]/menu` - Default (English)
- `/es/r/[restaurantId]/menu` - Spanish
- `/fr/r/[restaurantId]/menu` - French
- `/ja/r/[restaurantId]/menu` - Japanese

### Translated Pages

The following customer-facing pages are fully translated:

- Menu browsing
- Cart
- Order details and payment

### Admin/Staff Pages

Admin, kitchen, and super-admin pages remain in English only, as they are staff-facing interfaces.

## Adding a New Language

1. Create a new message file in `/messages/[locale].json` (e.g., `de.json` for German)
2. Add the locale to `/src/i18n/config.ts`:
   ```typescript
   export const locales = ["en", "es", "fr", "ja", "de"] as const;
   ```
3. Add the locale name to the `localeNames` object in the same file
4. Update the middleware matcher in `/src/middleware.ts` if needed

## Adding New Translations

Edit the appropriate message file in `/messages/`:

- `en.json` - English
- `es.json` - Spanish
- `fr.json` - French
- `ja.json` - Japanese

The JSON structure is organized by page/feature:

```json
{
  "menu": { ... },
  "cart": { ... },
  "order": { ... },
  "common": { ... }
}
```

## Technical Details

- **Library**: next-intl v4.7.0
- **Framework**: Next.js 14 App Router
- **Locale Detection**: Automatic via URL prefix with English as fallback
- **Middleware**: Only applies to customer-facing routes (`/r/*`)
