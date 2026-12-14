export function escapeHtml(value) {
  if (value === null || value === undefined) {
    return '';
  }

  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function formatDate(value) {
  if (!value) {
    return '—';
  }

  const raw = String(value);
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return raw;
  }

  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) {
    return escapeHtml(raw);
  }

  return date.toISOString().split('T')[0];
}

export function formatCurrency(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) {
    return '$0.00';
  }
  return `$${num.toFixed(2)}`;
}

const BADGE_VARIANTS = {
  ACTIVO: 'badge-success',
  DISPONIBLE: 'badge-success',
  PAGADO: 'badge-success',
  DEVUELTO: 'badge-info',
  CONDONADO: 'badge-info',
  PENDIENTE: 'badge-warning',
  AGOTADO: 'badge-warning',
  VENCIDO: 'badge-danger',
  INACTIVO: 'badge-neutral',
  SUSPENDIDO: 'badge-danger',
  DESCATALOGADO: 'badge-danger',
  ADMIN: 'badge-info',
  BIBLIOTECARIO: 'badge-warning',
  LECTOR: 'badge-neutral'
};

export function renderStatusBadge(status) {
  const safe = escapeHtml(status || 'N/A');
  const variant = BADGE_VARIANTS[status] || 'badge-neutral';
  return `<span class="badge ${variant}">${safe}</span>`;
}

export function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) {
    return;
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.setAttribute('role', 'alert');
  toast.setAttribute('data-testid', 'toast');
  toast.setAttribute('data-toast-type', type);
  toast.textContent = message;

  container.appendChild(toast);

  window.setTimeout(() => {
    toast.remove();
  }, 4200);
}

export function showFormFeedback(element, message, type = 'error') {
  if (!element) {
    return;
  }
  element.textContent = message;
  element.className = `form-feedback feedback-${type}`;
  element.setAttribute('role', 'alert');
  element.hidden = false;
}

export function clearFormFeedback(element) {
  if (!element) {
    return;
  }
  element.textContent = '';
  element.className = 'form-feedback';
  element.removeAttribute('role');
  element.hidden = true;
}

export function setFieldError(inputId, errorId, message) {
  const input = document.getElementById(inputId);
  const errorEl = document.getElementById(errorId);
  if (input) {
    input.classList.toggle('input-invalid', Boolean(message));
  }
  if (errorEl) {
    errorEl.textContent = message || '';
  }
}

export function clearFormErrors(form) {
  if (!form) {
    return;
  }
  form.querySelectorAll('.input-invalid').forEach((el) => el.classList.remove('input-invalid'));
  form.querySelectorAll('.field-error').forEach((el) => {
    el.textContent = '';
  });
}

export function renderTableMessage(tbody, colspan, message, isError = false) {
  if (!tbody) {
    return;
  }
  const colorStyle = isError ? ' style="color: var(--danger);"' : '';
  tbody.innerHTML = `<tr><td colspan="${colspan}" class="table-empty"${colorStyle}>${escapeHtml(message)}</td></tr>`;
}

let activeModalResolve = null;

function closeModal(result = false) {
  const modal = document.getElementById('app-modal');
  if (!modal) {
    return;
  }
  modal.hidden = true;
  if (activeModalResolve) {
    const resolve = activeModalResolve;
    activeModalResolve = null;
    resolve(result);
  }
}

export function initModal() {
  const modal = document.getElementById('app-modal');
  const closeBtn = document.getElementById('modal-close');
  const cancelBtn = document.getElementById('modal-cancel');
  const confirmBtn = document.getElementById('modal-confirm');

  if (!modal) {
    return;
  }

  closeBtn?.addEventListener('click', () => closeModal(false));
  cancelBtn?.addEventListener('click', () => closeModal(false));
  confirmBtn?.addEventListener('click', () => closeModal(true));

  modal.addEventListener('click', (event) => {
    if (event.target === modal) {
      closeModal(false);
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !modal.hidden) {
      closeModal(false);
    }
  });
}

export function openDetailModal(title, htmlContent) {
  const modal = document.getElementById('app-modal');
  const titleEl = document.getElementById('modal-title');
  const bodyEl = document.getElementById('modal-body');
  const cancelBtn = document.getElementById('modal-cancel');
  const confirmBtn = document.getElementById('modal-confirm');

  if (!modal || !titleEl || !bodyEl) {
    return;
  }

  titleEl.textContent = title;
  bodyEl.innerHTML = htmlContent;
  if (cancelBtn) {
    cancelBtn.textContent = 'Cerrar';
  }
  if (confirmBtn) {
    confirmBtn.hidden = true;
  }
  modal.hidden = false;
}

export function openConfirmModal({
  title = 'Confirmar acción',
  message = '¿Deseas continuar?',
  confirmText = 'Confirmar',
  confirmVariant = 'btn-danger'
}) {
  const modal = document.getElementById('app-modal');
  const titleEl = document.getElementById('modal-title');
  const bodyEl = document.getElementById('modal-body');
  const cancelBtn = document.getElementById('modal-cancel');
  const confirmBtn = document.getElementById('modal-confirm');

  if (!modal || !titleEl || !bodyEl || !confirmBtn) {
    return Promise.resolve(false);
  }

  titleEl.textContent = title;
  bodyEl.innerHTML = `<p>${escapeHtml(message)}</p>`;
  if (cancelBtn) {
    cancelBtn.textContent = 'Cancelar';
  }
  confirmBtn.textContent = confirmText;
  confirmBtn.className = `btn ${confirmVariant}`;
  confirmBtn.hidden = false;
  modal.hidden = false;

  return new Promise((resolve) => {
    activeModalResolve = resolve;
  });
}
