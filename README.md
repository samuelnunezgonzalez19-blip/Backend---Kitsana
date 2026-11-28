# KitSana Backend v2 (`/api/v1`)

Backend en **Node.js + TypeScript + Express + PostgreSQL (Neon)** adaptado 100% al esquema `KitSana_Neon.sql` (v1.1) y a las guías de despliegue en Neon.

## 1. Requisitos previos

- **Node.js 20+**
- Proyecto **kitsana** en **Neon** con el script `database/KitSana_Neon.sql` ejecutado en la rama `production` (o `dev`), base de datos `neondb` y usuario `neondb_owner`.
  - Al ejecutar el script completo en el SQL Editor de Neon (`Run` una sola vez), la última pestaña de resultados debe mostrar **17 filas con ✅**.

## 2. Base de datos en Neon (dos scripts, en este orden)

En el **SQL Editor** de Neon (rama `production`, base `neondb`) ejecuta:

1. `database/KitSana_Neon.sql` → crea las 17 tablas, vistas y disparadores.
2. `database/KitSana_Neon_datos.sql` → carga el catálogo: **7 técnicas con sus pasos, 10 situaciones, 3 números de emergencia, 4 unidades, 12 lecciones y 3 rivales de ranking**. Es idempotente (se puede repetir sin duplicar) y no toca usuarios ni progreso.

> Sin el segundo script la API responde bien, pero el catálogo y la ruta de aprendizaje salen vacíos.

## 3. Instalación y configuración

```bash
npm install
```

El archivo `.env` ya viene creado con un `JWT_SECRET` propio. **Solo falta pegar tu `DATABASE_URL`** (Neon > *Connect* > copiar la cadena; debe terminar en `?sslmode=require`). Si la dejas con el valor de ejemplo, el servidor se detiene con un mensaje que lo indica.

> `.env` está en `.gitignore`: **no lo subas a GitHub** (contiene la contraseña de la base de datos).

### Crear el primer administrador

La app registra siempre usuarios normales. Para dar permisos de administrador (panel de situaciones y usuarios) ejecuta en Neon:

```sql
UPDATE usuario SET tipo = 'administrador' WHERE correo = 'tu_correo@ejemplo.com';
```
(Cierra sesión y vuelve a entrar para que el token incluya el nuevo rol.)

## 4. Ejecución

- **Desarrollo (recarga automática):**
  ```bash
  npm run dev
  ```
- **Compilación y producción:**
  ```bash
  npm run build
  npm start
  ```

## 5. Arquitectura y reglas de negocio alineadas a Neon

- **IDs con prefijo (`usr-`, `ctc-`, `tec-`, `sit-`, `num-`, `rep-`):** generados directamente por PostgreSQL para compatibilidad total con la app Flutter.
- **Disparadores en BD aprovechados por la API:**
  - `usuario_filas_iniciales`: al registrar un usuario, PostgreSQL crea automáticamente sus filas en `perfil_salud` y `progreso_usuario`.
  - `contacto_max_5`: bloquea la fila del usuario y lanza código `P0422` si supera los 5 contactos de emergencia (la API responde `422 Unprocessable Entity`).
  - `tecnica_repositorio`, `situacion_repositorio`, `numero_repositorio`: actualizan `repositorio.fecha_actualizacion` automáticamente.
- **Puntajes y racha en hora de Colombia (`America/Bogota`):**
  - El XP **no se almacena** en `progreso_usuario`; se calcula dinámicamente desde `leccion_completada` mediante la vista `v_xp_usuario` (`xp`, `xp_hoy`, `xp_semana`, `lecciones_completadas`).
  - Completar una lección dos veces dispara la restricción de llave primaria compuesta `(usuario_id, leccion_id)` y la API responde `409 Conflict`.
- **Triaje / Diagnóstico (`POST /api/v1/reportes`):**
  - La normalización de texto (tildes, mayúsculas, signos) se realiza en `src/shared/text.ts`.
  - `requiere_emergencia` cumple estrictamente con `gravedad === 'alta'`.
  - `numerosEmergencia` no se persiste en BD: se deriva en tiempo de respuesta (`leve` -> `[]`; `media`, `alta` o sin coincidencias -> todos los números activos).

## 6. Endpoints principales (`/api/v1`)

