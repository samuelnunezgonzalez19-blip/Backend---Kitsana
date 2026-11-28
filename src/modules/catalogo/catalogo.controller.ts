import { NextFunction, Request, Response } from 'express';
import * as catalogoService from './catalogo.service';

export async function getRepositorio(_req: Request, res: Response, next: NextFunction) {
  try {
    const repositorio = await catalogoService.obtenerRepositorio();
    res.json({ ok: true, repositorio });
  } catch (error) {
    next(error);
  }
}

export async function getTecnicas(req: Request, res: Response, next: NextFunction) {
  try {
    const edad = catalogoService.validarGrupoEdad(
      typeof req.query.edad === 'string' ? req.query.edad : undefined
    );
    const categoria =
      typeof req.query.categoria === 'string' ? req.query.categoria : undefined;

    const urgenteParam = typeof req.query.urgente === 'string' ? req.query.urgente.toLowerCase() : '';
    const urgente = urgenteParam === 'true' ? true : urgenteParam === 'false' ? false : undefined;
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;

    const tecnicas = await catalogoService.listarTecnicas({ categoria, edad, urgente, q });
    res.json({ ok: true, total: tecnicas.length, tecnicas });
  } catch (error) {
    next(error);
  }
}

export async function getTecnicaById(req: Request, res: Response, next: NextFunction) {
  try {
    const edad = catalogoService.validarGrupoEdad(
      typeof req.query.edad === 'string' ? req.query.edad : undefined
    );
    const tecnica = await catalogoService.obtenerTecnicaPorId(
      String(req.params.id),
      edad
    );
    res.json({ ok: true, tecnica });
  } catch (error) {
    next(error);
  }
}

export async function getSituaciones(req: Request, res: Response, next: NextFunction) {
  try {
    const tipo = typeof req.query.tipo === 'string' ? req.query.tipo : undefined;
    const gravedad =
      typeof req.query.gravedad === 'string' ? req.query.gravedad : undefined;

    const situaciones = await catalogoService.listarSituaciones({ tipo, gravedad });
    res.json({ ok: true, total: situaciones.length, situaciones });
  } catch (error) {
    next(error);
  }
}

export async function postSituacionAdmin(req: Request, res: Response, next: NextFunction) {
  try {
    const situacion = await catalogoService.crearSituacionAdmin({
      id: req.body.id,
      tipo: req.body.tipo,
      descripcion: req.body.descripcion,
      nivelUrgencia: req.body.nivelUrgencia ?? req.body.nivel_urgencia,
      tecnicaId: req.body.tecnicaId ?? req.body.tecnica_id ?? null,
      sintomas: req.body.sintomas,
    });
    res.status(201).json({ ok: true, situacion });
  } catch (error) {
    next(error);
  }
}

export async function putSituacionAdmin(req: Request, res: Response, next: NextFunction) {
  try {
    const situacion = await catalogoService.actualizarSituacionAdmin(String(req.params.id), {
      tipo: req.body.tipo,
      descripcion: req.body.descripcion,
      nivelUrgencia: req.body.nivelUrgencia ?? req.body.nivel_urgencia,
      tecnicaId:
        req.body.tecnicaId !== undefined
          ? req.body.tecnicaId
          : req.body.tecnica_id !== undefined
            ? req.body.tecnica_id
            : undefined,
      sintomas: req.body.sintomas,
    });
    res.json({ ok: true, situacion });
  } catch (error) {
    next(error);
  }
}

export async function deleteSituacionAdmin(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    await catalogoService.eliminarSituacionAdmin(String(req.params.id));
    res.json({ ok: true, message: 'Situación eliminada correctamente' });
  } catch (error) {
    next(error);
  }
}

export async function getNumerosEmergencia(
  _req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const numerosEmergencia = await catalogoService.listarNumerosEmergencia();
    res.json({ ok: true, total: numerosEmergencia.length, numerosEmergencia });
  } catch (error) {
    next(error);
  }
}
