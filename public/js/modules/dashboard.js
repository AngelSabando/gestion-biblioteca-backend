import { api } from '../api.js';
import { escapeHtml, formatDate, renderStatusBadge, renderTableMessage, showToast } from '../ui.js';

function updateKpiText(id, text) {
  const el = document.getElementById(id);
  if (el) {
    el.textContent = text;
  }
}

function renderOverduePreview(loans) {
  const tbody = document.getElementById('dashboard-overdue-tbody');
  if (!tbody) {
    return;
  }

  if (!Array.isArray(loans) || loans.length === 0) {
    renderTableMessage(tbody, 5, 'No hay préstamos vencidos actualmente.');
    return;
  }

  tbody.innerHTML = loans
    .map(
      (loan) => `
        <tr data-testid="dashboard-overdue-row-${escapeHtml(loan.id_prestamo)}">
          <td>#${escapeHtml(loan.id_prestamo)}</td>
          <td>Usuario #${escapeHtml(loan.id_usuario)}</td>
          <td>Libro #${escapeHtml(loan.id_libro)}</td>
          <td>${formatDate(loan.fecha_devolucion_prevista)}</td>
          <td>${renderStatusBadge(loan.estado)}</td>
        </tr>
      `
    )
    .join('');
}

export async function loadDashboard({ silent = true } = {}) {
  const tbody = document.getElementById('dashboard-overdue-tbody');
  renderTableMessage(tbody, 5, 'Cargando información...');

  const [healthResult, usersResult, booksResult, overdueResult] = await Promise.allSettled([
    api.health.check(),
    api.users.list(),
    api.books.list(),
    api.loans.getOverdue()
  ]);

  if (healthResult.status === 'fulfilled') {
    updateKpiText('kpi-api-status', 'En línea');
    updateKpiText('kpi-api-timestamp', `Última verificación: ${formatDate(healthResult.value.timestamp)}`);
  } else {
    updateKpiText('kpi-api-status', 'Sin conexión');
    updateKpiText('kpi-api-timestamp', healthResult.reason?.message || 'Error al consultar /health');
  }

  if (usersResult.status === 'fulfilled') {
    const users = usersResult.value.data || [];
    const activeCount = users.filter((u) => u.estado === 'ACTIVO').length;
    updateKpiText('kpi-users-total', String(users.length));
    updateKpiText('kpi-users-active', `Activos: ${activeCount}`);
  } else {
    updateKpiText('kpi-users-total', '!');
    updateKpiText('kpi-users-active', 'Error al cargar usuarios');
  }

  if (booksResult.status === 'fulfilled') {
    const books = booksResult.value.data || [];
    const totalAvailable = books.reduce((sum, b) => sum + Number(b.licencias_disponibles || 0), 0);
    updateKpiText('kpi-books-total', String(books.length));
    updateKpiText('kpi-books-licenses', `Licencias disp.: ${totalAvailable}`);
  } else {
    updateKpiText('kpi-books-total', '!');
    updateKpiText('kpi-books-licenses', 'Error al cargar libros');
  }

  if (overdueResult.status === 'fulfilled') {
    const overdue = overdueResult.value.data || [];
    updateKpiText('kpi-loans-overdue', String(overdue.length));
    renderOverduePreview(overdue);
  } else {
    updateKpiText('kpi-loans-overdue', '!');
    renderTableMessage(
      tbody,
      5,
      overdueResult.reason?.message || 'No se pudieron cargar los préstamos vencidos.',
      true
    );
  }

  if (!silent) {
    showToast('Resumen general actualizado', 'success');
  }
}

export function initDashboard() {
  const refreshBtn = document.getElementById('btn-refresh-dashboard');
  refreshBtn?.addEventListener('click', () => {
    loadDashboard({ silent: false });
  });
}
