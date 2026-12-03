-- Migración segura para una base proyecto existente. No borra registros.
USE proyecto;
SET @existe_rol = (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='usuario' AND COLUMN_NAME='rol');
SET @sql_rol = IF(@existe_rol=0, 'ALTER TABLE usuario ADD COLUMN rol VARCHAR(20) NOT NULL DEFAULT ''VENDEDOR''', 'SELECT 1');
PREPARE sentencia_rol FROM @sql_rol;
EXECUTE sentencia_rol;
DEALLOCATE PREPARE sentencia_rol;
-- La tabla usuario almacena empleados; los compradores se guardan en cliente.
UPDATE usuario SET rol='ADMIN' WHERE usuario='admin';
-- Corregir únicamente las cuentas de empleados precargadas por el script original.
UPDATE usuario SET rol='VENDEDOR' WHERE usuario IN ('luisg','anat','carlosr','mariaf','pedroc','luciam','jorgep','rosav','miguels','dianaq','joser','elenac','rauln','sofiah','fernandol') AND (rol IS NULL OR rol='CLIENTE');
SELECT usuario,rol FROM usuario ORDER BY rol,usuario;
