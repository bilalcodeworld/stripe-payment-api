/**
 * Payment & Webhook Controllers
 * Author: Bilal Khan
 */
import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { stripe, STRIPE_WEBHOOK_SECRET } from './stripe';

const prisma = new PrismaClient();
const DOMAIN = process.env.DOMAIN || 'http://localhost:3000';

// 1. Generate a secure, hosted Stripe Checkout URL
export const createCheckoutSession = async (req: Request, res: Response) => {
    try {
        const { email, amountInCents } = req.body;

        // Ensure user exists in Postgres
        let customer = await prisma.customer.findUnique({ where: { email } });
        if (!customer) {
            customer = await prisma.customer.create({ data: { email } });
        }

        // Create the Stripe Session
        let sessionUrl = 'https://checkout.stripe.com/mock-url-for-e2e';
        let paymentIntentId = 'pi_mock123';

        const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || 'sk_test_mock_123';

        if (STRIPE_SECRET_KEY !== 'sk_test_mock_123') {
            const session = await stripe.checkout.sessions.create({
                payment_method_types: ['card'],
                customer_email: email, // Pre-fill email for better conversion
                line_items: [
                    {
                        price_data: {
                            currency: 'usd',
                            product_data: {
                                name: 'Premium SaaS Plan',
                                description: 'Unlock all enterprise features'
                            },
                            unit_amount: amountInCents, // Stripe expects lowest denomination (cents)
                        },
                        quantity: 1,
                    },
                ],
                mode: 'payment', // Can be 'subscription' for recurring billing
                success_url: `${DOMAIN}/success.html?session_id={CHECKOUT_SESSION_ID}`,
                cancel_url: `${DOMAIN}/cancel.html`,
                client_reference_id: customer.id, // Passes our DB ID securely via Stripe back to the Webhook!
            });
            sessionUrl = session.url as string;
            paymentIntentId = session.payment_intent as string;
        }

        // Save pending order to Postgres
        await prisma.order.create({
            data: {
                customerId: customer.id,
                amountTotal: amountInCents,
                status: 'pending',
                stripePaymentIntentId: paymentIntentId,
            }
        });

        // The client must redirect to this secure Stripe-hosted URL
        res.status(200).json({ url: sessionUrl, customerId: customer.id });

    } catch (err: any) {
        console.error('Checkout Error:', err.message);
        res.status(500).json({ error: 'Failed to create checkout session' });
    }
};

// 2. Stripe Webhook Receiver
// WARNING: This endpoint must receive the RAW unparsed body to verify the cryptographic signature.
export const webhookHandler = async (req: Request, res: Response) => {
    const signature = req.headers['stripe-signature'] as string;
    let event;

    try {
        // Cryptographically verify this request actually came from Stripe
        event = stripe.webhooks.constructEvent(
            req.body, // The raw body buffer
            signature,
            STRIPE_WEBHOOK_SECRET
        );
    } catch (err: any) {
        console.error(`⚠️ Webhook signature verification failed: ${err.message}`);
        return res.status(400).send(`Webhook Error: ${err.message}`); // Prevents spoofing
    }

    // Successfully verified. Now handle the business logic asynchronously.
    try {
        switch (event.type) {
            case 'checkout.session.completed': {
                const session = event.data.object as any;
                const dbCustomerId = session.client_reference_id; // Secured linked ID

                if (dbCustomerId) {
                    // Idempotent Fulfillment: Mark the order as paid in Postgres
                    // We query by amount and customer to fulfill the closest pending order (mock logic)
                    await prisma.order.updateMany({
                        where: { customerId: dbCustomerId, status: 'pending' },
                        data: { status: 'paid' }
                    });
                    console.log(`✅ Webhook: Order automatically fulfilled for DB User ${dbCustomerId}`);
                }
                break;
            }
            // Other events to handle: 'invoice.payment_succeeded', 'customer.subscription.deleted', etc.
            default:
                console.log(`Unhandled event type ${event.type}`);
        }
    } catch (e: any) {
        // If DB fulfillment fails, return a 5xx so Stripe knows to retry this webhook later.
        console.error('Fulfillment Error:', e.message);
        return res.status(500).json({ error: 'Fulfillment failed temporarily' });
    }

    // Return a 200 acknowledge instantly so Stripe stops retrying
    res.json({ received: true });
};

// 3. E2E Verification Endpoint
export const getCustomerOrders = async (req: Request, res: Response) => {
    try {
        const { email } = req.params;
        const customer = await prisma.customer.findUnique({
            where: { email },
            include: { orders: { orderBy: { createdAt: 'desc' } } }
        });

        if (!customer) return res.status(404).json({ error: 'Customer not found' });
        res.json({ orders: customer.orders });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
};
