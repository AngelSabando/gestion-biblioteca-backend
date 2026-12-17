# Sistema de Gestión de Biblioteca Digital y Préstamos 📚

Backend modular desarrollado con **Node.js (JavaScript ES Modules), Express, Jest y SonarQube** para un equipo de 4 desarrolladores con arquitectura limpia, desacoplamiento por capas y control riguroso de calidad.

---

## 👥 Asignación de Módulos por Desarrollador

| Desarrollador | Módulo | Entidad Principal | Responsabilidades | Ruta Base |
| :--- | :--- | :--- | :--- | :--- |
| **Persona 1** | `users` | `usuarios` | Autenticación, gestión de usuarios, roles (`ADMIN`, `BIBLIOTECARIO`, `LECTOR`) y estados. | `/api/v1/users` |
| **Persona 2** | `books` | `libros` | CRUD de catálogo, control de stock y licencias digitales, ISBN único, categorías. | `/api/v1/books` |
| **Persona 3** | `loans` | `prestamos` | Registro de entregas y devoluciones, control de fechas, detección de mora. | `/api/v1/loans` |
| **Persona 4** | `penalties` | `penalizaciones` | Cobros por mora, multas por daños y gestión de estado de pago (`PENDIENTE`, `PAGADO`, `CONDONADO`). | `/api/v1/penalties` |

> 📌 **Estrategia Git sin conflictos:** Cada desarrollador trabaja exclusivamente en su carpeta `src/modules/<modulo>/`. Nadie debe modificar directamente el módulo de un compañero. La integración se hace únicamente en `src/routes.js`.

---

## 🏗️ Arquitectura de Carpetas por Módulo

Cada módulo sigue el principio de responsabilidad única e inversión de dependencias:

```text
src/modules/<nombre_modulo>/
├── controllers/          # Manejadores HTTP (Express Request/Response)
├── repositories/         # Acceso a base de datos MySQL con sentencias preparadas
├── services/             # Lógica de negocio pura (desacoplada del framework)
├── routes/               # Definición de endpoints Express del módulo
└── tests/                # Pruebas unitarias en Jest (mocks de repositorios)
```

---

## 🚀 Requisitos Previos

- **Node.js**: v18.0.0 o superior
- **MySQL**: v8.0 o MariaDB equivalente
- **SonarQube Scanner**: Instalado localmente en `http://localhost:9000`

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
Ejecuta el script SQL ubicado en `database/init.sql` en tu cliente de MySQL favorito:
```bash
mysql -u root -p < database/init.sql
```

### 4. Modo Desarrollo
```bash
npm run dev
```
El servidor arrancará en:
- **Interfaz Frontend (UI):** `http://localhost:3000/`
- **API REST v1:** `http://localhost:3000/api/v1`

---

## 🖥️ Interfaz Frontend para Pruebas de UI

El servidor Express sirve automáticamente una interfaz web básica y modular desde la carpeta `public/`, diseñada para facilitar pruebas manuales y automatizadas de interfaz (Playwright, Cypress, Selenium, etc.).

### Módulos disponibles en la UI
- **Resumen (`#dashboard`):** Verificación de estado `/api/v1/health`, indicadores KPI y tabla de préstamos en mora.
- **Usuarios (`#users`):** Registro con validación, búsqueda de perfil por ID, filtros por búsqueda/rol/estado y desactivación con modal de confirmación.
- **Libros (`#books`):** Registro de libros, búsqueda de detalle por ID, filtros por texto/estado y visualización de licencias.
- **Préstamos (`#loans`):** Registro de préstamos con selectores rápidos de usuarios/libros, consulta por usuario, listado de vencidos y devolución de ejemplares.
- **Penalizaciones (`#penalties`):** Registro de multas por préstamo, consulta por ID de préstamo y cambio de estado (`PAGADO` / `CONDONADO`).

### Convenciones para pruebas de interfaz
Todos los elementos interactivos, formularios, mensajes de error, alertas toast, modales y filas de tabla incluyen atributos estables `id` y `data-testid` (por ejemplo: `nav-users`, `form-user-register`, `input-user-nombre`, `btn-submit-user`, `user-form-feedback`, `users-table`, `toast`, `app-modal`, `modal-confirm`).

### Pruebas E2E de Penalizaciones y Multas (Playwright)

Las suites `tests/loans.spec.js` y `tests/penalties.spec.js` validan la interfaz y los flujos principales usando respuestas API simuladas con Playwright. Esto evita que las pruebas E2E dependan de que MySQL esté poblado y permite reproducir las validaciones de éxito, error y estados vacíos. Estas pruebas comprueban los flujos de UI; no sustituyen las pruebas de integración directa con la base de datos.

La suite `tests/penalties.spec.js` valida los flujos principales del módulo:

1. Consultar y visualizar multas asociadas a un préstamo.
2. Validar los campos obligatorios al registrar una multa.
3. Registrar una multa y comprobar que la tabla se actualice.
4. Confirmar el pago y verificar que las acciones queden deshabilitadas.
5. Cancelar y confirmar la condonación de una multa.
6. Rechazar IDs y montos no positivos antes de llamar a la API.
7. Mostrar una advertencia cuando se consulta sin ID de préstamo.
8. Mostrar el mensaje de tabla vacía si no hay multas.
9. Presentar correctamente el error del servidor al fallar el registro.
10. Mantener la multa pendiente y no llamar a la API al cancelar el pago.

Para ejecutar todas las suites Playwright desde la carpeta del backend:

```bash
npx playwright test
```

Cada caso de penalizaciones guarda una captura de pantalla completa como `resultado-final.png` y la adjunta al resultado de Playwright. Los archivos se guardan bajo `test-results/`; el reporte HTML se genera en `playwright-report/` y se puede abrir con `npx playwright show-report`.

---

## 🧪 Pruebas Unitarias y Cobertura (Requerimiento 70% Exacto)

El proyecto tiene configurado Jest con un **umbral estricto del 70%** (`coverageThreshold` en branches, functions, lines y statements).

```bash
# Ejecutar todas las pruebas unitarias
npm test

# Ejecutar pruebas y generar reporte de cobertura LCOV para SonarQube
npm run test:cov
```

El reporte se guardará en `coverage/lcov.info` y en formato navegable HTML en `coverage/lcov-report/index.html`.

---

## 🔍 Análisis Estático con SonarQube

1. Inicia tu servidor SonarQube local en `http://localhost:9000`.
2. Genera el reporte de cobertura:
   ```bash
   npm run test:cov
   ```
3. Ejecuta el scanner:
   ```bash
   npm run sonar
   ```

---

## 🧹 Linteo de Código (ESLint)

```bash
# Verificar cumplimiento estricto de ESLint
npm run lint

# Corregir automáticamente problemas detectados
npm run lint -- --fix
```
