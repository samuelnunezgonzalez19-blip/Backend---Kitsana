-- =====================================================================================
--  KitSana · BASE DE DATOS COMPLETA PARA NEON  (un solo archivo: copiar y pegar)
--  Versión 1.1 · PostgreSQL 15/16/17 (Neon) · API /api/v1 del kitsana-backend v2
-- =====================================================================================
BEGIN;

DO $$
DECLARE
  forzar_borrado boolean := false;
  usuarios_guardados bigint := 0;
BEGIN
  IF to_regclass('public.usuario') IS NOT NULL THEN
    EXECUTE 'SELECT count(*) FROM public.usuario' INTO usuarios_guardados;
  END IF;
  IF usuarios_guardados > 0 AND NOT forzar_borrado THEN
    RAISE EXCEPTION 'KitSana: ya hay usuarios guardados. Se detuvo para no perder datos.';
  END IF;
END $$;

DROP VIEW  IF EXISTS v_reportes_por_gravedad, v_xp_usuario;
DROP TABLE IF EXISTS leccion_completada, progreso_usuario, ranking_rival_demo, leccion, unidad,
                     diagnostico, reporte, numero_emergencia, situacion_sintoma, situacion,
                     recurso_multimedia, paso_tecnica, tecnica, repositorio,
                     contacto_emergencia, perfil_salud, usuario CASCADE;
DROP FUNCTION IF EXISTS crear_filas_usuario(), validar_max_contactos(), tocar_repositorio(),
                        tocar_actualizada_en(), dia_bogota(timestamptz);
DROP TYPE IF EXISTS nivel_gravedad, grupo_edad, tipo_usuario, categoria_tecnica, tipo_recurso CASCADE;

CREATE TYPE nivel_gravedad    AS ENUM ('leve', 'media', 'alta');
CREATE TYPE grupo_edad        AS ENUM ('adulto', 'nino', 'bebe');
CREATE TYPE tipo_usuario      AS ENUM ('usuario', 'administrador');
CREATE TYPE categoria_tecnica AS ENUM ('cardiovascular', 'respiratorio', 'trauma', 'ambiental', 'otro');
CREATE TYPE tipo_recurso      AS ENUM ('imagen', 'video', 'audio');

CREATE FUNCTION dia_bogota(ts timestamptz) RETURNS date
LANGUAGE sql STABLE AS $$ SELECT (ts AT TIME ZONE 'America/Bogota')::date $$;

CREATE FUNCTION tocar_actualizada_en() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.actualizada_en := now();
  RETURN NEW;
END $$;

