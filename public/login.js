import { $, api } from './lib.js';

$('form').addEventListener('submit', async (/** @type {SubmitEvent} */ event) => {
  event.preventDefault();
  try {
    await api('POST', '/login', { password: $('[name=password]').value });
    location.href = '/';
  } catch (error) {
    $('[role=alert]').textContent = /** @type {Error} */ (error).message;
  }
});
