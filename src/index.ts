import { createApp } from './app';
import { env } from './config/env';
import { pool, verifyDatabaseConnection } from './config/db';

async function bootstrap() {
  try {
    await verifyDatabaseConnection();
    const app = createApp();

    const server = app.listen(env.port, '0.0.0.0', () => {
      console.log(`[KitSana Backend v2] Servidor activo en el puerto ${env.port} (/api/v1)`);
    });

    // Render envía SIGTERM al reiniciar o desplegar: se termina lo pendiente y se cierra el pool.
    const apagar = (senal: string) => {
      console.log(`[KitSana Backend v2] ${senal} recibido, cerrando...`);
      server.close(async () => {
        await pool.end().catch(() => undefined);
        process.exit(0);
      });
      setTimeout(() => process.exit(1), 10_000).unref();
    };
    process.on('SIGTERM', () => apagar('SIGTERM'));
    process.on('SIGINT', () => apagar('SIGINT'));
  } catch (error) {
    console.error('[KitSana Backend v2] Error al iniciar la aplicación:', error);
    process.exit(1);
  }
}

bootstrap();
