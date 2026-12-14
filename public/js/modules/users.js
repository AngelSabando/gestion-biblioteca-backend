import { api } from '../api.js';
import {
  clearFormErrors,
  clearFormFeedback,
  escapeHtml,
  formatDate,
  openConfirmModal,
  openDetailModal,
  renderStatusBadge,
  renderTableMessage,
  setFieldError,
  showFormFeedback,
  showToast
} from '../ui.js';

let usersCache = [];

function buildUserDetailHtml(user) {
  return `
    <dl class="detail-list" data-testid="user-detail-card">
      <div class="detail-item"><dt>ID Usuario</dt><dd>#${escapeHtml(user.id_usuario)}</dd></div>
      <div class="detail-item"><dt>Nombre</dt><dd>${escapeHtml(user.nombre)}</dd></div>
      <div class="detail-item"><dt>Correo</dt><dd>${escapeHtml(user.correo)}</dd></div>
      <div class="detail-item"><dt>Rol</dt><dd>${renderStatusBadge(user.rol)}</dd></div>
      <div class="detail-item"><dt>Estado</dt><dd>${renderStatusBadge(user.estado)}</dd></div>
      <div class="detail-item"><dt>Fecha Registro</dt><dd>${formatDate(user.fecha_registro)}</dd></div>
    </dl>
  `;
}

function getFilteredUsers() {
  const query = (document.getElementById('filter-users-search')?.value || '').trim().toLowerCase();
  const role = document.getElementById('filter-users-role')?.value || '';
  const status = document.getElementById('filter-users-status')?.value || '';

  return usersCache.filter((user) => {
    const matchesQuery =
      !query ||
      String(user.nombre || '').toLowerCase().includes(query) ||
      String(user.correo || '').toLowerCase().includes(query) ||
      String(user.id_usuario).includes(query);
    const matchesRole = !role || user.rol === role;
    const matchesStatus = !status || user.estado === status;
    return matchesQuery && matchesRole && matchesStatus;
  });
}

function renderUsersTable() {
  const tbody = document.getElementById('users-tbody');
  const countEl = document.getElementById('users-count');
  const filtered = getFilteredUsers();

  if (countEl) {
    countEl.textContent = `${filtered.length} ${filtered.length === 1 ? 'registro' : 'registros'}`;
  }

  if (!tbody) {
    return;
  }

  if (filtered.length === 0) {
    renderTableMessage(tbody, 7, 'No se encontraron usuarios con los criterios aplicados.');
    return;
  }

  tbody.innerHTML = filtered
    .map((user) => {
      const isInactive = user.estado === 'INACTIVO';
      return `
        <tr data-testid="user-row-${escapeHtml(user.id_usuario)}">
          <td>#${escapeHtml(user.id_usuario)}</td>
          <td>${escapeHtml(user.nombre)}</td>
          <td>${escapeHtml(user.correo)}</td>
          <td>${renderStatusBadge(user.rol)}</td>
          <td>${renderStatusBadge(user.estado)}</td>
          <td>${formatDate(user.fecha_registro)}</td>
          <td>
            <div class="table-actions">
              <button
                type="button"
                class="btn btn-secondary btn-sm"
                data-action="view-user"
                data-user-id="${escapeHtml(user.id_usuario)}"
                data-testid="btn-view-user-${escapeHtml(user.id_usuario)}"
              >
                Ver perfil
              </button>
              <button
                type="button"
                class="btn btn-danger btn-sm"
                data-action="deactivate-user"
                data-user-id="${escapeHtml(user.id_usuario)}"
                data-user-name="${escapeHtml(user.nombre)}"
                data-testid="btn-deactivate-user-${escapeHtml(user.id_usuario)}"
                ${isInactive ? 'disabled' : ''}
              >
                Desactivar
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');
}

export async function loadUsers({ silent = true } = {}) {
  const tbody = document.getElementById('users-tbody');
  renderTableMessage(tbody, 7, 'Cargando usuarios...');

  try {
    const response = await api.users.list();
    usersCache = Array.isArray(response.data) ? response.data : [];
    renderUsersTable();
    if (!silent) {
      showToast('Lista de usuarios actualizada', 'success');
    }
  } catch (error) {
    usersCache = [];
    renderTableMessage(tbody, 7, error.message || 'Error al cargar los usuarios.', true);
    showToast(error.message || 'Error al cargar los usuarios', 'error');
  }
}

function validateUserForm({ nombre, correo, contrasena }) {
  let valid = true;

  if (!nombre) {
    setFieldError('user-nombre', 'error-user-nombre', 'El nombre es obligatorio.');
    valid = false;
  }

  if (!correo) {
    setFieldError('user-correo', 'error-user-correo', 'El correo es obligatorio.');
    valid = false;
  } else if (!correo.includes('@')) {
    setFieldError('user-correo', 'error-user-correo', 'El formato de correo es inválido.');
    valid = false;
  }

  if (!contrasena) {
    setFieldError('user-contrasena', 'error-user-contrasena', 'La contraseña es obligatoria.');
    valid = false;
  } else if (contrasena.length < 6) {
    setFieldError('user-contrasena', 'error-user-contrasena', 'La contraseña debe tener al menos 6 caracteres.');
    valid = false;
  }

  return valid;
}

async function handleRegisterSubmit(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const feedback = document.getElementById('user-form-feedback');
  const submitBtn = document.getElementById('btn-submit-user');

  clearFormErrors(form);
  clearFormFeedback(feedback);

  const payload = {
    nombre: document.getElementById('user-nombre').value.trim(),
    correo: document.getElementById('user-correo').value.trim(),
    contrasena: document.getElementById('user-contrasena').value
  };

  if (!validateUserForm(payload)) {
    showFormFeedback(feedback, 'Corrige los campos marcados antes de registrar el usuario.', 'error');
    return;
  }

  submitBtn.disabled = true;
  try {
    const response = await api.users.register(payload);
    const created = response.data;
    showFormFeedback(
      feedback,
      `Usuario "${created.nombre}" registrado correctamente con ID #${created.id_usuario}.`,
      'success'
    );
    showToast(`Usuario #${created.id_usuario} registrado`, 'success');
    form.reset();
    await loadUsers({ silent: true });
  } catch (error) {
    showFormFeedback(feedback, error.message || 'No se pudo registrar el usuario.', 'error');
    showToast(error.message || 'Error al registrar usuario', 'error');
  } finally {
    submitBtn.disabled = false;
  }
}

