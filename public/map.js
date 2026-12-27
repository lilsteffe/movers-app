const TILES = 'https://server.arcgisonline.com/ArcGIS/rest/services';

/** @typedef {{ pickupLat: number, pickupLng: number, deliveryLat: number, deliveryLng: number }} Route */

/** A satellite map with road and place names on top.
 * @param {HTMLElement} element */
export function createMap(element) {
  const map = L.map(element, { maxZoom: 20 }).setView([63.8385, 23.1307], 8);
  map.attributionControl.setPrefix(false);
  const layer = (/** @type {string} */ name, /** @type {string} */ attribution) =>
    L.tileLayer(`${TILES}/${name}/MapServer/tile/{z}/{y}/{x}`, { attribution, maxZoom: 20, maxNativeZoom: 18 }).addTo(map);
  layer('World_Imagery', 'Imagery © Esri, Maxar, Earthstar Geographics. Addresses © OpenStreetMap');
  layer('Reference/World_Transportation', '');
  layer('Reference/World_Boundaries_and_Places', '');
  return map;
}

/** @param {string} label @param {'pickup' | 'delivery'} kind */
export function pinIcon(label, kind) {
  return L.divIcon({ className: '', html: `<div class="pin ${kind}">${label}</div>`, iconSize: [30, 30] });
}

/** Draws pickup, delivery and the straight line between them.
 * @param {L.Map} map @param {Route} route @param {{ pickup: string, delivery: string }} names */
export function drawRoute(map, route, names) {
  /** @type {L.LatLngTuple} */
  const pickup = [route.pickupLat, route.pickupLng];
  /** @type {L.LatLngTuple} */
  const delivery = [route.deliveryLat, route.deliveryLng];
  const line = L.polyline([pickup, delivery], { color: '#fff', weight: 3, dashArray: '2 9' });
  const pins = [
    L.marker(pickup, { icon: pinIcon('1', 'pickup'), title: names.pickup, alt: names.pickup }),
    L.marker(delivery, { icon: pinIcon('2', 'delivery'), title: names.delivery, alt: names.delivery }),
  ];
  L.layerGroup([line, ...pins]).addTo(map);
  const showAll = () => map.fitBounds(L.latLngBounds([pickup, delivery]), { padding: [60, 60], maxZoom: 17 });
  showAll();
  return {
    showAll,
    showPickup: () => map.setView(pickup, 18),
    showDelivery: () => map.setView(delivery, 18),
  };
}

/** Returns a function that moves the truck marker, or hides it when there is no position.
 * @param {L.Map} map @param {string} name */
export function createTruck(map, name) {
  const marker = L.marker([0, 0], {
    icon: L.divIcon({ className: '', html: '<div class="truck"></div>', iconSize: [26, 26] }),
    title: name, alt: name, zIndexOffset: 1000,
  });
  return (/** @type {number | null} */ lat, /** @type {number | null} */ lng) => {
    if (lat === null || lng === null) marker.remove();
    else marker.setLatLng([lat, lng]).addTo(map);
  };
}
