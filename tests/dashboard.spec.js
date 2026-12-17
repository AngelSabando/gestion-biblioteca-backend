import { test, expect } from '@playwright/test';

import { loginAndNavigate } from './helpers/auth.js';

test.describe('Botones del Resumen', () => {
  test.beforeEach(async ({ page }) => {
    // Iniciar sesión y verificar que la vista inicial sea el Resumen.
    await loginAndNavigate(page);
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
