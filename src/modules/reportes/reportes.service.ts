import { query, withTransaction } from '../../config/db';
import { AppError } from '../../shared/errors';
import { normalizeText, parsePgArray, tokenize } from '../../shared/text';
import {
  GrupoEdad,
  listarNumerosEmergencia,
  listarSituaciones,
  NivelGravedad,
  obtenerTecnicaPorId,
  SituacionCatalogo,
  validarGrupoEdad,
} from '../catalogo/catalogo.service';

const AVISO_MEDICO =
  'Esta orientación es informativa y no reemplaza la valoración de un profesional de la salud. Si los síntomas empeoran o hay riesgo vital, llama de inmediato al 123.';

const PRIORIDAD_GRAVEDAD: Record<NivelGravedad, number> = {
  leve: 1,
  media: 2,
  alta: 3,
};

interface MatchResult {
  situacion: SituacionCatalogo;
  score: number;
  matchedSymptoms: string[];
}

function evaluarCoincidencias(
  descripcion: string,
  tipo: string | null,
  catalogo: SituacionCatalogo[]
): MatchResult[] {
  const descNorm = normalizeText(descripcion);
  const tipoNorm = tipo ? normalizeText(tipo) : '';
  const descTokens = new Set(tokenize(descripcion));

  const matches: MatchResult[] = [];

  for (const sit of catalogo) {
    let score = 0;
    const matchedSymptoms: string[] = [];

    const sitTipoNorm = normalizeText(sit.tipo);
    if (tipoNorm && (sitTipoNorm.includes(tipoNorm) || tipoNorm.includes(sitTipoNorm))) {
      score += 3;
    }
    if (sitTipoNorm && descNorm.includes(sitTipoNorm)) {
      score += 2;
    }

    for (const sintoma of sit.sintomas) {
      const sintNorm = normalizeText(sintoma);
      if (!sintNorm) continue;

      if (descNorm.includes(sintNorm)) {
        score += 4;
        matchedSymptoms.push(sintoma);
      } else {
        const sintTokens = tokenize(sintoma);
        if (
          sintTokens.length > 0 &&
          sintTokens.every((t) => descTokens.has(t))
        ) {
          score += 2;
          matchedSymptoms.push(sintoma);
        }
      }
    }

    if (score > 0) {
      matches.push({ situacion: sit, score, matchedSymptoms });
    }
  }

  // Ordenar por mayor gravedad primero, luego por mayor puntuación de coincidencia
  matches.sort((a, b) => {
    const gravDiff =
      PRIORIDAD_GRAVEDAD[b.situacion.nivelUrgencia] -
      PRIORIDAD_GRAVEDAD[a.situacion.nivelUrgencia];
    if (gravDiff !== 0) return gravDiff;
    return b.score - a.score;
  });

  return matches;
}

function construirRecomendacion(
  gravedad: NivelGravedad | null,
  principal?: SituacionCatalogo
): { recomendacion: string; sugerencias: string[] } {
  if (!gravedad || !principal) {
    return {
      recomendacion:
        'No se identificó una coincidencia exacta en el catálogo. Mantén la calma, vigila los signos vitales de la persona y comunícate con la línea 123 o 137 para recibir orientación.',
      sugerencias: [
        'Verifica si la persona responde y respira con normalidad.',
        'Evita administrar medicamentos o remedios caseros sin indicación médica.',
        'Ten a la mano la ubicación exacta y antecedentes médicos del afectado.',
      ],
    };
  }

  if (gravedad === 'alta') {
    return {
      recomendacion: `Emergencia de prioridad ALTA (${principal.descripcion}). Llama de inmediato al 123 e inicia la técnica de primeros auxilios indicada mientras llega la ayuda.`,
      sugerencias: [
        'Comunícate de inmediato con la línea 123.',
        'No dejes sola a la persona afectada.',
        'Sigue paso a paso la guía de primeros auxilios asociada si el entorno es seguro.',
      ],
    };
  }

  if (gravedad === 'media') {
    return {
      recomendacion: `Urgencia MEDIA (${principal.descripcion}). Aplica los primeros auxilios iniciales y busca valoración médica oportuna (o llama al 137 / 123 si empeora).`,
      sugerencias: [
        'Aplica las medidas iniciales recomendadas con precaución.',
        'Vigila signos de alarma como dificultad para respirar, mareo intenso o sangrado.',
        'Acude a un centro de salud para evaluación profesional.',
      ],
    };
  }

  return {
    recomendacion: `Atención LEVE (${principal.descripcion}). Puedes manejar la situación aplicando cuidados básicos de primeros auxilios y observando su evolución.`,
    sugerencias: [
      'Lávate las manos antes y después de atender la lesión.',
      'Sigue las instrucciones de cuidado básico.',
      'Consulta a un profesional de la salud si aparece fiebre, enrojecimiento o dolor persistente.',
    ],
  };
}

