import { api } from '../api.js';
import {
  clearFormErrors,
  clearFormFeedback,
  escapeHtml,
  formatCurrency,
  formatDate,
  openConfirmModal,
  renderStatusBadge,
  renderTableMessage,
  setFieldError,
  showFormFeedback,
  showToast
} from '../ui.js';

let currentSearchedLoanId = null;

function renderPenaltiesTable(penalties) {
  const tbody = document.getElementById('penalties-tbody');
  if (!tbody) {
    return;
  }

  if (penalties.length === 0) {
    renderTableMessage(tbody, 6, 'No se encontraron penalizaciones para este préstamo.');
    return;
  }

  tbody.innerHTML = penalties
    .map((penalty) => {
      const isPaid = penalty.estado_pago === 'PAGADO';
      const isWaived = penalty.estado_pago === 'CONDONADO';

      return `
        <tr data-testid="penalty-row-${escapeHtml(penalty.id_penalizacion)}">
          <td>#${escapeHtml(penalty.id_penalizacion)}</td>
          <td>${escapeHtml(penalty.motivo)}</td>
          <td><strong>${formatCurrency(penalty.monto)}</strong></td>
          <td>${formatDate(penalty.fecha_penalizacion)}</td>
          <td>${renderStatusBadge(penalty.estado_pago)}</td>
          <td>
            <div class="table-actions">
              <button
                type="button"
                class="btn btn-success btn-sm"
                data-action="update-status"
                data-penalty-id="${escapeHtml(penalty.id_penalizacion)}"
                data-status="PAGADO"
                data-testid="btn-pay-penalty-${escapeHtml(penalty.id_penalizacion)}"
                ${isPaid ? 'disabled' : ''}
              >
                Pagar
              </button>
              <button
                type="button"
                class="btn btn-secondary btn-sm"
                data-action="update-status"
                data-penalty-id="${escapeHtml(penalty.id_penalizacion)}"
                data-status="CONDONADO"
                data-testid="btn-waive-penalty-${escapeHtml(penalty.id_penalizacion)}"
                ${isPaid || isWaived ? 'disabled' : ''}
              >
                Condonar
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');
}

async function fetchPenaltiesByLoan(loanId) {
  const tbody = document.getElementById('penalties-tbody');
  renderTableMessage(tbody, 6, 'Consultando penalizaciones...');

  try {
    const response = await api.penalties.getByLoan(loanId);
    currentSearchedLoanId = loanId;
    const penalties = Array.isArray(response.data) ? response.data : [];
    renderPenaltiesTable(penalties);
  } catch (error) {
    renderTableMessage(tbody, 6, error.message || 'Error al consultar penalizaciones.', true);
    showToast(error.message || 'Error al consultar penalizaciones', 'error');
  }
}

function validatePenaltyForm({ id_prestamo, motivo, monto }) {
  let valid = true;

  if (!Number.isSafeInteger(id_prestamo) || id_prestamo <= 0) {
    setFieldError('penalty-loan-id', 'error-penalty-loan-id', 'Ingresa un ID de préstamo válido (> 0).');
    valid = false;
  }

  if (!motivo) {
    setFieldError('penalty-motivo', 'error-penalty-motivo', 'El motivo de la penalización es obligatorio.');
    valid = false;
  }

  if (!Number.isFinite(monto) || monto <= 0) {
    setFieldError('penalty-monto', 'error-penalty-monto', 'El monto debe ser mayor a cero.');
    valid = false;
  }

  return valid;
}

async function handleCreatePenaltySubmit(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const feedback = document.getElementById('penalty-form-feedback');
  const submitBtn = document.getElementById('btn-submit-penalty');

  clearFormErrors(form);
  clearFormFeedback(feedback);

  const payload = {
    id_prestamo: Number(document.getElementById('penalty-loan-id').value),
    motivo: document.getElementById('penalty-motivo').value.trim(),
    monto: Number(document.getElementById('penalty-monto').value)
  };

  if (!validatePenaltyForm(payload)) {
    showFormFeedback(feedback, 'Corrige los campos marcados antes de aplicar la penalización.', 'error');
    return;
  }

  submitBtn.disabled = true;
  try {
    const response = await api.penalties.create(payload);
    const created = response.data;
    showFormFeedback(
      feedback,
      `Penalización #${created.id_penalizacion} aplicada al préstamo #${created.id_prestamo} por ${formatCurrency(created.monto)}.`,
      'success'
    );
    showToast(`Penalización #${created.id_penalizacion} registrada`, 'success');
    form.reset();

    const searchInput = document.getElementById('penalties-search-loan-id');
    if (searchInput) {
      searchInput.value = String(payload.id_prestamo);
    }
    await fetchPenaltiesByLoan(payload.id_prestamo);
  } catch (error) {
    showFormFeedback(feedback, error.message || 'No se pudo aplicar la penalización.', 'error');
    showToast(error.message || 'Error al aplicar penalización', 'error');
  } finally {
    submitBtn.disabled = false;
  }
}

async function handleTableClick(event) {
  const button = event.target.closest('button[data-action="update-status"]');
  if (!button) {
    return;
  }

  const penaltyId = button.dataset.penaltyId;
  const targetStatus = button.dataset.status;
  const actionLabel = targetStatus === 'PAGADO' ? 'marcar como PAGADA' : 'CONDONAR';

  const confirmed = await openConfirmModal({
    title: 'Actualizar estado de penalización',
    message: `¿Deseas ${actionLabel} la penalización #${penaltyId}?`,
    confirmText: targetStatus === 'PAGADO' ? 'Confirmar pago' : 'Confirmar condonación',
    confirmVariant: targetStatus === 'PAGADO' ? 'btn-success' : 'btn-primary'
  });

  if (!confirmed) {
    return;
  }

  try {
    await api.penalties.updateStatus(penaltyId, targetStatus);
    showToast(`Penalización #${penaltyId} actualizada a ${targetStatus}`, 'success');
    if (currentSearchedLoanId) {
      await fetchPenaltiesByLoan(currentSearchedLoanId);
    }
  } catch (error) {
    showToast(error.message || 'No se pudo actualizar el estado de la penalización', 'error');
  }
}

export async function loadPenaltiesView({ loanId } = {}) {
  if (loanId) {
    const createLoanInput = document.getElementById('penalty-loan-id');
    const searchLoanInput = document.getElementById('penalties-search-loan-id');
    if (createLoanInput) {
      createLoanInput.value = String(loanId);
    }
    if (searchLoanInput) {
      searchLoanInput.value = String(loanId);
    }
    await fetchPenaltiesByLoan(loanId);
  }
}

export function initPenalties() {
  const createForm = document.getElementById('form-penalty-create');
  const searchForm = document.getElementById('form-penalties-by-loan');
  const tbody = document.getElementById('penalties-tbody');

  createForm?.addEventListener('submit', handleCreatePenaltySubmit);
  createForm?.addEventListener('reset', () => {
    clearFormErrors(createForm);
    clearFormFeedback(document.getElementById('penalty-form-feedback'));
  });

  searchForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    const rawLoanId = document.getElementById('penalties-search-loan-id').value.trim();
    if (!rawLoanId) {
      showToast('Ingresa un ID de préstamo para consultar penalizaciones', 'warning');
      return;
    }
    fetchPenaltiesByLoan(rawLoanId);
  });

  tbody?.addEventListener('click', handleTableClick);
}
