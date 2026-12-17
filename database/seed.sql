-- =============================================================================
-- DATOS SEMILLA (SEED DATA) - Sistema de Gestión de Biblioteca Digital
-- =============================================================================

USE biblioteca_digital;

-- Desactivar temporalmente revisión de llaves foráneas para reinicio limpio
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE penalizaciones;
TRUNCATE TABLE prestamos;
TRUNCATE TABLE libros;
TRUNCATE TABLE usuarios;
SET FOREIGN_KEY_CHECKS = 1;

-- -----------------------------------------------------------------------------
-- 1. USUARIOS (Persona 1)
-- -----------------------------------------------------------------------------
INSERT INTO usuarios (id_usuario, nombre, correo, contrasena, rol, estado, fecha_registro) VALUES
(1, 'Administrador General', 'admin@biblioteca.com', 'scrypt$16384$8$1$YmlibGlvdGVjYS1kZW1vLXNhbHQtMjAyNi0x$xkgA6V4IzsX8gzWpE35IyXMVjFXfmcIuJXmc7MUqETrhPHNX0ljpEVW5T0RTMRrKILauwxyQyJdAy1HbeXr4EQ==', 'ADMIN', 'ACTIVO', NOW()),
(2, 'Maria Rodriguez (Bibliotecaria)', 'maria.bibliotecaria@biblioteca.com', 'scrypt$16384$8$1$YmlibGlvdGVjYS1kZW1vLXNhbHQtMjAyNi0y$L1xlYRKQG7CLCnLKhVF86ExJJT5fXx4UYF3vJvdl4fuWh/sCnh/4fqgI+NNW6O+B+tsUUcJqeJHrx4o4c7jhjg==', 'BIBLIOTECARIO', 'ACTIVO', NOW()),
(3, 'Juan Perez (Lector)', 'juan.perez@universidad.edu.ec', 'scrypt$16384$8$1$YmlibGlvdGVjYS1kZW1vLXNhbHQtMjAyNi0z$q+UF3sxYreHlmfmKREonFqT0/AfGjekURt1ADP3o2eyT6VD48xVcfwW0V0hySgT82/bYAQDfHVetgLl+wG9f2A==', 'LECTOR', 'ACTIVO', NOW()),
(4, 'Ana Gomez (Lector)', 'ana.gomez@universidad.edu.ec', 'scrypt$16384$8$1$YmlibGlvdGVjYS1kZW1vLXNhbHQtMjAyNi00$ubWYFayHP3YShwupMmKjnqPztgqRk71Gg3Wkuu2K+1165kI0+KzsYasa9Q+898nwxVCjb02iqjPKtFIbNuVmKg==', 'LECTOR', 'ACTIVO', NOW()),
(5, 'Carlos Mora (Suspendido)', 'carlos.mora@universidad.edu.ec', 'scrypt$16384$8$1$YmlibGlvdGVjYS1kZW1vLXNhbHQtMjAyNi01$BGlTnuthobrGfGLAHqTFN9z1Hs1Bxyx2MM94l2ttcqvd5MV3/Uns6r+xbYjaen1WzTdoxDAfPGKZ0GEsQn9ptg==', 'LECTOR', 'SUSPENDIDO', NOW());

