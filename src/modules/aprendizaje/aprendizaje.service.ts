import { query, withTransaction } from '../../config/db';
import { AppError } from '../../shared/errors';
import {
  getBogotaDateString,
  getBogotaYesterdayString,
} from '../../shared/date';

interface UnidadRow {
  id: string;
  titulo: string;
  tecnica_id: string | null;
  orden: number;
}

interface LeccionRow {
  id: string;
  unidad_id: string;
  titulo: string;
  duracion_min: number;
  xp: number;
  orden: number;
}

interface ProgresoRow {
  usuario_id: string;
  racha: number;
  vidas: number;
  ultima_actividad: string | null;
  actualizado_en: string;
}

interface XpViewRow {
  usuario_id: string;
  xp: number;
  xp_hoy: number;
  xp_semana: number;
  lecciones_completadas: number;
}

export async function obtenerRutaAprendizaje(usuarioId?: string) {
  const [unidadesRes, leccionesRes, completadasRes] = await Promise.all([
    query<UnidadRow>(
      'SELECT id, titulo, tecnica_id, orden FROM unidad ORDER BY orden ASC'
    ),
    query<LeccionRow>(
      'SELECT id, unidad_id, titulo, duracion_min, xp, orden FROM leccion ORDER BY orden ASC'
    ),
    usuarioId
      ? query<{ leccion_id: string; completada_en: string }>(
          'SELECT leccion_id, completada_en FROM leccion_completada WHERE usuario_id = $1',
          [usuarioId]
        )
      : Promise.resolve({ rows: [] as { leccion_id: string; completada_en: string }[] }),
  ]);

  const completadasMap = new Map<string, string>();
  for (const c of completadasRes.rows) {
    completadasMap.set(c.leccion_id, c.completada_en);
  }

  const leccionesByUnidad = new Map<string, LeccionRow[]>();
  for (const l of leccionesRes.rows) {
    const list = leccionesByUnidad.get(l.unidad_id) ?? [];
    list.push(l);
    leccionesByUnidad.set(l.unidad_id, list);
  }

  return unidadesRes.rows.map((u) => {
    const lecciones = (leccionesByUnidad.get(u.id) ?? []).map((l) => {
      const completadaEn = completadasMap.get(l.id) ?? null;
      return {
        id: l.id,
        unidadId: l.unidad_id,
        titulo: l.titulo,
        duracionMin: l.duracion_min,
        xp: l.xp,
        orden: l.orden,
        completada: completadaEn !== null,
        completadaEn,
      };
    });

    const totalLecciones = lecciones.length;
    const completadasCount = lecciones.filter((l) => l.completada).length;

    return {
      id: u.id,
      titulo: u.titulo,
      tecnicaId: u.tecnica_id,
      orden: u.orden,
      totalLecciones,
      leccionesCompletadas: completadasCount,
      completada: totalLecciones > 0 && completadasCount === totalLecciones,
      lecciones,
    };
  });
}

export async function obtenerProgresoUsuario(usuarioId: string) {
  const res = await query<ProgresoRow & XpViewRow>(
    `SELECT p.usuario_id, p.racha, p.vidas, p.ultima_actividad::text AS ultima_actividad,
            p.actualizado_en,
            COALESCE(v.xp, 0) AS xp,
            COALESCE(v.xp_hoy, 0) AS xp_hoy,
            COALESCE(v.xp_semana, 0) AS xp_semana,
            COALESCE(v.lecciones_completadas, 0) AS lecciones_completadas
     FROM progreso_usuario p
     LEFT JOIN v_xp_usuario v ON v.usuario_id = p.usuario_id
     WHERE p.usuario_id = $1`,
    [usuarioId]
  );

  const row = res.rows[0];
  if (!row) {
    throw new AppError(
      404,
      'Progreso de usuario no encontrado',
      'PROGRESO_NO_ENCONTRADO'
    );
  }

  const hoyBogota = getBogotaDateString();
  const ayerBogota = getBogotaYesterdayString();
  const rachaActiva =
    row.ultima_actividad === hoyBogota || row.ultima_actividad === ayerBogota;

  const completadasRes = await query<{
    leccion_id: string;
    xp_ganado: number;
    completada_en: string;
  }>(
    `SELECT leccion_id, xp_ganado, completada_en
     FROM leccion_completada
     WHERE usuario_id = $1
     ORDER BY completada_en ASC`,
    [usuarioId]
  );

  return {
    usuarioId: row.usuario_id,
    xp: Number(row.xp),
    xpHoy: Number(row.xp_hoy),
    xpSemana: Number(row.xp_semana),
    leccionesCompletadas: Number(row.lecciones_completadas),
    racha: rachaActiva ? row.racha : 0,
    vidas: row.vidas,
    vidasMax: 5,
    ultimaActividad: row.ultima_actividad,
    actualizadoEn: row.actualizado_en,
    historialLecciones: completadasRes.rows.map((c) => ({
      leccionId: c.leccion_id,
      xpGanado: c.xp_ganado,
      completadaEn: c.completada_en,
    })),
  };
}

