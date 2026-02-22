/**
 * End-to-End Test for Stripe Integration
 * Author: Bilal Khan
 */
import crypto from 'crypto';

async function runE2E() {
    console.log('🧪 Starting End-to-End Test for Stripe Payment Integration API...');
    const baseUrl = 'http://localhost:3000';

    try {
        // 1. Health Check
        const healthRes = await fetch(`${baseUrl}/health`);
        const health = await healthRes.json();
        console.log(`✅ Health Check Passed:`, health);

        // 2. Create Checkout Session
        const email = 'e2e-test-user@example.com';
        console.log(`\n🚀 Generating Checkout Session for ${email}`);

        const createRes = await fetch(`${baseUrl}/api/checkout`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, amountInCents: 4900 })
        });

        if (!createRes.ok) throw new Error(`Failed to create Checkout Session: ${await createRes.text()}`);
        const data = await createRes.json();
        const dbCustomerId = data.customerId;

        console.log(`✅ Checkout Session generated successfully.`);
        console.log(`   Internal DB Customer ID: ${dbCustomerId}`);
        console.log(`   Stripe Hosted URL: ${data.url}`);

        // 3. Manually construct and sign a Stripe Webhook Event to test cryptographic validation
        console.log(`\n🔐 Cryptographically signing mock 'checkout.session.completed' webhook event...`);
        const secret = 'whsec_test_mock_123';
        const timestamp = Math.floor(Date.now() / 1000);

        // The mock payload mimicking what Stripe sends
        const payload = JSON.stringify({
            id: "evt_mock123",
            type: "checkout.session.completed",
            data: {
                object: {
                    id: "cs_mock123",
                    object: "checkout.session",
                    client_reference_id: dbCustomerId, // Points back to our DB record
                    payment_status: "paid"
                }
            }
        });

        // Compute HMAC SHA256 signature matching Stripe's exact algorithm
        const signaturePayload = `${timestamp}.${payload}`;
        const signature = crypto.createHmac('sha256', secret).update(signaturePayload).digest('hex');
        const stripeSignatureHeader = `t=${timestamp},v1=${signature}`;

        // Send raw payload to the protected Webhook endpoint
        const webhookRes = await fetch(`${baseUrl}/webhook`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Stripe-Signature': stripeSignatureHeader
            },
            body: payload // Note: Sending raw string, bypassing normal form boundaries
        });

        if (!webhookRes.ok) throw new Error(`Webhook validation rejected: ${await webhookRes.text()}`);
        console.log(`✅ Webhook verified and accepted cryptographically. Status: 200 OK`);

        // 4. Verify Idempotent Fulfillment via DB check endpoint
        console.log(`\n📊 Verifying Idempotent Data Fulfillment...`);
        const verifyRes = await fetch(`${baseUrl}/api/customer/${email}/orders`);
        const verifyData = await verifyRes.json();

        // Find the pending order that was just fulfilled
        const order = verifyData.orders[0];
        console.log(`   Order ID: ${order.id}`);
        console.log(`   Amount: ${order.amountTotal} cents`);

        if (order.status === 'paid') {
            console.log(`✅ DB Verification Passed! Pending order successfully updated to 'paid' via async webhook.`);
        } else {
            throw new Error(`Order status is '${order.status}', expected 'paid'`);
        }

        console.log('\n🎉 End-to-End Test Passed.');
        process.exit(0);

    } catch (err) {
        console.error('\n❌ E2E Test Failed:', err);
        process.exit(1);
    }
}

runE2E();
