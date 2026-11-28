import { Router } from 'express';
import * as usuariosController from './usuarios.controller';
import { requireAdmin, requireAuth } from '../../middlewares/auth.middleware';

const router = Router();

router.get('/perfil', requireAuth, usuariosController.getPerfil);
router.put('/perfil', requireAuth, usuariosController.updatePerfil);
router.patch('/perfil', requireAuth, usuariosController.updatePerfil);

router.get('/contactos', requireAuth, usuariosController.getContactos);
router.post('/contactos', requireAuth, usuariosController.postContacto);
router.put('/contactos/:id', requireAuth, usuariosController.putContacto);
router.delete('/contactos/:id', requireAuth, usuariosController.deleteContacto);

router.get('/usuarios', requireAuth, requireAdmin, usuariosController.getUsuariosAdmin);
router.patch(
  '/usuarios/:id/estado',
  requireAuth,
  requireAdmin,
  usuariosController.patchEstadoUsuario
);

export default router;
