import { randomUUID } from 'node:crypto';
import { test, expect } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
const SEED_BOOK_ID = 1;

async function openBooks(page) {
  const correo = `books.e2e.${Date.now()}.${Math.random().toString(36).slice(2)}@universidad.edu.ec`;
  const password = `${randomUUID()}Aa1!`;
  const registration = await page.request.post(`${BASE_URL}/api/v1/users/register`, {
    data: { nombre: 'Lector de pruebas libros', correo, contrasena: password }
  });
  expect(registration.status()).toBe(201);
  await page.goto(BASE_URL);
  await page.getByTestId('login-email').fill(correo);
  await page.getByTestId('login-password').fill(password);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page.getByTestId('app-shell')).toBeVisible();
  await page.getByRole('link', { name: 'Libros' }).click();
  await expect(page.getByTestId('view-books')).toBeVisible();
  await expect(page.getByTestId('books-tbody')).not.toContainText('Cargando catálogo');
}

async function createBook(page, overrides = {}) {
  const suffix = `${Date.now()}${Math.floor(Math.random() * 100000)}`;
  const book = {
    titulo: `Libro QA ${suffix}`,
    autor: 'Carlos Torres QA',
    isbn: `${Date.now().toString().slice(-10)}${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`,
    categoria: 'Pruebas de Software',
    licencias_totales: 2,
    ...overrides
  };
  await page.getByLabel('Título *').fill(book.titulo);
  await page.getByLabel('Autor *').fill(book.autor);
  await page.getByLabel('ISBN *').fill(book.isbn);
  await page.getByLabel('Categoría *').fill(book.categoria);
  await page.getByLabel('Licencias totales *').fill(String(book.licencias_totales));
  const [response] = await Promise.all([
    page.waitForResponse((res) => res.url().endsWith('/api/v1/books') && res.request().method() === 'POST'),
    page.getByRole('button', { name: 'Guardar libro' }).click()
  ]);
  return { book, response, payload: await response.json() };
}

