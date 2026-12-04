# Pulse Backend

Backend API for Pulse, a mock paid audio-calling application.

Pulse allows a caller to connect with a listener, manage wallet balance, and pay ₹1 per started minute of a call.

> **Note:** Audio communication is mocked. This project does not use WebRTC or a real audio service.

## Tech Stack

- Node.js
- TypeScript
- Express.js
- SQLite
- better-sqlite3
- JWT Authentication
- Vitest
- Supertest

## Features

- OTP-based phone authentication
- JWT-based authentication
- Mock OTP delivery for development
- Wallet balance management
- Mock wallet top-up
- Start and end calls
- Automatic call connection
- Per-minute call billing
- Heartbeat-based billing
- Automatic call termination on insufficient balance
- Call status tracking
- Transaction records
- Automated billing tests

## Prerequisites

- Node.js
- npm
- Git

## Installation

Clone the repository:

```bash
git clone YOUR_REPOSITORY_URL
cd YOUR_REPOSITORY_NAME
```

Install dependencies:

```bash
npm install
```

Create your environment file:

```bash
copy .env.example .env
```

Configure the environment variables in `.env`:

```env
PORT=5000
JWT_SECRET=your-local-secret
NODE_ENV=development
```

## Database Setup

Initialize the SQLite database and seed the development users:

```bash
npm run db:init
```

The database will be created locally as `pulse.db`.

### Seeded Development Users

| Role | Phone Number | Name |
|---|---|---|
| Caller | +910000000001 | Caller |
| Listener | +910000000002 | Asha |

The caller wallet starts with ₹0.

## Run the Backend

Start the development server:

```bash
npm run dev
```

The API runs at:

```text
http://localhost:5000
```

Health check:

```text
GET http://localhost:5000/health
```

## API Endpoints

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/send-otp` | Generate OTP |
| POST | `/auth/verify-otp` | Verify OTP and receive JWT |

### Wallet

| Method | Endpoint | Description |
|---|---|---|
| GET | `/wallet` | Get wallet balance |
| POST | `/wallet/topup` | Mock wallet top-up |

### Calls

| Method | Endpoint | Description |
|---|---|---|
| POST | `/calls/start` | Start a call |
| POST | `/calls/:id/heartbeat` | Process call billing |
| POST | `/calls/:id/end` | End a call |
| GET | `/calls/:id` | Get call status |

Protected endpoints require:

```text
Authorization: Bearer YOUR_JWT_TOKEN
```

## Billing Rules

- ₹1 is charged immediately when a call connects.
- Each additional started minute costs ₹1.
- Billing is processed through server-side heartbeats.
- Duplicate heartbeats do not charge the same minute twice.
- The server never charges more than the available wallet balance.
- Calls end when the wallet cannot cover the next billing minute.
- Manual call termination settles payable outstanding minutes.
- The server is the source of truth for billing.

## Run Tests

Run the automated tests:

```bash
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```

Build the TypeScript project:

```bash
npm run build
```

## Development OTP

OTP delivery is mocked for development.

The generated OTP is returned in the API response through the `devOtp` field when `NODE_ENV` is not `production`.

Do not expose development OTP values in production.

## Project Structure

```text
backend/
├── src/
│   ├── config/
│   ├── database/
│   │   ├── database.ts
│   │   ├── schema.ts
│   │   ├── seed.ts
│   │   └── init.ts
│   ├── middleware/
│   │   └── auth.middleware.ts
│   ├── routes/
│   │   ├── auth.routes.ts
│   │   ├── wallet.routes.ts
│   │   └── call.routes.ts
│   ├── services/
│   │   ├── auth.service.ts
│   │   ├── token.service.ts
│   │   ├── wallet.service.ts
│   │   └── call.service.ts
│   └── server.ts
├── tests/
│   └── call.test.ts
├── .env.example
├── .gitignore
├── package.json
├── tsconfig.json
└── README.md
```

## Project Scope

This is a development assignment demonstrating authentication, wallet management, transactional billing, call lifecycle management, and automated backend testing.

No real audio communication or payment gateway is integrated.
