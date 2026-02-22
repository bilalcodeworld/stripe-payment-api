/**
 * Express Route Definitions
 * Author: Bilal Khan
 */
import { Router } from 'express';
import express from 'express';
import { createCheckoutSession, webhookHandler, getCustomerOrders } from './controllers';

export const webhookRouter = Router();
export const apiRouter = Router();

// CRITICAL SECURITY FEATURE:
// The Webhook route MUST bypass the standard `express.json()` body parser.
// Stripe requires the absolute raw byte Buffer to compute the SHA256 cryptographic signature.
webhookRouter.post('/webhook', express.raw({ type: 'application/json' }), webhookHandler);

// Standard JSON Endpoints
apiRouter.post('/api/checkout',
    express.json(), // Parse normal JSON bodies here
    createCheckoutSession
);
apiRouter.get('/api/customer/:email/orders', getCustomerOrders);
