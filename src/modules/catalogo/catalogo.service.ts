import { query, withTransaction } from '../../config/db';
import { AppError } from '../../shared/errors';
import { normalizeText, parsePgArray } from '../../shared/text';

export type GrupoEdad = 'adulto' | 'nino' | 'bebe';
export type NivelGravedad = 'leve' | 'media' | 'alta';
export type CategoriaTecnica =
  | 'cardiovascular'
  | 'respiratorio'
  | 'trauma'
  | 'ambiental'
  | 'otro';

const EDADES_VALIDAS = new Set<GrupoEdad>(['adulto', 'nino', 'bebe']);

export function validarGrupoEdad(edad?: string): GrupoEdad | undefined {
  if (!edad) return undefined;
  const clean = edad.trim().toLowerCase() as GrupoEdad;
  if (!EDADES_VALIDAS.has(clean)) {
    throw new AppError(
      400,
      'Grupo de edad inválido. Valores permitidos: adulto, nino, bebe',
      'GRUPO_EDAD_INVALIDO'
    );
  }
  return clean;
}

interface TecnicaRow {
  id: string;
  seq: string;
  nombre: string;
  categoria: CategoriaTecnica;
  urgente: boolean;
  advertencia: string;
  ilustracion: string;
  aplica_a: unknown;
  crono_duracion_segundos: number | null;
  crono_ritmo_min: number | null;
  crono_ritmo_max: number | null;
  actualizada_en: string;
}

interface PasoTecnicaRow {
  id: string;
  tecnica_id: string;
  orden: number;
  titulo: string;
  instruccion: string;
  ilustracion_url: string | null;
  solo_edad: unknown;
}

interface RecursoMultimediaRow {
  id: string;
  tecnica_id: string;
  tipo: 'imagen' | 'video' | 'audio';
  url: string;
  orden: number;
}

function formatTecnica(
  row: TecnicaRow,
  pasos: PasoTecnicaRow[],
  recursos: RecursoMultimediaRow[]
) {
  const hasCrono =
    row.crono_duracion_segundos !== null &&
    row.crono_ritmo_min !== null &&
    row.crono_ritmo_max !== null;

  return {
    id: row.id,
    nombre: row.nombre,
    categoria: row.categoria,
    urgente: row.urgente,
    advertencia: row.advertencia,
    ilustracion: row.ilustracion,
    aplicaA: parsePgArray(row.aplica_a),
    cronometro: hasCrono
      ? {
          duracionSegundos: row.crono_duracion_segundos,
          ritmoMin: row.crono_ritmo_min,
          ritmoMax: row.crono_ritmo_max,
        }
      : null,
    pasos: pasos.map((p) => ({
      id: Number(p.id),
      orden: p.orden,
      titulo: p.titulo,
      instruccion: p.instruccion,
      ilustracionUrl: p.ilustracion_url,
      soloEdad: p.solo_edad ? parsePgArray(p.solo_edad) : null,
    })),
    recursosMultimedia: recursos.map((r) => ({
      id: Number(r.id),
      tipo: r.tipo,
      url: r.url,
      orden: r.orden,
    })),
    actualizadaEn: row.actualizada_en,
  };
}

export async function obtenerRepositorio() {
  const res = await query<{ version: string; fecha_actualizacion: string }>(
    'SELECT version, fecha_actualizacion FROM repositorio WHERE id = true'
  );
  const counts = await query<{
    tecnicas: string;
    situaciones: string;
    numeros: string;
  }>(`
    SELECT
      (SELECT count(*)::text FROM tecnica) AS tecnicas,
      (SELECT count(*)::text FROM situacion) AS situaciones,
      (SELECT count(*)::text FROM numero_emergencia) AS numeros
  `);

  return {
    version: res.rows[0]?.version ?? '1.0.0',
    fechaActualizacion: res.rows[0]?.fecha_actualizacion ?? new Date().toISOString(),
    totales: {
      tecnicas: Number(counts.rows[0]?.tecnicas ?? 0),
      situaciones: Number(counts.rows[0]?.situaciones ?? 0),
      numerosEmergencia: Number(counts.rows[0]?.numeros ?? 0),
    },
  };
}