-- -----------------------------------------------------------------------------
-- 2. LIBROS (Persona 2)
-- -----------------------------------------------------------------------------
INSERT INTO libros (id_libro, titulo, autor, isbn, categoria, descripcion, archivo_url, licencias_totales, licencias_disponibles, estado, fecha_registro) VALUES
(1, 'Clean Code: A Handbook of Agile Software Craftsmanship', 'Robert C. Martin', '978-0132350884', 'Ingeniería de Software', 'Reglas y mejores prácticas para escribir código limpio, mantenible y legible.', 'https://biblioteca-digital.local/libros/clean-code.pdf', 5, 4, 'DISPONIBLE', NOW()),
(2, 'Design Patterns: Elements of Reusable Object-Oriented Software', 'Erich Gamma et al.', '978-0201633610', 'Arquitectura de Software', 'Catálogo esencial de patrones de diseño clásicos en programación orientada a objetos.', 'https://biblioteca-digital.local/libros/design-patterns.pdf', 3, 2, 'DISPONIBLE', NOW()),
(3, 'JavaScript: The Definitive Guide (7th Edition)', 'David Flanagan', '978-1491952023', 'Programación Web', 'Guía completa y exhaustiva del lenguaje JavaScript para desarrollo frontend y backend.', 'https://biblioteca-digital.local/libros/js-definitive.pdf', 4, 3, 'DISPONIBLE', NOW()),
(4, 'Introducción a los Algoritmos', 'Thomas H. Cormen', '978-0262033848', 'Ciencias de la Computación', 'Texto de referencia universitario sobre estructuras de datos y algoritmos avanzados.', 'https://biblioteca-digital.local/libros/algoritmos.pdf', 2, 0, 'AGOTADO', NOW()),
(5, 'Base de Datos: Conceptos Fundamentales', 'Abraham Silberschatz', '978-0073523323', 'Bases de Datos', 'Fundamentos de diseño relacional, SQL, normalización y motores transaccionales.', 'https://biblioteca-digital.local/libros/databases.pdf', 5, 5, 'DISPONIBLE', NOW());

-- -----------------------------------------------------------------------------
-- 3. PRESTAMOS (Persona 3)
-- -----------------------------------------------------------------------------
INSERT INTO prestamos (id_prestamo, id_usuario, id_libro, fecha_prestamo, fecha_devolucion_prevista, fecha_devolucion_real, estado) VALUES
-- Préstamo 1: Activo y vigente (a tiempo)
(1, 3, 1, DATE_SUB(CURDATE(), INTERVAL 3 DAY), DATE_ADD(CURDATE(), INTERVAL 4 DAY), NULL, 'ACTIVO'),
-- Préstamo 2: Devuelto a tiempo
(2, 4, 2, DATE_SUB(CURDATE(), INTERVAL 14 DAY), DATE_SUB(CURDATE(), INTERVAL 7 DAY), DATE_SUB(CURDATE(), INTERVAL 8 DAY), 'DEVUELTO'),
-- Préstamo 3: Vencido (en mora para disparar penalización)
(3, 3, 3, DATE_SUB(CURDATE(), INTERVAL 20 DAY), DATE_SUB(CURDATE(), INTERVAL 10 DAY), NULL, 'ACTIVO'),
-- Préstamo 4: Vencido y con libro agotado
(4, 5, 4, DATE_SUB(CURDATE(), INTERVAL 30 DAY), DATE_SUB(CURDATE(), INTERVAL 15 DAY), NULL, 'ACTIVO');

-- -----------------------------------------------------------------------------
-- 4. PENALIZACIONES (Persona 4)
-- -----------------------------------------------------------------------------
INSERT INTO penalizaciones (id_penalizacion, id_prestamo, motivo, monto, fecha_penalizacion, estado_pago) VALUES
-- Penalización por el préstamo 3 con mora de 10 días
(1, 3, 'Retraso de 10 días en la devolución del libro JavaScript The Definitive Guide', 5.00, DATE_SUB(CURDATE(), INTERVAL 5 DAY), 'PENDIENTE'),
-- Penalización previa ya pagada por Juan Perez
(2, 2, 'Devolución extemporánea con leve daño en portada digital', 2.50, DATE_SUB(CURDATE(), INTERVAL 8 DAY), 'PAGADO'),
-- Penalización de usuario suspendido
(3, 4, 'Mora crítica superior a 15 días en libro de Algoritmos', 12.00, DATE_SUB(CURDATE(), INTERVAL 10 DAY), 'PENDIENTE');
