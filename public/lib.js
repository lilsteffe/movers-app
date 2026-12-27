/** @param {string} selector @returns {any} */
export function $(selector) {
  const element = document.querySelector(selector);
  if (!element) throw new Error(`Missing element ${selector}`);
  return element;
}

class Html {
  /** @param {string} text */
  constructor(text) { this.text = text; }
  toString() { return this.text; }
}

/** Template tag that escapes every value except nested html`` results.
 * @param {TemplateStringsArray} strings @param {unknown[]} values */
export function html(strings, ...values) {
  return new Html(String.raw({ raw: strings }, ...values.map(toText)));
}

/** @param {unknown} value @returns {string} */
function toText(value) {
  if (value instanceof Html) return value.text;
  if (Array.isArray(value)) return value.map(toText).join('');
  return String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

/** @param {string} method @param {string} path @param {unknown} [body] @returns {Promise<any>} */
export async function api(method, path, body) {
  const response = await fetch(`/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (response.status === 204) return undefined;
  const data = await response.json();
  if (!response.ok) throw Object.assign(new Error(data.error), { status: response.status });
  return data;
}
