-- =====================================================================================
--  KitSana · DATOS INICIALES DEL CATÁLOGO (ejecutar DESPUÉS de KitSana_Neon.sql)
--  Técnicas, pasos, situaciones, números de emergencia, ruta de aprendizaje y rivales demo.
--  Es idempotente: se puede ejecutar varias veces sin duplicar y NO toca usuarios ni progreso.
--  NOTA: contenido de EJEMPLO para el proyecto académico; debe ser validado por un profesional de la salud.
-- =====================================================================================
BEGIN;

INSERT INTO tecnica (id, nombre, categoria, urgente, advertencia, ilustracion, aplica_a, crono_duracion_segundos, crono_ritmo_min, crono_ritmo_max)
VALUES ('tec-rcp', 'RCP (reanimación cardiopulmonar)', 'cardiovascular', true, 'Si no responde y no respira como debería, llama al 123, pide un DEA y sigue las instrucciones.', 'rcp', '{adulto,nino,bebe}'::grupo_edad[], 120,100,120)
ON CONFLICT (id) DO UPDATE SET nombre=EXCLUDED.nombre, categoria=EXCLUDED.categoria, urgente=EXCLUDED.urgente, advertencia=EXCLUDED.advertencia,
  ilustracion=EXCLUDED.ilustracion, aplica_a=EXCLUDED.aplica_a, crono_duracion_segundos=EXCLUDED.crono_duracion_segundos,
  crono_ritmo_min=EXCLUDED.crono_ritmo_min, crono_ritmo_max=EXCLUDED.crono_ritmo_max;
INSERT INTO tecnica (id, nombre, categoria, urgente, advertencia, ilustracion, aplica_a, crono_duracion_segundos, crono_ritmo_min, crono_ritmo_max)
VALUES ('tec-atragantamiento', 'Atragantamiento (obstrucción de la vía aérea)', 'respiratorio', true, 'Si la persona no puede respirar, toser ni hablar, actúa de inmediato y llama al 123.', 'atragantamiento', '{adulto,nino,bebe}'::grupo_edad[], NULL,NULL,NULL)
ON CONFLICT (id) DO UPDATE SET nombre=EXCLUDED.nombre, categoria=EXCLUDED.categoria, urgente=EXCLUDED.urgente, advertencia=EXCLUDED.advertencia,
  ilustracion=EXCLUDED.ilustracion, aplica_a=EXCLUDED.aplica_a, crono_duracion_segundos=EXCLUDED.crono_duracion_segundos,
  crono_ritmo_min=EXCLUDED.crono_ritmo_min, crono_ritmo_max=EXCLUDED.crono_ritmo_max;
INSERT INTO tecnica (id, nombre, categoria, urgente, advertencia, ilustracion, aplica_a, crono_duracion_segundos, crono_ritmo_min, crono_ritmo_max)
VALUES ('tec-hemorragia', 'Control de hemorragia', 'trauma', true, 'Si el sangrado no cede, llama al 123 y mantén la presión.', 'hemorragia', '{adulto,nino,bebe}'::grupo_edad[], NULL,NULL,NULL)
ON CONFLICT (id) DO UPDATE SET nombre=EXCLUDED.nombre, categoria=EXCLUDED.categoria, urgente=EXCLUDED.urgente, advertencia=EXCLUDED.advertencia,
  ilustracion=EXCLUDED.ilustracion, aplica_a=EXCLUDED.aplica_a, crono_duracion_segundos=EXCLUDED.crono_duracion_segundos,
  crono_ritmo_min=EXCLUDED.crono_ritmo_min, crono_ritmo_max=EXCLUDED.crono_ritmo_max;
INSERT INTO tecnica (id, nombre, categoria, urgente, advertencia, ilustracion, aplica_a, crono_duracion_segundos, crono_ritmo_min, crono_ritmo_max)
VALUES ('tec-quemadura', 'Quemaduras', 'trauma', false, 'Si la quemadura es extensa, está en cara o manos, o es un bebé, busca atención médica.', 'quemadura', '{adulto,nino,bebe}'::grupo_edad[], NULL,NULL,NULL)
ON CONFLICT (id) DO UPDATE SET nombre=EXCLUDED.nombre, categoria=EXCLUDED.categoria, urgente=EXCLUDED.urgente, advertencia=EXCLUDED.advertencia,
  ilustracion=EXCLUDED.ilustracion, aplica_a=EXCLUDED.aplica_a, crono_duracion_segundos=EXCLUDED.crono_duracion_segundos,
  crono_ritmo_min=EXCLUDED.crono_ritmo_min, crono_ritmo_max=EXCLUDED.crono_ritmo_max;
