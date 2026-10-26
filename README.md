# Sistema de Gestión de Biblioteca Digital y Préstamos 📚

Backend modular desarrollado con **Node.js, Express, TypeScript, Jest y SonarQube** para un equipo de 4 desarrolladores con arquitectura limpia, desacoplamiento por capas y control riguroso de calidad.

---

## 👥 Asignación de Módulos por Desarrollador

| Desarrollador | Módulo | Entidad Principal | Responsabilidades | Ruta Base |
| :--- | :--- | :--- | :--- | :--- |
| **Persona 1** | `users` | `usuarios` | Autenticación, gestión de usuarios, roles (`ADMIN`, `BIBLIOTECARIO`, `LECTOR`) y estados. | `/api/v1/users` |
| **Persona 2** | `books` | `libros` | CRUD de catálogo, control de stock y licencias digitales, ISBN único, categorías. | `/api/v1/books` |
| **Persona 3** | `loans` | `prestamos` | Registro de entregas y devoluciones, control de fechas, detección de mora. | `/api/v1/loans` |
| **Persona 4** | `penalties` | `penalizaciones` | Cobros por mora, multas por daños y gestión de estado de pago (`PENDIENTE`, `PAGADO`, `CONDONADO`). | `/api/v1/penalties` |

> 📌 **Estrategia Git sin conflictos:** Cada desarrollador trabaja exclusivamente en su carpeta `src/modules/<modulo>/`. Nadie debe modificar directamente el módulo de un compañero. La integración se hace únicamente en `src/routes.ts`.

---

## 🏗️ Arquitectura de Carpetas por Módulo

Cada módulo sigue el principio de inversión de dependencias y responsabilidad única:

```text
src/modules/<nombre_modulo>/
├── controllers/          # Manejadores HTTP (Express Request/Response)
├── dto/                  # Data Transfer Objects (validación de entrada/salida)
├── models/               # Interfaces y tipos de dominio
├── repositories/         # Abstracción y acceso a base de datos (con interfaces)
├── services/             # Lógica de negocio pura (desacoplada del framework)
├── routes/               # Definición de endpoints Express del módulo
└── tests/                # Pruebas unitarias en Jest (mocks de repositorios)
```

---

## 🚀 Requisitos Previos

- **Node.js**: v18.0.0 o superior
- **MySQL**: v8.0 o MariaDB equivalente
- **SonarQube Scanner**: Instalado localmente o vía SonarQube CLI

---

## ⚙️ Instalación y Puesta en Marcha

### 1. Clonar el repositorio e instalar dependencias
```bash
git clone <url-del-repositorio>
cd Gestion_Biblioteca
npm install
```

### 2. Configurar variables de entorno
Crea un archivo `.env` basado en `.env.example`:
```bash
cp .env.example .env
```
Ajusta tus credenciales de base de datos MySQL en `.env`.

### 3. Crear las tablas en la Base de Datos
Ejecuta el script SQL ubicado en `database/init.sql` en tu cliente de MySQL favorito (MySQL Workbench, DBeaver, o consola):
```bash
mysql -u root -p < database/init.sql
```

### 4. Modo Desarrollo
```bash
npm run dev
```
El servidor arrancará en: `http://localhost:3000/api/v1`

---

## 🧪 Pruebas Unitarias y Cobertura (Requerimiento 70% Exacto)

El proyecto tiene configurado Jest con un **umbral estricto del 70%** (`coverageThreshold` en branches, functions, lines y statements). Si un cambio no cumple con esta cobertura mínima, el build fallará automáticamente.

```bash
# Ejecutar todas las pruebas
npm test

# Ejecutar pruebas y generar reporte de cobertura LCOV para SonarQube
npm run test:cov
```

El reporte se guardará en `coverage/lcov.info` y en formato navegable en `coverage/lcov-report/index.html`.

---

## 🔍 Análisis Estático con SonarQube

1. Asegúrate de tener SonarQube corriendo localmente (por ejemplo en `http://localhost:9000`).
2. Genera primero el reporte de cobertura:
   ```bash
   npm run test:cov
   ```
3. Ejecuta el scanner:
   ```bash
   sonar-scanner
   ```
4. Ingresa a la interfaz web de SonarQube para visualizar el Quality Gate, code smells, hotspots de seguridad y métricas de deuda técnica.

---

## 🧹 Linteo y Formateo de Código

```bash
# Verificar cumplimiento estricto de ESLint
npm run lint

# Corregir automáticamente problemas detectados
npm run lint:fix
```
