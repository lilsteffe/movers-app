import { $, api, html } from './lib.js';
import { createTruck, createMap, drawRoute } from './map.js';
import { formatDate, JOB_TYPE_LABELS, NEXT_STEP_BUTTONS, STEP_LABELS } from './staff-labels.js';
import { startSharing } from './staff-location.js';
import { TEXTS } from './track-texts.js';

const REFRESH_MS = 10_000;

/** @param {any} job */
export function showJob(job) {
  $('main').innerHTML = html`
    <div class="split">
      <div class="map-pane">
        <div class="map"></div>
        <div class="map-buttons">
          <button data-show="showAll">Whole route</button>
          <button data-show="showPickup">Pickup</button>
          <button data-show="showDelivery">Delivery</button>
        </div>
      </div>
      <div class="info"></div>
    </div>`.text;

  const map = createMap($('.map'));
  const views = drawRoute(map, job, { pickup: 'Pickup', delivery: 'Delivery' });
  const moveTruck = createTruck(map, 'Truck');
  $('.map-buttons').addEventListener('click', (/** @type {any} */ event) => {
    const view = /** @type {keyof typeof views | undefined} */ (event.target.dataset.show);
    if (view) views[view]();
  });

  /** @type {(() => void) | undefined} */
  let stopSharing;
  let shown = '';

  const render = (/** @type {any} */ latest) => {
    job = latest;
    moveTruck(job.truckLat, job.truckLng);
    const content = jobInfo(job, stopSharing !== undefined).text;
    if (content !== shown) $('.info').innerHTML = shown = content;
  };

  /** @type {Record<string, () => unknown>} */
  const actions = {
    next: async () => render(await api('POST', `/jobs/${job.id}/steps`, { step: job.nextStep })),
    undo: async () => {
      if (confirm(`Undo “${STEP_LABELS[job.currentStep]}”?`)) render(await api('DELETE', `/jobs/${job.id}/steps/${job.currentStep}`));
    },
    share: () => {
      if (stopSharing) {
        stopSharing();
        stopSharing = undefined;
      } else {
        stopSharing = startSharing({ id: job.id, isDriving: () => job.driving, onUpdate: render });
      }
      render(job);
    },
    copy: async () => {
      await navigator.clipboard.writeText(job.trackingUrl);
      window.dispatchEvent(new CustomEvent('message-to-user', { detail: 'Tracking link copied' }));
    },
    remove: async () => {
      if (!confirm(`Delete the job for ${job.customerName}? The tracking link will stop working. This cannot be undone.`)) return;
      await api('DELETE', `/jobs/${job.id}`);
      location.hash = '#/';
    },
  };
  $('.info').addEventListener('click', async (/** @type {any} */ event) => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    button.disabled = true;
    try {
      await actions[button.dataset.action]();
    } finally {
      button.disabled = false;
    }
  });

  render(job);
  const timer = setInterval(async () => render(await api('GET', `/jobs/${job.id}`)), REFRESH_MS);
  return () => {
    clearInterval(timer);
    stopSharing?.();
    map.remove();
  };
}

/** @param {any} job @param {boolean} sharing */
function jobInfo(job, sharing) {
  const tel = job.phone.replace(/[^+\d]/g, '');
  const text = encodeURIComponent(`${TEXTS[job.language].invite} ${job.trackingUrl}`);
  return html`
    <div>
      <p class="muted">${JOB_TYPE_LABELS[job.jobType]}</p>
      <h1>${job.customerName}</h1>
      <p><time>${formatDate(job.date)}, ${job.time}</time></p>
    </div>
    <section>
      ${job.nextStep ? html`<button class="primary next-step" data-action="next">${NEXT_STEP_BUTTONS[job.nextStep]}</button>` : ''}
      ${job.nextStep ? html`<button data-action="share" aria-pressed="${sharing}">${sharing ? 'Stop sharing my location' : 'Share my location with the customer'}</button>` : ''}
      ${sharing ? html`<p class="muted">${job.driving ? 'The customer sees where you are. Keep this page open.' : 'Your location is sent only while you are driving.'}</p>` : ''}
      <ol class="steps">${job.steps.map((/** @type {any} */ s) => html`
        <li class="${s.at ? 'done' : ''} ${s.step === job.currentStep ? 'current' : ''}">
          ${STEP_LABELS[s.step]}
          ${s.at ? html`<time>${new Date(s.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</time>` : ''}
        </li>`)}
      </ol>
      ${job.currentStep ? html`<div><button class="plain" data-action="undo">Undo last step</button></div>` : ''}
    </section>
    <section>
      <h2>Customer</h2>
      <dl class="facts">
        <dt>Phone</dt><dd class="num">${job.phone}</dd>
        ${job.email ? html`<dt>Email</dt><dd>${job.email}</dd>` : ''}
      </dl>
      <div class="row">
        <a class="button" href="tel:${tel}">Call</a>
        <a class="button" href="sms:${tel}">Text</a>
        ${job.email ? html`<a class="button" href="mailto:${encodeURIComponent(job.email)}">Email</a>` : ''}
      </div>
    </section>
    <section>
      <h2>Tracking link</h2>
      <p class="muted">The customer can follow the move here, without logging in.</p>
      <div class="row">
        <a class="button" href="sms:${tel}?&body=${text}">Text the link</a>
        <button data-action="copy">Copy link</button>
        <a class="button plain" href="${job.trackingUrl}" target="_blank" rel="noopener">See what they see</a>
      </div>
    </section>
    <section>
      <h2>The job</h2>
      <p class="prewrap">${job.description}</p>
      <dl class="facts">
        ${job.crew ? html`<dt>Crew</dt><dd>${job.crew}</dd>` : ''}
        ${job.vehicle ? html`<dt>Vehicle</dt><dd>${job.vehicle}</dd>` : ''}
      </dl>
    </section>
    <section>
      ${place(job, 'pickup', 'Pickup', '1')}
      ${place(job, 'delivery', 'Delivery', '2')}
    </section>
    ${job.items ? html`<section><h2>Items to move</h2><p class="prewrap">${job.items}</p></section>` : ''}
    ${job.notes ? html`<section><h2>Staff notes</h2><p class="prewrap">${job.notes}</p></section>` : ''}
    <section>
      <div class="row">
        <a class="button" href="#/job/${job.id}/edit">Edit job</a>
        <button class="plain danger" data-action="remove">Delete job</button>
      </div>
    </section>`;
}

/** @param {any} job @param {'pickup' | 'delivery'} kind @param {string} title @param {string} number */
function place(job, kind, title, number) {
  const destination = `${job[`${kind}Lat`]},${job[`${kind}Lng`]}`;
  return html`
    <div class="place">
      <span class="pin ${kind}">${number}</span>
      <h2>${title}</h2>
      <p>${job[`${kind}Address`]}</p>
      <p class="prewrap muted">${job[`${kind}Access`]}</p>
      <div style="grid-column:2">
        <a class="button" href="https://www.google.com/maps/dir/?api=1&destination=${destination}" target="_blank" rel="noopener">Navigate</a>
      </div>
    </div>`;
}