INSERT INTO tecnica (id, nombre, categoria, urgente, advertencia, ilustracion, aplica_a, crono_duracion_segundos, crono_ritmo_min, crono_ritmo_max)
VALUES ('tec-herida-leve', 'Heridas pequeñas y raspones', 'trauma', false, 'Si aparece enrojecimiento, pus o fiebre, consulta a un profesional de la salud.', 'herida', '{adulto,nino,bebe}'::grupo_edad[], NULL,NULL,NULL)
ON CONFLICT (id) DO UPDATE SET nombre=EXCLUDED.nombre, categoria=EXCLUDED.categoria, urgente=EXCLUDED.urgente, advertencia=EXCLUDED.advertencia,
  ilustracion=EXCLUDED.ilustracion, aplica_a=EXCLUDED.aplica_a, crono_duracion_segundos=EXCLUDED.crono_duracion_segundos,
  crono_ritmo_min=EXCLUDED.crono_ritmo_min, crono_ritmo_max=EXCLUDED.crono_ritmo_max;
INSERT INTO tecnica (id, nombre, categoria, urgente, advertencia, ilustracion, aplica_a, crono_duracion_segundos, crono_ritmo_min, crono_ritmo_max)
VALUES ('tec-inmovilizacion', 'Sospecha de fractura (inmovilización)', 'trauma', false, 'No intentes alinear el hueso. Llama al 123 si hay deformidad evidente, sangrado o dolor intenso.', 'inmovilizacion', '{adulto,nino,bebe}'::grupo_edad[], NULL,NULL,NULL)
ON CONFLICT (id) DO UPDATE SET nombre=EXCLUDED.nombre, categoria=EXCLUDED.categoria, urgente=EXCLUDED.urgente, advertencia=EXCLUDED.advertencia,
  ilustracion=EXCLUDED.ilustracion, aplica_a=EXCLUDED.aplica_a, crono_duracion_segundos=EXCLUDED.crono_duracion_segundos,
  crono_ritmo_min=EXCLUDED.crono_ritmo_min, crono_ritmo_max=EXCLUDED.crono_ritmo_max;
INSERT INTO tecnica (id, nombre, categoria, urgente, advertencia, ilustracion, aplica_a, crono_duracion_segundos, crono_ritmo_min, crono_ritmo_max)
VALUES ('tec-desmayo', 'Desmayo o pérdida de conocimiento', 'otro', false, 'Si no recupera el conocimiento en 1 minuto, llama al 123 e inicia RCP.', 'desmayo', '{adulto,nino,bebe}'::grupo_edad[], NULL,NULL,NULL)
ON CONFLICT (id) DO UPDATE SET nombre=EXCLUDED.nombre, categoria=EXCLUDED.categoria, urgente=EXCLUDED.urgente, advertencia=EXCLUDED.advertencia,
  ilustracion=EXCLUDED.ilustracion, aplica_a=EXCLUDED.aplica_a, crono_duracion_segundos=EXCLUDED.crono_duracion_segundos,
  crono_ritmo_min=EXCLUDED.crono_ritmo_min, crono_ritmo_max=EXCLUDED.crono_ritmo_max;

