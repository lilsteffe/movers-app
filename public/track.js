import { $, api, html } from './lib.js';
import { createMap, createTruck, drawRoute } from './map.js';
import { TEXTS } from './track-texts.js';

const REFRESH_MS = 10_000;
const token = location.pathname.split('/')[2];
const load = () => api('GET', `/track/${token}`);

/** @param {any} job */
function start(job) {
  const texts = TEXTS[job.language];
  document.documentElement.lang = job.language;
  document.title = `${texts.title} – ${job.companyName}`;
  $('.brand').textContent = job.companyName;
  $('main').innerHTML = html`
    <div class="split">
      <div class="map-pane"><div class="map"></div></div>
      <div class="info"></div>
    </div>`.text;

  const map = createMap($('.map'));
  drawRoute(map, job, texts);
  const moveTruck = createTruck(map, texts.truck);
  let shown = '';
  const render = (/** @type {any} */ latest) => {
    moveTruck(latest.truckLat, latest.truckLng);
    const content = info(latest).text;
    if (content !== shown) $('.info').innerHTML = shown = content;
  };

  render(job);
  setInterval(async () => {
    try {
      render(await load());
      $('#message').hidden = true;
    } catch (error) {
      const gone = /** @type {any} */ (error).status === 404;
      $('#message').textContent = gone ? texts.notFound : texts.offline;
      $('#message').hidden = false;
    }
  }, REFRESH_MS);
}

/** @param {any} job */
function info(job) {
  const texts = TEXTS[job.language];
  const clock = (/** @type {string} */ at) => new Date(at).toLocaleTimeString(job.language, { hour: '2-digit', minute: '2-digit', hour12: false });
  const date = new Date(`${job.date}T12:00`).toLocaleDateString(job.language, { weekday: 'long', day: 'numeric', month: 'long' });
  return html`
    <div aria-live="polite">
      <h1>${job.currentStep ? texts.headline[job.currentStep] : texts.booked}</h1>
      ${job.truckAt ? html`<p class="muted">${texts.updated(clock(job.truckAt))}</p>` : ''}
    </div>
    <ol class="steps">${job.steps.map((/** @type {any} */ s) => html`
      <li class="${s.at ? 'done' : ''} ${s.step === job.currentStep ? 'current' : ''}">
        ${texts.steps[s.step]} ${s.at ? html`<time>${clock(s.at)}</time>` : ''}
      </li>`)}
    </ol>
    <section>
      <div class="place"><span class="pin pickup">1</span><h2>${texts.pickup}</h2><p>${job.pickupAddress}</p></div>
      <div class="place"><span class="pin delivery">2</span><h2>${texts.delivery}</h2><p>${job.deliveryAddress}</p></div>
    </section>
    <section>
      <dl class="facts">
        <dt>${texts.when}</dt><dd>${date}, ${job.time}</dd>
        ${job.crew ? html`<dt>${texts.crew}</dt><dd>${job.crew}</dd>` : ''}
        ${job.vehicle ? html`<dt>${texts.vehicle}</dt><dd>${job.vehicle}</dd>` : ''}
      </dl>
      <a class="button primary" href="tel:${job.companyPhone}">${texts.call}</a>
    </section>`;
}

try {
  start(await load());
} catch (error) {
  if (/** @type {any} */ (error).status !== 404) throw error;
  $('main').innerHTML = html`<div class="info">${Object.values(TEXTS).map((t) => html`<p>${t.notFound}</p>`)}</div>`.text;
}