export interface CrearReporteInput {
  usuarioId?: string | null;
  descripcion: string;
  tipo?: string | null;
  edad?: string | null;
}

export async function crearReporteYDiagnostico(input: CrearReporteInput) {
  const descripcion = (input.descripcion ?? '').trim();
  const tipo = input.tipo ? input.tipo.trim() : null;
  const edad: GrupoEdad | undefined = validarGrupoEdad(input.edad ?? undefined);

  if (descripcion.length < 3 || descripcion.length > 500) {
    throw new AppError(
      400,
      'La descripción del reporte debe tener entre 3 y 500 caracteres',
      'DESCRIPCION_REPORTE_INVALIDA'
    );
  }

  const catalogo = await listarSituaciones();
  const matches = evaluarCoincidencias(descripcion, tipo, catalogo);

  const principal = matches[0]?.situacion;
  const gravedad: NivelGravedad | null = principal ? principal.nivelUrgencia : null;
  // Regla CHECK diagnostico_alerta_coherente: requiere_emergencia = (gravedad IS NOT DISTINCT FROM 'alta')
  const requiereEmergencia = gravedad === 'alta';
  const tecnicaId = principal?.tecnicaId ?? null;

  const coincidencias = matches.map((m) => m.situacion.descripcion);
  const { recomendacion, sugerencias } = construirRecomendacion(gravedad, principal);

  const saved = await withTransaction(async (client) => {
    const repRes = await client.query<{
      id: string;
      usuario_id: string | null;
      descripcion: string;
      tipo: string | null;
      edad: GrupoEdad | null;
      creada_en: string;
    }>(
      `INSERT INTO reporte (usuario_id, descripcion, tipo, edad)
       VALUES ($1, $2, $3, $4::grupo_edad)
       RETURNING id, usuario_id, descripcion, tipo, edad, creada_en`,
      [input.usuarioId ?? null, descripcion, tipo, edad ?? null]
    );

    const reporte = repRes.rows[0];

    const diagRes = await client.query<{
      reporte_id: string;
      gravedad: NivelGravedad | null;
      recomendacion: string;
      requiere_emergencia: boolean;
      tecnica_id: string | null;
      coincidencias: string[];
      sugerencias: string[];
      aviso: string;
    }>(
      `INSERT INTO diagnostico (
         reporte_id, gravedad, recomendacion, requiere_emergencia,
         tecnica_id, coincidencias, sugerencias, aviso
       )
       VALUES ($1, $2::nivel_gravedad, $3, $4, $5, $6::text[], $7::text[], $8)
       RETURNING reporte_id, gravedad, recomendacion, requiere_emergencia,
                 tecnica_id, coincidencias, sugerencias, aviso`,
      [
        reporte.id,
        gravedad,
        recomendacion,
        requiereEmergencia,
        tecnicaId,
        coincidencias,
        sugerencias,
        AVISO_MEDICO,
      ]
    );

    return { reporte, diagnostico: diagRes.rows[0] };
  });

  // Regla SQL: numerosEmergencia no se guarda, se deriva:
  // gravedad leve -> ninguno; media, alta o sin coincidencias (null) -> todos.
  const numerosEmergencia =
    gravedad === 'leve' ? [] : await listarNumerosEmergencia();

  const tecnica = tecnicaId
    ? await obtenerTecnicaPorId(tecnicaId, edad).catch(() => null)
    : null;

  return {
    reporte: {
      id: saved.reporte.id,
      usuarioId: saved.reporte.usuario_id,
      descripcion: saved.reporte.descripcion,
      tipo: saved.reporte.tipo,
      edad: saved.reporte.edad,
      creadaEn: saved.reporte.creada_en,
    },
    diagnostico: {
      reporteId: saved.diagnostico.reporte_id,
      gravedad: saved.diagnostico.gravedad,
      recomendacion: saved.diagnostico.recomendacion,
      requiereEmergencia: saved.diagnostico.requiere_emergencia,
      tecnicaId: saved.diagnostico.tecnica_id,
      tecnica,
      coincidencias: parsePgArray(saved.diagnostico.coincidencias),
      sugerencias: parsePgArray(saved.diagnostico.sugerencias),
      aviso: saved.diagnostico.aviso,
      numerosEmergencia,
    },
  };
}

