import { query, withTransaction } from '../../config/db';
import { AppError } from '../../shared/errors';

const GRUPOS_SANGUINEOS_VALIDOS = new Set([
  '',
  'A+',
  'A-',
  'B+',
  'B-',
  'AB+',
  'AB-',
  'O+',
  'O-',
]);

export interface PerfilCompletoRow {
  id: string;
  nombre: string;
  correo: string;
  tipo: 'usuario' | 'administrador';
  activo: boolean;
  conocimiento_medico: boolean;
  creado_en: string;
  edad: number | null;
  alergias: string;
  condicion_medica: string;
  grupo_sanguineo: string;
  actualizado_en: string;
}

export interface ContactoRow {
  id: string;
  usuario_id: string;
  nombre: string;
  telefono: string;
  relacion: string | null;
  creado_en: string;
}

export async function obtenerPerfil(usuarioId: string) {
  const perfilRes = await query<PerfilCompletoRow>(
    `SELECT u.id, u.nombre, u.correo, u.tipo, u.activo, u.conocimiento_medico, u.creado_en,
            ps.edad, ps.alergias, ps.condicion_medica, ps.grupo_sanguineo, ps.actualizado_en
     FROM usuario u
     JOIN perfil_salud ps ON ps.usuario_id = u.id
     WHERE u.id = $1`,
    [usuarioId]
  );

  const row = perfilRes.rows[0];
  if (!row) {
    throw new AppError(404, 'Perfil de usuario no encontrado', 'PERFIL_NO_ENCONTRADO');
  }

  const contactos = await listarContactos(usuarioId);

  return {
    id: row.id,
    nombre: row.nombre,
    correo: row.correo,
    tipo: row.tipo,
    activo: row.activo,
    conocimientoMedico: row.conocimiento_medico,
    creadoEn: row.creado_en,
    perfilSalud: {
      edad: row.edad,
      alergias: row.alergias,
      condicionMedica: row.condicion_medica,
      grupoSanguineo: row.grupo_sanguineo,
      actualizadoEn: row.actualizado_en,
    },
    contactosEmergencia: contactos,
  };
}

export interface ActualizarPerfilInput {
  nombre?: string;
  conocimientoMedico?: boolean;
  edad?: number | null;
  alergias?: string;
  condicionMedica?: string;
  grupoSanguineo?: string;
}

export async function actualizarPerfil(usuarioId: string, input: ActualizarPerfilInput) {
  if (input.grupoSanguineo !== undefined && !GRUPOS_SANGUINEOS_VALIDOS.has(input.grupoSanguineo)) {
    throw new AppError(
      400,
      'Grupo sanguíneo inválido. Valores permitidos: A+, A-, B+, B-, AB+, AB-, O+, O- o vacío',
      'GRUPO_SANGUINEO_INVALIDO'
    );
  }

  if (
    input.edad !== undefined &&
    input.edad !== null &&
    (!Number.isInteger(input.edad) || input.edad < 0 || input.edad > 120)
  ) {
    throw new AppError(400, 'La edad debe estar entre 0 y 120 años', 'EDAD_INVALIDA');
  }

  await withTransaction(async (client) => {
    if (input.nombre !== undefined || input.conocimientoMedico !== undefined) {
      const nombreTrim = input.nombre !== undefined ? input.nombre.trim() : undefined;
      if (nombreTrim !== undefined && (nombreTrim.length < 2 || nombreTrim.length > 80)) {
        throw new AppError(
          400,
          'El nombre debe tener entre 2 y 80 caracteres',
          'NOMBRE_INVALIDO'
        );
      }

      await client.query(
        `UPDATE usuario
         SET nombre = COALESCE($2, nombre),
             conocimiento_medico = COALESCE($3, conocimiento_medico)
         WHERE id = $1`,
        [usuarioId, nombreTrim ?? null, input.conocimientoMedico ?? null]
      );
    }

    const hasSaludFields =
      input.edad !== undefined ||
      input.alergias !== undefined ||
      input.condicionMedica !== undefined ||
      input.grupoSanguineo !== undefined;

    if (hasSaludFields) {
      await client.query(
        `UPDATE perfil_salud
         SET edad = CASE WHEN $2::boolean THEN $3::smallint ELSE edad END,
             alergias = COALESCE($4, alergias),
             condicion_medica = COALESCE($5, condicion_medica),
             grupo_sanguineo = COALESCE($6, grupo_sanguineo),
             actualizado_en = now()
         WHERE usuario_id = $1`,
        [
          usuarioId,
          input.edad !== undefined,
          input.edad ?? null,
          input.alergias !== undefined ? input.alergias.trim() || 'N/A' : null,
          input.condicionMedica !== undefined ? input.condicionMedica.trim() || 'N/A' : null,
          input.grupoSanguineo ?? null,
        ]
      );
    }
  });

  return obtenerPerfil(usuarioId);
}

