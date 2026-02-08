# Fee Management Feature

## Overview

The fee management feature allows admins and super admins to create, edit, and delete fees that are automatically applied during customer checkout. Fees can have multiple taxes assigned to them, similar to menu items.

## Features

### 1. Fee Configuration

- **Title**: Custom title for the fee (e.g., "Service Charge", "Delivery Fee")
- **Amount**: Fixed amount for the fee
- **Tax Assignment**: Can assign one or more taxes to each fee
- **Active Status**: Enable/disable fees without deleting them

### 2. Automatic Application

- Active fees are automatically fetched and applied during checkout
- Fees are calculated with their assigned taxes
- Applied to both single and bulk order payments
- Fees are distributed proportionally in bulk payments

## Database Schema

### Fee Model

```prisma
model Fee {
  id           String    @id @default(cuid())
  restaurantId String
  title        String
  amount       Decimal   @db.Decimal(10, 2)
  isActive     Boolean   @default(true)
  feeTaxes     FeeTax[]
  restaurant   Restaurant @relation(fields: [restaurantId], references: [id], onDelete: Cascade)
  createdAt    DateTime  @default(now())
  updatedAt    DateTime  @updatedAt
}
```

### FeeTax Junction Table

```prisma
model FeeTax {
  id     String @id @default(cuid())
  feeId  String
  taxId  String
  fee    Fee    @relation(fields: [feeId], references: [id], onDelete: Cascade)
  tax    Tax    @relation(fields: [taxId], references: [id], onDelete: Cascade)
}
```

## Backend Implementation

### Admin Endpoints

- `POST /admin/fees` - Create a new fee
- `GET /admin/fees` - Get all fees for the restaurant
- `PATCH /admin/fees/:id` - Update a fee
- `DELETE /admin/fees/:id` - Delete a fee

### Super Admin Endpoints

- `POST /super-admin/restaurants/:id/fees` - Create fee for any restaurant
- `GET /super-admin/restaurants/:id/fees` - Get fees for any restaurant
- `PATCH /super-admin/fees/:id` - Update fee for any restaurant
- `DELETE /super-admin/fees/:id` - Delete fee from any restaurant

### Payment Integration

The payment service automatically:

1. Fetches all active fees for the restaurant
2. Calculates taxes on each fee
3. Adds fees as line items in Stripe checkout
4. Updates order total to include fees
5. Distributes fees proportionally in bulk payments

## Frontend Implementation

### Fee Management UI

Location: `/admin/fees`

Features:

- List all fees with their details
- Add new fees with tax selection
- Edit existing fees
- Delete fees with confirmation
- Toggle active status
- View tax assignments

### Translation Support

Added translations for all fee-related text in:

- English (en.json)
- Spanish (es.json)
- French (fr.json)
- Japanese (ja.json)

Translation keys:

- `fees.title` - "Fees Management"
- `fees.addFee` - "Add Fee"
- `fees.editFee` - "Edit Fee"
- `fees.deleteFee` - "Delete Fee"
- `fees.feeTitle` - "Fee Title"
- `fees.amount` - "Amount"
- `fees.taxes` - "Taxes"
- `fees.selectTaxes` - "Select Taxes"
- `fees.isActive` - "Active"
- `fees.noFees` - "No fees configured yet"
- `fees.saveFee` - "Save Fee"
- `fees.cancel` - "Cancel"
- `fees.deleteConfirmation` - "Are you sure you want to delete this fee?"
- `fees.feeAdded` - "Fee added successfully"
- `fees.feeUpdated` - "Fee updated successfully"
- `fees.feeDeleted` - "Fee deleted successfully"
- `fees.feeError` - "Error managing fee"
- `fees.withTax` - "with {tax}"
- `fees.noTaxes` - "No taxes assigned"

## Usage Example

### Creating a Service Charge Fee

1. Navigate to `/admin/fees`
2. Click "Add Fee"
3. Enter title: "Service Charge"
4. Enter amount: 5.00
5. Select applicable taxes (e.g., Sales Tax 8%)
6. Check "Active"
7. Click "Save Fee"

### Result in Checkout

When a customer pays, the checkout will include:

- Order items: $50.00
- Taxes on items: $4.00
- Service Charge: $5.00
- Tax on Service Charge (8%): $0.40
- **Total: $59.40**

## Migration

Migration: `20260131032149_add_fees_feature`

- Creates `fees` table
- Creates `fee_taxes` junction table
- Adds relations to Restaurant and Tax models

## Testing Checklist

- [ ] Create fee without taxes
- [ ] Create fee with single tax
- [ ] Create fee with multiple taxes
- [ ] Edit fee to change amount
- [ ] Edit fee to change tax assignments
- [ ] Toggle fee active/inactive status
- [ ] Delete fee
- [ ] Verify fee appears in single order checkout
- [ ] Verify fee appears in bulk order checkout
- [ ] Verify tax calculations on fees
- [ ] Test super admin fee management for different restaurants
- [ ] Verify translations in all languages

## Notes

- Fees are applied per order, not per item
- In bulk payments, fees are distributed equally across all orders
- Inactive fees are not applied to checkout
- Deleting a fee removes all tax associations automatically
- Fee amounts are stored with 2 decimal precision
- Fees are displayed in Stripe checkout with tax details
