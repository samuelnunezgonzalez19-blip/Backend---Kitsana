import { NextFunction, Request, Response } from 'express';
import { AppError, mapDatabaseError } from '../shared/errors';
import { env } from '../config/env';

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(new AppError(404, `Ruta no encontrada: ${req.method} ${req.originalUrl}`, 'NO_ENCONTRADO'));
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      ok: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.details !== undefined ? { details: err.details } : {}),
      },
    });
    return;
  }

  const mappedDbError = mapDatabaseError(err);
  if (mappedDbError) {
    res.status(mappedDbError.statusCode).json({
      ok: false,
      error: {
        code: mappedDbError.code,
        message: mappedDbError.message,
        ...(mappedDbError.details !== undefined ? { details: mappedDbError.details } : {}),
      },
    });
    return;
  }

  console.error('[ERROR NO CONTROLADO]', err);
  res.status(500).json({
    ok: false,
    error: {
      code: 'ERROR_INTERNO',
      message: 'Error interno del servidor',
      ...(env.nodeEnv === 'development' && err instanceof Error
        ? { details: err.message }
        : {}),
    },
  });
}
