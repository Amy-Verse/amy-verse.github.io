// The map on About: turns <div class="town-map">caption</div> into a covered map. As with the videos, nothing is asked of
// OpenStreetMap until a reader clicks "Show the map", and the choice isn't stored. Without this script the caption still says where.
// Leaflet (leaflet/, free, with its licence) moves and zooms it; the pictures come from OpenStreetMap's own server.
// Its rules: operations.osmfoundation.org/policies/tiles.
(() => {
  const TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
  const TOWN = [51.558, -1.781];     // the middle of the town, never a street
  const MIDDLE = [51.53, -1.44];     // a little to the east, so that London and Cardiff both fit
  const CLOSEST = 11, WIDEST = 2;    // from whole continents down to the town: no streets
  const WORLD = [[-85, -540], [85, 540]];   // no empty space above and below; sideways the world goes round
  const PIN = '<svg viewBox="0 0 30 40" width="30" height="40"><path d="M15 39C11 29 2 23 2 14a13 13 0 0 1 26 0c0 9-9 15-13 25z"/><circle cx="15" cy="14" r="4.5"/></svg><b>Swindon</b>';

  const here = document.currentScript.src;
  const add = (tag, attrs) => new Promise((done, failed) => document.head.append(Object.assign(document.createElement(tag), attrs, { onload: done, onerror: failed })));

  const place = document.querySelector(".town-map");
  const figure = document.createElement("figure");
  figure.className = "map-figure";
  figure.innerHTML = `<div class="map" role="region" aria-label="World map that opens on southern England and Wales. A pin marks Swindon, between Bristol in the west and London in the east.">
    <div class="map-start"><div class="pin" aria-hidden="true">${PIN}</div>
    <p class="map-ask"><button type="button">Show the map</button> <span>It loads from OpenStreetMap, which then sees your IP address (<a href="https://osmfoundation.org/wiki/Privacy_Policy">privacy policy</a>).</span></p></div></div>
    <figcaption>${place.innerHTML} <span class="map-fingers">Move the map with two fingers.</span> <span class="map-credit">Map data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors.</span></figcaption>`;
  place.replaceWith(figure);
  const box = figure.querySelector(".map"), start = box.querySelector(".map-start"), ask = box.querySelector(".map-ask");

  ask.querySelector("button").addEventListener("click", async () => {
    ask.hidden = true;
    try {
      await Promise.all([add("link", { rel: "stylesheet", href: new URL("leaflet/leaflet.css", here).href }), add("script", { src: new URL("leaflet/leaflet.js", here).href })]);
    } catch { ask.hidden = false; return; }
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const touch = matchMedia("(pointer: coarse)").matches;   // one finger scrolls the page, two move the map
    start.remove();
    box.classList.add("live");
    const map = L.map(box, { attributionControl: false, scrollWheelZoom: false, dragging: !touch, minZoom: WIDEST, maxZoom: CLOSEST, maxBounds: WORLD, maxBoundsViscosity: 1, worldCopyJump: true, zoomAnimation: !calm, fadeAnimation: !calm, inertia: false })
      .setView(MIDDLE, box.clientWidth > 500 ? 8 : 7);
    L.tileLayer(TILES, { maxZoom: CLOSEST }).addTo(map);
    L.marker(TOWN, { icon: L.divIcon({ className: "pin", html: PIN, iconSize: [30, 40], iconAnchor: [15, 39] }), interactive: false, keyboard: false }).addTo(map);
    // plus and minus keep the town where it is, as long as it is in view
    map.setZoom = (zoom) => map.setZoomAround(map.getBounds().contains(TOWN) ? L.latLng(TOWN) : map.getCenter(), Math.min(CLOSEST, Math.max(WIDEST, zoom)));
    box.focus({ preventScroll: true });
  });
})();
