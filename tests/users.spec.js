import { test, expect } from '@playwright/test';

import { loginAndNavigate } from './helpers/auth.js';

test.describe('Módulo de Usuarios - Pruebas E2E', () => {
  test.beforeEach(async ({ page }) => {
    await loginAndNavigate(page, 'Usuarios');
    await expect(page.getByTestId('view-users')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Gestión de Usuarios' })).toBeVisible();
  });

  // Prueba de Usuarios 1: valida los campos requeridos y el rechazo de un correo ya registrado.
  test('debe validar campos obligatorios y rechazar un correo duplicado', async ({ page }) => {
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
  test('debe registrar, filtrar y consultar el perfil de un usuario', async ({ page }) => {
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
  test('debe desactivar un usuario y reflejar su nuevo estado', async ({ page }) => {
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
