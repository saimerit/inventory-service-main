# Inventory Service

Spring Boot 3 microservice for product inventory, with pessimistic-locked
stock reservation and CSV-based test-data seeding.

## Stack
- Java 17, Spring Boot 3.3.2
- Spring Data JPA + PostgreSQL
- OpenCSV 5.9 for CSV parsing
- Lombok

## Run locally

1. Create the database:
   ```sql
   CREATE DATABASE inventory_db;
   ```
2. Update `src/main/resources/application.yml` with your DB credentials.
3. Build & run:
   ```bash
   mvn spring-boot:run
   ```

## Key design points

### Pessimistic locking (`InventoryService.reserveStock`)
`ProductRepository.findBySkuForUpdate` is annotated with
`@Lock(LockModeType.PESSIMISTIC_WRITE)`, which Hibernate translates to
`SELECT ... FOR UPDATE` on PostgreSQL. This means:

- Concurrent calls to `reserveStock` for the **same SKU** serialize on the
  database row — the second caller blocks until the first transaction
  commits/rolls back, instead of both reading a stale quantity and
  overselling.
- Lock wait time is bounded by `hibernate.javax.persistence.lock.timeout`
  in `application.yml` (5s by default) — callers get a `PessimisticLockException`
  / `LockTimeoutException` (mapped to HTTP 409) rather than hanging forever.
- `reserveStock` runs in `Propagation.REQUIRES_NEW` so the lock is held for
  the shortest possible time and isn't accidentally extended by whatever
  transaction the caller is in.
- A `@Version` column is also kept on `Product` as defense-in-depth for any
  code path that might bypass the locked repository method.

### CSV seeding (`DataSeederController` / `DataSeederService`)
- `POST /api/seed/products` — multipart CSV upload, header:
  `sku,name,description,price,quantity`
- `POST /api/seed/users` — multipart CSV upload, header:
  `username,email,role`
- Parsing uses OpenCSV's `CsvToBeanBuilder` with header-based column binding
  (`@CsvBindByName`), so column order in the file doesn't matter.
- Inserts are batched (500 rows/batch via `saveAll`) for bulk-insert
  performance.
- Duplicate SKUs / emails and malformed rows are skipped (not fatal) and
  reported back in the `SeedResult` response body, so one bad row doesn't
  kill an entire large import.
- Sample files are in `samples/products.csv` and `samples/users.csv`.

  ```bash
  curl -F "file=@samples/products.csv" http://localhost:8081/api/seed/products
  curl -F "file=@samples/users.csv" http://localhost:8081/api/seed/users
  ```

**Note:** the seeder endpoints are for local/test environments only. Before
deploying anywhere shared, gate them behind an admin role or a
`test`/`dev` Spring profile.

## Endpoints

| Method | Path                         | Description                        |
|--------|-------------------------------|-------------------------------------|
| GET    | /api/inventory/{sku}          | Fetch a product by SKU              |
| POST   | /api/inventory/{sku}/reserve  | Reserve stock (pessimistic-locked)  |
| POST   | /api/inventory/{sku}/release  | Release previously reserved stock   |
| POST   | /api/seed/products             | Bulk-insert products from CSV       |
| POST   | /api/seed/users                | Bulk-insert mock users from CSV     |

## Project layout
```
src/main/java/com/example/inventory/
├── InventoryServiceApplication.java
├── entity/         Product, User
├── repository/      ProductRepository (locking queries), UserRepository
├── service/         InventoryService, DataSeederService
├── controller/      InventoryController, DataSeederController, GlobalExceptionHandler
├── dto/             ProductCsvRow, UserCsvRow, SeedResult
└── exception/       ProductNotFoundException, InsufficientStockException
```