export async function completarLeccion(usuarioId: string, leccionId: string) {
  await withTransaction(async (client) => {
    const leccionRes = await client.query<{ id: string; xp: number }>(
      'SELECT id, xp FROM leccion WHERE id = $1',
      [leccionId]
    );
    const leccion = leccionRes.rows[0];
    if (!leccion) {
      throw new AppError(404, `Lección no encontrada: ${leccionId}`, 'LECCION_NO_ENCONTRADA');
    }

    // La PK compuesta (usuario_id, leccion_id) evita duplicados;
    // si ya existe, mapDatabaseError devuelve 409 LECCION_YA_COMPLETADA.
    await client.query(
      `INSERT INTO leccion_completada (usuario_id, leccion_id, xp_ganado)
       VALUES ($1, $2, $3)`,
      [usuarioId, leccion.id, leccion.xp]
    );

    const progRes = await client.query<{
      racha: number;
      ultima_actividad: string | null;
    }>(
      `SELECT racha, ultima_actividad::text AS ultima_actividad
       FROM progreso_usuario
       WHERE usuario_id = $1
       FOR UPDATE`,
      [usuarioId]
    );

    const prog = progRes.rows[0];
    const hoyBogota = getBogotaDateString();
    const ayerBogota = getBogotaYesterdayString();

    let nuevaRacha = 1;
    if (prog?.ultima_actividad === hoyBogota) {
      nuevaRacha = Math.max(1, prog.racha);
    } else if (prog?.ultima_actividad === ayerBogota) {
      nuevaRacha = prog.racha + 1;
    }

    await client.query(
      `UPDATE progreso_usuario
       SET racha = $2,
           ultima_actividad = $3::date,
           actualizado_en = now()
       WHERE usuario_id = $1`,
      [usuarioId, nuevaRacha, hoyBogota]
    );
  });

  return obtenerProgresoUsuario(usuarioId);
}

export async function perderVida(usuarioId: string) {
  const res = await query<{ vidas: number }>(
    `UPDATE progreso_usuario
     SET vidas = GREATEST(0, vidas - 1),
         actualizado_en = now()
     WHERE usuario_id = $1
     RETURNING vidas`,
    [usuarioId]
  );

  if (!res.rows[0]) {
    throw new AppError(404, 'Progreso de usuario no encontrado', 'PROGRESO_NO_ENCONTRADO');
  }

  return obtenerProgresoUsuario(usuarioId);
}

export async function recargarVidas(usuarioId: string, cantidad = 5) {
  const inc = Math.max(1, Math.min(5, Math.floor(cantidad)));
  const res = await query<{ vidas: number }>(
    `UPDATE progreso_usuario
     SET vidas = LEAST(5, vidas + $2),
         actualizado_en = now()
     WHERE usuario_id = $1
     RETURNING vidas`,
    [usuarioId, inc]
  );

  if (!res.rows[0]) {
    throw new AppError(404, 'Progreso de usuario no encontrado', 'PROGRESO_NO_ENCONTRADO');
  }

  return obtenerProgresoUsuario(usuarioId);
}

export async function obtenerRankingSemanal(usuarioActualId?: string) {
  const [rivalesRes, usuariosRes] = await Promise.all([
    query<{ nombre: string; xp_semana: number }>(
      'SELECT nombre, xp_semana FROM ranking_rival_demo'
    ),
    query<{ id: string; nombre: string; xp_semana: number }>(
      `SELECT u.id, u.nombre, COALESCE(v.xp_semana, 0)::int AS xp_semana
       FROM usuario u
       LEFT JOIN v_xp_usuario v ON v.usuario_id = u.id
       WHERE u.activo = true`
    ),
  ]);

  interface RankingItem {
    id: string;
    nombre: string;
    xpSemana: number;
    esUsuarioActual: boolean;
    esDemo: boolean;
  }

  const combinado: RankingItem[] = [
    ...rivalesRes.rows.map((r, idx) => ({
      id: `demo-${idx + 1}`,
      nombre: r.nombre,
      xpSemana: Number(r.xp_semana),
      esUsuarioActual: false,
      esDemo: true,
    })),
    ...usuariosRes.rows.map((u) => ({
      id: u.id,
      nombre: u.nombre,
      xpSemana: Number(u.xp_semana),
      esUsuarioActual: usuarioActualId === u.id,
      esDemo: false,
    })),
  ];

  combinado.sort((a, b) => {
    if (b.xpSemana !== a.xpSemana) return b.xpSemana - a.xpSemana;
    if (a.esUsuarioActual && !b.esUsuarioActual) return -1;
    if (!a.esUsuarioActual && b.esUsuarioActual) return 1;
    return a.nombre.localeCompare(b.nombre, 'es');
  });

  return combinado.map((item, idx) => ({
    posicion: idx + 1,
    ...item,
  }));
}
