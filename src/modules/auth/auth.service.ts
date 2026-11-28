import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../../config/db';
import { env } from '../../config/env';
import { AppError } from '../../shared/errors';
import { AuthPayload } from '../../middlewares/auth.middleware';

export interface UsuarioRow {
  id: string;
  seq: string;
  nombre: string;
  correo: string;
  password_hash: string;
  tipo: 'usuario' | 'administrador';
  activo: boolean;
  conocimiento_medico: boolean;
  creado_en: string;
}

export interface RegisterInput {
  nombre: string;
  correo: string;
  password: string;
  conocimientoMedico?: boolean;
}

export interface LoginInput {
  correo: string;
  password: string;
}

function signToken(usuario: Pick<UsuarioRow, 'id' | 'correo' | 'tipo'>): string {
  const payload: AuthPayload = {
    id: usuario.id,
    correo: usuario.correo,
    tipo: usuario.tipo,
  };
  return jwt.sign(payload, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });
}

function formatUsuario(row: UsuarioRow) {
  return {
    id: row.id,
    nombre: row.nombre,
    correo: row.correo,
    tipo: row.tipo,
    activo: row.activo,
    conocimientoMedico: row.conocimiento_medico,
    creadoEn: row.creado_en,
  };
}

export async function registrarUsuario(input: RegisterInput) {
  const nombre = (input.nombre ?? '').trim();
  const correo = (input.correo ?? '').trim().toLowerCase();
  const password = input.password ?? '';
  const conocimientoMedico = Boolean(input.conocimientoMedico);

  if (nombre.length < 2 || nombre.length > 80) {
    throw new AppError(
      400,
      'El nombre debe tener entre 2 y 80 caracteres',
      'NOMBRE_INVALIDO'
    );
  }
  if (!correo || !correo.includes('@')) {
    throw new AppError(400, 'Correo electrónico inválido', 'CORREO_INVALIDO');
  }
  if (password.length < 6) {
    throw new AppError(
      400,
      'La contraseña debe tener al menos 6 caracteres',
      'PASSWORD_DEBIL'
    );
  }

  const passwordHash = await bcrypt.hash(password, 10);

  // El trigger usuario_filas_iniciales crea automáticamente perfil_salud y progreso_usuario
  const result = await query<UsuarioRow>(
    `INSERT INTO usuario (nombre, correo, password_hash, conocimiento_medico)
     VALUES ($1, $2, $3, $4)
     RETURNING id, seq, nombre, correo, password_hash, tipo, activo, conocimiento_medico, creado_en`,
    [nombre, correo, passwordHash, conocimientoMedico]
  );

  const usuario = result.rows[0];
  const token = signToken(usuario);

  return {
    token,
    usuario: formatUsuario(usuario),
  };
}

export async function iniciarSesion(input: LoginInput) {
  const correo = (input.correo ?? '').trim().toLowerCase();
  const password = input.password ?? '';

  if (!correo || !password) {
    throw new AppError(
      400,
      'Debe proporcionar correo y contraseña',
      'CREDENCIALES_INCOMPLETAS'
    );
  }

  const result = await query<UsuarioRow>(
    `SELECT id, seq, nombre, correo, password_hash, tipo, activo, conocimiento_medico, creado_en
     FROM usuario
     WHERE correo = $1`,
    [correo]
  );

  const usuario = result.rows[0];
  if (!usuario) {
    throw new AppError(401, 'Correo o contraseña incorrectos', 'CREDENCIALES_INVALIDAS');
  }

  if (!usuario.activo) {
    throw new AppError(403, 'La cuenta se encuentra desactivada', 'USUARIO_INACTIVO');
  }

  const valid = await bcrypt.compare(password, usuario.password_hash);
  if (!valid) {
    throw new AppError(401, 'Correo o contraseña incorrectos', 'CREDENCIALES_INVALIDAS');
  }

  const token = signToken(usuario);

  return {
    token,
    usuario: formatUsuario(usuario),
  };
}

export async function obtenerUsuarioActual(usuarioId: string) {
  const result = await query<UsuarioRow>(
    `SELECT id, seq, nombre, correo, password_hash, tipo, activo, conocimiento_medico, creado_en
     FROM usuario
     WHERE id = $1`,
    [usuarioId]
  );

  const usuario = result.rows[0];
  if (!usuario) {
    throw new AppError(404, 'Usuario no encontrado', 'USUARIO_NO_ENCONTRADO');
  }

  return formatUsuario(usuario);
}
