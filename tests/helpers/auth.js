import { expect } from '@playwright/test';

export const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
export const TEST_PASSWORD = 'ClaveSegura123';

/**
 * Registra un usuario único de prueba vía API para aislar la sesión en Playwright.
 * @param {import('@playwright/test').APIRequestContext} request
 * @param {string} [nombre='Usuario de pruebas Playwright']
 * @param {string} [emailPrefix='playwright.login']
 */
export async function registerTestUser(
  request,
  nombre = 'Usuario de pruebas Playwright',
  emailPrefix = 'playwright.login'
) {
  const correo = `${emailPrefix}.${Date.now()}.${Math.random().toString(36).slice(2)}@universidad.edu.ec`;
  const registration = await request.post(`${BASE_URL}/api/v1/users/register`, {
    data: {
      nombre,
      correo,
      contrasena: TEST_PASSWORD
    }
  });
  expect(registration.status()).toBe(201);
  return { correo, contrasena: TEST_PASSWORD };
}

/**
 * Inicia sesión en la interfaz y opcionalmente navega a una sección del menú lateral.
 * @param {import('@playwright/test').Page} page
 * @param {string} [targetLinkName] Nombre accesible del enlace lateral (ej. 'Préstamos', 'Usuarios')
 */
export async function loginAndNavigate(page, targetLinkName) {
  const { correo, contrasena } = await registerTestUser(page.request);

  await page.goto(BASE_URL);
  await page.getByTestId('login-email').fill(correo);
  await page.getByTestId('login-password').fill(contrasena);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();

  await expect(page.getByTestId('app-shell')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Panel General' })).toBeVisible();

  const apiStatusBadge = page.getByTestId('api-status-badge');
  await expect(apiStatusBadge).toHaveText('En línea');
  await expect(apiStatusBadge).toHaveClass(/badge-success/);

  if (targetLinkName) {
    const navLink = page.getByRole('link', { name: targetLinkName });
    await navLink.click();
    await expect(navLink).toHaveClass(/active/);
    await expect(navLink).toHaveAttribute('aria-current', 'page');
  }
}
