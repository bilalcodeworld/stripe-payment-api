/**
 * Stripe SDK Initialization
 * Author: Bilal Khan
 */
import Stripe from 'stripe';
import dotenv from 'dotenv';
dotenv.config();

// The Stripe secret key MUST NEVER be hardcoded and must never touch the client.
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || 'sk_test_mock_123';

export const stripe = new Stripe(STRIPE_SECRET_KEY, {
    apiVersion: '2024-06-20', // Pin API version to prevent breaking changes on package updates
    appInfo: {
        name: 'Bilal Khan Payment Integration Demo',
        version: '1.0.0'
    }
});

// Used exclusively for verifying cryptographically signed Webhooks from Stripe
export const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET || 'whsec_test_mock_123';
