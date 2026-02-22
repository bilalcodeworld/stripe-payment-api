/**
 * Main Express API Server
 * Author: Bilal Khan
 */
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { apiRouter, webhookRouter } from './routes';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet());
app.use(cors());
app.use(morgan('combined'));

// Standard Healthcheck
app.get('/health', (req, res) => {
    res.json({ status: 'Stripe Payment Integration API running', port: PORT });
});

// Mount the extremely sensitive RAW Webhook Router at the absolute root prefix
// Must be mounted BEFORE any global app.use(express.json()) middlewares.
app.use('/', webhookRouter);

// Mount the standard JSON API Router
// This route internally applies express.json() to itself
app.use('/', apiRouter);


app.listen(PORT, () => {
    console.log(`🚀 Stripe Backend Server running on port ${PORT}`);
});
