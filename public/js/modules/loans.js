import { api } from '../api.js';
import {
  clearFormErrors,
  clearFormFeedback,
  escapeHtml,
  formatDate,
  openConfirmModal,
  renderStatusBadge,
  renderTableMessage,
  setFieldError,
  showFormFeedback,
  showToast
} from '../ui.js';

let currentSearchedUserId = null;
let onOpenPenaltiesForLoan = null;

function populateSelect(selectEl, items, placeholder, labelFn, valueFn) {
  if (!selectEl) {
    return;
  }
  const previous = selectEl.value;
  selectEl.innerHTML = `<option value="">${escapeHtml(placeholder)}</option>`;
  items.forEach((item) => {
    const option = document.createElement('option');
    option.value = String(valueFn(item));
    option.textContent = labelFn(item);
    selectEl.appendChild(option);
  });
  if (previous) {
    selectEl.value = previous;
  }
}

async function loadLoanSelectors() {
  const [usersResult, booksResult] = await Promise.allSettled([api.users.list(), api.books.list()]);

  if (usersResult.status === 'fulfilled') {
    const users = usersResult.value.data || [];
    populateSelect(
      document.getElementById('select-loan-user'),
      users,
      '-- Selecciona un usuario o escribe el ID abajo --',
      (u) => `#${u.id_usuario} — ${u.nombre} (${u.estado})`,
      (u) => u.id_usuario
    );
    populateSelect(
      document.getElementById('select-loans-search-user'),
      users,
      '-- Selecciona un usuario --',
      (u) => `#${u.id_usuario} — ${u.nombre}`,
      (u) => u.id_usuario
    );
  }

  if (booksResult.status === 'fulfilled') {
    const books = booksResult.value.data || [];
    populateSelect(
      document.getElementById('select-loan-book'),
      books,
      '-- Selecciona un libro o escribe el ID arriba --',
      (b) => `#${b.id_libro} — ${b.titulo} (${b.licencias_disponibles}/${b.licencias_totales})`,
      (b) => b.id_libro
    );
  }
}

function renderOverdueTable(loans) {
  const tbody = document.getElementById('overdue-loans-tbody');
  const badge = document.getElementById('overdue-count-badge');

  if (badge) {
    badge.textContent = `${loans.length} ${loans.length === 1 ? 'vencido' : 'vencidos'}`;
  }

  if (!tbody) {
    return;
  }

  if (loans.length === 0) {
    renderTableMessage(tbody, 7, 'No se registran préstamos vencidos en este momento.');
    return;
  }

  tbody.innerHTML = loans
    .map(
      (loan) => `
        <tr data-testid="overdue-loan-row-${escapeHtml(loan.id_prestamo)}">
          <td>#${escapeHtml(loan.id_prestamo)}</td>
          <td>Usuario #${escapeHtml(loan.id_usuario)}</td>
          <td>Libro #${escapeHtml(loan.id_libro)}</td>
          <td>${formatDate(loan.fecha_prestamo)}</td>
          <td>${formatDate(loan.fecha_devolucion_prevista)}</td>
          <td>${renderStatusBadge(loan.estado)}</td>
          <td>
            <div class="table-actions">
              <button
                type="button"
                class="btn btn-success btn-sm"
                data-action="return-loan"
                data-loan-id="${escapeHtml(loan.id_prestamo)}"
                data-testid="btn-return-overdue-${escapeHtml(loan.id_prestamo)}"
              >
                Devolver
              </button>
              <button
                type="button"
                class="btn btn-warning btn-sm"
                data-action="open-penalty"
                data-loan-id="${escapeHtml(loan.id_prestamo)}"
                data-testid="btn-penalize-overdue-${escapeHtml(loan.id_prestamo)}"
              >
                Multas
              </button>
            </div>
          </td>
        </tr>
      `
    )
    .join('');
}

