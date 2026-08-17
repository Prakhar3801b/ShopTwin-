# Shop Twin Client-Server and Firebase Migration Brief

## Current state

The app currently behaves like a rich frontend demo with a thin AI backend:

- Business entities are created, updated, and deleted directly in the browser through `BusinessContext`.
- Persistent storage is browser `localStorage`, not a real database.
- The Express server mostly exists for AI routes and static hosting.

This means most important business actions are still frontend-owned and should be moved behind backend APIs before production use.

## Frontend actions that should become backend actions

### 1. Business profile

Current frontend-owned behavior:

- Load profile from `localStorage`
- Update business profile
- Reset profile to defaults

Current code:

- `safeGetItem("profile", ...)` in `src/context/BusinessContext.tsx`
- `updateProfile(...)` in `src/context/BusinessContext.tsx`
- `resetToDefaultData()` in `src/context/BusinessContext.tsx`

Target backend shape:

- `GET /api/profile`
- `PATCH /api/profile`
- `POST /api/admin/reset-demo` for demo/dev only

Firebase target:

- Firestore collection: `businesses/{businessId}`

### 2. Product catalog and inventory master data

Current frontend-owned behavior:

- Add product
- Update product
- Delete product
- Compute categories and filters from local state

Current code:

- `addProduct(...)` in `src/context/BusinessContext.tsx`
- `updateProduct(...)` in `src/context/BusinessContext.tsx`
- `deleteProduct(...)` in `src/context/BusinessContext.tsx`
- Called from `src/components/InventoryView.tsx`
- Called from `src/components/SimpleOverviewView.tsx`

Target backend shape:

- `GET /api/products`
- `POST /api/products`
- `PATCH /api/products/:productId`
- `DELETE /api/products/:productId`

Firebase target:

- Firestore subcollection: `businesses/{businessId}/products/{productId}`

### 3. Stock movements and inventory adjustments

Current frontend-owned behavior:

- Stock inward
- Stock outward
- Returns
- Manual adjustments
- Automatic stock deduction after invoice creation
- Inventory movement audit log generation

Current code:

- `adjustStock(...)` in `src/context/BusinessContext.tsx`
- Stock movement persistence in `stockMovements`
- Called from `src/components/InventoryView.tsx`
- Called from `src/components/SimpleOverviewView.tsx`
- Called indirectly from `createInvoice(...)`

Why backend-owned:

- Stock changes are transactional business events.
- They need auditability, conflict handling, and server validation.

Target backend shape:

- `POST /api/inventory/movements`
- `GET /api/inventory/movements`
- `POST /api/inventory/reorder`

Firebase target:

- `businesses/{businessId}/stockMovements/{movementId}`
- product stock counters in `products`

Backend note:

- Use Firestore transactions or batched writes so product stock and movement log stay in sync.

### 4. Invoices and POS billing

Current frontend-owned behavior:

- Create invoice
- Auto-generate invoice number
- Update invoice payment status
- Delete invoice
- Quick POS sale from overview page
- Receipt generation data
- Customer receivable changes linked to invoices

Current code:

- `createInvoice(...)` in `src/context/BusinessContext.tsx`
- `updateInvoiceStatus(...)` in `src/context/BusinessContext.tsx`
- `deleteInvoice(...)` in `src/context/BusinessContext.tsx`
- Used in `src/components/FinanceGstView.tsx`
- Used in `src/components/SimpleOverviewView.tsx`

Why backend-owned:

- Invoice numbering must be centralized.
- Stock deduction and receivable updates must be atomic.
- Deletion should likely become void/cancel rather than hard delete.

Target backend shape:

- `GET /api/invoices`
- `POST /api/invoices`
- `PATCH /api/invoices/:invoiceId/status`
- `POST /api/invoices/:invoiceId/payments`
- `POST /api/pos/quick-sale`

Firebase target:

- `businesses/{businessId}/invoices/{invoiceId}`
- optional `payments` subcollection

Backend note:

- Invoice creation should atomically:
  - create invoice
  - decrement stock
  - create stock movement rows
  - update customer credit balance if unpaid

### 5. Expense ledger

Current frontend-owned behavior:

- Add expense
- Delete expense
- ITC eligibility stored locally

Current code:

- `addExpense(...)` in `src/context/BusinessContext.tsx`
- `deleteExpense(...)` in `src/context/BusinessContext.tsx`
- Used in `src/components/FinanceGstView.tsx`

Target backend shape:

