import { Router } from 'express';
import * as reportesController from './reportes.controller';
import {
  optionalAuth,
  requireAuth,
  requireAdmin,
} from '../../middlewares/auth.middleware';

const router = Router();

// Las funciones de emergencia no exigen registro (optionalAuth asocia usuario si hay token)
router.post('/', optionalAuth, reportesController.postReporte);
router.get('/', requireAuth, reportesController.getMisReportes);
router.get(
  '/estadisticas/gravedad',
  requireAuth,
  requireAdmin,
  reportesController.getEstadisticasGravedad
);
router.get('/:id', optionalAuth, reportesController.getReporteById);

export default router;
