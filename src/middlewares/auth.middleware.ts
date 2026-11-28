import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from '../shared/errors';

export interface AuthPayload {
  id: string;
  correo: string;
  tipo: 'usuario' | 'administrador';
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthPayload;
    }
  }
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header) return null;
  const [scheme, token] = header.split(' ');
  if (scheme?.toLowerCase() !== 'bearer' || !token) return null;
  return token.trim();
}

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    return next(new AppError(401, 'Token de autenticación requerido', 'NO_AUTORIZADO'));
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret) as AuthPayload;
    req.user = decoded;
    next();
  } catch {
    next(new AppError(401, 'Token inválido o expirado', 'TOKEN_INVALIDO'));
  }
}

/**
 * Permite acceso anónimo (p. ej. POST /reportes de emergencia),
 * pero si viene un Bearer válido adjunta req.user para asociar el reporte.
 */
export function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    return next();
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret) as AuthPayload;
    req.user = decoded;
  } catch {
    // Si el token expiró en un flujo público de emergencia, no bloqueamos la atención
  }
  next();
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) {
    return next(new AppError(401, 'Autenticación requerida', 'NO_AUTORIZADO'));
  }
  if (req.user.tipo !== 'administrador') {
    return next(
      new AppError(403, 'Se requieren permisos de administrador', 'PROHIBIDO')
    );
  }
  next();
}