export async function loadOverdueLoans({ silent = true } = {}) {
  const tbody = document.getElementById('overdue-loans-tbody');
  renderTableMessage(tbody, 7, 'Cargando préstamos vencidos...');

  try {
    const response = await api.loans.getOverdue();
    const loans = Array.isArray(response.data) ? response.data : [];
    renderOverdueTable(loans);
    if (!silent) {
      showToast('Listado de préstamos vencidos actualizado', 'success');
    }
  } catch (error) {
    renderTableMessage(tbody, 7, error.message || 'Error al cargar préstamos vencidos.', true);
    showToast(error.message || 'Error al cargar préstamos vencidos', 'error');
  }
}

function renderUserLoansTable(loans) {
  const tbody = document.getElementById('user-loans-tbody');
  if (!tbody) {
    return;
  }

  if (loans.length === 0) {
    renderTableMessage(tbody, 6, 'Este usuario no tiene préstamos registrados.');
    return;
  }

  tbody.innerHTML = loans
    .map((loan) => {
      const isReturned = loan.estado === 'DEVUELTO';
      return `
        <tr data-testid="user-loan-row-${escapeHtml(loan.id_prestamo)}">
          <td>#${escapeHtml(loan.id_prestamo)}</td>
          <td>Libro #${escapeHtml(loan.id_libro)}</td>
          <td>${formatDate(loan.fecha_devolucion_prevista)}</td>
          <td>${formatDate(loan.fecha_devolucion_real)}</td>
          <td>${renderStatusBadge(loan.estado)}</td>
          <td>
            <div class="table-actions">
              <button
                type="button"
                class="btn btn-success btn-sm"
                data-action="return-loan"
                data-loan-id="${escapeHtml(loan.id_prestamo)}"
                data-testid="btn-return-loan-${escapeHtml(loan.id_prestamo)}"
                ${isReturned ? 'disabled' : ''}
              >
                Devolver
              </button>
              <button
                type="button"
                class="btn btn-secondary btn-sm"
                data-action="open-penalty"
                data-loan-id="${escapeHtml(loan.id_prestamo)}"
                data-testid="btn-loan-penalties-${escapeHtml(loan.id_prestamo)}"
              >
                Multas
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');
}

async function fetchLoansByUser(userId) {
  const tbody = document.getElementById('user-loans-tbody');
  renderTableMessage(tbody, 6, 'Consultando préstamos del usuario...');

  try {
    const response = await api.loans.getByUser(userId);
    currentSearchedUserId = userId;
    const loans = Array.isArray(response.data) ? response.data : [];
    renderUserLoansTable(loans);
  } catch (error) {
    renderTableMessage(tbody, 6, error.message || 'No se pudieron consultar los préstamos.', true);
    showToast(error.message || 'Error al consultar préstamos del usuario', 'error');
  }
}

async function handleCreateLoanSubmit(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const feedback = document.getElementById('loan-form-feedback');
  const submitBtn = document.getElementById('btn-submit-loan');

  clearFormErrors(form);
  clearFormFeedback(feedback);

  const userId = Number(document.getElementById('loan-user-id').value);
  const bookId = Number(document.getElementById('loan-book-id').value);
  const rawDays = document.getElementById('loan-days').value.trim();

  let valid = true;
  if (!Number.isInteger(userId) || userId <= 0) {
    setFieldError('loan-user-id', 'error-loan-user-id', 'Ingresa un ID de usuario válido (> 0).');
    valid = false;
  }
  if (!Number.isInteger(bookId) || bookId <= 0) {
    setFieldError('loan-book-id', 'error-loan-book-id', 'Ingresa un ID de libro válido (> 0).');
    valid = false;
  }

  if (!valid) {
    showFormFeedback(feedback, 'Verifica los identificadores de usuario y libro.', 'error');
    return;
  }

  const payload = {
    id_usuario: userId,
    id_libro: bookId,
    ...(rawDays !== '' ? { dias_prestamo: Number(rawDays) } : {})
  };

  submitBtn.disabled = true;
  try {
    const response = await api.loans.create(payload);
    const created = response.data;
    showFormFeedback(
      feedback,
      `Préstamo #${created.id_prestamo} registrado. Devolución prevista: ${formatDate(created.fecha_devolucion_prevista)}.`,
      'success'
    );
    showToast(`Préstamo #${created.id_prestamo} creado`, 'success');
    form.reset();
    document.getElementById('loan-days').value = '7';
    await loadOverdueLoans({ silent: true });
    if (String(currentSearchedUserId) === String(userId)) {
      await fetchLoansByUser(userId);
    }
  } catch (error) {
    showFormFeedback(feedback, error.message || 'No se pudo registrar el préstamo.', 'error');
    showToast(error.message || 'Error al registrar préstamo', 'error');
  } finally {
    submitBtn.disabled = false;
  }
}

