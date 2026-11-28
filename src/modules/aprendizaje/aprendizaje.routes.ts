import { Router } from 'express';
import * as aprendizajeController from './aprendizaje.controller';
import { optionalAuth, requireAuth } from '../../middlewares/auth.middleware';

const router = Router();

router.get('/ruta', optionalAuth, aprendizajeController.getRuta);
router.get('/progreso', requireAuth, aprendizajeController.getProgreso);
router.post(
  '/lecciones/:id/completar',
  requireAuth,
  aprendizajeController.postCompletarLeccion
);
router.post('/vidas/perder', requireAuth, aprendizajeController.postPerderVida);
router.post('/vidas/recargar', requireAuth, aprendizajeController.postRecargarVidas);
router.get('/ranking', optionalAuth, aprendizajeController.getRanking);

export default router;
