import { $, api, html } from './lib.js';
import { createMap, pinIcon } from './map.js';
import { JOB_TYPE_LABELS, LANGUAGE_LABELS } from './staff-labels.js';

/** The form for a new job, or for editing `job`.
 * @param {any} [job] */
export function showForm(job) {
  const value = (/** @type {string} */ key) => job?.[key] ?? '';
  const options = (/** @type {Record<string, string>} */ labels, /** @type {string} */ selected) =>
    Object.entries(labels).map(([key, label]) => html`<option value="${key}" ${key === selected ? 'selected' : ''}>${label}</option>`);

  const place = (/** @type {string} */ kind, /** @type {string} */ title) => html`
    <section data-place="${kind}">
      <h2>${title}</h2>
      <label>Address
        <span class="find">
          <input name="${kind}Address" value="${value(`${kind}Address`)}" autocomplete="off" required>
          <button type="button" data-find="${kind}">Find</button>
        </span>
      </label>
      <p class="pin-state muted" role="status" data-pin-state="${kind}"></p>
      <label>Floor, lift, door code, parking
        <textarea name="${kind}Access">${value(`${kind}Access`)}</textarea>
      </label>
    </section>`;

  $('main').innerHTML = html`
    <div class="split">
      <div class="map-pane follow"><div class="map"></div></div>
      <form class="info">
        <h1>${job ? 'Edit job' : 'New job'}</h1>
        <section>
          <h2>Customer</h2>
          <label>Name <input name="customerName" value="${value('customerName')}" autocomplete="off" required></label>
          <div class="pair">
            <label>Phone <input name="phone" type="tel" value="${value('phone')}" autocomplete="off" required></label>
            <label>Language <select name="language">${options(LANGUAGE_LABELS, value('language'))}</select></label>
          </div>
          <label>Email (optional) <input name="email" type="email" value="${value('email')}" autocomplete="off"></label>
        </section>
        <section>
          <h2>Job</h2>
          <label>Type <select name="jobType">${options(JOB_TYPE_LABELS, value('jobType'))}</select></label>
          <div class="pair">
            <label>Date <input name="date" type="date" value="${value('date')}" required></label>
            <label>Start time <input name="time" type="time" value="${value('time')}" required></label>
            <label>Crew <input name="crew" value="${value('crew')}"></label>
            <label>Vehicle <input name="vehicle" value="${value('vehicle')}"></label>
          </div>
          <label>What needs to be done <textarea name="description" required>${value('description')}</textarea></label>
          <label>Items to move <textarea name="items">${value('items')}</textarea></label>
          <label>Notes for staff only <textarea name="notes">${value('notes')}</textarea></label>
        </section>
        ${place('pickup', 'Pickup')}
        ${place('delivery', 'Delivery')}
        <div class="row">
          <button class="primary">${job ? 'Save changes' : 'Create job'}</button>
          <a class="button plain" href="${job ? `#/job/${job.id}` : '#/'}">Cancel</a>
        </div>
      </form>
    </div>`.text;

  const pins = createPins(job);
  $('form').addEventListener('submit', async (/** @type {SubmitEvent} */ event) => {
    event.preventDefault();
    const input = { ...Object.fromEntries(new FormData($('form'))), ...pins.coordinates() };
    const saved = job ? await api('PUT', `/jobs/${job.id}`, input) : await api('POST', '/jobs', input);
    location.hash = `#/job/${saved.id}`;
  });
}

/** Pins that are set by finding an address, tapping the map or dragging.
 * @param {any} [job] */
function createPins(job) {
  const map = createMap($('.map'));
  /** @type {Record<string, L.Marker>} */
  const markers = {
    pickup: L.marker([0, 0], { icon: pinIcon('1', 'pickup'), draggable: true, title: 'Pickup' }),
    delivery: L.marker([0, 0], { icon: pinIcon('2', 'delivery'), draggable: true, title: 'Delivery' }),
  };
  let selected = 'pickup';

  const say = (/** @type {string} */ kind, /** @type {string} */ text) => ($(`[data-pin-state=${kind}]`).textContent = text);
  const place = (/** @type {string} */ kind, /** @type {L.LatLngExpression} */ position) => {
    markers[kind].setLatLng(position).addTo(map);
    say(kind, 'Pin is on the map. Drag it to the exact door.');
  };

  for (const kind of ['pickup', 'delivery']) {
    if (job) place(kind, [job[`${kind}Lat`], job[`${kind}Lng`]]);
    else say(kind, 'Press Find, or tap the map to place the pin.');

    $(`[data-place=${kind}]`).addEventListener('focusin', () => (selected = kind));
    $(`[name=${kind}Address]`).addEventListener('input', () => {
      markers[kind].remove();
      say(kind, 'Press Find, or tap the map to place the pin.');
    });
    $(`[data-find=${kind}]`).addEventListener('click', async () => {
      const input = $(`[name=${kind}Address]`);
      if (!input.reportValidity()) return;
      const address = input.value;
      say(kind, 'Searching…');
      try {
        const { lat, lng } = await api('GET', `/geocode?q=${encodeURIComponent(address)}`);
        if (input.value !== address) return;
        place(kind, [lat, lng]);
        map.setView([lat, lng], 18);
      } catch (error) {
        say(kind, /** @type {Error} */ (error).message);
      }
    });
  }
  if (job) map.fitBounds(L.latLngBounds([markers.pickup.getLatLng(), markers.delivery.getLatLng()]), { padding: [60, 60], maxZoom: 17 });
  map.on('click', (event) => place(selected, event.latlng));

  return {
    coordinates() {
      for (const kind of ['pickup', 'delivery']) {
        if (!map.hasLayer(markers[kind])) throw new Error(`Place the ${kind} pin on the map first.`);
      }
      const pickup = markers.pickup.getLatLng().wrap();
      const delivery = markers.delivery.getLatLng().wrap();
      return { pickupLat: pickup.lat, pickupLng: pickup.lng, deliveryLat: delivery.lat, deliveryLng: delivery.lng };
    },
  };
}