async function handleReturnLoan(loanId) {
  const confirmed = await openConfirmModal({
    title: 'Confirmar devolución',
    message: `¿Deseas registrar la devolución del préstamo #${loanId}?`,
    confirmText: 'Registrar devolución',
    confirmVariant: 'btn-success'
  });

  if (!confirmed) {
    return;
  }

  try {
    await api.loans.returnBook(loanId);
    showToast(`Préstamo #${loanId} marcado como DEVUELTO`, 'success');
    await loadOverdueLoans({ silent: true });
    if (currentSearchedUserId) {
      await fetchLoansByUser(currentSearchedUserId);
    }
  } catch (error) {
    showToast(error.message || 'No se pudo registrar la devolución', 'error');
  }
}

async function handleLoanTableAction(event) {
  const button = event.target.closest('button[data-action]');
  if (!button) {
    return;
  }

  const action = button.dataset.action;
  const loanId = button.dataset.loanId;

  if (action === 'return-loan') {
    await handleReturnLoan(loanId);
    return;
  }

  if (action === 'open-penalty' && typeof onOpenPenaltiesForLoan === 'function') {
    onOpenPenaltiesForLoan(loanId);
  }
}

export async function loadLoansView() {
  await Promise.all([loadLoanSelectors(), loadOverdueLoans({ silent: true })]);
}

export function initLoans({ openPenaltiesForLoan } = {}) {
  onOpenPenaltiesForLoan = openPenaltiesForLoan || null;

  const createForm = document.getElementById('form-loan-create');
  const searchForm = document.getElementById('form-loans-by-user');

  createForm?.addEventListener('submit', handleCreateLoanSubmit);
  createForm?.addEventListener('reset', () => {
    clearFormErrors(createForm);
    clearFormFeedback(document.getElementById('loan-form-feedback'));
  });

  document.getElementById('select-loan-user')?.addEventListener('change', (event) => {
    if (event.target.value) {
      document.getElementById('loan-user-id').value = event.target.value;
    }
  });

  document.getElementById('select-loan-book')?.addEventListener('change', (event) => {
    if (event.target.value) {
      document.getElementById('loan-book-id').value = event.target.value;
    }
  });

  document.getElementById('select-loans-search-user')?.addEventListener('change', (event) => {
    if (event.target.value) {
      document.getElementById('loans-search-user-id').value = event.target.value;
      fetchLoansByUser(event.target.value);
    }
  });

  searchForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    const rawUserId = document.getElementById('loans-search-user-id').value.trim();
    if (!rawUserId) {
      showToast('Ingresa un ID de usuario para consultar sus préstamos', 'warning');
      return;
    }
    fetchLoansByUser(rawUserId);
  });

  document.getElementById('btn-reload-overdue')?.addEventListener('click', () => {
    loadOverdueLoans({ silent: false });
  });

  document.getElementById('user-loans-tbody')?.addEventListener('click', handleLoanTableAction);
  document.getElementById('overdue-loans-tbody')?.addEventListener('click', handleLoanTableAction);
}