CREATE TABLE usuario (
  id                  text PRIMARY KEY DEFAULT 'usr-' || gen_random_uuid(),
  seq                 bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
  nombre              text         NOT NULL CHECK (char_length(nombre) BETWEEN 2 AND 80),
  correo              text         NOT NULL CHECK (correo = lower(correo)),
  password_hash       text         NOT NULL,
  tipo                tipo_usuario NOT NULL DEFAULT 'usuario',
  activo              boolean      NOT NULL DEFAULT true,
  conocimiento_medico boolean      NOT NULL DEFAULT false,
  creado_en           timestamptz  NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX usuario_correo_uk ON usuario (correo);

CREATE TABLE perfil_salud (
  usuario_id       text PRIMARY KEY REFERENCES usuario(id) ON DELETE CASCADE,
  edad             smallint CHECK (edad BETWEEN 0 AND 120),
  alergias         text NOT NULL DEFAULT 'N/A',
  condicion_medica text NOT NULL DEFAULT 'N/A',
  grupo_sanguineo  text NOT NULL DEFAULT ''
                   CHECK (grupo_sanguineo IN ('', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
  actualizado_en   timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE contacto_emergencia (
  id         text PRIMARY KEY DEFAULT 'ctc-' || gen_random_uuid(),
  usuario_id text NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
  nombre     text NOT NULL CHECK (char_length(nombre) BETWEEN 2 AND 80),
  telefono   text NOT NULL CHECK (telefono ~ '^\+?[0-9]{7,15}$'),
  relacion   text CHECK (relacion IS NULL OR char_length(relacion) BETWEEN 1 AND 40),
  creado_en  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX contacto_usuario_idx ON contacto_emergencia (usuario_id);

CREATE FUNCTION validar_max_contactos() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM 1 FROM usuario WHERE id = NEW.usuario_id FOR UPDATE;
  IF (SELECT count(*) FROM contacto_emergencia WHERE usuario_id = NEW.usuario_id) >= 5 THEN
    RAISE EXCEPTION 'LIMITE_CONTACTOS' USING ERRCODE = 'P0422',
      DETAIL = 'Solo se permiten 5 contactos de emergencia';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER contacto_max_5 BEFORE INSERT ON contacto_emergencia
  FOR EACH ROW EXECUTE FUNCTION validar_max_contactos();

CREATE TABLE repositorio (
  id                  boolean PRIMARY KEY DEFAULT true CHECK (id),
  version             text        NOT NULL DEFAULT '1.0.0',
  fecha_actualizacion timestamptz NOT NULL DEFAULT now()
);
INSERT INTO repositorio DEFAULT VALUES;

CREATE FUNCTION tocar_repositorio() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  UPDATE repositorio SET fecha_actualizacion = now();
  RETURN NULL;
END $$;

CREATE TABLE tecnica (
  id             text PRIMARY KEY DEFAULT 'tec-' || gen_random_uuid(),
  seq            bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
  nombre         text              NOT NULL,
  categoria      categoria_tecnica NOT NULL DEFAULT 'otro',
  urgente        boolean           NOT NULL DEFAULT false,
  advertencia    text              NOT NULL DEFAULT '',
  ilustracion    text              NOT NULL,
  aplica_a       grupo_edad[]      NOT NULL DEFAULT '{adulto,nino,bebe}' CHECK (cardinality(aplica_a) > 0),
  crono_duracion_segundos integer CHECK (crono_duracion_segundos > 0),
  crono_ritmo_min         integer CHECK (crono_ritmo_min > 0),
  crono_ritmo_max         integer CHECK (crono_ritmo_max >= crono_ritmo_min),
  actualizada_en timestamptz       NOT NULL DEFAULT now(),
  CONSTRAINT tecnica_cronometro_completo CHECK (
    (crono_duracion_segundos IS NULL AND crono_ritmo_min IS NULL AND crono_ritmo_max IS NULL) OR
    (crono_duracion_segundos IS NOT NULL AND crono_ritmo_min IS NOT NULL AND crono_ritmo_max IS NOT NULL))
);
CREATE TRIGGER tecnica_actualizada BEFORE UPDATE ON tecnica
  FOR EACH ROW EXECUTE FUNCTION tocar_actualizada_en();
CREATE TRIGGER tecnica_repositorio AFTER INSERT OR UPDATE OR DELETE ON tecnica
  FOR EACH STATEMENT EXECUTE FUNCTION tocar_repositorio();

CREATE TABLE paso_tecnica (
  id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tecnica_id      text     NOT NULL REFERENCES tecnica(id) ON DELETE CASCADE,
  orden           smallint NOT NULL CHECK (orden > 0),
  titulo          text     NOT NULL,
  instruccion     text     NOT NULL,
  ilustracion_url text,
  solo_edad       grupo_edad[] CHECK (solo_edad IS NULL OR cardinality(solo_edad) > 0)
);
CREATE INDEX paso_tecnica_idx ON paso_tecnica (tecnica_id, orden);

CREATE TABLE recurso_multimedia (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tecnica_id text         NOT NULL REFERENCES tecnica(id) ON DELETE CASCADE,
  tipo       tipo_recurso NOT NULL,
  url        text         NOT NULL,
  orden      smallint     NOT NULL DEFAULT 1
);
CREATE INDEX recurso_tecnica_idx ON recurso_multimedia (tecnica_id, orden);

CREATE TABLE situacion (
  id             text PRIMARY KEY DEFAULT 'sit-' || gen_random_uuid(),
  seq            bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
  tipo           text           NOT NULL CHECK (char_length(tipo) BETWEEN 2 AND 80),
  descripcion    text           NOT NULL CHECK (char_length(descripcion) BETWEEN 3 AND 300),
  nivel_urgencia nivel_gravedad NOT NULL,
  tecnica_id     text REFERENCES tecnica(id) ON DELETE SET NULL,
  actualizada_en timestamptz    NOT NULL DEFAULT now()
);
CREATE INDEX situacion_tipo_idx ON situacion (tipo);
CREATE TRIGGER situacion_actualizada BEFORE UPDATE ON situacion
  FOR EACH ROW EXECUTE FUNCTION tocar_actualizada_en();
CREATE TRIGGER situacion_repositorio AFTER INSERT OR UPDATE OR DELETE ON situacion
  FOR EACH STATEMENT EXECUTE FUNCTION tocar_repositorio();

CREATE TABLE situacion_sintoma (
  situacion_id text     NOT NULL REFERENCES situacion(id) ON DELETE CASCADE,
  posicion     smallint NOT NULL CHECK (posicion > 0),
  sintoma      text     NOT NULL CHECK (char_length(sintoma) BETWEEN 2 AND 80),
  PRIMARY KEY (situacion_id, posicion)
);

CREATE TABLE numero_emergencia (
  id        text PRIMARY KEY DEFAULT 'num-' || gen_random_uuid(),
  nombre    text     NOT NULL,
  numero    text     NOT NULL CHECK (numero ~ '^[0-9]{2,15}$'),
  servicio  text     NOT NULL,
  cobertura text     NOT NULL,
  orden     smallint NOT NULL DEFAULT 1
);
CREATE TRIGGER numero_repositorio AFTER INSERT OR UPDATE OR DELETE ON numero_emergencia
  FOR EACH STATEMENT EXECUTE FUNCTION tocar_repositorio();

CREATE TABLE reporte (
  id          text PRIMARY KEY DEFAULT 'rep-' || gen_random_uuid(),
  usuario_id  text REFERENCES usuario(id) ON DELETE SET NULL,
  descripcion text        NOT NULL CHECK (char_length(descripcion) BETWEEN 3 AND 500),
  tipo        text,
  edad        grupo_edad,
  creada_en   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX reporte_usuario_idx ON reporte (usuario_id, creada_en DESC);
CREATE INDEX reporte_fecha_idx   ON reporte (creada_en);

CREATE TABLE diagnostico (
  reporte_id          text PRIMARY KEY REFERENCES reporte(id) ON DELETE CASCADE,
  gravedad            nivel_gravedad,
  recomendacion       text    NOT NULL,
  requiere_emergencia boolean NOT NULL,
  tecnica_id          text REFERENCES tecnica(id) ON DELETE SET NULL,
  coincidencias       text[]  NOT NULL DEFAULT '{}',
  sugerencias         text[]  NOT NULL DEFAULT '{}',
  aviso               text    NOT NULL,
  CONSTRAINT diagnostico_alerta_coherente
    CHECK (requiere_emergencia = (gravedad IS NOT DISTINCT FROM 'alta'::nivel_gravedad))
);
CREATE INDEX diagnostico_gravedad_idx ON diagnostico (gravedad);

CREATE TABLE unidad (
  id         text PRIMARY KEY,
  titulo     text     NOT NULL,
  tecnica_id text REFERENCES tecnica(id) ON DELETE SET NULL,
  orden      smallint NOT NULL UNIQUE
);

CREATE TABLE leccion (
  id           text PRIMARY KEY,
  unidad_id    text     NOT NULL REFERENCES unidad(id) ON DELETE CASCADE,
  titulo       text     NOT NULL,
  duracion_min smallint NOT NULL CHECK (duracion_min > 0),
  xp           smallint NOT NULL DEFAULT 20 CHECK (xp >= 0),
  orden        smallint NOT NULL CHECK (orden > 0),
  UNIQUE (unidad_id, orden)
);

CREATE TABLE progreso_usuario (
  usuario_id       text PRIMARY KEY REFERENCES usuario(id) ON DELETE CASCADE,
  racha            integer  NOT NULL DEFAULT 0 CHECK (racha >= 0),
  vidas            smallint NOT NULL DEFAULT 5 CHECK (vidas BETWEEN 0 AND 5),
  ultima_actividad date,
  actualizado_en   timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE leccion_completada (
  usuario_id    text        NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
  leccion_id    text        NOT NULL REFERENCES leccion(id),
  xp_ganado     smallint    NOT NULL CHECK (xp_ganado >= 0),
  completada_en timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (usuario_id, leccion_id)
);
CREATE INDEX leccion_completada_fecha_idx ON leccion_completada (completada_en);

CREATE TABLE ranking_rival_demo (
  nombre    text PRIMARY KEY,
  xp_semana integer NOT NULL CHECK (xp_semana >= 0)
);

CREATE FUNCTION crear_filas_usuario() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO perfil_salud (usuario_id) VALUES (NEW.id);
  INSERT INTO progreso_usuario (usuario_id) VALUES (NEW.id);
  RETURN NEW;
END $$;
CREATE TRIGGER usuario_filas_iniciales AFTER INSERT ON usuario
  FOR EACH ROW EXECUTE FUNCTION crear_filas_usuario();

CREATE VIEW v_xp_usuario AS
SELECT p.usuario_id,
       COALESCE(SUM(lc.xp_ganado), 0)::int                                              AS xp,
       COALESCE(SUM(lc.xp_ganado) FILTER (
                 WHERE dia_bogota(lc.completada_en) = dia_bogota(now())), 0)::int      AS xp_hoy,
       COALESCE(SUM(lc.xp_ganado) FILTER (
                 WHERE dia_bogota(lc.completada_en) >=
                       date_trunc('week', now() AT TIME ZONE 'America/Bogota')::date), 0)::int AS xp_semana,
       COUNT(lc.leccion_id)::int                                                        AS lecciones_completadas
FROM progreso_usuario p
LEFT JOIN leccion_completada lc ON lc.usuario_id = p.usuario_id
GROUP BY p.usuario_id;

CREATE VIEW v_reportes_por_gravedad AS
SELECT COALESCE(d.gravedad::text, 'sin_coincidencia') AS gravedad, COUNT(*)::int AS total
FROM reporte r JOIN diagnostico d ON d.reporte_id = r.id
GROUP BY 1;

COMMIT;
