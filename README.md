# 💳 Stripe Payment Integration API

A production-grade, highly secure Payment API integrating the Stripe framework. Built with Node.js and TypeScript, this project demonstrates best-practices for handling asynchronous financial endpoints, primarily through rigorous Webhook Signature Verification and Idempotent Fulfillment.

![NodeJS](https://img.shields.io/badge/Node.js-22.x-43853D?style=for-the-badge&logo=node.js&logoColor=white)
![Stripe](https://img.shields.io/badge/Stripe-Integration-008CDD?style=for-the-badge&logo=stripe&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)

---

**Author**: Bilal Khan ([@bilalcodeworld](https://github.com/bilalcodeworld))

---

## 🏗️ Architecture

```text
┌────────────────┐        1. POST /api/checkout    ┌──────────────────┐
│                ├────────────────────────────────►│                  │
│     Client     │  2. Returns Stripe Session URL  │   Express API    │
│    (Browser)   │◄────────────────────────────────┤                  │
└───────┬────────┘                                 └────────┬─────────┘
        │                                                   │
        │ 3. User Redirects to Stripe to pay                │ 5. Parse Raw Body
        ▼                                                   │ 6. Verify Signature
┌────────────────┐                                          │ 7. Fulfill DB Order
│                │                                          ▼
│  Stripe Hosted │        4. Async Webhook         ┌──────────────────┐
│  Checkout Page ├────────────────────────────────►│                  │
│                │      POST /webhook              │    PostgreSQL    │
└────────────────┘                                 │                  │
                                                   └──────────────────┘
```

## ✨ Highlights

- **Secure Hosted Checkout:** Generates one-time, secure Stripe URLs. Prevents your servers from ever having to handle or secure raw credit card data reducing PCI compliance scope massively.
- **Cryptographic Webhook Parsing:** Demonstrates critical security knowledge by using `express.raw()` to grab the raw HTTP byte stream, computing the SHA256 cryptographic signature, and matching it against the `Stripe-Signature` header to completely prevent Webhook Spoofing attacks.
- **Idempotent Fulfillment:** The Webhook receiver is designed to safely handle `checkout.session.completed` events, updating PostgreSQL asynchronously only if the order is still listed in a pending state, protecting against network retries.

## 📁 Project Structure

```
stripe-payment-api/
├── src/
│   ├── server.ts         # Main API with isolated middleware routing
│   ├── routes.ts         # JSON APIs vs RAW Webhook configurations
│   ├── stripe.ts         # Stripe SDK instantiation 
│   ├── controllers.ts    # Secure payment generation and Webhook verification
│   └── prisma/           # PostgreSQL Schema (Customers, Orders, Subscriptions)
├── Dockerfile            # Container for the API layer
├── docker-compose.yml    # Runs Node API and Postgres
└── postman/              # Helper collection for checkout endpoints
```

## 🚀 Quick Start (Local Docker Development)

```bash
# 1. Provide your Stripe API keys in the environment or a .env file
export STRIPE_SECRET_KEY="sk_test_..."
export STRIPE_WEBHOOK_SECRET="whsec_..."

# 2. Start Postgres and the Node API
docker-compose up -d --build

# 3. View unified logs
docker-compose logs -f

# 4. Generate a Checkout Session URL
curl -X POST http://localhost:3000/api/checkout \
  -H "Content-Type: application/json" \
  -d '{"email": "mybiz@example.com", "amountInCents": 1999}'

# 5. Using the Official Stripe CLI, test the Webhook locally
# (Requires 'stripe' CLI installed locally)
stripe listen --forward-to localhost:3000/webhook

# In a separate terminal, trigger a test payment completion event:
stripe trigger checkout.session.completed
```

## ⚙️ Core Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/checkout` | Generate secure URL to Stripe Checkout |
| `POST` | `/webhook` | Target for Stripe events. Raw Buffer highly secured. |

## 📄 License
MIT Copyright (c) 2026 Bilal Khan
