import { useState } from "react";
import { geoContains } from "d3-geo";
import { feature } from "topojson-client";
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

export default function PixelMap() {
  const [hovered, setHovered] = useState(null);
  const [selected, setSelected] = useState(null);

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
          <button onClick={() => setSelected(null)}>Close</button>
        </aside>
      )}
    </div>
  );
}