function formatContacto(row: ContactoRow) {
  return {
    id: row.id,
    nombre: row.nombre,
    telefono: row.telefono,
    relacion: row.relacion,
    creadoEn: row.creado_en,
  };
}

export async function listarContactos(usuarioId: string) {
  const res = await query<ContactoRow>(
    `SELECT id, usuario_id, nombre, telefono, relacion, creado_en
     FROM contacto_emergencia
     WHERE usuario_id = $1
     ORDER BY creado_en ASC`,
    [usuarioId]
  );
  return res.rows.map(formatContacto);
}

export interface CrearContactoInput {
  nombre: string;
  telefono: string;
  relacion?: string | null;
}

export async function crearContacto(usuarioId: string, input: CrearContactoInput) {
  const nombre = (input.nombre ?? '').trim();
  const telefono = (input.telefono ?? '').replace(/[\s-]/g, '').trim();
  const relacion = input.relacion ? input.relacion.trim() : null;

  if (nombre.length < 2 || nombre.length > 80) {
    throw new AppError(
      400,
      'El nombre del contacto debe tener entre 2 y 80 caracteres',
      'NOMBRE_CONTACTO_INVALIDO'
    );
  }
  if (!/^\+?[0-9]{7,15}$/.test(telefono)) {
    throw new AppError(
      400,
      'El teléfono debe contener entre 7 y 15 dígitos (opcional + inicial)',
      'TELEFONO_INVALIDO'
    );
  }
  if (relacion !== null && (relacion.length < 1 || relacion.length > 40)) {
    throw new AppError(
      400,
      'La relación debe tener entre 1 y 40 caracteres',
      'RELACION_INVALIDA'
    );
  }

  // El trigger contacto_max_5 en Neon valida el máximo de 5 contactos y lanza P0422
  const res = await query<ContactoRow>(
    `INSERT INTO contacto_emergencia (usuario_id, nombre, telefono, relacion)
     VALUES ($1, $2, $3, $4)
     RETURNING id, usuario_id, nombre, telefono, relacion, creado_en`,
    [usuarioId, nombre, telefono, relacion]
  );

  return formatContacto(res.rows[0]);
}

