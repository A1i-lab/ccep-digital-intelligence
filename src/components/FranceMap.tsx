import {
money,
percent,
summarize,
windowRows,
type Platform,
} from "../domain";

export default function FranceMap({
  data,
  region,
  onRegion,
}: {
  data: Platform;
  region: string;
  onRegion: (r: string) => void;
}) {
  const positions = [
    { x: 188, y: 112 },
    { x: 205, y: 62 },
    { x: 91, y: 136 },
    { x: 267, y: 124 },
    { x: 139, y: 237 },
    { x: 259, y: 232 },
  ];
  const colors = [
    "#e31837",
    "#ec6174",
    "#f496a1",
    "#d9455d",
    "#f2a2ac",
    "#ee7486",
  ];
  return (
    <svg
      viewBox="0 0 380 310"
      role="group"
      aria-label="Carte schématique interactive des six zones commerciales françaises"
    >
      <defs>
        <pattern id="dots" width="9" height="9" patternUnits="userSpaceOnUse">
          <circle cx="4" cy="4" r="1.3" fill="#e4e7ec" />
        </pattern>
      </defs>
      <path
        d="M185 23L208 43L226 41L239 71L266 70L282 92L310 102L303 138L283 155L293 188L273 218L287 253L259 261L240 250L220 269L199 254L177 268L145 265L125 252L116 218L99 202L104 172L76 157L46 139L33 116L54 107L81 112L95 101L109 105L119 80L153 83L171 56Z"
        fill="url(#dots)"
        stroke="#e4e7ec"
        strokeWidth="1.5"
      />
      {data.regions.map((r, i) => {
        const s = summarize(windowRows(data.daily, data.meta.asof, 28, r));
        return (
          <g
            key={r}
            role="button"
            aria-label={"Filtrer " + r}
            tabIndex={0}
            onClick={() => onRegion(region === r ? "France" : r)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onRegion(region === r ? "France" : r);
              }
            }}
            className="map-point"
          >
            <circle
              cx={positions[i].x}
              cy={positions[i].y}
              r={9 + Math.sqrt(s.revenue / 100000) * 12}
              fill={colors[i]}
              opacity={region === "France" || region === r ? 0.9 : 0.25}
            />
            <circle
              cx={positions[i].x}
              cy={positions[i].y}
              r="4"
              fill="white"
            />
            <title>
              {r} · {money(s.revenue)} · {percent(s.adoption)} digital
            </title>
          </g>
        );
      })}
      <text x="188" y="147" textAnchor="middle">
        Île-de-France
      </text>
      <text x="222" y="42" textAnchor="middle">
        Nord
      </text>
      <text x="65" y="170" textAnchor="middle">
        Ouest
      </text>
      <text x="300" y="143" textAnchor="middle">
        Est
      </text>
      <text x="115" y="280" textAnchor="middle">
        Sud-Ouest
      </text>
      <text x="288" y="278" textAnchor="middle">
        Sud-Est
      </text>
    </svg>
  );
}