DELETE FROM paso_tecnica WHERE tecnica_id IN ('tec-rcp','tec-atragantamiento','tec-hemorragia','tec-quemadura','tec-herida-leve','tec-inmovilizacion','tec-desmayo');
INSERT INTO paso_tecnica (tecnica_id, orden, titulo, instruccion, solo_edad) VALUES
('tec-rcp', 1, 'Verifica la escena', 'Comprueba que el lugar sea seguro y que la persona no responde ni respira con normalidad.', NULL),
('tec-rcp', 2, 'Pide ayuda', 'Llama al 123 (o pide a alguien que lo haga) y pide un desfibrilador (DEA) si hay uno cerca.', NULL),
('tec-rcp', 3, 'Coloca las manos', 'En el centro del pecho, una sobre otra.', '{adulto,nino}'::grupo_edad[]),
('tec-rcp', 3, 'Usa dos dedos', 'En el centro del pecho del bebé, con dos dedos.', '{bebe}'::grupo_edad[]),
('tec-rcp', 4, 'Comprime fuerte y rápido', 'Brazos rectos. De 100 a 120 compresiones por minuto; en adultos, de 5 a 6 cm de profundidad.', '{adulto,nino}'::grupo_edad[]),
('tec-rcp', 4, 'Comprime suavemente', 'De 100 a 120 compresiones por minuto, sin hundir demasiado el pecho del bebé.', '{bebe}'::grupo_edad[]),
('tec-rcp', 5, 'Deja que el pecho se eleve', 'Permite que el tórax se expanda completamente entre una compresión y otra.', NULL),
('tec-rcp', 6, 'Continúa sin interrumpir', 'No te detengas hasta que llegue la ayuda, llegue un DEA o la persona reaccione.', NULL),
('tec-atragantamiento', 1, 'Evalúa si puede toser', 'Si la persona puede toser o hablar, anímala a seguir tosiendo.', NULL),
('tec-atragantamiento', 2, 'Pide ayuda', 'Si no puede respirar, toser ni hablar, llama al 123 o pide a alguien que lo haga.', NULL),
('tec-atragantamiento', 3, 'Golpes y compresiones', 'Da 5 golpes fuertes en la espalda, entre los omóplatos, y luego 5 compresiones en la parte alta del abdomen. Alterna ambos.', '{adulto,nino}'::grupo_edad[]),
('tec-atragantamiento', 3, 'Golpes y compresiones en el pecho', 'Con el bebé boca abajo sobre tu antebrazo, da 5 golpes en la espalda; luego voltéalo y haz 5 compresiones en el pecho con dos dedos. No hagas compresiones abdominales.', '{bebe}'::grupo_edad[]),
('tec-atragantamiento', 4, 'Si pierde el conocimiento', 'Inicia RCP.', NULL),
('tec-hemorragia', 1, 'Protege tus manos', 'Comprueba que el lugar sea seguro y, si puedes, usa guantes o una bolsa.', NULL),
('tec-hemorragia', 2, 'Presiona la herida', 'Presiona directamente la herida con un paño limpio.', NULL),
('tec-hemorragia', 3, 'No retires el paño', 'Si el paño se empapa, no lo retires: pon otro encima y sigue presionando.', NULL),
('tec-hemorragia', 4, 'Llama al 123', 'Mantén la presión hasta que llegue la ayuda.', NULL),
('tec-quemadura', 1, 'Aleja la fuente de calor', 'Aleja a la persona de la fuente de calor.', NULL),
('tec-quemadura', 2, 'Enfría con agua', 'Enfría la zona con agua fresca corriente durante 10 a 20 minutos. No uses hielo.', NULL),
('tec-quemadura', 3, 'No revientes las ampollas', 'No apliques cremas ni remedios caseros.', NULL),
('tec-quemadura', 4, 'Cubre la quemadura', 'Cubre con una gasa limpia y busca atención médica si es necesario.', NULL),
('tec-herida-leve', 1, 'Limpia la herida', 'Lávate las manos y limpia la herida con agua y jabón.', NULL),
('tec-herida-leve', 2, 'Detén el sangrado', 'Si sangra, presiona suavemente con un paño limpio hasta que pare.', NULL),
('tec-herida-leve', 3, 'Cubre y vigila', 'Cubre con una gasa o venda limpia y vigila si aparece enrojecimiento, pus o fiebre.', NULL),
('tec-inmovilizacion', 1, 'No muevas la zona', 'No muevas la zona lesionada ni intentes alinear el hueso.', NULL),
('tec-inmovilizacion', 2, 'Inmoviliza', 'Inmoviliza la zona en la posición en que está, con una férula improvisada (cartón o revista) y una venda.', NULL),
('tec-inmovilizacion', 3, 'Busca atención médica', 'Llama al 123 si hay deformidad evidente, sangrado o dolor intenso.', NULL),
('tec-desmayo', 1, 'Verifica la escena', 'Comprueba que el lugar sea seguro y que la persona respira.', NULL),
('tec-desmayo', 2, 'Acuesta y eleva las piernas', 'Acuéstala boca arriba, eleva sus piernas y afloja la ropa ajustada.', NULL),
('tec-desmayo', 3, 'Si no reacciona', 'Si no recupera el conocimiento en 1 minuto o no respira con normalidad, llama al 123 e inicia RCP.', NULL);

