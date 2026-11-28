import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middlewares/error.middleware';

import healthRoutes from './modules/health/health.routes';
import authRoutes from './modules/auth/auth.routes';
import usuariosRoutes from './modules/usuarios/usuarios.routes';
import catalogoRoutes from './modules/catalogo/catalogo.routes';
import reportesRoutes from './modules/reportes/reportes.routes';
import aprendizajeRoutes from './modules/aprendizaje/aprendizaje.routes';
import * as reportesController from './modules/reportes/reportes.controller';
import { optionalAuth } from './middlewares/auth.middleware';

export function createApp() {
  const app = express();
  // Render (y cualquier hosting) pone un proxy delante: así req.ip y el protocolo son los reales.
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin: env.corsOrigin === '*' ? true : env.corsOrigin.split(',').map((o) => o.trim()),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));

  // API v1
  const apiV1 = express.Router();

  apiV1.use('/health', healthRoutes);
  apiV1.use('/auth', authRoutes);

  // Perfil y contactos de emergencia (/api/v1/perfil, /api/v1/contactos y /api/v1/usuarios/*)
  apiV1.use('/', usuariosRoutes);
  apiV1.use('/usuarios', usuariosRoutes);

  // Catálogo: /repositorio, /tecnicas, /situaciones, /numeros-emergencia
  apiV1.use('/', catalogoRoutes);

  // Reportes y diagnóstico orientativo
  apiV1.use('/reportes', reportesRoutes);
  apiV1.post('/diagnostico', optionalAuth, reportesController.postReporte);

  // Aprendizaje: /aprendizaje/* y alias directos (/ruta, /progreso, /lecciones/:id/completar, /ranking)
  apiV1.use('/aprendizaje', aprendizajeRoutes);
  apiV1.use('/', aprendizajeRoutes);

  app.use('/api/v1', apiV1);

  // Redirección informativa en la raíz
  app.get('/', (_req, res) => {
    res.json({
      ok: true,
      service: 'kitsana-backend v2',
      apiBase: '/api/v1',
      health: '/api/v1/health',
    });
  });

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
