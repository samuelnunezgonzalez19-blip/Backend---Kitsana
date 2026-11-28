import { Router } from 'express';
import * as catalogoController from './catalogo.controller';
import { requireAuth, requireAdmin } from '../../middlewares/auth.middleware';

const router = Router();

router.get('/repositorio', catalogoController.getRepositorio);
router.get('/tecnicas', catalogoController.getTecnicas);
router.get('/tecnicas/:id', catalogoController.getTecnicaById);
router.get('/situaciones', catalogoController.getSituaciones);
router.get('/numeros-emergencia', catalogoController.getNumerosEmergencia);

// Gestión del catálogo (administrador)
router.post(
  '/situaciones',
  requireAuth,
  requireAdmin,
  catalogoController.postSituacionAdmin
);
router.put(
  '/situaciones/:id',
  requireAuth,
  requireAdmin,
  catalogoController.putSituacionAdmin
);
router.delete(
  '/situaciones/:id',
  requireAuth,
  requireAdmin,
  catalogoController.deleteSituacionAdmin
);

export default router;
