# Microservices System: Inventory, Booking, Invoice, Refund, and Analytics Services

This project comprises five Spring Boot 3.3.2 microservices communicating synchronously via OpenFeign and asynchronously via Apache Kafka.

## Architecture Overview

1. **Inventory Service** (Port `8081`): Manages products, stock levels, and pessimistic write locking for stock reservation. Listens to `refund-approved` to replenish stock.
2. **Booking Service** (Port `8082`): Places booking orders. Calls the Inventory Service reservation endpoint via OpenFeign. On success, persists the Booking record and publishes a `BookingConfirmedEvent` to Kafka.
3. **Invoice Service** (Port `8083`): Consumes the `BookingConfirmedEvent` from Kafka, calculates the total invoice amount, and creates/saves an Invoice record. Listens to `refund-approved` to mark the invoice as `REFUNDED`.
4. **Refund Service** (Port `8084`): Handles customer refund requests (saved as `PENDING`) and admin approval (`APPROVED` or `REJECTED`). Upon approval, publishes a `RefundApprovedEvent` to Kafka.
5. **Analytics Service** (Port `8085`): Captures metrics asynchronously by consuming `BookingConfirmedEvent` and `RefundApprovedEvent`. Updates the daily `AnalyticsSnapshot` entity (storing daily revenues, booking counts, and refund counts) in a separate analytics database. Exposes REST endpoints to query metrics.

---

## Setup Requirements

### 1. PostgreSQL Database Setup
Ensure PostgreSQL is running on `localhost:5432` with username `postgres` and password `postgres`.
You can run the provided initialization script to automatically create all five databases:
* On Windows, simply double-click or run:
  ```cmd
  init-db.bat
  ```
* Alternatively, run the sql script directly using psql:
  ```bash
  psql -U postgres -h localhost -p 5432 -f init-databases.sql
  ```
Or manually create them:
```sql
CREATE DATABASE inventory_db;
CREATE DATABASE booking_db;
CREATE DATABASE invoice_db;
CREATE DATABASE refund_db;
CREATE DATABASE analytics_db;
```

### 2. Kafka Setup
Ensure Apache Kafka is running on `localhost:9092` with the `booking-confirmed` and `refund-approved` topics created.
To start Kafka locally using Docker, you can run:
```bash
docker run -d --name zookeeper -p 2181:2181 wurstmeister/zookeeper
docker run -d --name kafka -p 9092:9092 --link zookeeper:zookeeper -e KAFKA_ZOOKEEPER_CONNECT=zookeeper:2181 -e KAFKA_ADVERTISED_HOST_NAME=localhost -e KAFKA_ADVERTISED_PORT=9092 wurstmeister/kafka
```

---

## Run Instructions

Run the services in the following order:

1. **Inventory Service**
   ```bash
   cd inventory-service
   mvn spring-boot:run
   ```
2. **Booking Service**
   ```bash
   cd booking-service
   mvn spring-boot:run
   ```
3. **Invoice Service**
   ```bash
   cd invoice-service
   mvn spring-boot:run
   ```
4. **Refund Service**
   ```bash
   cd refund-service
   mvn spring-boot:run
   ```
5. **Analytics Service**
   ```bash
   cd analytics-service
   mvn spring-boot:run
   ```
6. **React Frontend**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

---

## API Endpoints & Testing Walkthrough

### 1. Add Product in Inventory Service
The Inventory Service needs to have some products. (If you seeded the database with the bulk CSV seeder, use those SKUs. Otherwise, insert a product directly in `inventory_db` under the `products` table).
For example:
```sql
INSERT INTO products (sku, name, description, price, quantity, version, created_at, updated_at)
VALUES ('PROD100', 'Premium Laptop', 'High-performance laptop', 1200.00, 50, 0, NOW(), NOW());
```

### 2. Create Booking
Create a new booking using the Booking Service:
* **Method**: `POST`
* **URL**: `http://localhost:8082/api/bookings`
* **Request Body**:
```json
{
  "sku": "PROD100",
  "quantity": 2
}
```

* **Expected Response** (`201 Created`):
```json
{
  "id": 1,
  "sku": "PROD100",
  "quantity": 2,
  "bookingStatus": "CONFIRMED",
  "createdAt": "2026-07-01T18:46:30Z"
}
```

### 3. Verify Inventory Stock
Check if the Inventory stock has decreased:
* **Method**: `GET`
* **URL**: `http://localhost:8081/api/inventory/PROD100`
* **Expected Output**: The `quantity` field should now be `48` (decreased by 2).

### 4. Verify Invoice Generation
Fetch the generated invoice via the Invoice Service:
* **Method**: `GET`
* **URL**: `http://localhost:8083/api/invoices/booking/1`
* **Expected Output**:
```json
{
  "id": 1,
  "bookingId": 1,
  "sku": "PROD100",
  "quantity": 2,
  "amount": 2400.00,
  "status": "ISSUED",
  "issuedAt": "2026-07-01T18:46:31Z"
}
```

### 5. Request Refund (Customer)
Submit a refund request via the Refund Service:
* **Method**: `POST`
* **URL**: `http://localhost:8084/api/refunds`
* **Request Body**:
```json
{
  "bookingId": 1,
  "amount": 2400.00,
  "reason": "Customer requested return"
}
```
* **Expected Output** (`201 Created`):
```json
{
  "id": 1,
  "bookingId": 1,
  "amount": 2400.00,
  "reason": "Customer requested return",
  "status": "PENDING",
  "createdAt": "2026-07-01T18:50:00Z",
  "updatedAt": "2026-07-01T18:50:00Z"
}
```

### 6. Approve Refund (Admin)
Approve the refund request:
* **Method**: `POST`
* **URL**: `http://localhost:8084/api/refunds/1/approve`
* **Expected Output** (`200 OK`):
```json
{
  "id": 1,
  "bookingId": 1,
  "amount": 2400.00,
  "reason": "Customer requested return",
  "status": "APPROVED",
  "createdAt": "2026-07-01T18:50:00Z",
  "updatedAt": "2026-07-01T18:50:15Z"
}
```

### 7. Verify stock replenishment & invoice status change
- Fetch inventory info (`GET http://localhost:8081/api/inventory/PROD100`). Stock should have replenished back to `50`.
- Fetch the invoice details (`GET http://localhost:8083/api/invoices/booking/1`). The status should now be `"REFUNDED"`.

### 8. Query Analytics Service
Examine daily performance metrics & summary details via the Analytics Service:
* **Method**: `GET`
* **URL**: `http://localhost:8085/api/analytics/daily`
* **Expected Output** (Time-series list of snapshots):
```json
[
  {
    "id": 1,
    "date": "2026-07-01",
    "totalBookings": 1,
    "totalBookingRevenue": 2400.00,
    "refundCount": 1,
    "totalRefundAmount": 2400.00,
    "updatedAt": "2026-07-01T18:51:00Z"
  }
]
```

* **Method**: `GET`
* **URL**: `http://localhost:8085/api/analytics/summary`
* **Expected Output** (Global summaries):
```json
{
  "totalBookings": 1,
  "grossRevenue": 2400.00,
  "totalRefunds": 1,
  "refundAmount": 2400.00,
  "netRevenue": 0.00
}
```

### 9. Run Integration Tests
To run the Booking Service integration test (which spins up PostgreSQL and Kafka using Testcontainers - requires Docker to be running):
```bash
cd booking-service
mvn test -Dtest=BookingServiceIntegrationTest
```
