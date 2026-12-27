import { HttpError } from './errors.ts';

/** Finds an address with OpenStreetMap's Nominatim. Only the address text is sent. */
export async function geocode(address: string): Promise<{ lat: number; lng: number }> {
  const url = new URL('https://nominatim.openstreetmap.org/search');
  url.search = new URLSearchParams({ q: address, format: 'jsonv2', limit: '1' }).toString();
  const response = await fetch(url, { headers: { 'User-Agent': 'movers-app/1.0' } });
  if (!response.ok) throw new HttpError(502, `Address search failed (${response.status})`);
  const [place] = (await response.json()) as { lat: string; lon: string }[];
  if (!place) throw new HttpError(404, 'Address not found. Tap the map to place the pin.');
  return { lat: Number(place.lat), lng: Number(place.lon) };
}