| Método | Ruta | Auth | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | No | Estado de la API, conexión a Neon y versión del repositorio |
| `POST` | `/api/v1/auth/registro` | No | Registro de usuario (crea perfil y progreso por trigger) |
| `POST` | `/api/v1/auth/login` | No | Inicio de sesión y emisión de JWT |
| `GET` | `/api/v1/auth/me` | Sí | Datos del usuario autenticado |
| `GET` / `PUT` | `/api/v1/perfil` | Sí | Consulta y actualización de usuario y `perfil_salud` |
| `GET` / `POST` | `/api/v1/contactos` | Sí | Listado y creación de contactos (máx. 5 -> `422`) |
| `PUT` / `DELETE` | `/api/v1/contactos/:id` | Sí | Edición y eliminación de contacto de emergencia |
| `GET` | `/api/v1/repositorio` | No | Versión y `fecha_actualizacion` del catálogo |
| `GET` | `/api/v1/tecnicas` | No | Catálogo de técnicas (soporta `?categoria=`, `?edad=`, `?urgente=true\|false` y `?q=` búsqueda sin tildes) |
| `GET` | `/api/v1/tecnicas/:id` | No | Detalle de técnica con pasos filtrables por `?edad=` |
| `GET` | `/api/v1/situaciones` | No | Situaciones del catálogo con `sintomas[]` |
| `GET` | `/api/v1/numeros-emergencia` | No | Líneas de emergencia (123, 137, 119) |
| `POST` | `/api/v1/reportes` | Opcional | Crea reporte y diagnóstico orientativo con triaje |
| `GET` | `/api/v1/reportes` | Sí | Historial de reportes del usuario autenticado |
| `GET` | `/api/v1/reportes/:id` | Opcional | Detalle de reporte + diagnóstico + números derivados |
| `GET` | `/api/v1/aprendizaje/ruta` | Opcional | Unidades y lecciones (marca completadas si hay token) |
| `GET` | `/api/v1/aprendizaje/progreso` | Sí | Racha, vidas y XP derivado desde `v_xp_usuario` |
| `POST` | `/api/v1/aprendizaje/lecciones/:id/completar` | Sí | Registra lección completada (`409` si ya fue completada) |
| `POST` | `/api/v1/aprendizaje/vidas/perder` | Sí | Descuenta 1 vida (mínimo 0) |
| `POST` | `/api/v1/aprendizaje/vidas/recargar` | Sí | Restaura vidas (hasta 5) |
| `GET` | `/api/v1/aprendizaje/ranking` | Opcional | Tabla semanal combinando `v_xp_usuario` y `ranking_rival_demo` |
| `POST` / `PUT` / `DELETE` | `/api/v1/situaciones[/:id]` | Admin | Alta, edición y baja de situaciones del triaje |
| `GET` | `/api/v1/usuarios` | Admin | Listado de usuarios (`?limit=`) |
| `PATCH` | `/api/v1/usuarios/:id/estado` | Admin | Activa o desactiva una cuenta (`{ "activo": true\|false }`) |

> Formato de respuesta: `{ "ok": true, ... }` y, en error, `{ "ok": false, "error": { "code", "message" } }`.

## 7. Despliegue en Render

**Antes de empezar:** la base de Neon ya debe tener cargados `KitSana_Neon.sql` y `KitSana_Neon_datos.sql`, y el código del backend debe estar en un repositorio de GitHub (sin el `.env`, que ya está en `.gitignore`).

1. En [render.com](https://render.com): **New + > Web Service** y conecta el repositorio.
2. Configura el servicio:

| Campo | Valor |
| :--- | :--- |
| Root Directory | La carpeta del backend dentro del repo (déjalo vacío si el `package.json` está en la raíz) |
| Runtime | Node |
| Build Command | `npm install --include=dev && npm run build` |
| Start Command | `npm start` |
| Instance Type | Free |
| Region | Ohio (US East), la más cercana a Neon `us-east-2` |
| Health Check Path | `/api/v1/health` |

   > El build necesita `--include=dev` porque `typescript` está en devDependencies y Render pone `NODE_ENV=production`.

3. En **Environment** agrega las variables:

| Variable | Valor |
| :--- | :--- |
| `DATABASE_URL` | La cadena de Neon (termina en `?sslmode=require`) |
| `JWT_SECRET` | Uno nuevo y distinto al local: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `NODE_ENV` | `production` |
| `NODE_VERSION` | `22` |
| `CORS_ORIGIN` | `*` |

   En producción el servidor se niega a arrancar si `JWT_SECRET` falta o tiene menos de 32 caracteres.

4. Pulsa **Create Web Service**. Cuando termine, abre `https://TU-SERVICIO.onrender.com/api/v1/health`: debe responder `ok: true`.

> Alternativa: el archivo `render.yaml` es un *Blueprint* que declara todo lo anterior (debe estar en la raíz del repositorio). `DATABASE_URL` se pega a mano en el panel y `JWT_SECRET` lo genera Render.

### Plan gratuito: servidor dormido
Render Free duerme el servicio tras ~15 minutos sin tráfico; la primera petición tarda de 30 a 60 segundos. La app ya espera hasta 40 s y "despierta" el servidor al abrirse. Para una demostración, abre la app unos minutos antes o configura un monitor gratuito (por ejemplo UptimeRobot) que consulte `/api/v1/health` cada 5 minutos.

### Generar el APK apuntando a Render
```bash
flutter build apk --release --dart-define=API_URL=https://TU-SERVICIO.onrender.com/api/v1
```
