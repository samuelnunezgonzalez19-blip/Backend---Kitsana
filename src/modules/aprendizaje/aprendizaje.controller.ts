import { NextFunction, Request, Response } from 'express';
import * as aprendizajeService from './aprendizaje.service';

export async function getRuta(req: Request, res: Response, next: NextFunction) {
  try {
    const unidades = await aprendizajeService.obtenerRutaAprendizaje(req.user?.id);
    res.json({ ok: true, unidades });
  } catch (error) {
    next(error);
  }
}

export async function getProgreso(req: Request, res: Response, next: NextFunction) {
  try {
    const progreso = await aprendizajeService.obtenerProgresoUsuario(req.user!.id);
    res.json({ ok: true, progreso });
  } catch (error) {
    next(error);
  }
}

export async function postCompletarLeccion(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const progreso = await aprendizajeService.completarLeccion(
      req.user!.id,
      String(req.params.id)
    );
    res.status(201).json({ ok: true, progreso });
  } catch (error) {
    next(error);
  }
}

export async function postPerderVida(req: Request, res: Response, next: NextFunction) {
  try {
    const progreso = await aprendizajeService.perderVida(req.user!.id);
    res.json({ ok: true, progreso });
  } catch (error) {
    next(error);
  }
}

export async function postRecargarVidas(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const cantidad =
      typeof req.body?.cantidad === 'number' ? req.body.cantidad : 5;
    const progreso = await aprendizajeService.recargarVidas(req.user!.id, cantidad);
    res.json({ ok: true, progreso });
  } catch (error) {
    next(error);
  }
}

export async function getRanking(req: Request, res: Response, next: NextFunction) {
  try {
    const ranking = await aprendizajeService.obtenerRankingSemanal(req.user?.id);
    res.json({ ok: true, ranking });
  } catch (error) {
    next(error);
  }
}
