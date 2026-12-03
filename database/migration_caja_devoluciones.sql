-- ============================================================================
--  TECHZONE - Migracion: Caja, Devoluciones y Notas de Credito
--  Ejecutar UNA sola vez sobre la base `proyecto` ya existente (MySQL 8.0+).
--  Es idempotente: usa CREATE TABLE IF NOT EXISTS.
--
--  Estas tablas respaldan las entidades JPA:
--    Caja, MovimientoCaja, Devolucion, DevolucionItem, NotaCredito
-- ============================================================================

USE proyecto;

-- Turno de caja de un empleado (VENDEDOR / ADMIN / SUPER_ADMIN).
CREATE TABLE IF NOT EXISTS caja (
    id_caja         BIGINT         NOT NULL AUTO_INCREMENT,
    id_usuario      INT            NOT NULL,
    fecha_apertura  DATETIME       NOT NULL,
    fecha_cierre    DATETIME       NULL,
    monto_inicial   DECIMAL(10, 2) NOT NULL,
    monto_declarado DECIMAL(10, 2) NULL,
    monto_esperado  DECIMAL(10, 2) NULL,
    diferencia      DECIMAL(10, 2) NULL,
    estado          VARCHAR(15)    NOT NULL,
    observaciones   VARCHAR(255)   NULL,
    PRIMARY KEY (id_caja),
    KEY idx_caja_usuario_estado (id_usuario, estado),
    KEY idx_caja_fecha_apertura (fecha_apertura),
    CONSTRAINT fk_caja_usuario FOREIGN KEY (id_usuario)
        REFERENCES usuario (id_usuario)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Ingresos / egresos manuales o generados por devoluciones en efectivo.
CREATE TABLE IF NOT EXISTS movimiento_caja (
    id_movimiento BIGINT         NOT NULL AUTO_INCREMENT,
    id_caja       BIGINT         NOT NULL,
    tipo          VARCHAR(10)    NOT NULL,
    monto         DECIMAL(10, 2) NOT NULL,
    concepto      VARCHAR(120)   NOT NULL,
    referencia    VARCHAR(36)    NULL,
    fecha         DATETIME       NOT NULL,
    PRIMARY KEY (id_movimiento),
    KEY idx_movimiento_caja (id_caja),
    CONSTRAINT fk_movimiento_caja FOREIGN KEY (id_caja)
        REFERENCES caja (id_caja)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Cabecera de la devolucion (una venta puede tener varias devoluciones).
CREATE TABLE IF NOT EXISTS devolucion (
    id_devolucion BIGINT         NOT NULL AUTO_INCREMENT,
    id_venta      VARCHAR(36)    NOT NULL,
    id_usuario    INT            NOT NULL,
    motivo        VARCHAR(255)   NOT NULL,
    monto         DECIMAL(10, 2) NOT NULL,
    fecha_registro DATETIME      NOT NULL,
    estado        VARCHAR(15)    NOT NULL,
    observaciones VARCHAR(255)   NULL,
    PRIMARY KEY (id_devolucion),
    KEY idx_devolucion_venta (id_venta),
    KEY idx_devolucion_fecha (fecha_registro),
    CONSTRAINT fk_devolucion_venta FOREIGN KEY (id_venta)
        REFERENCES venta (id_venta),
    CONSTRAINT fk_devolucion_usuario FOREIGN KEY (id_usuario)
        REFERENCES usuario (id_usuario)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Detalle de productos devueltos.
CREATE TABLE IF NOT EXISTS devolucion_item (
    id_item         BIGINT         NOT NULL AUTO_INCREMENT,
    id_devolucion   BIGINT         NOT NULL,
    id_producto     INT            NOT NULL,
    cantidad        INT            NOT NULL,
    precio_unitario DECIMAL(10, 2) NOT NULL,
    subtotal        DECIMAL(10, 2) NOT NULL,
    PRIMARY KEY (id_item),
    KEY idx_item_devolucion (id_devolucion),
    KEY idx_item_producto (id_producto),
    CONSTRAINT fk_item_devolucion FOREIGN KEY (id_devolucion)
        REFERENCES devolucion (id_devolucion),
    CONSTRAINT fk_item_producto FOREIGN KEY (id_producto)
        REFERENCES producto (id_producto)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Nota de credito SUNAT asociada a la devolucion.
CREATE TABLE IF NOT EXISTS nota_credito (
    id_nota_credito BIGINT         NOT NULL AUTO_INCREMENT,
    serie           VARCHAR(4)     NOT NULL,
    correlativo     INT            NOT NULL,
    numero          VARCHAR(20)    NOT NULL,
    id_venta        VARCHAR(36)    NOT NULL,
    id_devolucion   BIGINT         NOT NULL,
    total           DECIMAL(10, 2) NOT NULL,
    motivo          VARCHAR(255)   NOT NULL,
    fecha_emision   DATETIME       NOT NULL,
    estado          VARCHAR(15)    NOT NULL,
    PRIMARY KEY (id_nota_credito),
    UNIQUE KEY uk_nota_credito_numero (numero),
    KEY idx_nota_venta (id_venta),
    KEY idx_nota_devolucion (id_devolucion),
    CONSTRAINT fk_nota_venta FOREIGN KEY (id_venta)
        REFERENCES venta (id_venta),
    CONSTRAINT fk_nota_devolucion FOREIGN KEY (id_devolucion)
        REFERENCES devolucion (id_devolucion)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