INSERT INTO situacion (id, tipo, descripcion, nivel_urgencia, tecnica_id) VALUES ('sit-paro', 'paro cardiorrespiratorio', 'La persona no responde y no respira con normalidad', 'alta', 'tec-rcp')
ON CONFLICT (id) DO UPDATE SET tipo=EXCLUDED.tipo, descripcion=EXCLUDED.descripcion, nivel_urgencia=EXCLUDED.nivel_urgencia, tecnica_id=EXCLUDED.tecnica_id;
INSERT INTO situacion (id, tipo, descripcion, nivel_urgencia, tecnica_id) VALUES ('sit-atragantamiento', 'atragantamiento', 'Algo obstruye la vía aérea', 'alta', 'tec-atragantamiento')
ON CONFLICT (id) DO UPDATE SET tipo=EXCLUDED.tipo, descripcion=EXCLUDED.descripcion, nivel_urgencia=EXCLUDED.nivel_urgencia, tecnica_id=EXCLUDED.tecnica_id;
INSERT INTO situacion (id, tipo, descripcion, nivel_urgencia, tecnica_id) VALUES ('sit-hemorragia', 'hemorragia', 'Sangrado abundante que no se detiene', 'alta', 'tec-hemorragia')
ON CONFLICT (id) DO UPDATE SET tipo=EXCLUDED.tipo, descripcion=EXCLUDED.descripcion, nivel_urgencia=EXCLUDED.nivel_urgencia, tecnica_id=EXCLUDED.tecnica_id;
INSERT INTO situacion (id, tipo, descripcion, nivel_urgencia, tecnica_id) VALUES ('sit-perdida-conocimiento', 'perdida de conocimiento', 'Pérdida de conocimiento prolongada', 'alta', 'tec-desmayo')
ON CONFLICT (id) DO UPDATE SET tipo=EXCLUDED.tipo, descripcion=EXCLUDED.descripcion, nivel_urgencia=EXCLUDED.nivel_urgencia, tecnica_id=EXCLUDED.tecnica_id;
INSERT INTO situacion (id, tipo, descripcion, nivel_urgencia, tecnica_id) VALUES ('sit-dolor-pecho', 'dolor en el pecho', 'Dolor intenso u opresión en el pecho', 'alta', NULL)
ON CONFLICT (id) DO UPDATE SET tipo=EXCLUDED.tipo, descripcion=EXCLUDED.descripcion, nivel_urgencia=EXCLUDED.nivel_urgencia, tecnica_id=EXCLUDED.tecnica_id;
INSERT INTO situacion (id, tipo, descripcion, nivel_urgencia, tecnica_id) VALUES ('sit-quemadura-extensa', 'quemadura', 'Quemadura extensa o en zonas delicadas', 'media', 'tec-quemadura')
ON CONFLICT (id) DO UPDATE SET tipo=EXCLUDED.tipo, descripcion=EXCLUDED.descripcion, nivel_urgencia=EXCLUDED.nivel_urgencia, tecnica_id=EXCLUDED.tecnica_id;
INSERT INTO situacion (id, tipo, descripcion, nivel_urgencia, tecnica_id) VALUES ('sit-fractura', 'fractura', 'Sospecha de hueso roto', 'media', 'tec-inmovilizacion')
ON CONFLICT (id) DO UPDATE SET tipo=EXCLUDED.tipo, descripcion=EXCLUDED.descripcion, nivel_urgencia=EXCLUDED.nivel_urgencia, tecnica_id=EXCLUDED.tecnica_id;
INSERT INTO situacion (id, tipo, descripcion, nivel_urgencia, tecnica_id) VALUES ('sit-desmayo', 'desmayo', 'Desmayo breve con recuperación', 'media', 'tec-desmayo')
ON CONFLICT (id) DO UPDATE SET tipo=EXCLUDED.tipo, descripcion=EXCLUDED.descripcion, nivel_urgencia=EXCLUDED.nivel_urgencia, tecnica_id=EXCLUDED.tecnica_id;
INSERT INTO situacion (id, tipo, descripcion, nivel_urgencia, tecnica_id) VALUES ('sit-quemadura-leve', 'quemadura', 'Quemadura pequeña y superficial', 'leve', 'tec-quemadura')
ON CONFLICT (id) DO UPDATE SET tipo=EXCLUDED.tipo, descripcion=EXCLUDED.descripcion, nivel_urgencia=EXCLUDED.nivel_urgencia, tecnica_id=EXCLUDED.tecnica_id;
INSERT INTO situacion (id, tipo, descripcion, nivel_urgencia, tecnica_id) VALUES ('sit-raspon', 'herida', 'Raspón o corte pequeño', 'leve', 'tec-herida-leve')
ON CONFLICT (id) DO UPDATE SET tipo=EXCLUDED.tipo, descripcion=EXCLUDED.descripcion, nivel_urgencia=EXCLUDED.nivel_urgencia, tecnica_id=EXCLUDED.tecnica_id;

