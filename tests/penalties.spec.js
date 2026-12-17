import { test, expect } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
const SEED_LOAN_WITH_PENALTY_ID = 3;
const SEED_LOAN_ID = 1;

async function mockPenaltiesApi(page) {
  const penalties = [
    {
      id_penalizacion: 1,
      id_prestamo: SEED_LOAN_WITH_PENALTY_ID,
      motivo: 'Retraso de 10 días en la devolución del libro JavaScript The Definitive Guide',
      monto: 5,
      fecha_penalizacion: '2026-12-11',
      estado_pago: 'PENDIENTE'
    },
    {
      id_penalizacion: 2,
      id_prestamo: 2,
      motivo: 'Devolución extemporánea con leve daño en portada digital',
      monto: 2.5,
      fecha_penalizacion: '2026-12-08',
      estado_pago: 'PAGADO'
    }
  ];
  let nextPenaltyId = 3;

  await page.route('**/api/v1/penalties', async (route) => {
    if (route.request().method() !== 'POST') {
      await route.fulfill({
        status: 405,
        contentType: 'application/json',
        body: JSON.stringify({ status: 'error', message: 'Método no permitido' })
      });
      return;
    }

    const body = route.request().postDataJSON();
    const penalty = {
      id_penalizacion: nextPenaltyId++,
      id_prestamo: Number(body.id_prestamo),
      motivo: body.motivo,
      monto: Number(body.monto),
      fecha_penalizacion: new Date().toISOString().slice(0, 10),
      estado_pago: 'PENDIENTE'
    };
    penalties.push(penalty);

    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({ status: 'success', data: penalty })
    });
  });

  await page.route('**/api/v1/penalties/**', async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname;
    const loanMatch = path.match(/\/penalties\/loan\/(\d+)$/);
    const statusMatch = path.match(/\/penalties\/(\d+)\/status$/);

    if (route.request().method() === 'GET' && loanMatch) {
      const loanId = Number(loanMatch[1]);
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'success',
          data: penalties.filter((penalty) => penalty.id_prestamo === loanId)
        })
      });
      return;
    }

    if (route.request().method() === 'PATCH' && statusMatch) {
      const penaltyId = Number(statusMatch[1]);
      const penalty = penalties.find((item) => item.id_penalizacion === penaltyId);
      if (!penalty) {
        await route.fulfill({
          status: 404,
          contentType: 'application/json',
          body: JSON.stringify({ status: 'error', message: 'Penalización no encontrada' })
        });
        return;
      }

      penalty.estado_pago = route.request().postDataJSON().status;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ status: 'success', data: penalty })
      });
      return;
    }

    await route.fulfill({
      status: 404,
      contentType: 'application/json',
      body: JSON.stringify({ status: 'error', message: 'Ruta no encontrada' })
    });
  });
}