export async function listarTecnicas(filtros: {
  categoria?: string;
  edad?: GrupoEdad;
  urgente?: boolean;
  q?: string;
}) {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filtros.categoria) {
    params.push(filtros.categoria.trim().toLowerCase());
    conditions.push(`categoria = $${params.length}::categoria_tecnica`);
  }

  if (filtros.edad) {
    params.push(filtros.edad);
    conditions.push(`$${params.length}::grupo_edad = ANY(aplica_a)`);
  }

  if (filtros.urgente !== undefined) {
    params.push(filtros.urgente);
    conditions.push(`urgente = $${params.length}::boolean`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const tecnicasRes = await query<TecnicaRow>(
    `SELECT id, seq, nombre, categoria, urgente, advertencia, ilustracion, aplica_a,
            crono_duracion_segundos, crono_ritmo_min, crono_ritmo_max, actualizada_en
     FROM tecnica
     ${whereClause}
     ORDER BY seq ASC`,
    params
  );

  if (tecnicasRes.rows.length === 0) return [];

  const ids = tecnicasRes.rows.map((t) => t.id);

  const pasosQuery = filtros.edad
    ? query<PasoTecnicaRow>(
        `SELECT id, tecnica_id, orden, titulo, instruccion, ilustracion_url, solo_edad
         FROM paso_tecnica
         WHERE tecnica_id = ANY($1::text[])
           AND (solo_edad IS NULL OR $2::grupo_edad = ANY(solo_edad))
         ORDER BY orden ASC, id ASC`,
        [ids, filtros.edad]
      )
    : query<PasoTecnicaRow>(
        `SELECT id, tecnica_id, orden, titulo, instruccion, ilustracion_url, solo_edad
         FROM paso_tecnica
         WHERE tecnica_id = ANY($1::text[])
         ORDER BY orden ASC, id ASC`,
        [ids]
      );

  const recursosQuery = query<RecursoMultimediaRow>(
    `SELECT id, tecnica_id, tipo, url, orden
     FROM recurso_multimedia
     WHERE tecnica_id = ANY($1::text[])
     ORDER BY orden ASC, id ASC`,
    [ids]
  );

  const [pasosRes, recursosRes] = await Promise.all([pasosQuery, recursosQuery]);

  const pasosByTecnica = new Map<string, PasoTecnicaRow[]>();
  for (const p of pasosRes.rows) {
    const arr = pasosByTecnica.get(p.tecnica_id) ?? [];
    arr.push(p);
    pasosByTecnica.set(p.tecnica_id, arr);
  }

  const recursosByTecnica = new Map<string, RecursoMultimediaRow[]>();
  for (const r of recursosRes.rows) {
    const arr = recursosByTecnica.get(r.tecnica_id) ?? [];
    arr.push(r);
    recursosByTecnica.set(r.tecnica_id, arr);
  }

  const resultado = tecnicasRes.rows.map((t) =>
    formatTecnica(
      t,
      pasosByTecnica.get(t.id) ?? [],
      recursosByTecnica.get(t.id) ?? []
    )
  );

  // Búsqueda por texto (sin tildes ni mayúsculas) en nombre, advertencia y pasos.
  const termino = normalizeText(filtros.q ?? '');
  if (!termino) return resultado;
  return resultado.filter((t) =>
    normalizeText(
      [t.nombre, t.advertencia, ...t.pasos.map((p) => `${p.titulo} ${p.instruccion}`)].join(' ')
    ).includes(termino)
  );
}

export async function obtenerTecnicaPorId(id: string, edad?: GrupoEdad) {
  const tecnicaRes = await query<TecnicaRow>(
    `SELECT id, seq, nombre, categoria, urgente, advertencia, ilustracion, aplica_a,
            crono_duracion_segundos, crono_ritmo_min, crono_ritmo_max, actualizada_en
     FROM tecnica
     WHERE id = $1`,
    [id]
  );

  const tecnica = tecnicaRes.rows[0];
  if (!tecnica) {
    throw new AppError(404, `Técnica no encontrada: ${id}`, 'TECNICA_NO_ENCONTRADA');
  }

  const pasosQuery = edad
    ? query<PasoTecnicaRow>(
        `SELECT id, tecnica_id, orden, titulo, instruccion, ilustracion_url, solo_edad
         FROM paso_tecnica
         WHERE tecnica_id = $1
           AND (solo_edad IS NULL OR $2::grupo_edad = ANY(solo_edad))
         ORDER BY orden ASC, id ASC`,
        [id, edad]
      )
    : query<PasoTecnicaRow>(
        `SELECT id, tecnica_id, orden, titulo, instruccion, ilustracion_url, solo_edad
         FROM paso_tecnica
         WHERE tecnica_id = $1
         ORDER BY orden ASC, id ASC`,
        [id]
      );

  const recursosQuery = query<RecursoMultimediaRow>(
    `SELECT id, tecnica_id, tipo, url, orden
     FROM recurso_multimedia
     WHERE tecnica_id = $1
     ORDER BY orden ASC, id ASC`,
    [id]
  );

  const [pasosRes, recursosRes] = await Promise.all([pasosQuery, recursosQuery]);
  return formatTecnica(tecnica, pasosRes.rows, recursosRes.rows);
}

export interface SituacionCatalogo {
  id: string;
  tipo: string;
  descripcion: string;
  nivelUrgencia: NivelGravedad;
  tecnicaId: string | null;
  sintomas: string[];
  actualizadaEn: string;
}

interface SituacionJoinRow {
  id: string;
  seq: string;
  tipo: string;
  descripcion: string;
  nivel_urgencia: NivelGravedad;
  tecnica_id: string | null;
  actualizada_en: string;
  sintomas: string[];
}

export async function listarSituaciones(filtros?: {
  tipo?: string;
  gravedad?: string;
}): Promise<SituacionCatalogo[]> {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filtros?.tipo) {
    params.push(`%${filtros.tipo.trim()}%`);
    conditions.push(`s.tipo ILIKE $${params.length}`);
  }
  if (filtros?.gravedad) {
    params.push(filtros.gravedad.trim().toLowerCase());
    conditions.push(`s.nivel_urgencia = $${params.length}::nivel_gravedad`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const res = await query<SituacionJoinRow>(
    `SELECT s.id, s.seq, s.tipo, s.descripcion, s.nivel_urgencia, s.tecnica_id, s.actualizada_en,
            COALESCE(
              array_agg(ss.sintoma ORDER BY ss.posicion) FILTER (WHERE ss.sintoma IS NOT NULL),
              '{}'
            ) AS sintomas
     FROM situacion s
     LEFT JOIN situacion_sintoma ss ON ss.situacion_id = s.id
     ${whereClause}
     GROUP BY s.id
     ORDER BY s.seq ASC`,
    params
  );

  return res.rows.map((row) => ({
    id: row.id,
    tipo: row.tipo,
    descripcion: row.descripcion,
    nivelUrgencia: row.nivel_urgencia,
    tecnicaId: row.tecnica_id,
    sintomas: parsePgArray(row.sintomas),
    actualizadaEn: row.actualizada_en,
  }));
}

export async function crearSituacionAdmin(input: {
  id?: string;
  tipo: string;
  descripcion: string;
  nivelUrgencia: NivelGravedad;
  tecnicaId?: string | null;
  sintomas: string[];
}) {
  const tipo = (input.tipo ?? '').trim();
  const descripcion = (input.descripcion ?? '').trim();
  const sintomas = (input.sintomas ?? []).map((s) => s.trim()).filter(Boolean);

  if (tipo.length < 2 || tipo.length > 80) {
    throw new AppError(400, 'El tipo debe tener entre 2 y 80 caracteres', 'TIPO_INVALIDO');
  }
  if (descripcion.length < 3 || descripcion.length > 300) {
    throw new AppError(
      400,
      'La descripción debe tener entre 3 y 300 caracteres',
      'DESCRIPCION_INVALIDA'
    );
  }
  if (!['leve', 'media', 'alta'].includes(input.nivelUrgencia)) {
    throw new AppError(
      400,
      'nivelUrgencia debe ser leve, media o alta',
      'GRAVEDAD_INVALIDA'
    );
  }
  if (sintomas.length === 0) {
    throw new AppError(
      400,
      'Debe incluir al menos un síntoma asociado',
      'SINTOMAS_REQUERIDOS'
    );
  }

  const situacionId = await withTransaction(async (client) => {
    const insertRes = input.id
      ? await client.query<{ id: string }>(
          `INSERT INTO situacion (id, tipo, descripcion, nivel_urgencia, tecnica_id)
           VALUES ($1, $2, $3, $4::nivel_gravedad, $5)
           RETURNING id`,
          [input.id.trim(), tipo, descripcion, input.nivelUrgencia, input.tecnicaId ?? null]
        )
      : await client.query<{ id: string }>(
          `INSERT INTO situacion (tipo, descripcion, nivel_urgencia, tecnica_id)
           VALUES ($1, $2, $3::nivel_gravedad, $4)
           RETURNING id`,
          [tipo, descripcion, input.nivelUrgencia, input.tecnicaId ?? null]
        );

    const newId = insertRes.rows[0].id;

    for (let i = 0; i < sintomas.length; i++) {
      await client.query(
        `INSERT INTO situacion_sintoma (situacion_id, posicion, sintoma)
         VALUES ($1, $2, $3)`,
        [newId, i + 1, sintomas[i]]
      );
    }

    return newId;
  });

  const todas = await listarSituaciones();
  return todas.find((s) => s.id === situacionId)!;
}

export async function actualizarSituacionAdmin(
  id: string,
  input: {
    tipo?: string;
    descripcion?: string;
    nivelUrgencia?: NivelGravedad;
    tecnicaId?: string | null;
    sintomas?: string[];
  }
) {
  const actual = await query<{ id: string }>('SELECT id FROM situacion WHERE id = $1', [id]);
  if (!actual.rows[0]) {
    throw new AppError(404, `Situación no encontrada: ${id}`, 'SITUACION_NO_ENCONTRADA');
  }

  const tipo = input.tipo === undefined ? undefined : String(input.tipo).trim();
  const descripcion = input.descripcion === undefined ? undefined : String(input.descripcion).trim();
  if (tipo !== undefined && (tipo.length < 2 || tipo.length > 80)) {
    throw new AppError(400, 'El tipo debe tener entre 2 y 80 caracteres', 'TIPO_INVALIDO');
  }
  if (descripcion !== undefined && (descripcion.length < 3 || descripcion.length > 300)) {
    throw new AppError(400, 'La descripción debe tener entre 3 y 300 caracteres', 'DESCRIPCION_INVALIDA');
  }
  if (input.nivelUrgencia !== undefined && !['leve', 'media', 'alta'].includes(input.nivelUrgencia)) {
    throw new AppError(400, 'nivelUrgencia debe ser leve, media o alta', 'GRAVEDAD_INVALIDA');
  }
  let sintomas: string[] | undefined;
  if (input.sintomas !== undefined) {
    if (!Array.isArray(input.sintomas)) {
      throw new AppError(400, 'sintomas debe ser una lista de textos', 'SINTOMAS_INVALIDOS');
    }
    sintomas = input.sintomas.map((x) => String(x).trim()).filter(Boolean);
    if (sintomas.length === 0) {
      throw new AppError(400, 'Debe incluir al menos un síntoma asociado', 'SINTOMAS_REQUERIDOS');
    }
  }

  await withTransaction(async (client) => {
    await client.query(
      `UPDATE situacion SET
         tipo = COALESCE($2, tipo),
         descripcion = COALESCE($3, descripcion),
         nivel_urgencia = COALESCE($4::nivel_gravedad, nivel_urgencia),
         tecnica_id = CASE WHEN $5::boolean THEN $6 ELSE tecnica_id END
       WHERE id = $1`,
      [
        id,
        tipo ?? null,
        descripcion ?? null,
        input.nivelUrgencia ?? null,
        input.tecnicaId !== undefined,
        input.tecnicaId ?? null,
      ]
    );
    if (sintomas) {
      await client.query('DELETE FROM situacion_sintoma WHERE situacion_id = $1', [id]);
      for (let i = 0; i < sintomas.length; i++) {
        await client.query(
          'INSERT INTO situacion_sintoma (situacion_id, posicion, sintoma) VALUES ($1, $2, $3)',
          [id, i + 1, sintomas[i]]
        );
      }
    }
  });

  const todas = await listarSituaciones();
  return todas.find((x) => x.id === id)!;
}

export async function eliminarSituacionAdmin(id: string) {
  const res = await query<{ id: string }>(
    'DELETE FROM situacion WHERE id = $1 RETURNING id',
    [id]
  );
  if (!res.rows[0]) {
    throw new AppError(404, `Situación no encontrada: ${id}`, 'SITUACION_NO_ENCONTRADA');
  }
}

export interface NumeroEmergencia {
  id: string;
  nombre: string;
  numero: string;
  servicio: string;
  cobertura: string;
  orden: number;
}

export async function listarNumerosEmergencia(): Promise<NumeroEmergencia[]> {
  const res = await query<NumeroEmergencia>(
    `SELECT id, nombre, numero, servicio, cobertura, orden
     FROM numero_emergencia
     ORDER BY orden ASC, id ASC`
  );
  return res.rows;
}