async function handleLookupSubmit(event) {
  event.preventDefault();
  const idInput = document.getElementById('user-lookup-id');
  const resultBox = document.getElementById('user-lookup-result');
  const rawId = idInput?.value.trim();

  if (!rawId) {
    resultBox.innerHTML = '<p style="color: var(--danger);">Ingresa un ID de usuario válido.</p>';
    return;
  }

  resultBox.innerHTML = '<p class="text-muted">Consultando perfil...</p>';
  try {
    const response = await api.users.getById(rawId);
    resultBox.innerHTML = buildUserDetailHtml(response.data);
  } catch (error) {
    resultBox.innerHTML = `<p style="color: var(--danger);" role="alert">${escapeHtml(error.message)}</p>`;
  }
}

async function handleTableClick(event) {
  const button = event.target.closest('button[data-action]');
  if (!button) {
    return;
  }

  const action = button.dataset.action;
  const userId = button.dataset.userId;

  if (action === 'view-user') {
    try {
      const response = await api.users.getById(userId);
      openDetailModal(`Perfil de Usuario #${userId}`, buildUserDetailHtml(response.data));
    } catch (error) {
      showToast(error.message || 'No se pudo obtener el perfil', 'error');
    }
    return;
  }

  if (action === 'deactivate-user') {
    const userName = button.dataset.userName || `#${userId}`;
    const confirmed = await openConfirmModal({
      title: 'Desactivar usuario',
      message: `¿Seguro que deseas cambiar el estado de "${userName}" a INACTIVO?`,
      confirmText: 'Sí, desactivar',
      confirmVariant: 'btn-danger'
    });

    if (!confirmed) {
      return;
    }

    try {
      await api.users.deactivate(userId);
      showToast(`Usuario #${userId} desactivado exitosamente`, 'success');
      await loadUsers({ silent: true });
    } catch (error) {
      showToast(error.message || 'No se pudo desactivar el usuario', 'error');
    }
  }
}

export function initUsers() {
  const registerForm = document.getElementById('form-user-register');
  const lookupForm = document.getElementById('form-user-lookup');
  const tbody = document.getElementById('users-tbody');

  registerForm?.addEventListener('submit', handleRegisterSubmit);
  registerForm?.addEventListener('reset', () => {
    clearFormErrors(registerForm);
    clearFormFeedback(document.getElementById('user-form-feedback'));
  });

  lookupForm?.addEventListener('submit', handleLookupSubmit);
  tbody?.addEventListener('click', handleTableClick);

  document.getElementById('btn-reload-users')?.addEventListener('click', () => {
    loadUsers({ silent: false });
  });

  document.getElementById('filter-users-search')?.addEventListener('input', renderUsersTable);
  document.getElementById('filter-users-role')?.addEventListener('change', renderUsersTable);
  document.getElementById('filter-users-status')?.addEventListener('change', renderUsersTable);
}
