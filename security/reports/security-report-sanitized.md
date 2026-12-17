# Reporte Sanitizado de Seguridad — Biblioteca Digital (`http://localhost:3000`)

- **Alcance exclusivo:** entorno local (`http://localhost:3000`).
- **Metodología:** revisión estática del código fuente (OWASP Top 10 / configuración Express, Helmet, CORS, autenticación, validación y repositorios SQL) + inspección pasiva de respuestas HTTP antes y después de aplicar mitigaciones defensivas.
- **Sanitización:** todas las cookies de sesión (`biblioteca_session=[REDACTED]`), contraseñas y correos personales fueron omitidos o enmascarados. No se incluyen sesiones crudas (`.session`) ni credenciales.
- **Nota sobre OWASP ZAP:** `Zed Attack Proxy` se encuentra instalado localmente, pero no se ejecutó escaneo activo automatizado desde el agente; para complementar este reporte con la interfaz de OWASP ZAP, ejecutar un análisis pasivo limitado exclusivamente al contexto `http://localhost:3000` (excluyendo cualquier dominio externo) y exportar el reporte HTML sanitizado.

## Comparativa Antes vs. Después

| ID | Severidad | Hallazgo | Estado Inicial (Antes) | Estado Final (Después) | Mitigación Aplicada |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **SEC-01** | Media | Política CSP incompleta en recursos estáticos (`base-uri` y `object-src` ausentes; estilos en línea en UI) | ABIERTA | **MITIGADA** | Se añadieron `base-uri 'none'`, `object-src 'none'` y `form-action 'self'` en `src/app.js`, y se reemplazaron atributos `style="..."` por la clase `.text-danger` en `public/`. |
| **SEC-02** | Baja | Ausencia de cabecera `Permissions-Policy` | ABIERTA | **MITIGADA** | Se configuró `Permissions-Policy: geolocation=(), microphone=(), camera=(), payment=(), usb=()` en `src/app.js`. |
| **SEC-03** | Media | Respuestas autenticadas de la API sin `Cache-Control: no-store` | ABIERTA | **MITIGADA** | Middleware en `/api/v1` que establece `Cache-Control: no-store, no-cache, must-revalidate, private`, `Pragma: no-cache` y `Expires: 0`. |
| **SEC-04** | Media | Falta validación estricta de tipos en `POST /api/v1/auth/login` (provocaba HTTP 500) | ABIERTA | **MITIGADA** | Validación estricta de objeto JSON y campos `string` en `src/modules/auth/auth.controller.js` (ahora devuelve HTTP 400). |
| **SEC-05** | Media | Falta validación estricta de tipos en `POST /api/v1/users/register` (provocaba HTTP 500) | ABIERTA | **MITIGADA** | Validación estricta de tipos en `UserService.register` (ahora devuelve HTTP 400). |
| **SEC-06** | Alta | Ausencia de limitación de intentos fallidos en inicio de sesión (riesgo de fuerza bruta) | ABIERTA | **MITIGADA** | Implementado `LoginRateLimiter` en `src/middlewares/rate-limit.middleware.js` (HTTP `429 Too Many Requests` + cabecera `Retry-After` tras 5 intentos fallidos por IP/correo). |
| **SEC-07** | Informativa | Protección de rutas privadas sin sesión | VERIFICADA | **VERIFICADA** | `GET /api/v1/users` y rutas protegidas responden HTTP `401 Unauthorized` sin sesión activa. |
| **SEC-08** | Informativa | Ocultación de `X-Powered-By` y `X-Content-Type-Options: nosniff` | VERIFICADA | **VERIFICADA** | Configurado globalmente con `app.disable('x-powered-by')` y Helmet. |
| **SEC-09** | Informativa | Bandera de seguridad en cookie de sesión y mitigación de fijación de sesión | VERIFICADA | **VERIFICADA** | Cookie `HttpOnly; SameSite=Lax` (`Secure` en producción) + rotación de sesión y limpieza automática de sesiones expiradas en `session.store.js`. |
| **SEC-10** | Media | Control de autorización basado en roles (RBAC) en rutas de gestión | DOCUMENTADA | **DOCUMENTADA** | Hallazgo arquitectónico real: cualquier cuenta autenticada con rol `LECTOR` puede consultar/desactivar usuarios o registrar libros. No se restringió aún para mantener compatibilidad con la suite E2E actual que usa cuentas recién registradas (`LECTOR`); se recomienda coordinar middleware RBAC junto con cuenta de prueba `ADMIN`. |

## Controles adicionales verificados en código fuente

- **Prevención de SQL Injection:** todas las consultas en `user.repository.js`, `book.repository.js`, `loan.repository.js` y `penalty.repository.js` utilizan sentencias preparadas (`pool.execute(..., [...])`).
- **Almacenamiento seguro de contraseñas:** derivación con `crypto.scrypt` + sal aleatoria de 16 bytes y comparación en tiempo constante (`timingSafeEqual`).
- **Prevención de XSS en frontend:** escape sistemático mediante `escapeHtml()` y validación de protocolo `http/https` en `renderSafeUrl()`.
- **Límite de tamaño de carga útil:** `express.json({ limit: '100kb' })` y `express.urlencoded({ extended: true, limit: '100kb' })`.
