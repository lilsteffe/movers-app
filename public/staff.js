import { $, api } from './lib.js';
import { showForm } from './staff-form.js';
import { showJob } from './staff-job.js';
import { showList } from './staff-list.js';

/** Each screen may return a function that stops its timers when the user leaves it.
 * @type {(() => void) | undefined} */
let leave;
let visit = 0;

async function route() {
  const current = ++visit;
  leave?.();
  leave = undefined;
  window.scrollTo(0, 0);
  const [, screen, id, action] = location.hash.split('/');
  const stop = await open(screen, id, action);
  if (current === visit) leave = stop;
  else stop?.();
}

/** @param {string} [screen] @param {string} [id] @param {string} [action]
 * @returns {Promise<(() => void) | undefined>} */
async function open(screen, id, action) {
  if (!screen) return void (await showList());
  if (screen === 'new') return void showForm();
  if (screen === 'job' && action === 'edit') return void showForm(await api('GET', `/jobs/${id}`));
  if (screen === 'job') return showJob(await api('GET', `/jobs/${id}`));
  throw new Error('Page not found');
}

/** @type {ReturnType<typeof setTimeout> | undefined} */
let messageTimer;
/** @param {string} text */
function showMessage(text) {
  $('#message').textContent = text;
  $('#message').hidden = false;
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => ($('#message').hidden = true), 5000);
}

window.addEventListener('message-to-user', (event) => showMessage(/** @type {CustomEvent} */ (event).detail));
window.addEventListener('unhandledrejection', (event) => {
  if (event.reason.status === 401) location.href = '/login';
  else showMessage(event.reason.message);
});
window.addEventListener('hashchange', route);
$('#logout').addEventListener('click', async () => {
  await api('POST', '/logout');
  location.href = '/login';
});

const company = await api('GET', '/company');
$('.brand').textContent = company.name;
document.title = `Jobs – ${company.name}`;
await route();
