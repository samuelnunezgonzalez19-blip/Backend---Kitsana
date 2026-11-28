import { NextFunction, Request, Response } from 'express';
import * as reportesService from './reportes.service';

export async function postReporte(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await reportesService.crearReporteYDiagnostico({
      usuarioId: req.user?.id ?? null,
      descripcion: req.body.descripcion,
      tipo: req.body.tipo ?? null,
      edad: req.body.edad ?? null,
    });
    res.status(201).json({ ok: true, ...result });
  } catch (error) {
    next(error);
  }
}

export async function getMisReportes(req: Request, res: Response, next: NextFunction) {
  try {
    const reportes = await reportesService.listarReportesUsuario(req.user!.id);
    res.json({ ok: true, total: reportes.length, reportes });
  } catch (error) {
    next(error);
  }
}

export async function getReporteById(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await reportesService.obtenerReportePorId(String(req.params.id));
    res.json({ ok: true, ...data });
  } catch (error) {
    next(error);
  }
}

export async function getEstadisticasGravedad(
  _req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const estadisticas = await reportesService.obtenerEstadisticasPorGravedad();
    res.json({ ok: true, estadisticas });
  } catch (error) {
    next(error);
  }
}
