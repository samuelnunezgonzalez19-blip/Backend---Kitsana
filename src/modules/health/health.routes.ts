import { Router, Request, Response, NextFunction } from 'express';
import { query } from '../../config/db';

const router = Router();

router.get('/', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const dbRes = await query<{ now: string }>('SELECT now()::text AS now');
    const repoRes = await query<{ version: string; fecha_actualizacion: string }>(
      'SELECT version, fecha_actualizacion FROM repositorio WHERE id = true'
    );

    res.json({
      ok: true,
      service: 'kitsana-backend',
      version: '2.0.0',
      database: 'neon-postgresql',
      timestamp: dbRes.rows[0]?.now ?? new Date().toISOString(),
      repositorio: repoRes.rows[0] ?? null,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