export async function actualizarContacto(
  usuarioId: string,
  contactoId: string,
  input: Partial<CrearContactoInput>
) {
  const nombre = input.nombre !== undefined ? input.nombre.trim() : undefined;
  const telefono =
    input.telefono !== undefined ? input.telefono.replace(/[\s-]/g, '').trim() : undefined;
  const relacion =
    input.relacion !== undefined
      ? input.relacion
        ? input.relacion.trim()
        : null
      : undefined;

  if (nombre !== undefined && (nombre.length < 2 || nombre.length > 80)) {
    throw new AppError(
      400,
      'El nombre del contacto debe tener entre 2 y 80 caracteres',
      'NOMBRE_CONTACTO_INVALIDO'
    );
  }
  if (telefono !== undefined && !/^\+?[0-9]{7,15}$/.test(telefono)) {
    throw new AppError(
      400,
      'El teléfono debe contener entre 7 y 15 dígitos (opcional + inicial)',
      'TELEFONO_INVALIDO'
    );
  }

  const res = await query<ContactoRow>(
    `UPDATE contacto_emergencia
     SET nombre = COALESCE($3, nombre),
         telefono = COALESCE($4, telefono),
         relacion = CASE WHEN $5::boolean THEN $6 ELSE relacion END
     WHERE id = $1 AND usuario_id = $2
     RETURNING id, usuario_id, nombre, telefono, relacion, creado_en`,
    [
      contactoId,
      usuarioId,
      nombre ?? null,
      telefono ?? null,
      relacion !== undefined,
      relacion ?? null,
    ]
  );

  if (!res.rows[0]) {
    throw new AppError(404, 'Contacto de emergencia no encontrado', 'CONTACTO_NO_ENCONTRADO');
  }

  return formatContacto(res.rows[0]);
}

export async function eliminarContacto(usuarioId: string, contactoId: string) {
  const res = await query<{ id: string }>(
    `DELETE FROM contacto_emergencia
     WHERE id = $1 AND usuario_id = $2
     RETURNING id`,
    [contactoId, usuarioId]
  );

  if (!res.rows[0]) {
    throw new AppError(404, 'Contacto de emergencia no encontrado', 'CONTACTO_NO_ENCONTRADO');
  }
}


export interface UsuarioAdminRow {
  id: string;
  nombre: string;
  correo: string;
  tipo: 'usuario' | 'administrador';
  activo: boolean;
  conocimientoMedico: boolean;
  creadoEn: string;
}

export async function listarUsuariosAdmin(limit = 50): Promise<UsuarioAdminRow[]> {
  const tope = Math.min(Math.max(Number(limit) || 50, 1), 200);
  const res = await query<{
    id: string;
    nombre: string;
    correo: string;
    tipo: 'usuario' | 'administrador';
    activo: boolean;
    conocimiento_medico: boolean;
    creado_en: string;
  }>(
    `SELECT id, nombre, correo, tipo, activo, conocimiento_medico, creado_en
     FROM usuario ORDER BY seq DESC LIMIT $1`,
    [tope]
  );
  return res.rows.map((r) => ({
    id: r.id,
    nombre: r.nombre,
    correo: r.correo,
    tipo: r.tipo,
    activo: r.activo,
    conocimientoMedico: r.conocimiento_medico,
    creadoEn: r.creado_en,
  }));
}

export async function cambiarEstadoUsuario(
  id: string,
  activo: unknown,
  solicitanteId: string
): Promise<UsuarioAdminRow> {
  if (typeof activo !== 'boolean') {
    throw new AppError(400, 'activo debe ser verdadero o falso', 'ESTADO_INVALIDO');
  }
  if (id === solicitanteId && !activo) {
    throw new AppError(400, 'No puedes desactivar tu propia cuenta', 'AUTODESACTIVACION');
  }
  const res = await query<{
    id: string;
    nombre: string;
    correo: string;
    tipo: 'usuario' | 'administrador';
    activo: boolean;
    conocimiento_medico: boolean;
    creado_en: string;
  }>(
    `UPDATE usuario SET activo = $2 WHERE id = $1
     RETURNING id, nombre, correo, tipo, activo, conocimiento_medico, creado_en`,
    [id, activo]
  );
  const r = res.rows[0];
  if (!r) throw new AppError(404, `Usuario no encontrado: ${id}`, 'USUARIO_NO_ENCONTRADO');
  return {
    id: r.id,
    nombre: r.nombre,
    correo: r.correo,
    tipo: r.tipo,
    activo: r.activo,
    conocimientoMedico: r.conocimiento_medico,
    creadoEn: r.creado_en,
  };
}