DELETE FROM situacion_sintoma WHERE situacion_id IN ('sit-paro','sit-atragantamiento','sit-hemorragia','sit-perdida-conocimiento','sit-dolor-pecho','sit-quemadura-extensa','sit-fractura','sit-desmayo','sit-quemadura-leve','sit-raspon');
INSERT INTO situacion_sintoma (situacion_id, posicion, sintoma) VALUES
('sit-paro', 1, 'no respira'),
('sit-paro', 2, 'no responde'),
('sit-paro', 3, 'sin pulso'),
('sit-paro', 4, 'no reacciona'),
('sit-atragantamiento', 1, 'se atraganto'),
('sit-atragantamiento', 2, 'atragantado'),
('sit-atragantamiento', 3, 'no puede respirar'),
('sit-atragantamiento', 4, 'no puede hablar'),
('sit-atragantamiento', 5, 'se ahoga'),
('sit-hemorragia', 1, 'sangra mucho'),
('sit-hemorragia', 2, 'hemorragia'),
('sit-hemorragia', 3, 'sangrado abundante'),
('sit-hemorragia', 4, 'no deja de sangrar'),
('sit-perdida-conocimiento', 1, 'perdio el conocimiento'),
('sit-perdida-conocimiento', 2, 'no despierta'),
('sit-perdida-conocimiento', 3, 'inconsciente'),
('sit-dolor-pecho', 1, 'dolor en el pecho'),
('sit-dolor-pecho', 2, 'dolor de pecho'),
('sit-dolor-pecho', 3, 'presion en el pecho'),
('sit-quemadura-extensa', 1, 'quemadura grande'),
('sit-quemadura-extensa', 2, 'quemadura extensa'),
('sit-quemadura-extensa', 3, 'quemadura en la cara'),
('sit-quemadura-extensa', 4, 'ampollas grandes'),
('sit-fractura', 1, 'fractura'),
('sit-fractura', 2, 'hueso roto'),
('sit-fractura', 3, 'deformidad'),
('sit-fractura', 4, 'no puede mover el brazo'),
('sit-fractura', 5, 'no puede mover la pierna'),
('sit-desmayo', 1, 'se desmayo'),
('sit-desmayo', 2, 'desmayo'),
('sit-desmayo', 3, 'mareo fuerte'),
('sit-quemadura-leve', 1, 'quemadura pequena'),
('sit-quemadura-leve', 2, 'quemadura leve'),
('sit-quemadura-leve', 3, 'me queme'),
('sit-raspon', 1, 'raspon'),
('sit-raspon', 2, 'rasguno'),
('sit-raspon', 3, 'corte pequeno'),
('sit-raspon', 4, 'herida pequena');

