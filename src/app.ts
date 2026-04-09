import 'reflect-metadata';
import express from 'express';
import helmet from 'helmet';

import rateLimit from 'express-rate-limit';
import path from 'path';
import { randomUUID } from 'crypto';
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';

import { httpLogger } from './common/middleware/httpLogger.middleware';
import { responseTransform } from './common/middleware/responseTransform.middleware';
import { globalErrorHandler } from './common/handlers/globalError.handler';
import { notFoundHandler } from './common/handlers/notFound.handler';

// Routers
import { authRouter } from './modules/auth/auth.router';
import { usersRouter } from './modules/users/users.router';
import { categoryRouter } from './modules/inventory/category/category.router';
import { productRouter } from './modules/inventory/product/product.router';
import { cartRouter } from './modules/cart/cart.router';
import { ordersRouter } from './modules/orders/orders.router';
import { paymentRouter } from './modules/payment/payment.router';
import { invoiceRouter } from './modules/invoice/invoice.router';
import { reviewRouter } from './modules/review/review.router';

const swaggerOptions: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'LiMiDu Badminton Store API',
      version: '1.0.0',
      description: 'REST API for LiMiDu Badminton Store — Express + TypeScript + Sequelize',
    },
    servers: [{ url: `/api/v1`, description: 'Current server' }],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: ['./src/modules/**/*.router.ts'],
};

export function createApp(): express.Application {
  const app = express();

  // ── Security ─────────────────────────────────────────────────────────────
  app.use(helmet());
  app.set('trust proxy', 1);

  // ── Correlation ID ────────────────────────────────────────────────────────
  app.use((_req, _res, next) => {
    if (!_req.headers['x-request-id']) {
      _req.headers['x-request-id'] = randomUUID();
    }
    next();
  });

  // ── Logging ───────────────────────────────────────────────────────────────
  app.use(httpLogger);

  // ── Body parsing ──────────────────────────────────────────────────────────
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // ── Static files ──────────────────────────────────────────────────────────
  app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

  // ── Global rate limit (30 req / 60s) ─────────────────────────────────────
  app.use(
    rateLimit({
      windowMs: 60_000,
      max: 30,
      standardHeaders: true,
      legacyHeaders: false,
      message: { success: false, statusCode: 429, message: 'Quá nhiều yêu cầu, vui lòng thử lại sau' },
    }),
  );

  // ── Response transform ────────────────────────────────────────────────────
  app.use(responseTransform);

  // ── Swagger docs ──────────────────────────────────────────────────────────
  const swaggerSpec = swaggerJsdoc(swaggerOptions);
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

  // ── Health check ──────────────────────────────────────────────────────────
  app.get('/api/v1/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // ── Feature routers ───────────────────────────────────────────────────────
  app.use('/api/v1/auth',        authRouter);
  app.use('/api/v1/users',       usersRouter);
  app.use('/api/v1/categories',  categoryRouter);
  app.use('/api/v1/products',    productRouter);
  app.use('/api/v1/cart',        cartRouter);
  app.use('/api/v1/orders',      ordersRouter);
  app.use('/api/v1/payments',    paymentRouter);
  app.use('/api/v1/invoices',    invoiceRouter);
  app.use('/api/v1/reviews',     reviewRouter);

  // ── Error handling (last) ─────────────────────────────────────────────────
  app.use(notFoundHandler);
  app.use(globalErrorHandler);

  return app;
}
