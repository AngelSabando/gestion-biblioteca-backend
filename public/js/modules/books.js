import { api } from '../api.js';
import {
  clearFormErrors,
  clearFormFeedback,
  escapeHtml,
  formatDate,
  openDetailModal,
  renderStatusBadge,
  renderTableMessage,
  setFieldError,
  showFormFeedback,
  showToast
} from '../ui.js';

let booksCache = [];

function renderSafeUrl(url) {
  if (!url) {
    return '—';
  }
  const trimmed = String(url).trim();
  if (/^https?:\/\//i.test(trimmed)) {
    const safe = escapeHtml(trimmed);
    return `<a href="${safe}" target="_blank" rel="noopener noreferrer">${safe}</a>`;
  }
  return escapeHtml(trimmed);
}

function buildBookDetailHtml(book) {
  return `
    <dl class="detail-list" data-testid="book-detail-card">
      <div class="detail-item"><dt>ID Libro</dt><dd>#${escapeHtml(book.id_libro)}</dd></div>
      <div class="detail-item"><dt>Estado</dt><dd>${renderStatusBadge(book.estado)}</dd></div>
      <div class="detail-item"><dt>Título</dt><dd>${escapeHtml(book.titulo)}</dd></div>
      <div class="detail-item"><dt>Autor</dt><dd>${escapeHtml(book.autor)}</dd></div>
      <div class="detail-item"><dt>ISBN</dt><dd>${escapeHtml(book.isbn)}</dd></div>
      <div class="detail-item"><dt>Categoría</dt><dd>${escapeHtml(book.categoria)}</dd></div>
      <div class="detail-item"><dt>Licencias</dt><dd>${escapeHtml(book.licencias_disponibles)} / ${escapeHtml(book.licencias_totales)}</dd></div>
      <div class="detail-item"><dt>Fecha Registro</dt><dd>${formatDate(book.fecha_registro)}</dd></div>
      <div class="detail-item"><dt>Archivo URL</dt><dd>${renderSafeUrl(book.archivo_url)}</dd></div>
      <div class="detail-item"><dt>Descripción</dt><dd>${escapeHtml(book.descripcion || 'Sin descripción')}</dd></div>
    </dl>
  `;
}

function getFilteredBooks() {
  const query = (document.getElementById('filter-books-search')?.value || '').trim().toLowerCase();
  const status = document.getElementById('filter-books-status')?.value || '';

  return booksCache.filter((book) => {
    const matchesQuery =
      !query ||
      String(book.titulo || '').toLowerCase().includes(query) ||
      String(book.autor || '').toLowerCase().includes(query) ||
      String(book.isbn || '').toLowerCase().includes(query) ||
      String(book.categoria || '').toLowerCase().includes(query);
    const matchesStatus = !status || book.estado === status;
    return matchesQuery && matchesStatus;
  });
}

function renderBooksTable() {
  const tbody = document.getElementById('books-tbody');
  const countEl = document.getElementById('books-count');
  const filtered = getFilteredBooks();

  if (countEl) {
    countEl.textContent = `${filtered.length} ${filtered.length === 1 ? 'registro' : 'registros'}`;
  }

  if (!tbody) {
    return;
  }

  if (filtered.length === 0) {
    renderTableMessage(tbody, 8, 'No se encontraron libros con los criterios aplicados.');
    return;
  }

  tbody.innerHTML = filtered
    .map(
      (book) => `
        <tr data-testid="book-row-${escapeHtml(book.id_libro)}">
          <td>#${escapeHtml(book.id_libro)}</td>
          <td><strong>${escapeHtml(book.titulo)}</strong></td>
          <td>${escapeHtml(book.autor)}</td>
          <td><code>${escapeHtml(book.isbn)}</code></td>
          <td>${escapeHtml(book.categoria)}</td>
          <td>${escapeHtml(book.licencias_disponibles)} / ${escapeHtml(book.licencias_totales)}</td>
          <td>${renderStatusBadge(book.estado)}</td>
          <td>
            <div class="table-actions">
              <button
                type="button"
                class="btn btn-secondary btn-sm"
                data-action="view-book"
                data-book-id="${escapeHtml(book.id_libro)}"
                data-testid="btn-view-book-${escapeHtml(book.id_libro)}"
              >
                Ver detalle
              </button>
            </div>
          </td>
        </tr>
      `
    )
    .join('');
}

export async function loadBooks({ silent = true } = {}) {
  const tbody = document.getElementById('books-tbody');
  renderTableMessage(tbody, 8, 'Cargando catálogo...');

  try {
    const response = await api.books.list();
    booksCache = Array.isArray(response.data) ? response.data : [];
    renderBooksTable();
    if (!silent) {
      showToast('Catálogo de libros actualizado', 'success');
    }
  } catch (error) {
    booksCache = [];
    renderTableMessage(tbody, 8, error.message || 'Error al cargar el catálogo de libros.', true);
    showToast(error.message || 'Error al cargar libros', 'error');
  }
}