INSERT INTO numero_emergencia (id, nombre, numero, servicio, cobertura, orden) VALUES ('num-123', 'Línea de emergencias', '123', 'Emergencias generales', 'Nacional', 1)
ON CONFLICT (id) DO UPDATE SET nombre=EXCLUDED.nombre, numero=EXCLUDED.numero, servicio=EXCLUDED.servicio, cobertura=EXCLUDED.cobertura, orden=EXCLUDED.orden;
INSERT INTO numero_emergencia (id, nombre, numero, servicio, cobertura, orden) VALUES ('num-137', 'Línea 137', '137', 'Orientación y urgencias en salud', 'Bogotá (Secretaría Distrital de Salud)', 2)
ON CONFLICT (id) DO UPDATE SET nombre=EXCLUDED.nombre, numero=EXCLUDED.numero, servicio=EXCLUDED.servicio, cobertura=EXCLUDED.cobertura, orden=EXCLUDED.orden;
INSERT INTO numero_emergencia (id, nombre, numero, servicio, cobertura, orden) VALUES ('num-119', 'Bomberos', '119', 'Bomberos', 'Nacional', 3)
ON CONFLICT (id) DO UPDATE SET nombre=EXCLUDED.nombre, numero=EXCLUDED.numero, servicio=EXCLUDED.servicio, cobertura=EXCLUDED.cobertura, orden=EXCLUDED.orden;

INSERT INTO unidad (id, titulo, tecnica_id, orden) VALUES ('u1', 'Unidad 1: Heridas y cortes', 'tec-herida-leve', 1)
ON CONFLICT (id) DO UPDATE SET titulo=EXCLUDED.titulo, tecnica_id=EXCLUDED.tecnica_id;
INSERT INTO unidad (id, titulo, tecnica_id, orden) VALUES ('u2', 'Unidad 2: Quemaduras', 'tec-quemadura', 2)
ON CONFLICT (id) DO UPDATE SET titulo=EXCLUDED.titulo, tecnica_id=EXCLUDED.tecnica_id;
INSERT INTO unidad (id, titulo, tecnica_id, orden) VALUES ('u3', 'Unidad 3: Atragantamiento', 'tec-atragantamiento', 3)
ON CONFLICT (id) DO UPDATE SET titulo=EXCLUDED.titulo, tecnica_id=EXCLUDED.tecnica_id;
INSERT INTO unidad (id, titulo, tecnica_id, orden) VALUES ('u4', 'Unidad 4: RCP', 'tec-rcp', 4)
ON CONFLICT (id) DO UPDATE SET titulo=EXCLUDED.titulo, tecnica_id=EXCLUDED.tecnica_id;

