import { test, expect } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

// Datos semilla de database/seed.sql y datos dinámicos con identificador solicitado
const SEED_USER_ID = 3; // Juan Perez (LECTOR - ACTIVO)
const SEED_BOOK_ID = 1; // Clean Code (DISPONIBLE)
const SEED_OUT_OF_STOCK_BOOK_ID = 4; // Introducción a los Algoritmos (AGOTADO, 0/2 licencias)

async function mockLibraryApi(page) {
  const users = [
    { id_usuario: 3, nombre: 'Juan Perez (Lector)', correo: 'juan.perez@universidad.edu.ec', rol: 'LECTOR', estado: 'ACTIVO', fecha_registro: '2026-01-01' },
    { id_usuario: 4, nombre: 'Ana Gomez (Lector)', correo: 'ana.gomez@universidad.edu.ec', rol: 'LECTOR', estado: 'ACTIVO', fecha_registro: '2026-01-01' },
    { id_usuario: 5, nombre: 'Carlos Mora (Suspendido)', correo: 'carlos.mora@universidad.edu.ec', rol: 'LECTOR', estado: 'SUSPENDIDO', fecha_registro: '2026-01-01' }
  ];
  const books = [
    { id_libro: 1, titulo: 'Clean Code', licencias_disponibles: 4, licencias_totales: 5 },
    { id_libro: 2, titulo: 'Design Patterns', licencias_disponibles: 2, licencias_totales: 3 },
    { id_libro: 3, titulo: 'JavaScript Definitive Guide', licencias_disponibles: 3, licencias_totales: 4 },
    { id_libro: 4, titulo: 'Introducción a los Algoritmos', licencias_disponibles: 0, licencias_totales: 2 }
  ];
  const loans = [
    { id_prestamo: 1, id_usuario: 3, id_libro: 1, fecha_prestamo: '2026-12-01', fecha_devolucion_prevista: '2026-12-23', fecha_devolucion_real: null, estado: 'ACTIVO' },
    { id_prestamo: 3, id_usuario: 3, id_libro: 3, fecha_prestamo: '2026-11-01', fecha_devolucion_prevista: '2026-11-08', fecha_devolucion_real: null, estado: 'ACTIVO' },
    { id_prestamo: 4, id_usuario: 5, id_libro: 4, fecha_prestamo: '2026-10-01', fecha_devolucion_prevista: '2026-10-08', fecha_devolucion_real: null, estado: 'ACTIVO' }
  ];
  let nextUserId = 6;
  let nextLoanId = 10;

  await page.route('**/api/v1/users**', async (route) => {
    const request = route.request();
    const pathname = new URL(request.url()).pathname;

    if (request.method() === 'GET' && pathname.endsWith('/users')) {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 'success', data: users }) });
      return;
    }

    if (request.method() === 'POST' && pathname.endsWith('/users/register')) {
      const body = request.postDataJSON();
      const user = {
        id_usuario: nextUserId++,
        nombre: body.nombre,
        correo: body.correo,
        rol: 'LECTOR',
        estado: 'ACTIVO',
        fecha_registro: new Date().toISOString().slice(0, 10)
      };
      users.push(user);
      await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ status: 'success', data: user }) });
      return;
    }

    await route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ status: 'error', message: 'Usuario no encontrado' }) });
  });

  await page.route('**/api/v1/books**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 'success', data: books }) });
  });

  await page.route('**/api/v1/loans**', async (route) => {
    const request = route.request();
    const pathname = new URL(request.url()).pathname;

    if (request.method() === 'GET' && pathname.endsWith('/loans/status/overdue')) {
      const overdue = loans.filter((loan) => loan.estado === 'ACTIVO' && loan.fecha_devolucion_prevista < new Date().toISOString().slice(0, 10));
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 'success', data: overdue }) });
      return;
    }

    const userMatch = pathname.match(/\/loans\/user\/(\d+)$/);
    if (request.method() === 'GET' && userMatch) {
      const userId = Number(userMatch[1]);
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ status: 'success', data: loans.filter((loan) => loan.id_usuario === userId) })
      });
      return;
    }

    if (request.method() === 'POST' && pathname.endsWith('/loans')) {
      const body = request.postDataJSON();
      const days = Number(body.dias_prestamo) > 0 ? Number(body.dias_prestamo) : 7;
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + days);
      const loan = {
        id_prestamo: nextLoanId++,
        id_usuario: Number(body.id_usuario),
        id_libro: Number(body.id_libro),
        fecha_prestamo: new Date().toISOString().slice(0, 10),
        fecha_devolucion_prevista: dueDate.toISOString().slice(0, 10),
        fecha_devolucion_real: null,
        estado: 'ACTIVO'
      };
      loans.push(loan);
      await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ status: 'success', data: loan }) });
      return;
    }

    const returnMatch = pathname.match(/\/loans\/(\d+)\/return$/);
    if (request.method() === 'PATCH' && returnMatch) {
      const loan = loans.find((item) => item.id_prestamo === Number(returnMatch[1]));
      if (!loan) {
        await route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ status: 'error', message: 'Préstamo no encontrado' }) });
        return;
      }
      loan.estado = 'DEVUELTO';
      loan.fecha_devolucion_real = new Date().toISOString().slice(0, 10);
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 'success', data: loan }) });
      return;
    }

    await route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ status: 'error', message: 'Ruta de préstamos no encontrada' }) });
  });
}

