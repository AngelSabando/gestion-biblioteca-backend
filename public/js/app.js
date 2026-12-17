import { api } from './api.js';
import { initBooks, loadBooks } from './modules/books.js';
import { initDashboard, loadDashboard } from './modules/dashboard.js';
import { initLoans, loadLoansView } from './modules/loans.js';
import { initPenalties, loadPenaltiesView } from './modules/penalties.js';
import { initUsers, loadUsers } from './modules/users.js';
import { initModal, showToast } from './ui.js';

const VALID_VIEWS = ['dashboard', 'users', 'books', 'loans', 'penalties'];

const viewLoaders = {
  dashboard: () => loadDashboard({ silent: true }),
  users: () => loadUsers({ silent: true }),
  books: () => loadBooks({ silent: true }),
  loans: () => loadLoansView(),
  penalties: (options) => loadPenaltiesView(options)
};
let appInitialized = false;

export function registerViewLoader(viewName, loaderFn) {
  viewLoaders[viewName] = loaderFn;
}

export function navigateTo(viewName, options = {}) {
  const target = VALID_VIEWS.includes(viewName) ? viewName : 'dashboard';

  document.querySelectorAll('.nav-link').forEach((link) => {
    const isActive = link.dataset.view === target;
    link.classList.toggle('active', isActive);
    if (isActive) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  });

  document.querySelectorAll('[data-view-panel]').forEach((panel) => {
    const isActive = panel.dataset.viewPanel === target;
    panel.hidden = !isActive;
    panel.classList.toggle('active', isActive);
  });

  if (window.location.hash !== `#${target}`) {
    window.history.replaceState(null, '', `#${target}`);
  }

  if (!options.skipLoad && typeof viewLoaders[target] === 'function') {
    viewLoaders[target](options);
  }
}

async function checkApiHealth({ notify = false } = {}) {
  const badge = document.getElementById('api-status-badge');
  if (badge) {
    badge.textContent = 'Verificando...';
    badge.className = 'badge badge-neutral';
  }

  try {
    await api.health.check();
    if (badge) {
      badge.textContent = 'En línea';
      badge.className = 'badge badge-success';
    }
    if (notify) {
      showToast('Conexión exitosa con la API (/api/v1/health)', 'success');
    }
  } catch (error) {
    if (badge) {
      badge.textContent = 'Sin conexión';
      badge.className = 'badge badge-danger';
    }
    if (notify) {
      showToast(error.message || 'No se pudo conectar con la API', 'error');
    }
  }
}

function bindNavigation() {
  document.querySelectorAll('.nav-link').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      navigateTo(link.dataset.view);
    });
  });

  document.querySelectorAll('[data-goto]').forEach((btn) => {
    btn.addEventListener('click', () => {
      navigateTo(btn.dataset.goto);
    });
  });

  window.addEventListener('hashchange', () => {
    const hashView = window.location.hash.replace('#', '');
    if (VALID_VIEWS.includes(hashView)) {
      navigateTo(hashView);
    }
  });

  document.getElementById('btn-check-health')?.addEventListener('click', () => {
    checkApiHealth({ notify: true });
  });
}

function bootstrapApp() {
  initModal();
  initDashboard();
  initUsers();
  initBooks();
  initLoans({
    openPenaltiesForLoan: (loanId) => navigateTo('penalties', { loanId })
  });
  initPenalties();
  bindNavigation();
  checkApiHealth({ notify: false });

  const initialView = window.location.hash.replace('#', '');
  navigateTo(VALID_VIEWS.includes(initialView) ? initialView : 'dashboard');
}

function showLogin() {
  document.getElementById('login-screen').hidden = false;
  document.querySelector('.app-shell').hidden = true;
}

function showApp(user) {
  document.getElementById('login-screen').hidden = true;
  document.querySelector('.app-shell').hidden = false;
  document.getElementById('signed-in-user').textContent = user.correo;
  if (!appInitialized) {
    bootstrapApp();
    appInitialized = true;
  }
}

function initAuthentication() {
  const loginScreen = document.getElementById('login-screen');
  const loginForm = document.getElementById('form-login');
  const loginError = document.getElementById('login-error');
  const loginButton = document.getElementById('btn-login');

  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    loginError.hidden = true;
    loginButton.disabled = true;

    try {
      const response = await api.auth.login({
        correo: document.getElementById('login-correo').value.trim(),
        contrasena: document.getElementById('login-contrasena').value
      });
      showApp(response.data);
    } catch (error) {
      loginError.textContent = error.message;
      loginError.hidden = false;
    } finally {
      loginButton.disabled = false;
    }
  });

  document.getElementById('btn-logout').addEventListener('click', async () => {
    try {
      await api.auth.logout();
      document.getElementById('login-contrasena').value = '';
      loginScreen.hidden = false;
      document.querySelector('.app-shell').hidden = true;
    } catch (error) {
      showToast(error.message || 'No se pudo cerrar la sesión', 'error');
    }
  });

  api.auth.me()
    .then((response) => showApp(response.data))
    .catch((error) => {
      showLogin();
      if (error.statusCode !== 401) {
        loginError.textContent = error.message || 'No se pudo verificar la sesión.';
        loginError.hidden = false;
      }
    });
}

document.addEventListener('DOMContentLoaded', initAuthentication);
