# Capturas del módulo penalties

Se incluyen 8 capturas reales de las aplicaciones abiertas: 4 de Apache JMeter 5.6.3 y 4 de OWASP ZAP 2.17.0. Las imágenes están separadas por herramienta y conservan la interfaz original, sin montajes.

| Carpeta | Captura | Evidencia |
| --- | --- | --- |
| JMeter | 01_configuracion_usuarios.jpg | 5 usuarios, subida de 5 segundos, 3 iteraciones y árbol de los 10 casos. |
| JMeter | 02_configuracion_peticion_http.jpg | POST, servidor, puerto, ruta de penalties y cuerpo JSON para registrar una multa. |
| JMeter | 03_resumen_resultados_150_solicitudes.jpg | Resumen de 150 solicitudes y 0 % de errores de validación. |
| JMeter | 04_resultado_registro_http_201.jpg | Árbol de resultados y detalle del registro: HTTP 201 Created y 0 errores. |
| ZAP | 01_configuracion_alcance_penalties.jpg | Expresión del contexto que limita las pruebas a /api/v1/penalties y sus subrutas. |
| ZAP | 02_configuracion_reglas_seguridad.jpg | Reglas de inyección SQL, XSS reflejado y CRLF habilitadas. |
| ZAP | 03_resultados_escaneo_activo.jpg | Escaneo activo terminado al 100 %, con 31 solicitudes. |
| ZAP | 04_alerta_seguridad_penalties.jpg | Hallazgo de riesgo bajo por falta de X-Content-Type-Options en penalizaciones. |

## Entorno y alcance

Se ejecutó el código original del proyecto con una instancia adicional en http://127.0.0.1:3001, conectada a MySQL 8.0 mediante el contenedor local `penalties-evidencias-mysql` (puerto 3307, enlazado a 127.0.0.1). El esquema y los datos semilla del proyecto se cargaron exclusivamente en esa base aislada. El código fuente de la aplicación y la instancia existente en el puerto 3000 no se modificaron.

Las solicitudes de prueba se dirigieron a `POST /api/v1/penalties`, `GET /api/v1/penalties/loan/:loanId` y `PATCH /api/v1/penalties/:id/status`. ZAP también probó rutas descendientes dentro del contexto, algunas con respuesta 404. No se escanearon los módulos users, books ni loans; el esquema completo aporta las relaciones necesarias para las multas.

## Resultados

JMeter ejecutó 10 casos por iteración: consulta, registro para pago, pago, rechazo del pago duplicado, registro para condonación, condonación, monto negativo, estado inválido, ID no numérico y motivo vacío. Cada caso comprueba el código HTTP esperado y el campo `status` de la respuesta JSON.

- 150 solicitudes: 45 respuestas HTTP 200, 30 HTTP 201 y 75 HTTP 400 esperadas.
- 0 fallos de validación; los HTTP 400 de los casos negativos cuentan como éxito cuando coinciden con el resultado esperado.
- Tiempo medio de respuesta: 5,44 ms; mínimo: 1 ms; máximo: 25 ms. Son mediciones de esta ejecución local breve con 5 usuarios, no una estimación de capacidad en producción.

ZAP completó la política acotada `Penalties - SQLi XSS CRLF`, con 31 solicitudes de escaneo activo y sin nuevas alertas activas. El análisis pasivo detectó una categoría de alerta de riesgo bajo, **Falta encabezado X-Content-Type-Options**, con 3 instancias: consulta, creación y actualización de multas. El detalle está conservado en `zap-alertas.json`. Estos resultados corresponden a las reglas y entradas utilizadas en esta ejecución.

## Archivos de respaldo

La carpeta `archivos-prueba` contiene el plan `Penalties.jmx`, resultados completos `jmeter-resultados.jtl`, resumen JSON, sesión y contexto de ZAP, solicitudes, respuestas y alertas. Las aplicaciones y el entorno de pruebas quedaron abiertos para revisar la evidencia.

Documentación de referencia: [listeners de JMeter](https://jmeter.apache.org/usermanual/listeners.html) y [API de ZAP](https://www.zaproxy.org/docs/api/).
