import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import { env } from './config/env';
import { corsOptions } from './config/cors';
import routes from './routes';
import { apiLimiter } from './middleware/rateLimit.middleware';
import { sanitizeRequest } from './middleware/sanitize.middleware';
import { errorHandler, notFound } from './middleware/error.middleware';

export const createApp = () => {
  const app = express();

  // "simple" = Node's querystring parser: no nested objects, so no ?price[$gt]= injection.
  app.set('query parser', 'simple');
  // Behind a proxy (Render, Nginx, …) this makes rate limiting use the real client IP.
  if (env.isProduction) app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // ---------- security & parsing ----------
  app.use(helmet());
  app.use(cors(corsOptions));
  app.use(compression());
  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: false, limit: '100kb' }));
  app.use(cookieParser());
  app.use(sanitizeRequest);
  app.use(morgan(env.isProduction ? 'combined' : 'dev'));

  // ---------- routes ----------
  app.use('/api', apiLimiter, routes);

  // ---------- errors ----------
  app.use(notFound);
  app.use(errorHandler);

  return app;
};