- `GET /api/expenses`
- `POST /api/expenses`
- `PATCH /api/expenses/:expenseId`
- `DELETE /api/expenses/:expenseId`

Firebase target:

- `businesses/{businessId}/expenses/{expenseId}`

### 6. Customer CRM and Khata ledger

Current frontend-owned behavior:

- Add customer
- Update customer
- Record customer payment
- Maintain total purchases and credit balance locally

Current code:

- `addCustomer(...)` in `src/context/BusinessContext.tsx`
- `updateCustomer(...)` in `src/context/BusinessContext.tsx`
- `recordCustomerPayment(...)` in `src/context/BusinessContext.tsx`
- Used in `src/components/KnowledgeBaseView.tsx`
- Used in `src/components/SimpleOverviewView.tsx`

Why backend-owned:

- Credit balances are financial ledger data.
- Payments should be recorded as separate events, not just field subtraction.

Target backend shape:

- `GET /api/customers`
- `POST /api/customers`
- `PATCH /api/customers/:customerId`
- `POST /api/customers/:customerId/payments`
- `GET /api/customers/:customerId/ledger`

Firebase target:

- `businesses/{businessId}/customers/{customerId}`
- `businesses/{businessId}/customerPayments/{paymentId}`

### 7. Supplier directory

Current frontend-owned behavior:

- Add supplier
- Update supplier

Current code:

- `addSupplier(...)` in `src/context/BusinessContext.tsx`
- `updateSupplier(...)` in `src/context/BusinessContext.tsx`
- Used in `src/components/KnowledgeBaseView.tsx`

Target backend shape:

- `GET /api/suppliers`
- `POST /api/suppliers`
- `PATCH /api/suppliers/:supplierId`

Firebase target:

- `businesses/{businessId}/suppliers/{supplierId}`

### 8. SOP documents

Current frontend-owned behavior:

- Save generated SOP
- Update SOP
- Delete SOP

Current code:

- `addSop(...)` in `src/context/BusinessContext.tsx`
- `updateSop(...)` in `src/context/BusinessContext.tsx`
- `deleteSop(...)` in `src/context/BusinessContext.tsx`
- Used in `src/components/KnowledgeBaseView.tsx`

Target backend shape:

- `GET /api/sops`
- `POST /api/sops`
- `PATCH /api/sops/:sopId`
- `DELETE /api/sops/:sopId`

Firebase target:

- `businesses/{businessId}/sops/{sopId}`

### 9. Ad campaigns and marketing tracker

Current frontend-owned behavior:

- Save ad campaign from AI recommendation
- Create manual campaign
- Delete tracked campaign

Current code:

- `addAdCampaign(...)` in `src/context/BusinessContext.tsx`
- `deleteAdCampaign(...)` in `src/context/BusinessContext.tsx`
- `saveAdCampaign(...)` in `src/context/BusinessContext.tsx`
- Used in `src/components/AdvertisingAdvisoryView.tsx`

Target backend shape:

- `GET /api/ad-campaigns`
- `POST /api/ad-campaigns`
- `PATCH /api/ad-campaigns/:campaignId`
- `DELETE /api/ad-campaigns/:campaignId`

Firebase target:

- `businesses/{businessId}/adCampaigns/{campaignId}`

### 10. B2B network listings and partner inquiries

Current frontend-owned behavior:

- Add business listing to local network list
- Submit partner inquiry with fake success state only

Current code:

- `addNetworkPartner(...)` in `src/context/BusinessContext.tsx`
- Used in `src/components/NetworkHubView.tsx`
- Inquiry submission handled only in component state in `src/components/NetworkHubView.tsx`

Why backend-owned:

- Listings should be persisted globally or per tenant.
- Inquiries should actually create a message or notification record.

Target backend shape:

- `GET /api/network-partners`
- `POST /api/network-partners`
- `POST /api/network-partners/:partnerId/inquiries`

Firebase target:

- `businesses/{businessId}/networkPartners/{partnerId}`
- `businesses/{businessId}/partnerInquiries/{inquiryId}`

### 11. AI-assisted business actions

Current backend AI routes already exist for some features:

- `/api/ai/forecast-inventory`
- `/api/ai/product-insights`
- `/api/ai/simulate-decision`
- `/api/ai/tax-advisory`
- `/api/ai/ad-campaign`
- `/api/ai/generate-sop`
- `/api/ai/business-chat`

Current frontend issues:

