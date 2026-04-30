# CreditSea Loan Management System

End-to-end LMS implementation with:
- `frontend`: Next.js + TypeScript + Tailwind
- `backend`: Express + TypeScript + MongoDB + JWT auth

## Features

- Borrower journey: signup/login -> personal details + BRE -> salary slip upload -> loan apply
- BRE rules on server:
  - Age between 23 and 50
  - Salary >= 25,000
  - Valid PAN format
  - Employment mode cannot be unemployed
- Loan calculator: fixed 12% p.a simple interest
- Ops dashboard modules:
  - Sales
  - Sanction (approve/reject)
  - Disbursement (mark disbursed)
  - Collection (record payment with unique UTR)
- Auto-close loan once total repayment is fully paid
- RBAC on frontend and backend
- Seed script with one user per role

## Folder Structure

- `frontend/` - borrower portal + operations dashboard UI
- `backend/` - auth, borrower APIs, ops APIs, models, seed script

## Setup

### 1) Backend

```bash
cd backend
npm install
cp .env.example .env
npm run seed
npm run dev
```

Backend runs on `http://localhost:4000`.

### 2) Frontend

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Frontend runs on `http://localhost:3000`.

## Environment Variables

### `backend/.env`

- `PORT=4000`
- `MONGODB_URI=mongodb://127.0.0.1:27017/creditsea_lms`
- `JWT_SECRET=change-me`
- `FRONTEND_URL=http://localhost:3000`
- `UPLOAD_DIR=uploads`

### `frontend/.env.local`

- `NEXT_PUBLIC_API_URL=http://localhost:4000`

## Test Credentials (seeded)

- ADMIN: `admin@creditsea.test` / `Admin@123`
- SALES: `sales@creditsea.test` / `Sales@123`
- SANCTION: `sanction@creditsea.test` / `Sanction@123`
- DISBURSEMENT: `disbursement@creditsea.test` / `Disbursement@123`
- COLLECTION: `collection@creditsea.test` / `Collection@123`
- BORROWER: `borrower@creditsea.test` / `Borrower@123`

## Demo Flow Checklist (3-5 mins)

1. Login as borrower and show BRE fail case
2. Correct details and pass BRE
3. Upload salary slip and apply loan
4. Login as sanction user and approve loan
5. Login as disbursement user and disburse
6. Login as collection user and record payments with UTR
7. Show loan auto-closes after full repayment
8. Show role restrictions (forbidden API/UI access)
