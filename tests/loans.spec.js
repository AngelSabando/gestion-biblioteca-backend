import { test, expect } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
const TEST_PASSWORD = 'ClaveSegura123';

// Datos semilla de database/seed.sql y datos dinámicos con identificador solicitado
const SEED_USER_ID = 3; // Juan Perez (LECTOR - ACTIVO)
const SEED_BOOK_ID = 1; // Clean Code (DISPONIBLE)
const SEED_OUT_OF_STOCK_BOOK_ID = 4; // Introducción a los Algoritmos (AGOTADO, 0/2 licencias)

/**
 * Función auxiliar reutilizable para iniciar sesión / preparar la sesión del usuario
 * y navegar hasta la vista de Gestión de Préstamos.
 * @param {import('@playwright/test').Page} page
 */
async function login(page) {
  const correo = `playwright.login.${Date.now()}.${Math.random().toString(36).slice(2)}@universidad.edu.ec`;
  const registration = await page.request.post(`${BASE_URL}/api/v1/users/register`, {
    data: {
      nombre: 'Usuario de pruebas Playwright',
      correo,
      contrasena: TEST_PASSWORD
    }
  });
  expect(registration.status()).toBe(201);

  await page.goto(BASE_URL);

  await page.getByTestId('login-email').fill(correo);
  await page.getByTestId('login-password').fill(TEST_PASSWORD);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();

  await expect(page.getByTestId('app-shell')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Panel General' })).toBeVisible();

  const apiStatusBadge = page.getByTestId('api-status-badge');
  await expect(apiStatusBadge).toHaveText('En línea');
  await expect(apiStatusBadge).toHaveClass(/badge-success/);

  const navLoansLink = page.getByRole('link', { name: 'Préstamos' });
  await navLoansLink.click();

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

test.describe('Inicio de sesión', () => {
  // Prueba de inicio de sesión 1: comprueba que se muestren el correo, la contraseña y el botón.
  test('debe mostrar los campos necesarios para iniciar sesión', async ({ page }) => {
    await page.goto(BASE_URL);

    await expect(page.getByTestId('login-screen')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
    await expect(page.getByTestId('login-email')).toBeVisible();
    await expect(page.getByTestId('login-password')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Iniciar sesión' })).toBeVisible();
  });

  // Prueba de inicio de sesión 2: verifica el mensaje de error y que no se abra el panel.
  test('debe rechazar credenciales incorrectas', async ({ page }) => {
    await page.goto(BASE_URL);
    await page.getByTestId('login-email').fill(
      `cuenta.inexistente.${Date.now()}@universidad.edu.ec`
    );
    await page.getByTestId('login-password').fill('contraseña-incorrecta');
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();

    await expect(page.getByRole('alert')).toHaveText('Credenciales incorrectas.');
    await expect(page.getByTestId('app-shell')).toBeHidden();
  });

  // Prueba de inicio de sesión 3: crea una cuenta de prueba y confirma el acceso al panel.
  test('debe permitir el acceso con credenciales correctas', async ({ page }) => {
    const correo = `playwright.login.${Date.now()}.${Math.random().toString(36).slice(2)}@universidad.edu.ec`;
    const registration = await page.request.post(`${BASE_URL}/api/v1/users/register`, {
      data: {
        nombre: 'Usuario de login Playwright',
        correo,
        contrasena: TEST_PASSWORD
      }
    });
    expect(registration.status()).toBe(201);

    await page.goto(BASE_URL);
    await page.getByTestId('login-email').fill(correo);
    await page.getByTestId('login-password').fill(TEST_PASSWORD);
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();

    await expect(page.getByTestId('app-shell')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Panel General' })).toBeVisible();
    await expect(page.getByText(correo)).toBeVisible();
  });

  // Prueba de inicio de sesión 4: confirma que el API rechace solicitudes sin autenticación.
  test('debe proteger las rutas del API si no existe una sesión', async ({ request }) => {
    const response = await request.get(`${BASE_URL}/api/v1/users`);

    expect(response.status()).toBe(401);
    await expect(response.json()).resolves.toMatchObject({
      message: 'Debes iniciar sesión para acceder a este recurso.'
    });
  });
});

test.describe('Botones del Resumen', () => {
  test.beforeEach(async ({ page }) => {
    // Iniciar sesión y regresar al Resumen para probar sus controles desde su vista.
    await login(page);
    await page.getByRole('link', { name: 'Resumen' }).click();
    await expect(page.getByTestId('view-dashboard')).toBeVisible();
  });

  // Comprueba que Actualizar resumen consulte los cuatro servicios y refleje sus datos en pantalla.
  test('el botón Actualizar resumen refresca los indicadores y la tabla de préstamos vencidos', async ({
    page
  }) => {
    const [healthResponse, usersResponse, booksResponse, overdueResponse] = await Promise.all([
      page.waitForResponse(
        (response) =>
          response.url().endsWith('/api/v1/health') && response.request().method() === 'GET'
      ),
      page.waitForResponse(
        (response) =>
          response.url().endsWith('/api/v1/users') && response.request().method() === 'GET'
      ),
      page.waitForResponse(
        (response) =>
          response.url().endsWith('/api/v1/books') && response.request().method() === 'GET'
      ),
      page.waitForResponse(
        (response) =>
          response.url().endsWith('/api/v1/loans/status/overdue') &&
          response.request().method() === 'GET'
      ),
      page.getByTestId('btn-refresh-dashboard').click()
    ]);

    for (const response of [healthResponse, usersResponse, booksResponse, overdueResponse]) {
      expect(response.ok()).toBeTruthy();
    }

    const users = (await usersResponse.json()).data;
    const books = (await booksResponse.json()).data;
    const overdueLoans = (await overdueResponse.json()).data;
    const activeUsers = users.filter((user) => user.estado === 'ACTIVO').length;
    const availableLicenses = books.reduce(
      (total, book) => total + Number(book.licencias_disponibles || 0),
      0
    );

    await expect(page.getByTestId('kpi-api-status')).toHaveText('En línea');
    await expect(page.getByTestId('kpi-users-total')).toHaveText(String(users.length));
    await expect(page.getByTestId('kpi-users-active')).toHaveText(`Activos: ${activeUsers}`);
    await expect(page.getByTestId('kpi-books-total')).toHaveText(String(books.length));
    await expect(page.getByTestId('kpi-books-licenses')).toHaveText(
      `Licencias disp.: ${availableLicenses}`
    );
    await expect(page.getByTestId('kpi-loans-overdue')).toHaveText(String(overdueLoans.length));
    await expect(
      page.getByTestId('toast').filter({ hasText: 'Resumen general actualizado' })
    ).toBeVisible();

    const overdueTable = page.getByTestId('dashboard-overdue-tbody');
    if (overdueLoans.length === 0) {
      await expect(overdueTable).toContainText('No hay préstamos vencidos actualmente.');
    } else {
      await expect(
        page.getByTestId(`dashboard-overdue-row-${overdueLoans[0].id_prestamo}`)
      ).toBeVisible();
    }
  });

  // Comprueba que el acceso rápido Gestionar Usuarios abra el módulo de Usuarios.
  test('el botón Gestionar Usuarios abre el módulo de Usuarios', async ({ page }) => {
    await page.getByTestId('quick-goto-users').click();

    await expect(page.getByTestId('view-users')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Gestión de Usuarios' })).toBeVisible();
    await expect(page.getByTestId('nav-users')).toHaveAttribute('aria-current', 'page');
  });

  // Comprueba que el acceso rápido Explorar Catálogo abra el módulo de Libros.
  test('el botón Explorar Catálogo abre el catálogo de libros', async ({ page }) => {
    await page.getByTestId('quick-goto-books').click();

    await expect(page.getByTestId('view-books')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Catálogo de Libros' })).toBeVisible();
    await expect(page.getByTestId('nav-books')).toHaveAttribute('aria-current', 'page');
  });

  // Comprueba que el acceso rápido Administrar Penalizaciones abra su módulo.
  test('el botón Administrar Penalizaciones abre el módulo de Penalizaciones', async ({ page }) => {
    await page.getByTestId('quick-goto-penalties').click();

    await expect(page.getByTestId('view-penalties')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Gestión de Penalizaciones' })).toBeVisible();
    await expect(page.getByTestId('nav-penalties')).toHaveAttribute('aria-current', 'page');
  });

  // Comprueba que Ir a Préstamos desde la tarjeta de mora lleve al módulo con su tabla visible.
  test('el botón Ir a Préstamos abre el módulo de préstamos vencidos', async ({ page }) => {
    await page.getByTestId('dashboard-goto-overdue').click();

    await expect(page.getByTestId('view-loans')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Gestión de Préstamos' })).toBeVisible();
    await expect(page.getByTestId('overdue-loans-table')).toBeVisible();
    await expect(page.getByTestId('nav-loans')).toHaveAttribute('aria-current', 'page');
  });
});

test.describe('Módulo de Préstamos - Suite E2E Completa', () => {
  // Prepara cada prueba de préstamos iniciando sesión y abriendo la vista correspondiente.
  test.beforeEach(async ({ page }) => {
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

    // Paso 2: Seleccionar el usuario #3 y comprobar que el atajo cargue sus préstamos sin asumir IDs.
    await page.getByLabel('Usuario registrado (atajo)').selectOption(String(SEED_USER_ID));
    await expect(page.getByTestId('input-loans-search-user-id')).toHaveValue(String(SEED_USER_ID));
    const userLoanRows = page
      .getByTestId('user-loans-tbody')
      .locator('tr[data-testid^="user-loan-row-"]');
    await expect(userLoanRows.first()).toBeVisible();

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
    // Paso 1: Consultar los préstamos del usuario #3 y tomar el ID de una fila disponible.
    await page.getByTestId('input-loans-search-user-id').fill(String(SEED_USER_ID));
    await page.getByRole('button', { name: 'Consultar' }).click();
    const userLoanRow = page
      .getByTestId('user-loans-tbody')
      .locator('tr[data-testid^="user-loan-row-"]')
      .first();
    await expect(userLoanRow).toBeVisible();
    const rowTestId = await userLoanRow.getAttribute('data-testid');
    expect(rowTestId).toMatch(/^user-loan-row-\d+$/);
    const loanId = rowTestId.replace('user-loan-row-', '');

    // Paso 2: Abrir Penalizaciones desde la fila del préstamo encontrado.
    await page.getByTestId(`btn-loan-penalties-${loanId}`).click();

    // Paso 3: Confirmar que Penalizaciones se abra con el ID del préstamo seleccionado.
    await expect(page.getByTestId('view-penalties')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Gestión de Penalizaciones' })).toBeVisible();
    await expect(page.getByTestId('input-penalty-loan-id')).toHaveValue(loanId);
    await expect(page.getByTestId('input-penalties-search-loan-id')).toHaveValue(loanId);
  });

  // Prueba de Usuarios 1: valida los campos requeridos y el rechazo de un correo ya registrado.
  test('Usuarios: debe validar campos obligatorios y rechazar un correo duplicado', async ({ page }) => {
    await page.getByRole('link', { name: 'Usuarios' }).click();

    // Enviar el formulario vacío y comprobar los mensajes de validación.
    await page.getByRole('button', { name: 'Registrar usuario' }).click();
    await expect(page.getByTestId('error-user-nombre')).toHaveText('El nombre es obligatorio.');
    await expect(page.getByTestId('error-user-correo')).toHaveText('El correo es obligatorio.');
    await expect(page.getByTestId('error-user-contrasena')).toHaveText(
      'La contraseña es obligatoria.'
    );
    await expect(page.getByTestId('user-form-feedback')).toHaveText(
      'Corrige los campos marcados antes de registrar el usuario.'
    );

    // Registrar un usuario nuevo y confirmar que aparezca en la tabla.
    const correo = `usuario.duplicado.${Date.now()}@universidad.edu.ec`;
    await page.getByLabel('Nombre completo *').fill('Usuario duplicado');
    await page.getByLabel('Correo electrónico *').fill(correo);
    await page.getByLabel('Contraseña (mínimo 6 caracteres) *').fill('ClaveSegura123');
    await page.getByRole('button', { name: 'Registrar usuario' }).click();
    await expect(page.getByTestId('users-tbody')).toContainText(correo);

    // Repetir el envío con el mismo correo y verificar el error de duplicado.
    await page.getByLabel('Nombre completo *').fill('Usuario duplicado');
    await page.getByLabel('Correo electrónico *').fill(correo);
    await page.getByLabel('Contraseña (mínimo 6 caracteres) *').fill('ClaveSegura123');
    await page.getByRole('button', { name: 'Registrar usuario' }).click();
    await expect(page.getByTestId('user-form-feedback')).toHaveText(
      'El correo ya se encuentra registrado'
    );
  });

  // Prueba de Usuarios 2: registra un usuario, filtra el directorio y consulta su perfil.
  test('Usuarios: debe registrar, filtrar y consultar el perfil de un usuario', async ({ page }) => {
    await page.getByRole('link', { name: 'Usuarios' }).click();
    const nombre = `Usuario E2E ${Date.now()}`;
    const correo = `usuario.e2e.${Date.now()}@universidad.edu.ec`;

    // Completar el formulario y enviar el registro mientras se captura la respuesta del API.
    await page.getByLabel('Nombre completo *').fill(nombre);
    await page.getByLabel('Correo electrónico *').fill(correo);
    await page.getByLabel('Contraseña (mínimo 6 caracteres) *').fill('ClaveSegura123');

    const [response] = await Promise.all([
      page.waitForResponse(
        (res) => res.url().includes('/api/v1/users/register') && res.request().method() === 'POST'
      ),
      page.getByRole('button', { name: 'Registrar usuario' }).click()
    ]);
    expect(response.status()).toBe(201);
    const user = (await response.json()).data;
    expect(user).not.toHaveProperty('contrasena');

    // Confirmar que el usuario se muestre en el directorio.
    const row = page.getByTestId(`user-row-${user.id_usuario}`);
    await expect(row).toContainText(nombre);
    await expect(row).toContainText(correo);

    await page.getByLabel('Buscar usuarios por nombre o correo').fill(correo);
    await expect(row).toBeVisible();
    await expect(page.getByTestId('users-count')).toHaveText('1 registro');
    await page.getByLabel('Buscar usuarios por nombre o correo').fill('');
    await page.getByLabel('Filtrar usuarios por rol').selectOption('LECTOR');
    await page.getByLabel('Filtrar usuarios por estado').selectOption('ACTIVO');
    await expect(row).toBeVisible();

    // Buscar el perfil por ID y comprobar sus datos visibles.
    await page.getByTestId('input-user-lookup-id').fill(String(user.id_usuario));
    await page.getByRole('button', { name: 'Buscar perfil' }).click();
    await expect(page.getByTestId('user-detail-card')).toContainText(nombre);
    await expect(page.getByTestId('user-detail-card')).toContainText(correo);
  });

  // Prueba de Usuarios 3: desactiva un usuario y verifica su estado y botón deshabilitado.
  test('Usuarios: debe desactivar un usuario y reflejar su nuevo estado', async ({ page }) => {
    await page.getByRole('link', { name: 'Usuarios' }).click();
    const correo = `usuario.desactivar.${Date.now()}@universidad.edu.ec`;

    // Registrar un usuario de prueba para aislar el flujo de desactivación.
    await page.getByLabel('Nombre completo *').fill('Usuario para desactivar');
    await page.getByLabel('Correo electrónico *').fill(correo);
    await page.getByLabel('Contraseña (mínimo 6 caracteres) *').fill('ClaveSegura123');
    const [response] = await Promise.all([
      page.waitForResponse(
        (res) => res.url().includes('/api/v1/users/register') && res.request().method() === 'POST'
      ),
      page.getByRole('button', { name: 'Registrar usuario' }).click()
    ]);
    const userId = (await response.json()).data.id_usuario;

    // Confirmar la desactivación en el diálogo y comprobar el nuevo estado.
    await page.getByTestId(`btn-deactivate-user-${userId}`).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: 'Sí, desactivar' }).click();

    const row = page.getByTestId(`user-row-${userId}`);
    await expect(row).toContainText('INACTIVO');
    await expect(page.getByTestId(`btn-deactivate-user-${userId}`)).toBeDisabled();
  });
});
