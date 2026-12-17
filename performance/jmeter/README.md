# Pruebas de Rendimiento — Apache JMeter (`biblioteca-load.jmx`)

Este plan evalúa el rendimiento de la API local de **Biblioteca Digital** (`http://localhost:3000`) de forma segura y reproducible:

- **Alcance exclusivo:** entorno local (`localhost:3000`).
- **Operaciones de solo lectura:** no crea usuarios, libros, préstamos ni penalizaciones de forma repetitiva.
- **Autenticación segura:** cada hilo inicia sesión una sola vez (`OnceOnlyController` -> `POST /api/v1/auth/login`) y conserva la cookie `HttpOnly` mediante **HTTP Cookie Manager**.
- **Sin credenciales en el repositorio:** ni el archivo `.jmx` ni el repositorio guardan contraseñas, correos reales ni tokens; se pasan únicamente por línea de comandos (`-JtestEmail` y `-JtestPassword`).

## Endpoints incluidos en el plan

1. `POST /api/v1/auth/login` (una sola vez por hilo)
2. `GET /api/v1/health`
3. `GET /api/v1/auth/me`
4. `GET /api/v1/books`
5. `GET /api/v1/books/:id`
6. `GET /api/v1/users`
7. `GET /api/v1/loans/status/overdue`
8. `GET /api/v1/loans/user/:userId`

## Cómo ejecutar el plan y generar el reporte HTML en Apache JMeter

1. Inicia el servidor local en una terminal:
   ```powershell
   npm start
   ```
2. Ejecuta JMeter en modo no gráfico (CLI) con la carga moderada inicial (**10 usuarios virtuales durante 60 segundos**, ramp-up de 10 s):
   ```powershell
   jmeter -n `
     -t performance/jmeter/biblioteca-load.jmx `
     -l performance/jmeter/results/load-10u-60s.jtl `
     -e -o performance/jmeter/html-report/load-10u-60s `
     -Jhost=localhost `
     -Jport=3000 `
     -Jthreads=10 `
     -Jrampup=10 `
     -Jduration=60 `
     -JtestEmail="TU_USUARIO_DE_PRUEBA" `
     -JtestPassword="TU_CLAVE_DE_PRUEBA"
   ```
3. Abre el reporte interactivo generado en `performance/jmeter/html-report/load-10u-60s/index.html` para revisar:
   - Tiempo promedio de respuesta (`Average`)
   - Percentil 95 (`95th pct`)
   - Solicitudes por segundo (`Throughput / RPS`)
   - Porcentaje de errores (`Error %`)

## Escalamiento gradual (solo si la carga base se mantiene estable con 0% de errores)

```powershell
# Nivel 2: 20 usuarios durante 60 segundos (ramp-up 15 s)
jmeter -n -t performance/jmeter/biblioteca-load.jmx -l performance/jmeter/results/load-20u-60s.jtl -e -o performance/jmeter/html-report/load-20u-60s -Jthreads=20 -Jrampup=15 -Jduration=60 -JtestEmail="TU_USUARIO_DE_PRUEBA" -JtestPassword="TU_CLAVE_DE_PRUEBA"

# Nivel 3: 30 usuarios durante 60 segundos (ramp-up 20 s)
jmeter -n -t performance/jmeter/biblioteca-load.jmx -l performance/jmeter/results/load-30u-60s.jtl -e -o performance/jmeter/html-report/load-30u-60s -Jthreads=30 -Jrampup=20 -Jduration=60 -JtestEmail="TU_USUARIO_DE_PRUEBA" -JtestPassword="TU_CLAVE_DE_PRUEBA"
```

> **Nota sobre Git:** Los directorios `performance/jmeter/results/`, `performance/jmeter/html-report/` y todos los archivos `*.jtl` están ignorados en `.gitignore` para no subir resultados crudos al repositorio.
