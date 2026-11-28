# Freshfold Laundry Workspace

A responsive React + TypeScript order-management app for day-to-day laundry operations in India, with a .NET 11 API and SQL Server persistence.

The UI uses Material UI (MUI) for accessible controls, dialogs, tables, and responsive Grid layouts. Shared wrappers in `src/components/ui/` provide the app's buttons, fields, panels, and reusable Grid container/items.

## Run locally

```powershell
npm.cmd install
npm.cmd run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`). To verify the production build and lint:

```powershell
npm.cmd run build
npm.cmd run lint
```

## Features

- English and Marathi UI, with the selected language remembered in the browser.
- Branch-scoped order list, search and status filters, and customer-level order/payment summaries.
- Collect a customer payment across multiple outstanding orders with an editable oldest-first allocation preview; every allocation is stored in that order's payment history.
- Order intake for per-piece counts, common laundry and garment-care services, walk-in or pickup/delivery, Indian phone numbers, and pickup/delivery address.
- Optional customer local-language name, stored separately from the English name.
- Multiple service lines per order, with service-wise item counts, line totals, and an edit flow for non-completed orders.
- Indian rupee display and Cash, UPI, Card, and online payment methods.
- Services admin screen for per-item pricing, optional local-language service names, adding services, and activating/deactivating services. When Marathi is selected, services without a local-language name display their English name. New order totals use the catalog price.
- Service catalog supports PNG, JPG/JPEG, and WebP images up to 5 MB for each service. Images are stored under `wwwroot/uploads/services` and displayed on order service cards; services without an uploaded image use an existing built-in fallback image.
- Branches, customers, orders, statuses, and payments are loaded from the SQL Server-backed API. The database is the source of truth; changes persist across reloads.
- A .NET 11 ASP.NET Core API for order intake, status changes, partial payments, customer summaries, and branch/customer lookup.
- SQL Server scripts for the database, order/payment schema, and sample branch/customer data.

## Source structure

```text
src/
  components/
    layout/       # Workspace sidebar, top bar, and page heading
    orders/       # Order table and order create/detail dialogs
    ui/            # Shared MUI wrappers and responsive Grid components
  api/             # API requests and DTO mapping
  pages/           # Active Orders screen and retained, currently hidden workspace screens
  data/             # Legacy sample data for the currently hidden workspace screens
  lib/              # Formatting, analytics, avatar, and order-form helpers
  i18n.tsx          # Language provider and translation dictionary
  languageContext.ts
  App.tsx           # App state, navigation, and page composition
```

Keep page-level composition in `pages/`, reusable presentation and layout in `components/`, API calls and DTO mapping in `api/`, and calculations/formatting outside the UI in `lib/`. `App.tsx` coordinates API-backed state and passes data/actions to feature components.

## .NET 11 API and SQL Server

The backend is in `backend/` and targets .NET 11. It uses Entity Framework Core with SQL Server and does not create or migrate database tables automatically; apply the SQL scripts before using data endpoints.

1. In SQL Server Management Studio or `sqlcmd`, run `backend/database/001_CreateDatabaseAndSchema.sql`, `backend/database/002_SeedReferenceData.sql`, `backend/database/003_ServiceCatalog.sql`, `backend/database/004_OrderServiceLines.sql`, `backend/database/005_AddCustomerLocalName.sql`, `backend/database/006_ServiceLocalName.sql`, `backend/database/007_ServiceImages.sql`, and `backend/database/008_ServiceDisplayOrder.sql` in order. The service catalog script supplies editable starter prices; update them to match your shop before accepting orders. The order-service-lines script adds line-item storage and backfills existing orders from their legacy service and item fields. Scripts 006 and 007 add optional local-language and image fields while preserving existing data.
2. Set `ConnectionStrings__LaundryDatabase` if your SQL Server is not the local `SQLEXPRESS` instance or uses a different authentication method. The default is Windows authentication for SQL Server Express.
3. Start the API:

   ```powershell
   dotnet run --project backend\src\LaundryManagement.Api
   ```

   The included launch profile serves HTTP at `http://localhost:5260`. In Development, the OpenAPI document is at `http://localhost:5260/openapi/v1.json`.
4. Example requests are in `backend/src/LaundryManagement.Api/LaundryManagement.Api.http`.

### Backend layers

```text
backend/src/LaundryManagement.Api/
  Controllers/   # HTTP routes, status codes, and request/response binding
  Services/      # Order, customer, and branch use cases and business validation
  Repositories/  # Persistence contracts and EF Core SQL Server implementation
  Data/          # EF Core DbContext and relational mappings
  Contracts/     # API request and response DTOs
  Models/        # Persistence entities and order constants
```

Controllers depend on services; services depend on `ILaundryRepository`; only the EF repository accesses `LaundryDbContext`. Register implementations and services in `Program.cs`.

### Order API

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/api/orders` | List/search orders; optional `branchId`, `status`, `search`, `page`, `pageSize` |
| `GET` | `/api/orders/{orderId}` | Get order detail |
| `POST` | `/api/orders` | Create an order for an existing customer or create a customer with the order |
| `PUT` | `/api/orders/{orderId}` | Edit service lines, needed-by time, and fulfillment details for a non-completed order |
| `PATCH` | `/api/orders/{orderId}/status` | Update status and completion time |
| `GET` | `/api/orders/{orderId}/payments` | View payment history |
| `POST` | `/api/orders/{orderId}/payments` | Record a partial or full payment |
| `GET` | `/api/customers` | Search customers for order intake |
| `GET` | `/api/customers/{customerId}` | Customer order, pending service/payment, and pending garments-by-service summary |
| `POST` | `/api/customers/{customerId}/payments` | Atomically record allocations across this customer's orders; body includes `allocations` (`orderId`, `amount`) and `paymentMethod` |
| `GET` | `/api/branches` | List active branches for order intake |
| `GET` | `/api/services` | List active services (or include inactive with `includeInactive=true`) |
| `GET` | `/api/services/{serviceId}` | Get a service |
| `POST` | `/api/services` | Add a service with an English name, optional local-language name, and per-item price |
| `PUT` | `/api/services/{serviceId}` | Update a service's local-language name, price, or active status |
| `GET` | `/health` | API process health check |

The API persists each payment separately and updates each order's paid total in the same SQL transaction. Customer-level payments are allocated oldest-first in the UI, can be adjusted before submission, and are committed as one transaction; each allocation appears in the corresponding order payment history. SQL row-version concurrency prevents concurrent payments from exceeding outstanding balances. Amounts above the customer's total outstanding balance are rejected; customer credit is not supported.

CORS allows any origin, header, and method. The API does not allow cross-origin credentials. Because authentication/authorization is not implemented, expose the API only on a trusted network; any website can otherwise send browser requests to these endpoints.

The UI defaults to `http://localhost:5260`. Set `VITE_API_BASE_URL` in a local `.env` file to point it at another API URL. The orders screen requests persisted records; a newly seeded database may correctly show an empty order list until orders are entered.

The services screen is available from the sidebar. Service prices are per item and are applied to new order lines; existing order lines retain their recorded price when an order is edited. When Marathi is selected, a service's optional local-language name is displayed, falling back to English if it is blank. The English service name is fixed after creation because existing orders refer to it. This project does not yet include user authentication or role-based access, so the admin screen and service-management endpoints are not protected and should only be exposed on a trusted network until access control is implemented.
