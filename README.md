# ReadyOn Time-Off Microservice

A NestJS + SQLite microservice that manages time-off requests, keeps a local leave-balance cache, syncs with a mock HCM source of truth, and handles failure scenarios conservatively.

## Features

- `GET /balance/:employeeId` returns cached balances for an employee.
- `POST /request` creates a new time-off request in `Pending` state.
- `POST /request/:id/approve` validates against the HCM mock, deducts authoritative balance, and updates the local cache.
- `POST /request/:id/reject` rejects a pending request.
- `POST /sync/hcm` refreshes the local cache from the HCM mock.
- Prevents duplicate pending requests.
- Serializes approvals per employee for basic concurrent request handling.
- Simulates HCM failures for resilience testing.

## Project Structure

```text
.
|-- README.md
|-- package.json
|-- jest.config.ts
|-- tsconfig.json
|-- tsconfig.build.json
|-- src
|   |-- app.module.ts
|   |-- main.ts
|   |-- balances
|   |   |-- balances.controller.ts
|   |   |-- balances.module.ts
|   |   |-- balances.service.ts
|   |   `-- entities
|   |       `-- balance.entity.ts
|   |-- bootstrap
|   |   |-- bootstrap.module.ts
|   |   `-- bootstrap.service.ts
|   |-- common
|   |   |-- common.module.ts
|   |   |-- enums
|   |   |   `-- time-off-status.enum.ts
|   |   `-- services
|   |       `-- lock-manager.service.ts
|   |-- employees
|   |   |-- employees.module.ts
|   |   |-- employees.service.ts
|   |   `-- entities
|   |       `-- employee.entity.ts
|   |-- hcm
|   |   |-- errors
|   |   |   `-- hcm.errors.ts
|   |   |-- hcm.module.ts
|   |   |-- hcm.types.ts
|   |   `-- hcm.service.ts
|   |-- sync
|   |   |-- sync.controller.ts
|   |   |-- sync.module.ts
|   |   `-- sync.service.ts
|   `-- time-off
|       |-- dto
|       |   `-- create-time-off-request.dto.ts
|       |-- entities
|       |   `-- time-off-request.entity.ts
|       |-- time-off.controller.ts
|       |-- time-off.module.ts
|       `-- time-off.service.ts
`-- test
    `-- time-off.service.spec.ts
```

## Run

1. Install dependencies:

```bash
npm install
```

2. Start the API:

```bash
npm run start:dev
```

3. Run tests:

```bash
npm test
```

The app uses a local SQLite file named `readyon-timeoff.sqlite` in the project root.

## Sample Requests

Create a request:

```bash
curl -X POST http://localhost:3000/request \
  -H "Content-Type: application/json" \
  -d "{\"employeeId\":1,\"daysRequested\":2}"
```

Approve a request:

```bash
curl -X POST http://localhost:3000/request/1/approve
```

Sync from HCM:

```bash
curl -X POST http://localhost:3000/sync/hcm
```