- `AdvertisingAdvisoryView` calls `/api/ai/advertising-strategy`, but backend exposes `/api/ai/ad-campaign`
- `NetworkHubView` calls `/api/ai/matchmake`, but backend route does not exist
- `AiCopilotDrawer` uses `/api/ai/simulate-decision` instead of `/api/ai/business-chat`

Target backend action:

- keep AI orchestration server-side
- standardize route names
- validate input/output schemas
- store AI-generated artifacts when the user saves them

Recommended route set:

- `POST /api/ai/inventory-forecast`
- `POST /api/ai/product-insights`
- `POST /api/ai/decision-simulation`
- `POST /api/ai/tax-advisory`
- `POST /api/ai/ad-strategy`
- `POST /api/ai/generate-sop`
- `POST /api/ai/copilot-chat`
- `POST /api/ai/partner-matchmaking`

## Browser-only persistence that must be removed

Current local-only persistence:

- `localStorage.getItem(...)` in `src/context/BusinessContext.tsx`
- repeated `localStorage.setItem(...)` calls for every entity in `src/context/BusinessContext.tsx`
- `localStorage.clear()` in `resetToDefaultData()`

Migration goal:

- replace browser persistence with backend fetch + mutation APIs
- keep frontend state as cache/view-model only

## Recommended Firebase target architecture

### Frontend hosting

- Firebase Hosting for the Vite-built React SPA

### Backend runtime

Recommended:

- Firebase Functions v2 for lightweight APIs and AI orchestration

Good alternative if server stays Express-heavy:

- Cloud Run for the existing Express app
- Firebase Hosting rewrite to Cloud Run

Suggested direction for this project:

- keep the frontend on Firebase Hosting
- move REST APIs to Firebase Functions or Cloud Run
- keep Gemini keys only in backend runtime config or Secret Manager

### Database

Recommended primary database:

- Cloud Firestore

Why Firestore fits:

- easy Firebase integration
- good for tenant-scoped documents and subcollections
- straightforward frontend subscription support later if needed

When Firestore may become limiting:

- if you need complex financial reports, joins, and SQL-heavy analytics

If that becomes important later:

- keep Firestore as operational store
- export to BigQuery for analytics

## Proposed Firestore collection layout

```text
businesses/{businessId}
businesses/{businessId}/products/{productId}
businesses/{businessId}/stockMovements/{movementId}
businesses/{businessId}/invoices/{invoiceId}
businesses/{businessId}/expenses/{expenseId}
businesses/{businessId}/customers/{customerId}
businesses/{businessId}/customerPayments/{paymentId}
businesses/{businessId}/suppliers/{supplierId}
businesses/{businessId}/sops/{sopId}
businesses/{businessId}/adCampaigns/{campaignId}
businesses/{businessId}/networkPartners/{partnerId}
businesses/{businessId}/partnerInquiries/{inquiryId}
```

Optional shared collections:

```text
users/{userId}
partnerMarketplace/{partnerId}
aiJobs/{jobId}
```

## Migration phases

### Phase 1. Stabilize the API contract

- fix broken AI route mismatches
- define request and response DTOs
- define tenant model: `businessId`, `userId`
- stop adding new business logic into React components

### Phase 2. Extract backend services

- move product, invoice, customer, expense, supplier, SOP, ad campaign, and partner actions into backend endpoints
- keep React components as form + rendering only
- move stock/invoice/customer-credit logic into backend transactional services

### Phase 3. Add Firebase data layer

- create Firestore schema
- implement repository layer
- add security rules
- add seed/import script for current demo data

### Phase 4. Replace `localStorage`

- load initial data from backend on app start
- replace context mutation functions with API calls
- use optimistic UI only where safe

### Phase 5. Deploy on Firebase

- build frontend to Firebase Hosting
- deploy APIs to Functions v2 or Cloud Run
- configure rewrites from `/api/**`
- store secrets in Firebase or Google Secret Manager

## Highest-priority actions to migrate first

These should move first because they affect financial integrity:

1. `createInvoice`
2. `adjustStock`
3. `recordCustomerPayment`
4. `updateInvoiceStatus`
5. `addExpense`
6. `addProduct` and `updateProduct`

## Immediate implementation notes

When you start the migration, the frontend `BusinessContext` should stop being the source of truth and become one of these:

- a thin API client + cached state layer
- or a React Query style data cache

The backend should become responsible for:

- ID generation
- invoice numbering
- stock validation
- transaction ordering
- ledger consistency
- audit logging
- AI key protection