function validateBookForm(payload) {
  let valid = true;

  if (!payload.titulo) {
    setFieldError('book-titulo', 'error-book-titulo', 'El título es obligatorio.');
    valid = false;
  }
  if (!payload.autor) {
    setFieldError('book-autor', 'error-book-autor', 'El autor es obligatorio.');
    valid = false;
  }
  if (!payload.isbn) {
    setFieldError('book-isbn', 'error-book-isbn', 'El ISBN es obligatorio.');
    valid = false;
  }
  if (!payload.categoria) {
    setFieldError('book-categoria', 'error-book-categoria', 'La categoría es obligatoria.');
    valid = false;
  }
  if (!Number.isFinite(payload.licencias_totales) || payload.licencias_totales <= 0) {
    setFieldError('book-licencias', 'error-book-licencias', 'Las licencias totales deben ser mayores a cero.');
    valid = false;
  }

  return valid;
}

async function handleCreateBookSubmit(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const feedback = document.getElementById('book-form-feedback');
  const submitBtn = document.getElementById('btn-submit-book');

  clearFormErrors(form);
  clearFormFeedback(feedback);

  const payload = {
    titulo: document.getElementById('book-titulo').value.trim(),
    autor: document.getElementById('book-autor').value.trim(),
    isbn: document.getElementById('book-isbn').value.trim(),
    categoria: document.getElementById('book-categoria').value.trim(),
    licencias_totales: Number(document.getElementById('book-licencias').value),
    archivo_url: document.getElementById('book-archivo-url').value.trim() || undefined,
    descripcion: document.getElementById('book-descripcion').value.trim() || undefined
  };

  if (!validateBookForm(payload)) {
    showFormFeedback(feedback, 'Completa correctamente los campos obligatorios del libro.', 'error');
    return;
  }

  submitBtn.disabled = true;
  try {
    const response = await api.books.create(payload);
    const created = response.data;
    showFormFeedback(
      feedback,
      `Libro "${created.titulo}" registrado con ID #${created.id_libro}.`,
      'success'
    );
    showToast(`Libro #${created.id_libro} guardado en el catálogo`, 'success');
    form.reset();
    document.getElementById('book-licencias').value = '1';
    await loadBooks({ silent: true });
  } catch (error) {
    showFormFeedback(feedback, error.message || 'No se pudo registrar el libro.', 'error');
    showToast(error.message || 'Error al registrar libro', 'error');
  } finally {
    submitBtn.disabled = false;
  }
}

async function handleLookupBookSubmit(event) {
  event.preventDefault();
  const idInput = document.getElementById('book-lookup-id');
  const resultBox = document.getElementById('book-lookup-result');
  const rawId = idInput?.value.trim();

  if (!rawId) {
    resultBox.innerHTML = '<p style="color: var(--danger);">Ingresa un ID de libro válido.</p>';
    return;
  }

  resultBox.innerHTML = '<p class="text-muted">Consultando libro...</p>';
  try {
    const response = await api.books.getById(rawId);
    resultBox.innerHTML = buildBookDetailHtml(response.data);
  } catch (error) {
    resultBox.innerHTML = `<p style="color: var(--danger);" role="alert">${escapeHtml(error.message)}</p>`;
  }
}

async function handleTableClick(event) {
  const button = event.target.closest('button[data-action="view-book"]');
  if (!button) {
    return;
  }

  const bookId = button.dataset.bookId;
  try {
    const response = await api.books.getById(bookId);
    openDetailModal(`Detalle de Libro #${bookId}`, buildBookDetailHtml(response.data));
  } catch (error) {
    showToast(error.message || 'No se pudo obtener el detalle del libro', 'error');
  }
}

export function initBooks() {
  const createForm = document.getElementById('form-book-create');
  const lookupForm = document.getElementById('form-book-lookup');
  const tbody = document.getElementById('books-tbody');

  createForm?.addEventListener('submit', handleCreateBookSubmit);
  createForm?.addEventListener('reset', () => {
    clearFormErrors(createForm);
    clearFormFeedback(document.getElementById('book-form-feedback'));
  });

  lookupForm?.addEventListener('submit', handleLookupBookSubmit);
  tbody?.addEventListener('click', handleTableClick);

  document.getElementById('btn-reload-books')?.addEventListener('click', () => {
    loadBooks({ silent: false });
  });

  document.getElementById('filter-books-search')?.addEventListener('input', renderBooksTable);
  document.getElementById('filter-books-status')?.addEventListener('change', renderBooksTable);
}
