# Movers app

One web app for a moving company:

- **Staff** (`/`): the job list, and for each job the satellite map with pickup and delivery, customer contacts,
  job description, items, access notes, navigation and progress buttons.
- **Customer** (`/track/<secret link>`): live progress and the truck on the map, in Finnish, Swedish, English or
  Ukrainian. No login. Contact details, door codes, items and staff notes are never sent to this page.

## Run it

Needs Node 22.18 or newer.

```bash
npm install
```

```bash
cp .env.example .env
```

Set `STAFF_PASSWORD` in `.env`, then:

```bash
npm start
```

Open http://localhost:3000.

## Put it online

`render.yaml` sets the app up on [Render](https://render.com) in Frankfurt, with a disk that keeps the data.

1. In Render, choose **New > Blueprint** and pick this repository.
2. `STAFF_PASSWORD`: choose one of at least 12 characters.
3. `BASE_URL`: the address customers will use, starting with `https://`. Tracking links are built from it.
4. In the service's settings, add that address as a custom domain, then create the DNS record Render shows.

The app also runs on any other server with Node and a permanent disk, behind https. All data is in the one
file named by `DB_PATH`.

## Good to know

- **Live location** is sent from the mover's phone while the job page is open and on screen. Phones pause it when
  another app, such as Google Maps, is in front. The customer then sees the last position and its time.
- The position is stored only while the job is "on the way", and is erased at the next step.
- Everyone on the staff shares one password.
- **Satellite images** come from Esri. Check their terms, or get an ArcGIS key, before commercial use.
- **Address search** uses OpenStreetMap's public Nominatim service, which is for light use (one search per second).

## Check changes

```bash
npm test
```

```bash
npm run typecheck
```
