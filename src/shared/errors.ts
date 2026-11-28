export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(
    statusCode: number,
    message: string,
    code = 'ERROR_APLICACION',
    details?: unknown
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

interface PgDatabaseError {
  code?: string;
  message?: string;
  detail?: string;
  constraint?: string;
}

/**
 * Traduce códigos de error nativos de PostgreSQL / triggers de KitSana_Neon.sql
 * a respuestas HTTP semánticas.
 */
export function mapDatabaseError(err: unknown): AppError | null {
  if (!err || typeof err !== 'object') return null;
  const pgErr = err as PgDatabaseError;

  // Trigger validar_max_contactos() -> ERRCODE = 'P0422'
  if (pgErr.code === 'P0422') {
    return new AppError(
      422,
      pgErr.detail || 'Solo se permiten 5 contactos de emergencia',
      'LIMITE_CONTACTOS'
    );
  }

  // Violación de unicidad (correo duplicado o lección completada dos veces)
  if (pgErr.code === '23505') {
    if (pgErr.constraint?.includes('leccion_completada')) {
      return new AppError(
        409,
        'Esta lección ya fue completada por el usuario',
        'LECCION_YA_COMPLETADA'
      );
    }
    if (pgErr.constraint?.includes('correo')) {
      return new AppError(
        409,
        'Ya existe una cuenta registrada con ese correo electrónico',
        'CORREO_DUPLICADO'
      );
    }
    return new AppError(409, 'El registro ya existe en la base de datos', 'CONFLICTO_UNICIDAD');
  }

  // Violación de llave foránea
  if (pgErr.code === '23503') {
    return new AppError(
      400,
      'Referencia inválida a un recurso relacionado',
      'REFERENCIA_INVALIDA',
      pgErr.detail
    );
  }

  // Violación de CHECK constraint o enum inválido
  if (pgErr.code === '23514' || pgErr.code === '22P02') {
    return new AppError(
      400,
      'Los datos enviados no cumplen con las validaciones del dominio',
      'VALIDACION_DOMINIO',
      pgErr.detail || pgErr.message
    );
  }

  return null;
}
