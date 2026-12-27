/** @type {Record<string, string>} */
export const STEP_LABELS = {
  on_the_way: 'On the way to pickup',
  loading: 'Loading',
  in_transit: 'On the way to delivery',
  unloading: 'Unloading',
  completed: 'Completed',
};

/** @type {Record<string, string>} */
export const NEXT_STEP_BUTTONS = {
  on_the_way: 'Start: drive to pickup',
  loading: 'At pickup: start loading',
  in_transit: 'Loaded: drive to delivery',
  unloading: 'At delivery: start unloading',
  completed: 'Everything delivered',
};

/** @type {Record<string, string>} */
export const JOB_TYPE_LABELS = {
  home: 'Home move',
  office: 'Office move',
  estate: 'Estate clearance',
  transport: 'Goods transport',
  vehicle: 'Vehicle transport',
};

/** @type {Record<string, string>} */
export const LANGUAGE_LABELS = { fi: 'Finnish', sv: 'Swedish', en: 'English', uk: 'Ukrainian' };

/** @param {string} date YYYY-MM-DD */
export function formatDate(date) {
  return new Date(`${date}T12:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}