/**
 * Función auxiliar reutilizable para iniciar sesión / preparar la sesión del usuario
 * y navegar hasta la vista de Gestión de Préstamos.
 * Nota de análisis real del frontend: public/index.html no posee formulario de login;
 * la aplicación autentica la disponibilidad contra /api/v1/health al cargar.
 *
 * @param {import('@playwright/test').Page} page
 */
async function login(page) {
  // Paso 1: Abrir la URL base del panel de Biblioteca Digital
  await page.goto(BASE_URL);

  // Paso 2: Verificar que la API backend responda "En línea" con clase visual de éxito
  const apiStatusBadge = page.getByTestId('api-status-badge');
  await expect(apiStatusBadge).toHaveText('En línea');
  await expect(apiStatusBadge).toHaveClass(/badge-success/);

  // Paso 3: Navegar al módulo de Préstamos usando el enlace accesible del menú lateral
  const navLoansLink = page.getByRole('link', { name: 'Préstamos' });
  await navLoansLink.click();

  // Paso 4: Confirmar que el enlace quede activo y la vista #view-loans sea visible
  await expect(navLoansLink).toHaveClass(/active/);
  await expect(navLoansLink).toHaveAttribute('aria-current', 'page');
  await expect(page.getByTestId('view-loans')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Gestión de Préstamos' })).toBeVisible();
}

/**
 * Función auxiliar para esperar la creación de un préstamo vía API al enviar el formulario.
 * Nota: en public/js/modules/loans.js, form.reset() dispara el listener 'reset' justo después
 * de showFormFeedback(), ocultando #loan-form-feedback en éxito; el feedback persistente en UI
 * es el Toast (#toast) y la actualización de la tabla.
 *
 * @param {import('@playwright/test').Page} page
 * @returns {Promise<{ id_prestamo: number, fecha_devolucion_prevista: string, estado: string }>}
 */
async function enviarYCapturarPrestamoCreado(page) {
  const [response] = await Promise.all([
    page.waitForResponse(
      (res) => res.url().includes('/api/v1/loans') && res.request().method() === 'POST'
    ),
    page.getByRole('button', { name: 'Registrar préstamo' }).click()
  ]);

  expect(response.ok()).toBeTruthy();
  const body = await response.json();
  return body.data;
}

test.describe('Módulo de Préstamos - Suite E2E Completa', () => {
  test.beforeEach(async ({ page }) => {
    await mockLibraryApi(page);
    await login(page);
  });

  // Prueba 1: Navegación desde accesos rápidos del Resumen (Dashboard) hacia Préstamos
  test('Prueba 1: debe navegar a Gestión de Préstamos desde el botón de acceso rápido del panel general', async ({
    page
  }) => {
    // Regresar al enlace Resumen en la barra lateral
    await page.getByRole('link', { name: 'Resumen' }).click();
    await expect(page.getByRole('heading', { name: 'Panel General' })).toBeVisible();

    // Hacer clic en el acceso rápido "Registrar Préstamo"
    await page.getByRole('button', { name: 'Registrar Préstamo' }).click();

    // Verificar que se muestre la vista de Préstamos y el formulario principal
    await expect(page.getByTestId('view-loans')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Registrar Préstamo' })).toBeVisible();
  });

  // Prueba 2: Registro de usuario "Angel Sabando" y creación exitosa de préstamo mediante atajos desplegables
  test('Prueba 2: debe registrar al lector Angel Sabando y crear un préstamo usando los selectores de atajo', async ({
    page
  }) => {
    // Paso 1: Ir al módulo Usuarios para crear un lector real identificado como "Angel Sabando"
    await page.getByRole('link', { name: 'Usuarios' }).click();
    await expect(page.getByRole('heading', { name: 'Gestión de Usuarios' })).toBeVisible();

    const correoUnico = `angel.sabando.${Date.now()}@universidad.edu.ec`;
    await page.getByLabel('Nombre completo *').fill('Angel Sabando');
    await page.getByLabel('Correo electrónico *').fill(correoUnico);
    await page.getByLabel('Contraseña (mínimo 6 caracteres) *').fill('ClaveSegura123');

    // Enviar formulario de usuario y capturar el ID real desde la respuesta del backend
    const [userResponse] = await Promise.all([
      page.waitForResponse(
        (res) => res.url().includes('/api/v1/users/register') && res.request().method() === 'POST'
      ),
      page.getByRole('button', { name: 'Registrar usuario' }).click()
    ]);
    expect(userResponse.ok()).toBeTruthy();
    const userPayload = await userResponse.json();
    const angelUserId = Number(userPayload.data.id_usuario);

    // Verificar toast de éxito del usuario y su fila en el directorio
    await expect(
      page.getByTestId('toast').filter({ hasText: `Usuario #${angelUserId} registrado` })
    ).toBeVisible();
    await expect(page.getByTestId(`user-row-${angelUserId}`)).toContainText('Angel Sabando');

    // Paso 2: Volver a Préstamos para verificar que "Angel Sabando" aparezca en el selector de atajo
    await page.getByRole('link', { name: 'Préstamos' }).click();
    const userShortcut = page.getByLabel('Seleccionar usuario (atajo)');
    await expect(userShortcut.locator(`option[value="${angelUserId}"]`)).toContainText(
      'Angel Sabando (ACTIVO)'
    );

    // Paso 3: Seleccionar usuario "Angel Sabando" y libro #1 desde los selectores desplegables
    await userShortcut.selectOption(String(angelUserId));
    await expect(page.getByLabel('ID de Usuario *')).toHaveValue(String(angelUserId));

    const bookShortcut = page.getByLabel('Seleccionar libro (atajo)');
    await bookShortcut.selectOption(String(SEED_BOOK_ID));
    await expect(page.getByLabel('ID de Libro *')).toHaveValue(String(SEED_BOOK_ID));

    // Paso 4: Enviar formulario con 10 días de préstamo y capturar respuesta
    await page.getByLabel('Días de préstamo (por defecto 7)').fill('10');
    const createdLoan = await enviarYCapturarPrestamoCreado(page);
    const loanId = createdLoan.id_prestamo;

    // Paso 5: Validar notificación toast de éxito y su clase CSS toast-success
    const toastSuccess = page
      .getByTestId('toast')
      .filter({ hasText: `Préstamo #${loanId} creado` });
    await expect(toastSuccess).toBeVisible();
    await expect(toastSuccess).toHaveClass(/toast-success/);

    // Paso 6: Verificar reseteo del formulario a valor por defecto (7 días)
    await expect(page.getByLabel('ID de Usuario *')).toHaveValue('');
    await expect(page.getByLabel('ID de Libro *')).toHaveValue('');
    await expect(page.getByLabel('Días de préstamo (por defecto 7)')).toHaveValue('7');

    // Paso 7: Consultar préstamos de "Angel Sabando" y verificar fila y badge ACTIVO en tabla
    await page.getByTestId('input-loans-search-user-id').fill(String(angelUserId));
    await page.getByRole('button', { name: 'Consultar' }).click();

    const filaPrestamo = page.getByTestId(`user-loan-row-${loanId}`);
    await expect(filaPrestamo).toBeVisible();
    await expect(filaPrestamo).toContainText(`#${loanId}`);
    await expect(filaPrestamo).toContainText(`Libro #${SEED_BOOK_ID}`);
    await expect(filaPrestamo.locator('.badge')).toHaveText('ACTIVO');
    await expect(filaPrestamo.locator('.badge')).toHaveClass(/badge-success/);
    await expect(page.getByTestId(`btn-return-loan-${loanId}`)).toBeEnabled();
  });

  // Prueba 3: Registro de préstamo con días por defecto (campo días vacío -> 7 días) y recarga automática de tabla
  test('Prueba 3: debe aplicar 7 días por defecto cuando el campo de días se envía vacío y refrescar la tabla consultada', async ({
    page
  }) => {
    // Paso 1: Consultar primero los préstamos del usuario semilla #3 para fijar currentSearchedUserId
    await page.getByTestId('input-loans-search-user-id').fill(String(SEED_USER_ID));
    await page.getByRole('button', { name: 'Consultar' }).click();
    await expect(page.getByTestId('user-loans-table')).toBeVisible();

    // Paso 2: Registrar un préstamo para el usuario #3 dejando vacío el campo de días
    await page.getByLabel('ID de Usuario *').fill(String(SEED_USER_ID));
    await page.getByLabel('ID de Libro *').fill(String(SEED_BOOK_ID));
    await page.getByLabel('Días de préstamo (por defecto 7)').fill('');
    const createdLoan = await enviarYCapturarPrestamoCreado(page);
    const loanId = createdLoan.id_prestamo;

    // Paso 3: Calcular fecha esperada (+7 días desde hoy) y verificar en el préstamo creado y el toast
    const expectedDate = new Date();
    expectedDate.setDate(expectedDate.getDate() + 7);
    const expectedIsoDate = expectedDate.toISOString().split('T')[0];

    expect(String(createdLoan.fecha_devolucion_prevista)).toContain(expectedIsoDate);
    await expect(
      page.getByTestId('toast').filter({ hasText: `Préstamo #${loanId} creado` })
    ).toBeVisible();

    // Paso 4: Confirmar que la tabla "Préstamos por Usuario" se actualizó automáticamente sin volver a pulsar Consultar
    const filaNueva = page.getByTestId(`user-loan-row-${loanId}`);
    await expect(filaNueva).toBeVisible();
    await expect(filaNueva).toContainText(expectedIsoDate);
    await expect(filaNueva).toContainText('ACTIVO');
  });

  // Prueba 4: Validación negativa de formulario vacío y limpieza con el botón Limpiar
  test('Prueba 4: debe mostrar errores en campos vacíos y limpiarlos al presionar el botón Limpiar', async ({
    page
  }) => {
    // Paso 1: Limpiar campos y enviar el formulario vacío
    await page.getByLabel('ID de Usuario *').fill('');
    await page.getByLabel('ID de Libro *').fill('');
    await page.getByRole('button', { name: 'Registrar préstamo' }).click();

    // Paso 2: Verificar mensajes de error por campo, clase .input-invalid y alerta role="alert"
    const userIdInput = page.getByLabel('ID de Usuario *');
    const bookIdInput = page.getByLabel('ID de Libro *');
    await expect(userIdInput).toHaveClass(/input-invalid/);
    await expect(bookIdInput).toHaveClass(/input-invalid/);

    await expect(page.getByTestId('error-loan-user-id')).toHaveText(
      'Ingresa un ID de usuario válido (> 0).'
    );
    await expect(page.getByTestId('error-loan-book-id')).toHaveText(
      'Ingresa un ID de libro válido (> 0).'
    );

    const feedback = page.getByTestId('loan-form-feedback');
    await expect(feedback).toBeVisible();
    await expect(feedback).toHaveAttribute('role', 'alert');
    await expect(feedback).toHaveClass(/feedback-error/);
    await expect(feedback).toHaveText('Verifica los identificadores de usuario y libro.');

    // Paso 3: Presionar el botón "Limpiar" y validar que los errores desaparezcan
    await page.getByRole('button', { name: 'Limpiar' }).click();
    await expect(userIdInput).not.toHaveClass(/input-invalid/);
    await expect(bookIdInput).not.toHaveClass(/input-invalid/);
    await expect(page.getByTestId('error-loan-user-id')).toHaveText('');
    await expect(page.getByTestId('error-loan-book-id')).toHaveText('');
    await expect(feedback).toBeHidden();
  });

  // Prueba 5: Validación negativa con IDs inválidos (cero, negativos y decimales)
  test('Prueba 5: debe rechazar IDs con valor cero, negativo o decimal antes de enviar al servidor', async ({
    page
  }) => {
    // Paso 1: Ingresar ID de usuario en 0 e ID de libro decimal
    await page.getByLabel('ID de Usuario *').fill('0');
    await page.getByLabel('ID de Libro *').fill('1.5');
    await page.getByRole('button', { name: 'Registrar préstamo' }).click();

    // Paso 2: Verificar que ambos campos fallen la validación Number.isInteger && > 0
    await expect(page.getByTestId('error-loan-user-id')).toHaveText(
      'Ingresa un ID de usuario válido (> 0).'
    );
    await expect(page.getByTestId('error-loan-book-id')).toHaveText(
      'Ingresa un ID de libro válido (> 0).'
    );
    await expect(page.getByTestId('loan-form-feedback')).toHaveText(
      'Verifica los identificadores de usuario y libro.'
    );

    // Paso 3: Probar ID negativo en usuario y válido en libro (solo debe fallar usuario)
    await page.getByLabel('ID de Usuario *').fill('-3');
    await page.getByLabel('ID de Libro *').fill(String(SEED_BOOK_ID));
    await page.getByRole('button', { name: 'Registrar préstamo' }).click();

    await expect(page.getByTestId('error-loan-user-id')).toHaveText(
      'Ingresa un ID de usuario válido (> 0).'
    );
    await expect(page.getByTestId('error-loan-book-id')).toHaveText('');
  });

  // Prueba 6: Caso de borde / negocio al intentar prestar un libro sin licencias disponibles (stock 0)
  test('Prueba 6: debe mostrar alerta y toast de error si el backend rechaza el préstamo por falta de licencias', async ({
    page
  }) => {
    // Paso 1: Interceptar POST /api/v1/loans para simular la regla de negocio de stock 0 del libro #4
    await page.route('**/api/v1/loans', async (route) => {
      if (route.request().method() === 'POST') {
        await route.fulfill({
          status: 400,
          contentType: 'application/json',
          body: JSON.stringify({
            status: 'error',
            statusCode: 400,
            message: 'No hay licencias disponibles para el libro #4'
          })
        });
        return;
      }
      await route.continue();
    });

    // Paso 2: Intentar registrar el préstamo con el libro #4 (0/2 licencias en seed.sql)
    await page.getByLabel('ID de Usuario *').fill(String(SEED_USER_ID));
    await page.getByLabel('ID de Libro *').fill(String(SEED_OUT_OF_STOCK_BOOK_ID));
    await page.getByRole('button', { name: 'Registrar préstamo' }).click();

    // Paso 3: Verificar mensaje de error en el formulario y en el toast flotante
    const feedback = page.getByTestId('loan-form-feedback');
    await expect(feedback).toBeVisible();
    await expect(feedback).toHaveAttribute('role', 'alert');
    await expect(feedback).toHaveClass(/feedback-error/);
    await expect(feedback).toHaveText('No hay licencias disponibles para el libro #4');

    const errorToast = page
      .getByTestId('toast')
      .filter({ hasText: 'No hay licencias disponibles para el libro #4' });
    await expect(errorToast).toBeVisible();
    await expect(errorToast).toHaveClass(/toast-error/);

    // Paso 4: Confirmar que el botón vuelve a estar habilitado después del fallo
    await expect(page.getByRole('button', { name: 'Registrar préstamo' })).toBeEnabled();
  });

  // Prueba 7: Consulta de préstamos por usuario mediante atajo desplegable, validación vacía y usuario sin registros
  test('Prueba 7: debe consultar préstamos por selector automático, validar campo vacío y manejar usuario sin préstamos', async ({
    page
  }) => {
    // Paso 1: Pulsar "Consultar" sin haber ingresado ID de usuario -> debe lanzar toast warning
    await page.getByTestId('input-loans-search-user-id').fill('');
    await page.getByRole('button', { name: 'Consultar' }).click();

    const warningToast = page
      .getByTestId('toast')
      .filter({ hasText: 'Ingresa un ID de usuario para consultar sus préstamos' });
    await expect(warningToast).toBeVisible();
    await expect(warningToast).toHaveClass(/toast-warning/);

    // Paso 2: Usar el selector "Usuario registrado (atajo)" con usuario #3 para disparo automático
    await page.getByLabel('Usuario registrado (atajo)').selectOption(String(SEED_USER_ID));
    await expect(page.getByTestId('input-loans-search-user-id')).toHaveValue(String(SEED_USER_ID));
    await expect(page.getByTestId(`user-loan-row-1`)).toBeVisible();

    // Paso 3: Consultar un ID de usuario inexistente (sin préstamos) -> debe mostrar estado vacío en tabla
    await page.getByTestId('input-loans-search-user-id').fill('99999');
    await page.getByRole('button', { name: 'Consultar' }).click();
    await expect(page.getByTestId('user-loans-tbody')).toContainText(
      'Este usuario no tiene préstamos registrados.'
    );
  });

  // Prueba 8: Flujo completo de devolución de préstamo (Cancelar modal y luego Confirmar devolución)
  test('Prueba 8: debe permitir cancelar la confirmación y luego marcar un préstamo activo como DEVUELTO', async ({
    page
  }) => {
    // Arrange: crear un préstamo activo nuevo para aislar el flujo de devolución
    await page.getByLabel('ID de Usuario *').fill(String(SEED_USER_ID));
    await page.getByLabel('ID de Libro *').fill(String(SEED_BOOK_ID));
    await page.getByLabel('Días de préstamo (por defecto 7)').fill('7');
    const createdLoan = await enviarYCapturarPrestamoCreado(page);
    const loanId = createdLoan.id_prestamo;

    // Buscar los préstamos del usuario #3 y confirmar estado inicial ACTIVO
    await page.getByTestId('input-loans-search-user-id').fill(String(SEED_USER_ID));
    await page.getByRole('button', { name: 'Consultar' }).click();

    const loanRow = page.getByTestId(`user-loan-row-${loanId}`);
    const returnButton = page.getByTestId(`btn-return-loan-${loanId}`);
    await expect(loanRow.locator('.badge')).toHaveText('ACTIVO');
    await expect(returnButton).toBeEnabled();

    // Act 1: Abrir modal de devolución y cancelarlo para validar que no se modifique el préstamo
    await returnButton.click();
    const modal = page.getByRole('dialog');
    await expect(modal).toBeVisible();
    await expect(page.getByTestId('modal-title')).toHaveText('Confirmar devolución');
    await expect(page.getByTestId('modal-body')).toContainText(
      `¿Deseas registrar la devolución del préstamo #${loanId}?`
    );

    await page.getByRole('button', { name: 'Cancelar' }).click();
    await expect(modal).toBeHidden();
    await expect(loanRow.locator('.badge')).toHaveText('ACTIVO');

    // Act 2: Volver a abrir el modal y confirmar la devolución
    await returnButton.click();
    await expect(modal).toBeVisible();
    await page.getByRole('button', { name: 'Registrar devolución' }).click();

    // Assert: verificar cierre de modal, toast de éxito, cambio de badge a DEVUELTO (badge-info),
    // fecha real de devolución (hoy) y deshabilitación permanente del botón Devolver
    await expect(modal).toBeHidden();
    const returnToast = page
      .getByTestId('toast')
      .filter({ hasText: `Préstamo #${loanId} marcado como DEVUELTO` });
    await expect(returnToast).toBeVisible();
    await expect(returnToast).toHaveClass(/toast-success/);

    await expect(loanRow.locator('.badge')).toHaveText('DEVUELTO');
    await expect(loanRow.locator('.badge')).toHaveClass(/badge-info/);

    const todayIso = new Date().toISOString().split('T')[0];
    await expect(loanRow).toContainText(todayIso);
    await expect(returnButton).toBeDisabled();
  });

  // Prueba 9: Visualización y actualización de la tabla de Préstamos Vencidos (En Mora)
  test('Prueba 9: debe listar y actualizar manualmente la tabla de préstamos vencidos en mora', async ({
    page
  }) => {
    // Paso 1: Verificar que la tabla y el contador de vencidos estén visibles en la sección inferior
    const overdueBadge = page.getByTestId('overdue-count-badge');
    await expect(overdueBadge).toBeVisible();
    await expect(overdueBadge).toContainText(/vencid/);
    await expect(page.getByTestId('overdue-loans-table')).toBeVisible();

    // Paso 2: Hacer clic en "Actualizar vencidos" y validar el toast de confirmación
    await page.getByRole('button', { name: 'Actualizar vencidos' }).click();

    const reloadToast = page
      .getByTestId('toast')
      .filter({ hasText: 'Listado de préstamos vencidos actualizado' });
    await expect(reloadToast).toBeVisible();
    await expect(reloadToast).toHaveClass(/toast-success/);
  });

  // Prueba 10: Integración desde Préstamos hacia Penalizaciones mediante el botón "Multas"
  test('Prueba 10: debe redirigir al módulo de Penalizaciones precargando el ID del préstamo al pulsar Multas', async ({
    page
  }) => {
    // Paso 1: Consultar préstamos del usuario #3 (contiene el préstamo #1 del seed)
    await page.getByTestId('input-loans-search-user-id').fill(String(SEED_USER_ID));
    await page.getByRole('button', { name: 'Consultar' }).click();
    await expect(page.getByTestId('user-loan-row-1')).toBeVisible();

    // Paso 2: Hacer clic en el botón "Multas" del préstamo #1
    await page.getByTestId('btn-loan-penalties-1').click();

    // Paso 3: Verificar cambio de vista a Penalizaciones y precarga automática del ID #1 en formulario y búsqueda
    await expect(page.getByTestId('view-penalties')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Gestión de Penalizaciones' })).toBeVisible();
    await expect(page.getByTestId('input-penalty-loan-id')).toHaveValue('1');
    await expect(page.getByTestId('input-penalties-search-loan-id')).toHaveValue('1');
  });
});
