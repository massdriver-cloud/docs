import React, { useState } from "react";
import Link from "@docusaurus/Link";
import s from "./styles.module.css";

const BOX_W = 220;
const GAP = 90;
const HEAD_H = 34;
const ROW_H = 26;
const PAD = 8;

const key = (c) => `${c.from[0]}.${c.from[1]}>${c.to[0]}.${c.to[1]}`;

function Picker({ projects, value, onChange, exclude, label }) {
  const [p, c] = value;
  return (
    <span className={s.picker}>
      <select
        aria-label={`${label} project`}
        className={s.select}
        value={p}
        onChange={(e) => {
          const next = Number(e.target.value);
          onChange([next, projects[next].components[0]?.id]);
        }}
      >
        {projects.map((x, i) =>
          i === exclude ? null : (
            <option key={i} value={i}>
              {x.name}
            </option>
          ),
        )}
      </select>
      <span className={s.pickerDot}>.</span>
      <select aria-label={`${label} component`} className={s.select} value={c} onChange={(e) => onChange([p, e.target.value])}>
        {projects[p].components.map((x) => (
          <option key={x.id} value={x.id}>
            {x.id}
          </option>
        ))}
      </select>
    </span>
  );
}

export default function ProjectMap({ projects, connections, onChange }) {
  const [from, setFrom] = useState([0, projects[0].components[0]?.id]);
  const [to, setTo] = useState([1, projects[1].components[0]?.id]);

  const valid = (end) => projects[end[0]] && projects[end[0]].components.some((x) => x.id === end[1]);
  const shown = connections.filter((c) => c.from[0] !== c.to[0] && valid(c.from) && valid(c.to));

  const f = valid(from) ? from : [0, projects[0].components[0]?.id];
  let t = valid(to) && to[0] !== f[0] ? to : null;
  if (!t) {
    const other = projects.findIndex((_, i) => i !== f[0]);
    t = [other, projects[other].components[0]?.id];
  }
  const exists = shown.some((c) => key(c) === key({ from: f, to: t }));

  const connect = () => {
    if (exists) return;
    onChange([...connections, { from: f, to: t }]);
  };
  const disconnect = (k) => onChange(connections.filter((c) => key(c) !== k));
  const chooseFrom = (next) => {
    setFrom(next);
    if (t[0] === next[0]) {
      const other = projects.findIndex((_, i) => i !== next[0]);
      setTo([other, projects[other].components[0]?.id]);
    }
  };

  const boxH = (p) => HEAD_H + p.components.length * ROW_H + PAD;
  const width = projects.length * BOX_W + (projects.length - 1) * GAP;
  const boxX = (i) => i * (BOX_W + GAP);
  const rowY = (i, id) => HEAD_H + projects[i].components.findIndex((x) => x.id === id) * ROW_H + ROW_H / 2 + 1;
  const used = new Set(shown.flatMap((c) => [`${c.from[0]}.${c.from[1]}`, `${c.to[0]}.${c.to[1]}`]));

  const far = shown.filter((c) => Math.abs(c.from[0] - c.to[0]) > 1);
  const boxesH = Math.max(...projects.map(boxH));
  const channel = boxesH + 14;

  const rounded = (pts) => {
    let d = `M ${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const [px, py] = pts[i - 1];
      const [x, y] = pts[i];
      const [nx, ny] = pts[i + 1];
      const r = Math.min(8, Math.hypot(x - px, y - py) / 2, Math.hypot(nx - x, ny - y) / 2);
      const ax = x - (Math.sign(x - px) * r);
      const ay = y - (Math.sign(y - py) * r);
      const bx = x + (Math.sign(nx - x) * r);
      const by = y + (Math.sign(ny - y) * r);
      d += ` L ${ax} ${ay} Q ${x} ${y} ${bx} ${by}`;
    }
    const [lx, ly] = pts[pts.length - 1];
    return `${d} L ${lx} ${ly}`;
  };

  // Lines between projects that are not side by side run under the boxes,
  // so they never cross a project in between.
  const path = (c) => {
    const dir = boxX(c.from[0]) < boxX(c.to[0]) ? 1 : -1;
    const x1 = boxX(c.from[0]) + (dir > 0 ? BOX_W : 0);
    const x2 = boxX(c.to[0]) + (dir > 0 ? 0 : BOX_W);
    const y1 = rowY(c.from[0], c.from[1]);
    const y2 = rowY(c.to[0], c.to[1]);
    const lane = far.indexOf(c);
    if (lane < 0) {
      const bend = dir * (GAP / 2);
      return `M ${x1} ${y1} C ${x1 + bend} ${y1}, ${x2 - bend} ${y2}, ${x2} ${y2}`;
    }
    const offset = ((lane % 5) - 2) * 7;
    const gx1 = x1 + dir * (GAP / 2) + offset;
    const gx2 = x2 - dir * (GAP / 2) + offset;
    const yc = channel + lane * 8;
    return rounded([
      [x1, y1],
      [gx1, y1],
      [gx1, yc],
      [gx2, yc],
      [gx2, y2],
      [x2, y2],
    ]);
  };

  return (
    <section className={s.map}>
      <h4 className={s.sectionTitle}>Connections between projects</h4>
      <p className={s.cardText}>
        A component in one project can use what a component in another project provides. Refer to{" "}
        <Link to="/continuous-delivery/topologies/projects">Projects That Work Together</Link>.
      </p>

      <div className={s.mapScroll}>
        <svg
          className={s.mapSvg}
          viewBox={`-2 -2 ${width + 4} ${(far.length ? channel + far.length * 8 : boxesH) + 6}`}
          style={{ minWidth: projects.length * 170 }}
          role="img"
          aria-label={
            shown.length
              ? shown.map((c) => `${projects[c.from[0]].name}.${c.from[1]} to ${projects[c.to[0]].name}.${c.to[1]}`).join(", ")
              : projects.map((p) => p.name).join(", ")
          }
        >
          <defs>
            <marker id="project-map-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" className={s.mapArrow} />
            </marker>
          </defs>
          {projects.map((p, i) => (
            <g key={i} transform={`translate(${boxX(i)} 0)`}>
              <clipPath id={`project-map-clip-${i}`}>
                <rect x="1" y="0" width={BOX_W - 2} height={boxH(p)} />
              </clipPath>
              <rect className={s.mapBox} width={BOX_W} height={boxH(p)} rx="6" />
              <g clipPath={`url(#project-map-clip-${i})`}>
              <text className={s.mapTitle} x="12" y="22">
                {p.name.length > 14 ? `${p.name.slice(0, 13)}…` : p.name}
              </text>
              <text className={s.mapCanvas} x={BOX_W - 12} y="22" textAnchor="end">
                {p.canvas}
              </text>
              <line className={s.mapRule} x1="0" x2={BOX_W} y1={HEAD_H - 4} y2={HEAD_H - 4} />
              {p.components.map((x, r) => (
                <text
                  key={x.id}
                  className={used.has(`${i}.${x.id}`) ? s.mapRowUsed : s.mapRow}
                  x="12"
                  y={HEAD_H + r * ROW_H + ROW_H / 2 + 5}
                >
                  {x.id}
                  <tspan className={s.mapRowName}> {x.name}</tspan>
                </text>
              ))}
              </g>
            </g>
          ))}
          {shown.map((c) => (
            <path key={key(c)} d={path(c)} className={s.mapLine} markerEnd="url(#project-map-arrow)" />
          ))}
        </svg>
      </div>

      <div className={s.connectRow}>
        <Picker projects={projects} value={f} onChange={chooseFrom} label="From" />
        <span className={s.connectArrow} aria-hidden="true">
          →
        </span>
        <Picker projects={projects} value={t} onChange={setTo} exclude={f[0]} label="To" />
        <button type="button" className={s.tabAdd} onClick={connect} disabled={exists}>
          Connect
        </button>
      </div>

      {shown.length > 0 && (
        <ul className={s.connections}>
          {shown.map((c) => (
            <li key={key(c)}>
              <code>
                {projects[c.from[0]].name}.{c.from[1]}
              </code>{" "}
              →{" "}
              <code>
                {projects[c.to[0]].name}.{c.to[1]}
              </code>
              <button type="button" className={s.remove} onClick={() => disconnect(key(c))} aria-label="Remove connection">
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