INSERT INTO leccion (id, unidad_id, titulo, duracion_min, xp, orden) VALUES ('u1-l1', 'u1', 'Reconocer una herida', 4, 20, 1)
ON CONFLICT (id) DO UPDATE SET titulo=EXCLUDED.titulo, duracion_min=EXCLUDED.duracion_min, xp=EXCLUDED.xp, orden=EXCLUDED.orden;
INSERT INTO leccion (id, unidad_id, titulo, duracion_min, xp, orden) VALUES ('u1-l2', 'u1', 'El botiquín esencial', 3, 20, 2)
ON CONFLICT (id) DO UPDATE SET titulo=EXCLUDED.titulo, duracion_min=EXCLUDED.duracion_min, xp=EXCLUDED.xp, orden=EXCLUDED.orden;
INSERT INTO leccion (id, unidad_id, titulo, duracion_min, xp, orden) VALUES ('u1-l3', 'u1', 'Repaso de la unidad', 5, 20, 3)
ON CONFLICT (id) DO UPDATE SET titulo=EXCLUDED.titulo, duracion_min=EXCLUDED.duracion_min, xp=EXCLUDED.xp, orden=EXCLUDED.orden;
INSERT INTO leccion (id, unidad_id, titulo, duracion_min, xp, orden) VALUES ('u2-l1', 'u2', 'Tipos de quemaduras', 4, 20, 1)
ON CONFLICT (id) DO UPDATE SET titulo=EXCLUDED.titulo, duracion_min=EXCLUDED.duracion_min, xp=EXCLUDED.xp, orden=EXCLUDED.orden;
INSERT INTO leccion (id, unidad_id, titulo, duracion_min, xp, orden) VALUES ('u2-l2', 'u2', 'Reconocer los riesgos', 5, 20, 2)
ON CONFLICT (id) DO UPDATE SET titulo=EXCLUDED.titulo, duracion_min=EXCLUDED.duracion_min, xp=EXCLUDED.xp, orden=EXCLUDED.orden;
INSERT INTO leccion (id, unidad_id, titulo, duracion_min, xp, orden) VALUES ('u2-l3', 'u2', 'Repaso de la unidad', 3, 20, 3)
ON CONFLICT (id) DO UPDATE SET titulo=EXCLUDED.titulo, duracion_min=EXCLUDED.duracion_min, xp=EXCLUDED.xp, orden=EXCLUDED.orden;
INSERT INTO leccion (id, unidad_id, titulo, duracion_min, xp, orden) VALUES ('u3-l1', 'u3', 'Reconocer las señales', 4, 20, 1)
ON CONFLICT (id) DO UPDATE SET titulo=EXCLUDED.titulo, duracion_min=EXCLUDED.duracion_min, xp=EXCLUDED.xp, orden=EXCLUDED.orden;
INSERT INTO leccion (id, unidad_id, titulo, duracion_min, xp, orden) VALUES ('u3-l2', 'u3', 'Situaciones cotidianas', 5, 20, 2)
ON CONFLICT (id) DO UPDATE SET titulo=EXCLUDED.titulo, duracion_min=EXCLUDED.duracion_min, xp=EXCLUDED.xp, orden=EXCLUDED.orden;
INSERT INTO leccion (id, unidad_id, titulo, duracion_min, xp, orden) VALUES ('u3-l3', 'u3', 'Repaso de la unidad', 3, 20, 3)
ON CONFLICT (id) DO UPDATE SET titulo=EXCLUDED.titulo, duracion_min=EXCLUDED.duracion_min, xp=EXCLUDED.xp, orden=EXCLUDED.orden;
INSERT INTO leccion (id, unidad_id, titulo, duracion_min, xp, orden) VALUES ('u4-l1', 'u4', 'Conceptos esenciales', 5, 20, 1)
ON CONFLICT (id) DO UPDATE SET titulo=EXCLUDED.titulo, duracion_min=EXCLUDED.duracion_min, xp=EXCLUDED.xp, orden=EXCLUDED.orden;
INSERT INTO leccion (id, unidad_id, titulo, duracion_min, xp, orden) VALUES ('u4-l2', 'u4', 'Conocer el DEA', 4, 20, 2)
ON CONFLICT (id) DO UPDATE SET titulo=EXCLUDED.titulo, duracion_min=EXCLUDED.duracion_min, xp=EXCLUDED.xp, orden=EXCLUDED.orden;
INSERT INTO leccion (id, unidad_id, titulo, duracion_min, xp, orden) VALUES ('u4-l3', 'u4', 'Repaso de la unidad', 3, 20, 3)
ON CONFLICT (id) DO UPDATE SET titulo=EXCLUDED.titulo, duracion_min=EXCLUDED.duracion_min, xp=EXCLUDED.xp, orden=EXCLUDED.orden;

INSERT INTO ranking_rival_demo (nombre, xp_semana) VALUES ('Camila R.', 320) ON CONFLICT (nombre) DO UPDATE SET xp_semana=EXCLUDED.xp_semana;
INSERT INTO ranking_rival_demo (nombre, xp_semana) VALUES ('Diego P.', 280) ON CONFLICT (nombre) DO UPDATE SET xp_semana=EXCLUDED.xp_semana;
INSERT INTO ranking_rival_demo (nombre, xp_semana) VALUES ('Sofía L.', 210) ON CONFLICT (nombre) DO UPDATE SET xp_semana=EXCLUDED.xp_semana;

COMMIT;

-- Verificación: debe mostrar 7 técnicas, 10 situaciones, 3 números, 4 unidades, 12 lecciones y 3 rivales.
SELECT (SELECT count(*) FROM tecnica) AS tecnicas, (SELECT count(*) FROM situacion) AS situaciones,
       (SELECT count(*) FROM numero_emergencia) AS numeros, (SELECT count(*) FROM unidad) AS unidades,
       (SELECT count(*) FROM leccion) AS lecciones, (SELECT count(*) FROM ranking_rival_demo) AS rivales;
