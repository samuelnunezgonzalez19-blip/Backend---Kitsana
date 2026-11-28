import dotenv from 'dotenv';

dotenv.config();

function requireEnv(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (!value || value.trim() === '') {
    throw new Error(`Falta la variable de entorno obligatoria: ${name}`);
  }
  return value.trim();
}

const PLACEHOLDER = /PASSWORD@|TU_PASSWORD|ep-tu-proyecto|ep-xxxx/;

function validateDatabaseUrl(url: string): string {
  if (PLACEHOLDER.test(url)) {
    throw new Error(
      'DATABASE_URL todavía tiene el valor de ejemplo. Abre el archivo .env y pega la cadena de ' +
        'conexión real de Neon (Dashboard > Connect > copiar "Connection string").'
    );
  }
  if (!/^postgres(ql)?:\/\//.test(url)) {
    throw new Error('DATABASE_URL debe empezar con postgresql://');
  }
  return url;
}

const DEV_SECRET = 'kitsana_dev_secret_change_me';

function validateJwtSecret(): string {
  const produccion = process.env.NODE_ENV === 'production';
  const secreto = process.env.JWT_SECRET?.trim();
  if (produccion && (!secreto || secreto === DEV_SECRET || secreto.length < 32)) {
    throw new Error(
      'En producción JWT_SECRET es obligatorio y debe tener al menos 32 caracteres ' +
        '(genera uno con: node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'hex\'))").'
    );
  }
  return secreto || DEV_SECRET;
}

export const env = {
  port: Number(process.env.PORT ?? 3000),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  databaseUrl: validateDatabaseUrl(requireEnv('DATABASE_URL')),
  jwtSecret: validateJwtSecret(),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  corsOrigin: process.env.CORS_ORIGIN ?? '*',
};
