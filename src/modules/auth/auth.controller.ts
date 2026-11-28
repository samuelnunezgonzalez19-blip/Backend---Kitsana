import { NextFunction, Request, Response } from 'express';
import * as authService from './auth.service';

export async function register(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await authService.registrarUsuario({
      nombre: req.body.nombre,
      correo: req.body.correo,
      password: req.body.password,
      conocimientoMedico: req.body.conocimientoMedico ?? req.body.conocimiento_medico,
    });
    res.status(201).json({ ok: true, ...data });
  } catch (error) {
    next(error);
  }
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await authService.iniciarSesion({
      correo: req.body.correo,
      password: req.body.password,
    });
    res.json({ ok: true, ...data });
  } catch (error) {
    next(error);
  }
}

export async function me(req: Request, res: Response, next: NextFunction) {
  try {
    const usuario = await authService.obtenerUsuarioActual(req.user!.id);
    res.json({ ok: true, usuario });
  } catch (error) {
    next(error);
  }
}