export async function listarReportesUsuario(usuarioId: string) {
  const res = await query<{
    id: string;
    descripcion: string;
    tipo: string | null;
    edad: GrupoEdad | null;
    creada_en: string;
    gravedad: NivelGravedad | null;
    recomendacion: string;
    requiere_emergencia: boolean;
    tecnica_id: string | null;
    coincidencias: string[];
    sugerencias: string[];
    aviso: string;
  }>(
    `SELECT r.id, r.descripcion, r.tipo, r.edad, r.creada_en,
            d.gravedad, d.recomendacion, d.requiere_emergencia,
            d.tecnica_id, d.coincidencias, d.sugerencias, d.aviso
     FROM reporte r
     JOIN diagnostico d ON d.reporte_id = r.id
     WHERE r.usuario_id = $1
     ORDER BY r.creada_en DESC`,
    [usuarioId]
  );

  return res.rows.map((row) => ({
    id: row.id,
    descripcion: row.descripcion,
    tipo: row.tipo,
    edad: row.edad,
    creadaEn: row.creada_en,
    diagnostico: {
      gravedad: row.gravedad,
      recomendacion: row.recomendacion,
      requiereEmergencia: row.requiere_emergencia,
      tecnicaId: row.tecnica_id,
      coincidencias: parsePgArray(row.coincidencias),
      sugerencias: parsePgArray(row.sugerencias),
      aviso: row.aviso,
    },
  }));
}

export async function obtenerReportePorId(reporteId: string) {
  const res = await query<{
    id: string;
    usuario_id: string | null;
    descripcion: string;
    tipo: string | null;
    edad: GrupoEdad | null;
    creada_en: string;
    gravedad: NivelGravedad | null;
    recomendacion: string;
    requiere_emergencia: boolean;
    tecnica_id: string | null;
    coincidencias: string[];
    sugerencias: string[];
    aviso: string;
  }>(
    `SELECT r.id, r.usuario_id, r.descripcion, r.tipo, r.edad, r.creada_en,
            d.gravedad, d.recomendacion, d.requiere_emergencia,
            d.tecnica_id, d.coincidencias, d.sugerencias, d.aviso
     FROM reporte r
     JOIN diagnostico d ON d.reporte_id = r.id
     WHERE r.id = $1`,
    [reporteId]
  );

  const row = res.rows[0];
  if (!row) {
    throw new AppError(404, `Reporte no encontrado: ${reporteId}`, 'REPORTE_NO_ENCONTRADO');
  }

  const numerosEmergencia =
    row.gravedad === 'leve' ? [] : await listarNumerosEmergencia();

  return {
    reporte: {
      id: row.id,
      usuarioId: row.usuario_id,
      descripcion: row.descripcion,
      tipo: row.tipo,
      edad: row.edad,
      creadaEn: row.creada_en,
    },
    diagnostico: {
      reporteId: row.id,
      gravedad: row.gravedad,
      recomendacion: row.recomendacion,
      requiereEmergencia: row.requiere_emergencia,
      tecnicaId: row.tecnica_id,
      coincidencias: parsePgArray(row.coincidencias),
      sugerencias: parsePgArray(row.sugerencias),
      aviso: row.aviso,
      numerosEmergencia,
    },
  };
}

export async function obtenerEstadisticasPorGravedad() {
  const res = await query<{ gravedad: string; total: number }>(
    'SELECT gravedad, total FROM v_reportes_por_gravedad ORDER BY gravedad ASC'
  );
  return res.rows;
}