test.describe('Libros: interfaz y API', () => {
  test('rechaza el listado sin sesión', async ({ request }) => {
    const response = await request.get(`${BASE_URL}/api/v1/books`);
    expect(response.status()).toBe(401);
  });

  test.describe('con sesión', () => {
    test.beforeEach(async ({ page }) => { await openBooks(page); });

    test('abre el catálogo desde la navegación', async ({ page }) => {
      await expect(page.getByRole('heading', { name: 'Catálogo de Libros' })).toBeVisible();
      await expect(page.getByTestId('nav-books')).toHaveAttribute('aria-current', 'page');
      await expect(page.getByTestId('books-table')).toBeVisible();
    });

    test('muestra libros semilla y el total del catálogo', async ({ page }, testInfo) => {
      await expect(page.getByTestId(`book-row-${SEED_BOOK_ID}`)).toContainText('Clean Code');
      await expect(page.getByTestId('books-count')).toContainText('registros');
      await testInfo.attach('catalogo-libros', { body: await page.screenshot(), contentType: 'image/png' });
    });

    test('abre el detalle desde una fila', async ({ page }) => {
      await page.getByTestId(`btn-view-book-${SEED_BOOK_ID}`).click();
      await expect(page.getByTestId('app-modal')).toBeVisible();
      await expect(page.getByTestId('book-detail-card')).toContainText('Clean Code');
      await page.getByTestId('modal-close').click();
      await expect(page.getByTestId('app-modal')).toBeHidden();
    });

    test('consulta el detalle por ID', async ({ page }) => {
      await page.getByTestId('input-book-lookup-id').fill(String(SEED_BOOK_ID));
      await page.getByRole('button', { name: 'Buscar libro' }).click();
      await expect(page.getByTestId('book-lookup-result')).toContainText('Robert C. Martin');
    });

    test('valida la consulta sin ID', async ({ page }) => {
      await page.getByRole('button', { name: 'Buscar libro' }).click();
      await expect(page.getByTestId('book-lookup-result')).toContainText('Ingresa un ID de libro válido.');
    });

    test('muestra error al consultar un ID inexistente', async ({ page }, testInfo) => {
      await page.getByTestId('input-book-lookup-id').fill('999999999');
      await page.getByRole('button', { name: 'Buscar libro' }).click();
      await expect(page.getByTestId('book-lookup-result').getByRole('alert')).toContainText('Libro no encontrado');
      await testInfo.attach('id-inexistente', { body: await page.screenshot(), contentType: 'image/png' });
    });

    test('valida campos obligatorios sin enviar el registro', async ({ page }, testInfo) => {
      await page.getByLabel('Título *').fill('');
      await page.getByLabel('Autor *').fill('');
      await page.getByLabel('ISBN *').fill('');
      await page.getByLabel('Categoría *').fill('');
      await page.getByRole('button', { name: 'Guardar libro' }).click();
      await expect(page.getByTestId('error-book-titulo')).toHaveText('El título es obligatorio.');
      await expect(page.getByTestId('error-book-autor')).toHaveText('El autor es obligatorio.');
      await expect(page.getByTestId('error-book-isbn')).toHaveText('El ISBN es obligatorio.');
      await expect(page.getByTestId('error-book-categoria')).toHaveText('La categoría es obligatoria.');
      await testInfo.attach('campos-obligatorios', { body: await page.screenshot(), contentType: 'image/png' });
    });

    test('rechaza licencias no positivas', async ({ page }) => {
      await page.getByLabel('Licencias totales *').fill('0');
      await page.getByRole('button', { name: 'Guardar libro' }).click();
      await expect(page.getByTestId('error-book-licencias')).toContainText('mayores a cero');
    });

    test('registra un libro y actualiza la tabla', async ({ page }, testInfo) => {
      const { book, response, payload } = await createBook(page);
      expect(response.status()).toBe(201);
      const id = payload.data.id_libro;
      await expect(page.getByTestId('toast').filter({ hasText: `Libro #${id} guardado en el catálogo` })).toBeVisible();
      await expect(page.getByTestId(`book-row-${id}`)).toContainText(book.titulo);
      await expect(page.getByLabel('Título *')).toHaveValue('');
      await testInfo.attach('registro-exitoso', { body: await page.screenshot(), contentType: 'image/png' });
    });

    test('rechaza un ISBN duplicado', async ({ page }) => {
      const { book, response } = await createBook(page);
      expect(response.status()).toBe(201);
      const duplicate = await createBook(page, { isbn: book.isbn });
      expect(duplicate.response.status()).toBe(409);
      await expect(page.getByTestId('book-form-feedback')).toContainText('Ya existe un libro registrado con este ISBN');
    });

    test('filtra por título existente', async ({ page }) => {
      await page.getByRole('searchbox', { name: 'Buscar libros' }).fill('Clean Code');
      await expect(page.getByTestId(`book-row-${SEED_BOOK_ID}`)).toBeVisible();
      await expect(page.getByTestId('books-count')).toHaveText('1 registro');
    });

    test('muestra estado vacío para una búsqueda inexistente', async ({ page }) => {
      await page.getByRole('searchbox', { name: 'Buscar libros' }).fill('ZZZ_NO_EXISTE_LIBRO_QA');
      await expect(page.getByTestId('books-tbody')).toContainText('No se encontraron libros');
      await expect(page.getByTestId('books-count')).toHaveText('0 registros');
    });

    test('filtra los libros agotados', async ({ page }) => {
      await page.getByRole('combobox', { name: 'Filtrar libros por estado' }).selectOption('AGOTADO');
      await expect(page.getByTestId('book-row-4')).toContainText('AGOTADO');
      await expect(page.getByTestId(`book-row-${SEED_BOOK_ID}`)).toBeHidden();
    });

    test('limpia el formulario sin crear un libro', async ({ page }) => {
      await page.getByLabel('Título *').fill('Borrador QA');
      await page.getByRole('button', { name: 'Limpiar' }).click();
      await expect(page.getByLabel('Título *')).toHaveValue('');
      await expect(page.getByTestId('book-form-feedback')).toBeHidden();
    });

    test('actualiza el catálogo y confirma la operación', async ({ page }) => {
      await page.getByTestId('btn-reload-books').click();
      await expect(page.getByTestId('toast').filter({ hasText: 'Catálogo de libros actualizado' })).toBeVisible();
      await expect(page.getByTestId(`book-row-${SEED_BOOK_ID}`)).toBeVisible();
    });
  });
});