async function openPenaltiesView(page) {
  await page.goto(BASE_URL);
  await expect(page.getByTestId('api-status-badge')).toHaveText('En línea');

  const navPenalties = page.getByTestId('nav-penalties');
  await navPenalties.click();
  await expect(navPenalties).toHaveClass(/active/);
  await expect(page.getByTestId('view-penalties')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Gestión de Penalizaciones' })).toBeVisible();
}

async function createPenalty(page, { loanId = SEED_LOAN_ID, amount = '6.75' } = {}) {
  const reason = `Multa E2E ${Date.now()}`;
  await page.getByTestId('input-penalty-loan-id').fill(String(loanId));
  await page.getByTestId('input-penalty-motivo').fill(reason);
  await page.getByTestId('input-penalty-monto').fill(amount);

  const [response] = await Promise.all([
    page.waitForResponse(
      (res) => res.url().includes('/api/v1/penalties') && res.request().method() === 'POST'
    ),
    page.getByTestId('btn-submit-penalty').click()
  ]);

  expect(response.status()).toBe(201);
  const body = await response.json();
  return { penalty: body.data, reason };
}

async function confirmPenaltyStatus(page, penaltyId, buttonTestId, confirmButtonName) {
  await page.getByTestId(buttonTestId).click();

  const modal = page.getByRole('dialog');
  await expect(modal).toBeVisible();
  await expect(page.getByTestId('modal-title')).toHaveText('Actualizar estado de penalización');

  const [response] = await Promise.all([
    page.waitForResponse(
      (res) =>
        res.url().includes(`/api/v1/penalties/${penaltyId}/status`) &&
        res.request().method() === 'PATCH'
    ),
    page.getByRole('button', { name: confirmButtonName }).click()
  ]);

  expect(response.ok()).toBeTruthy();
  await expect(modal).toBeHidden();
}

test.describe('Módulo de Penalizaciones y Multas - Pruebas E2E', () => {
  test.beforeEach(async ({ page }) => {
    await mockPenaltiesApi(page);
    await openPenaltiesView(page);
  });

  test.afterEach(async ({ page }, testInfo) => {
    const screenshotPath = testInfo.outputPath('resultado-final.png');
    await page.screenshot({ path: screenshotPath, fullPage: true });
    await testInfo.attach('captura-resultado-final', {
      path: screenshotPath,
      contentType: 'image/png'
    });
  });

  test('debe consultar y mostrar las multas registradas para un préstamo', async ({ page }) => {
    await page.getByTestId('input-penalties-search-loan-id').fill(String(SEED_LOAN_WITH_PENALTY_ID));
    await page.getByTestId('btn-search-loan-penalties').click();

    const seededPenalty = page.getByTestId('penalty-row-1');
    await expect(seededPenalty).toBeVisible();
    await expect(seededPenalty).toContainText('Retraso de 10 días');
    await expect(seededPenalty.locator('.badge')).toHaveText('PENDIENTE');
  });

  test('debe validar los campos obligatorios antes de registrar una multa', async ({ page }) => {
    await page.getByTestId('btn-submit-penalty').click();

    await expect(page.getByTestId('error-penalty-loan-id')).toHaveText(
      'Ingresa un ID de préstamo válido (> 0).'
    );
    await expect(page.getByTestId('error-penalty-motivo')).toHaveText(
      'El motivo de la penalización es obligatorio.'
    );
    await expect(page.getByTestId('error-penalty-monto')).toHaveText('El monto debe ser mayor a cero.');
    await expect(page.getByTestId('penalty-form-feedback')).toHaveText(
      'Corrige los campos marcados antes de aplicar la penalización.'
    );
    await expect(page.getByTestId('input-penalty-loan-id')).toHaveClass(/input-invalid/);
    await expect(page.getByTestId('input-penalty-motivo')).toHaveClass(/input-invalid/);
    await expect(page.getByTestId('input-penalty-monto')).toHaveClass(/input-invalid/);
  });

  test('debe registrar una multa y actualizar la tabla del préstamo automáticamente', async ({ page }) => {
    const { penalty, reason } = await createPenalty(page);
    const penaltyId = penalty.id_penalizacion;

    await expect(
      page.getByTestId('toast').filter({ hasText: `Penalización #${penaltyId} registrada` })
    ).toBeVisible();
    await expect(page.getByTestId(`penalty-row-${penaltyId}`)).toContainText(reason);
    await expect(page.getByTestId(`penalty-row-${penaltyId}`).locator('.badge')).toHaveText('PENDIENTE');
    await expect(page.getByTestId('input-penalties-search-loan-id')).toHaveValue(String(SEED_LOAN_ID));
    await expect(page.getByTestId('input-penalty-monto')).toHaveValue('');
  });

  test('debe confirmar el pago de una multa y bloquear acciones posteriores', async ({ page }) => {
    const { penalty } = await createPenalty(page);
    const penaltyId = penalty.id_penalizacion;

    await confirmPenaltyStatus(
      page,
      penaltyId,
      `btn-pay-penalty-${penaltyId}`,
      'Confirmar pago'
    );

    const row = page.getByTestId(`penalty-row-${penaltyId}`);
    await expect(row.locator('.badge')).toHaveText('PAGADO');
    await expect(page.getByTestId(`btn-pay-penalty-${penaltyId}`)).toBeDisabled();
    await expect(page.getByTestId(`btn-waive-penalty-${penaltyId}`)).toBeDisabled();
    await expect(
      page.getByTestId('toast').filter({ hasText: `Penalización #${penaltyId} actualizada a PAGADO` })
    ).toBeVisible();
  });

  test('debe permitir cancelar y luego confirmar la condonación de una multa', async ({ page }) => {
    const { penalty } = await createPenalty(page);
    const penaltyId = penalty.id_penalizacion;
    const row = page.getByTestId(`penalty-row-${penaltyId}`);

    await page.getByTestId(`btn-waive-penalty-${penaltyId}`).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: 'Cancelar' }).click();
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(row.locator('.badge')).toHaveText('PENDIENTE');

    await confirmPenaltyStatus(
      page,
      penaltyId,
      `btn-waive-penalty-${penaltyId}`,
      'Confirmar condonación'
    );

    await expect(row.locator('.badge')).toHaveText('CONDONADO');
    await expect(page.getByTestId(`btn-waive-penalty-${penaltyId}`)).toBeDisabled();
    await expect(
      page
        .getByTestId('toast')
        .filter({ hasText: `Penalización #${penaltyId} actualizada a CONDONADO` })
    ).toBeVisible();
  });

  test('debe rechazar IDs y montos no positivos sin enviar la solicitud', async ({ page }) => {
    let createRequests = 0;
    page.on('request', (request) => {
      if (request.url().includes('/api/v1/penalties') && request.method() === 'POST') {
        createRequests += 1;
      }
    });

    await page.getByTestId('input-penalty-loan-id').fill('0');
    await page.getByTestId('input-penalty-motivo').fill('Multa con datos inválidos');
    await page.getByTestId('input-penalty-monto').fill('0');
    await page.getByTestId('btn-submit-penalty').click();

    await expect(page.getByTestId('error-penalty-loan-id')).toHaveText(
      'Ingresa un ID de préstamo válido (> 0).'
    );
    await expect(page.getByTestId('error-penalty-monto')).toHaveText('El monto debe ser mayor a cero.');
    expect(createRequests).toBe(0);
  });

  test('debe avisar cuando se intenta consultar multas sin ingresar un préstamo', async ({ page }) => {
    await page.getByTestId('input-penalties-search-loan-id').fill('');
    await page.getByTestId('btn-search-loan-penalties').click();

    const warning = page
      .getByTestId('toast')
      .filter({ hasText: 'Ingresa un ID de préstamo para consultar penalizaciones' });
    await expect(warning).toBeVisible();
    await expect(warning).toHaveClass(/toast-warning/);
  });

  test('debe mostrar el estado vacío cuando un préstamo no tiene multas', async ({ page }) => {
    await page.route('**/api/v1/penalties/loan/99998', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ status: 'success', data: [] })
      });
    });

    await page.getByTestId('input-penalties-search-loan-id').fill('99998');
    await page.getByTestId('btn-search-loan-penalties').click();

    await expect(page.getByTestId('penalties-tbody')).toContainText(
      'No se encontraron penalizaciones para este préstamo.'
    );
  });

  test('debe mostrar el error del servidor al fallar el registro de una multa', async ({ page }) => {
    const errorMessage = 'No se pudo registrar la multa de prueba';
    await page.route('**/api/v1/penalties', async (route) => {
      if (route.request().method() === 'POST') {
        await route.fulfill({
          status: 400,
          contentType: 'application/json',
          body: JSON.stringify({ status: 'error', message: errorMessage })
        });
        return;
      }
      await route.continue();
    });

    await page.getByTestId('input-penalty-loan-id').fill(String(SEED_LOAN_ID));
    await page.getByTestId('input-penalty-motivo').fill('Daño en el ejemplar digital');
    await page.getByTestId('input-penalty-monto').fill('2.50');
    await page.getByTestId('btn-submit-penalty').click();

    const feedback = page.getByTestId('penalty-form-feedback');
    await expect(feedback).toBeVisible();
    await expect(feedback).toHaveAttribute('role', 'alert');
    await expect(feedback).toHaveText(errorMessage);
    await expect(page.getByTestId('toast').filter({ hasText: errorMessage })).toBeVisible();
    await expect(page.getByTestId('btn-submit-penalty')).toBeEnabled();
  });

  test('debe conservar la multa pendiente si se cancela la confirmación de pago', async ({ page }) => {
    const penaltyId = 98765;
    let updateRequests = 0;

    await page.route(`**/api/v1/penalties/loan/${SEED_LOAN_ID}`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'success',
          data: [
            {
              id_penalizacion: penaltyId,
              id_prestamo: SEED_LOAN_ID,
              motivo: 'Multa pendiente para validar cancelación',
              monto: 3.25,
              fecha_penalizacion: '2026-12-16',
              estado_pago: 'PENDIENTE'
            }
          ]
        })
      });
    });
    await page.route(`**/api/v1/penalties/${penaltyId}/status`, async (route) => {
      updateRequests += 1;
      await route.continue();
    });

    await page.getByTestId('input-penalties-search-loan-id').fill(String(SEED_LOAN_ID));
    await page.getByTestId('btn-search-loan-penalties').click();
    const row = page.getByTestId(`penalty-row-${penaltyId}`);
    await expect(row.locator('.badge')).toHaveText('PENDIENTE');

    await page.getByTestId(`btn-pay-penalty-${penaltyId}`).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: 'Cancelar' }).click();

    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(row.locator('.badge')).toHaveText('PENDIENTE');
    expect(updateRequests).toBe(0);
  });
});