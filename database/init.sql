-- =============================================================================
-- BASE DE DATOS: Sistema de Gestión de Biblioteca Digital / Préstamos
-- =============================================================================

CREATE DATABASE IF NOT EXISTS biblioteca_digital CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE biblioteca_digital;

-- -----------------------------------------------------------------------------
-- 1. TABLA: USUARIOS (Responsable: Persona 1)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS usuarios (
    id_usuario INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    correo VARCHAR(150) NOT NULL UNIQUE,
    contrasena VARCHAR(255) NOT NULL,
    rol ENUM('ADMIN', 'BIBLIOTECARIO', 'LECTOR') NOT NULL DEFAULT 'LECTOR',
    estado ENUM('ACTIVO', 'INACTIVO', 'SUSPENDIDO') NOT NULL DEFAULT 'ACTIVO',
    fecha_registro TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 2. TABLA: LIBROS (Responsable: Persona 2)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS libros (
    id_libro INT AUTO_INCREMENT PRIMARY KEY,
    titulo VARCHAR(200) NOT NULL,
    autor VARCHAR(150) NOT NULL,
    isbn VARCHAR(20) NOT NULL UNIQUE,
    categoria VARCHAR(100) NOT NULL,
    descripcion TEXT,
    archivo_url VARCHAR(500),
    licencias_totales INT NOT NULL DEFAULT 1,
    licencias_disponibles INT NOT NULL DEFAULT 1,
    estado ENUM('DISPONIBLE', 'AGOTADO', 'DESCATALOGADO') NOT NULL DEFAULT 'DISPONIBLE',
    fecha_registro TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 3. TABLA: PRESTAMOS (Responsable: Persona 3)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS prestamos (
    id_prestamo INT AUTO_INCREMENT PRIMARY KEY,
    id_usuario INT NOT NULL,
    id_libro INT NOT NULL,
    fecha_prestamo DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_devolucion_prevista DATE NOT NULL,
    fecha_devolucion_real DATE NULL,
    estado ENUM('ACTIVO', 'DEVUELTO', 'VENCIDO') NOT NULL DEFAULT 'ACTIVO',
    CONSTRAINT fk_prestamos_usuario FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_prestamos_libro FOREIGN KEY (id_libro) REFERENCES libros(id_libro) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 4. TABLA: PENALIZACIONES (Responsable: Persona 4)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS penalizaciones (
    id_penalizacion INT AUTO_INCREMENT PRIMARY KEY,
    id_prestamo INT NOT NULL,
    motivo VARCHAR(200) NOT NULL,
    monto DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    fecha_penalizacion DATE NOT NULL,
    estado_pago ENUM('PENDIENTE', 'PAGADO', 'CONDONADO') NOT NULL DEFAULT 'PENDIENTE',
    CONSTRAINT fk_penalizaciones_prestamo FOREIGN KEY (id_prestamo) REFERENCES prestamos(id_prestamo) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- Índices recomendados para optimización de consultas
CREATE INDEX idx_usuarios_correo ON usuarios(correo);
CREATE INDEX idx_libros_isbn ON libros(isbn);
CREATE INDEX idx_prestamos_usuario ON prestamos(id_usuario);
CREATE INDEX idx_prestamos_libro ON prestamos(id_libro);
CREATE INDEX idx_penalizaciones_prestamo ON penalizaciones(id_prestamo);
