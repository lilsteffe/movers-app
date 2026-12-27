import { $, api, html } from './lib.js';
import { formatDate, JOB_TYPE_LABELS, STEP_LABELS } from './staff-labels.js';

export async function showList() {
  /** @type {any[]} */
  const jobs = await api('GET', '/jobs');
  const today = new Date().toLocaleDateString('sv-SE'); // YYYY-MM-DD in local time
  const open = jobs.filter((job) => job.nextStep);
  $('main').innerHTML = html`
    <div class="list">
      <div class="list-head"><h1>Jobs</h1><a class="button primary" href="#/new">New job</a></div>
      ${jobs.length ? '' : html`<p class="empty">No jobs yet. Add the first one with “New job”.</p>`}
      ${section('Not finished from earlier days', open.filter((job) => job.date < today))}
      ${section('Today', open.filter((job) => job.date === today))}
      ${section('Coming up', open.filter((job) => job.date > today))}
      ${section('Completed', jobs.filter((job) => !job.nextStep).reverse())}
    </div>`.text;
}

/** @param {string} title @param {any[]} jobs */
function section(title, jobs) {
  if (!jobs.length) return '';
  return html`<section><h2>${title}</h2><ul class="jobs" style="margin:0;padding:0">${jobs.map(jobLink)}</ul></section>`;
}

/** @param {any} job */
function jobLink(job) {
  const active = job.currentStep && job.nextStep;
  return html`
    <li><a class="job-link" href="#/job/${job.id}">
      <time datetime="${job.date}T${job.time}">${job.time}<small>${formatDate(job.date)}</small></time>
      <div>
        <strong>${job.customerName}</strong> <span class="muted">${JOB_TYPE_LABELS[job.jobType]}</span>
        <div class="addresses">${job.pickupAddress} → ${job.deliveryAddress}</div>
        ${job.crew || job.vehicle ? html`<div class="muted">${[job.crew, job.vehicle].filter(Boolean).join(', ')}</div>` : ''}
      </div>
      <span class="state ${active ? 'active' : ''}">${job.currentStep ? STEP_LABELS[job.currentStep] : 'Booked'}</span>
    </a></li>`;
}
