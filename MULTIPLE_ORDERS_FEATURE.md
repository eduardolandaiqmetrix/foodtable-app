# Multiple Orders Per Table - Feature Documentation

## Overview

This feature allows customers to create multiple unpaid orders for the same table and pay for them all together in one bulk payment.

## Key Changes

### Database Schema Changes

- **Removed** `activeOrderId` from `Table` model
- **Removed** `ActiveOrder` relation from `Order` model
- Tables can now have multiple unpaid orders simultaneously

### Backend Endpoints

#### Order Management

- `GET /order/table/:tableId/all` - Get all orders for a table
- `POST /order/table/:tableId/new` - Create a new order for a table
- `POST /order/bulk-payment` - Calculate total for multiple orders
- `POST /order/bulk-payment/confirm` - Mark multiple orders as paid

#### Payment

- `POST /payment/checkout/bulk` - Create Stripe checkout session for multiple orders

### Frontend Pages

#### QR Code Landing Page

`/r/[restaurantId]/t/[qrToken]`

- Welcome screen after scanning QR code
- Options to:
  - View Menu
  - View All Orders

#### Menu Page

`/r/[restaurantId]/t/[qrToken]/menu`

- Browse menu items
- Add items to cart
- Link to view all orders

#### Cart Page

`/r/[restaurantId]/t/[qrToken]/cart`

- Review items in current cart
- Place new order (adds to table's orders)
- Redirects to orders page after placing

#### Orders Page (NEW)

`/r/[restaurantId]/t/[qrToken]/orders`

- View all unpaid orders for the table
- Select which orders to pay
- Pay selected orders together or individually
- Create new order button
- Shows total for selected orders

#### Payment Success Page (NEW)

`/r/[restaurantId]/t/[qrToken]/payment-success`

- Confirmation after successful payment
- Options to:
  - Place another order
  - View all orders
  - Auto-redirect to menu after 5 seconds

## User Flow

### Creating Multiple Orders

1. Scan QR code → Landing page
2. Click "View Menu"
3. Add items to cart
4. Click "Place Order"
5. Order is created and added to table
6. Redirected to orders page
7. Click "+ New Order" to create another order
8. Repeat process

### Paying for Orders

1. From orders page, all unpaid orders are shown
2. All orders are selected by default
3. Customer can uncheck orders they don't want to pay for
4. Click "Pay X Orders Together" or "Pay Selected Order"
5. Redirected to Stripe checkout
6. After payment, all selected orders are marked as paid

## Technical Implementation

### Bulk Payment Flow

1. Frontend sends array of order IDs to `/payment/checkout/bulk`
2. Backend validates:
   - All orders exist
   - None are already paid
   - All belong to same table and restaurant
3. Creates single Stripe checkout session with:
   - Combined line items from all orders
   - Aggregated taxes
   - Metadata containing all order IDs
4. On webhook (`checkout.session.completed`):
   - Detects bulk payment from metadata
   - Marks all orders as paid in transaction
   - Sets status to "CLOSED"

### Service Layer Methods

#### OrderService

```typescript
getTableOrders(tableId: string) // Get all unpaid orders
createNewOrderForTable(tableId: string) // Create new order
payMultipleOrders(orderIds: string[]) // Calculate bulk total
markOrdersAsPaid(orderIds: string[]) // Mark as paid (internal)
```

#### PaymentService

```typescript
createBulkCheckoutSession(orderIds: string[]) // Create Stripe session
handleBulkSuccessfulPayment(session) // Webhook handler
```

## Migration Applied

```sql
-- 20260120040653_allow_multiple_orders_per_table
ALTER TABLE "Table" DROP COLUMN "activeOrderId";
```

## Notes

- Orders are created on-demand when items are added
- Multiple orders can exist in "PENDING" status simultaneously
- Payment combines all selected orders into one Stripe session
- All selected orders are paid together (atomic operation)
- Customer can choose to pay only some orders and leave others unpaid
