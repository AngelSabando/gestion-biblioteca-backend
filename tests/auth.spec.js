import { test, expect } from '@playwright/test';

import { BASE_URL, TEST_PASSWORD, registerTestUser } from './helpers/auth.js';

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
    const { correo } = await registerTestUser(page.request, 'Usuario de login Playwright');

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
