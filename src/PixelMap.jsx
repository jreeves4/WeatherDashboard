import { useState, useEffect } from "react";
import { geoContains } from "d3-geo";
import { feature } from "topojson-client";
import { loggedFetch } from "./loggedFetch";
import LogFeed from "./LogFeed";
import us from "us-atlas/nation-10m.json";
import "./PixelMap.css";

const nation = feature(us, us.objects.nation);
const cells = [];
for (let row = 0; row < 25; row++) {
  for (let col = 0; col < 47; col++) {
    const lat = 49 - row;
    const lon = -124.375 + col * 1.25;
    if (geoContains(nation, [lon, lat])) {
      cells.push({ id: `${row}-${col}`, lat, lon, x: col * 10, y: row * 10 });
    }
  }
}

const STATES = Object.fromEntries(
  ("01AL 04AZ 05AR 06CA 08CO 09CT 10DE 11DC 12FL 13GA 16ID 17IL 18IN 19IA " +
   "20KS 21KY 22LA 23ME 24MD 25MA 26MI 27MN 28MS 29MO 30MT 31NE 32NV 33NH " +
   "34NJ 35NM 36NY 37NC 38ND 39OH 40OK 41OR 42PA 44RI 45SC 46SD 47TN 48TX " +
   "49UT 50VT 51VA 53WA 54WV 55WI 56WY")
    .split(" ").map(s => [s.slice(0, 2), s.slice(2)])
);

async function lookup(lat, lon, signal) {
  const params = new URLSearchParams({
    geometry: `${lon},${lat}`,
    geometryType: "esriGeometryPoint",
    inSR: "4326",
    spatialRel: "esriSpatialRelIntersects",
    outFields: "NAME,STATE",
    returnGeometry: "false",
    f: "json",
  });
  const res = await loggedFetch(
    "https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/" +
    `Places_CouSub_ConCity_SubMCD/MapServer/1/query?${params}`,
    { signal }
  );
  const data = await res.json();
  if (!res.ok || data.error) throw new Error("Lookup failed");
  const hit = data.features[0]?.attributes;
  return hit ? `${hit.NAME}, ${STATES[hit.STATE]}` : "Outside the US";
}

export default function PixelMap() {
  const [hovered, setHovered] = useState(null);
  const [selected, setSelected] = useState(null);

  const [weather, setWeather] = useState(null);

  const [corners, setCorners] = useState(null);

  useEffect(() => {
    if (!selected) return;
    const controller = new AbortController();
    setCorners(null);
    const { lat, lon } = selected;
    const points = [
      ["NW", lat + 0.5, lon - 0.625], ["NE", lat + 0.5, lon + 0.625],
      ["SW", lat - 0.5, lon - 0.625], ["SE", lat - 0.5, lon + 0.625],
    ];
    Promise.all(points.map(([label, y, x]) =>
      lookup(y, x, controller.signal)
        .catch(() => "Unavailable")
        .then(name => ({ label, name }))
    )).then(result => {
      if (!controller.signal.aborted) setCorners(result);
    });
    return () => controller.abort();
  }, [selected]);

  useEffect(() => {
    if (!selected) return;
    const controller = new AbortController();
    setWeather(null);

    const url = "https://api.open-meteo.com/v1/forecast" +
      `?latitude=${selected.lat}&longitude=${selected.lon}` +
      "&current=temperature_2m,wind_speed_10m,relative_humidity_2m" +
      "&temperature_unit=fahrenheit&wind_speed_unit=mph";

    loggedFetch(url, { signal: controller.signal })
      .then(res => {
        if (!res.ok) throw new Error(res.status);
        return res.json();
      })
      .then(data => setWeather(data.current))
      .catch(err => {
        if (err.name !== "AbortError") setWeather({ error: true });
      });

    return () => controller.abort();
  }, [selected]);

  return (
    <div className="screen">
      <svg viewBox="-5 -5 480 260">
        {cells.map(c => (
            <g key={c.id}
                onMouseEnter={() => setHovered(c)}
                onMouseLeave={() => setHovered(null)}
                onClick={() => setSelected(c)}>
                <rect className="hit" x={c.x - 1.5} y={c.y - 1.5} width="10" height="10" />
                <rect className="cell" x={c.x} y={c.y} width="7" height="7" />
            </g>
        ))}
        {hovered && (
          <rect key={hovered.id} className="pop" x={hovered.x} y={hovered.y}
            width="7" height="7" />
        )}
      </svg>
      {selected && (
        <aside>
        <h2>Sector {selected.id}</h2>
        <p>Lat {selected.lat}, lon {selected.lon}</p>
        {!weather && <p>Decrypting…</p>}
        {weather?.error && <p>Couldn't load weather. Close and try again.</p>}
        {weather && !weather.error && (
          <>
            <p>Temperature: {weather.temperature_2m}°F</p>
            <p>Wind: {weather.wind_speed_10m} mph</p>
            <p>Humidity: {weather.relative_humidity_2m}%</p>
          </>
        )}
        <h3>Corners</h3>
        {!corners && <p>Locating…</p>}
        {corners?.map(c => <p key={c.label}>{c.label}: {c.name}</p>)}
        <button onClick={() => setSelected(null)}>Close</button>
      </aside>
      )}
      <a className="repo" href="https://github.com/jreeves4/WeatherDashboard"
        target="_blank" rel="noreferrer">
        https://github.com/jreeves4/WeatherDashboard
      </a>
      <LogFeed />
    </div>
  );
}