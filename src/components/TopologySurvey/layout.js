// One column per tier (network, compute, applications, edge), so a project
// sits with the projects at its level. A line that skips a column passes
// through a slot kept free in that column, so no line runs over a project.
// Lines between projects in the same column bend out to the right.

const ITERATIONS = 12;
const LANE = 8;

export function layout({ count, tiers, connections, boxHeight, boxWidth, gap, vgap }) {
  const used = [...new Set(tiers)].sort((a, b) => a - b);
  const layerOf = tiers.map((t) => used.indexOf(t));
  const layerCount = used.length;

  const nodes = [];
  for (let i = 0; i < count; i++) nodes.push({ id: `p${i}`, project: i, layer: layerOf[i], h: boxHeight(i) });
  const byId = new Map(nodes.map((x) => [x.id, x]));

  // Group connections by project pair, ordered left to right.
  const pairs = new Map();
  connections.forEach((c) => {
    let [u, v] = [c.from[0], c.to[0]];
    if (layerOf[u] > layerOf[v] || (layerOf[u] === layerOf[v] && u > v)) [u, v] = [v, u];
    const k = `${u}>${v}`;
    if (!pairs.has(k)) pairs.set(k, { u, v, lines: [] });
    pairs.get(k).lines.push(c);
  });

  const chains = new Map();
  const segments = [];
  pairs.forEach(({ u, v, lines }, k) => {
    const chain = [`p${u}`];
    for (let l = layerOf[u] + 1; l < layerOf[v]; l++) {
      const d = { id: `d${k}-${l}`, layer: l, h: lines.length * LANE + LANE };
      nodes.push(d);
      byId.set(d.id, d);
      chain.push(d.id);
    }
    chain.push(`p${v}`);
    if (layerOf[u] < layerOf[v]) for (let i = 0; i + 1 < chain.length; i++) segments.push([chain[i], chain[i + 1]]);
    chains.set(k, chain);
  });

  const layers = Array.from({ length: layerCount }, () => []);
  nodes.forEach((x) => layers[x.layer].push(x.id));

  // Barycenter ordering to reduce crossings.
  const pred = new Map(nodes.map((x) => [x.id, []]));
  const succ = new Map(nodes.map((x) => [x.id, []]));
  segments.forEach(([a, b]) => {
    succ.get(a).push(b);
    pred.get(b).push(a);
  });
  const pos = new Map();
  layers.forEach((ids) => ids.forEach((id, k) => pos.set(id, k)));
  const sweep = (l, neighbors) => {
    const bary = new Map(
      layers[l].map((id) => {
        const ns = neighbors.get(id);
        return [id, ns.length ? ns.reduce((s, x) => s + pos.get(x), 0) / ns.length : pos.get(id)];
      }),
    );
    layers[l].sort((a, b) => bary.get(a) - bary.get(b));
    layers[l].forEach((id, k) => pos.set(id, k));
  };
  for (let it = 0; it < ITERATIONS; it++) {
    for (let l = 1; l < layerCount; l++) sweep(l, pred);
    for (let l = layerCount - 2; l >= 0; l--) sweep(l, succ);
  }

  // Columns left to right, each centered vertically.
  const heights = layers.map(
    (ids) => ids.reduce((sum, id) => sum + byId.get(id).h, 0) + Math.max(0, ids.length - 1) * vgap,
  );
  const height = Math.max(0, ...heights);
  layers.forEach((ids, l) => {
    let y = (height - heights[l]) / 2;
    ids.forEach((id) => {
      const x = byId.get(id);
      x.x = l * (boxWidth + gap);
      x.y = y;
      y += x.h + vgap;
    });
  });

  const sameColumn = connections.some((c) => layerOf[c.from[0]] === layerOf[c.to[0]]);
  const width = layerCount * boxWidth + (layerCount - 1) * gap + (sameColumn ? gap : 0);
  const boxes = nodes.filter((x) => x.project !== undefined).sort((a, b) => a.project - b.project);

  const route = (c, rowY) => {
    const [f, t] = [c.from[0], c.to[0]];
    const pair = pairs.get(`${f}>${t}`) || pairs.get(`${t}>${f}`);
    const key = pairs.has(`${f}>${t}`) ? `${f}>${t}` : `${t}>${f}`;
    const lane = pair.lines.indexOf(c);
    const a = byId.get(`p${f}`);
    const b = byId.get(`p${t}`);
    const y1 = a.y + rowY(f, c.from[1]);
    const y2 = b.y + rowY(t, c.to[1]);

    if (a.layer === b.layer) {
      const x = a.x + boxWidth;
      const bend = Math.min(gap - 12, 24 + lane * LANE + Math.abs(y2 - y1) / 8);
      return `M ${x} ${y1} C ${x + bend} ${y1}, ${x + bend} ${y2}, ${x} ${y2}`;
    }

    const chain = key === `${f}>${t}` ? chains.get(key) : [...chains.get(key)].reverse();
    const right = a.x < b.x;
    const near = (n) => n.x + (right ? 0 : boxWidth);
    const far = (n) => n.x + (right ? boxWidth : 0);
    const pts = [[far(a), y1]];
    chain.slice(1, -1).forEach((id) => {
      const n = byId.get(id);
      const y = n.y + LANE + lane * LANE;
      pts.push([near(n), y], [far(n), y]);
    });
    pts.push([near(b), y2]);
    let d = `M ${pts[0][0]} ${pts[0][1]}`;
    for (let k = 1; k < pts.length; k += 2) {
      const [ax, ay] = pts[k - 1];
      const [bx, by] = pts[k];
      const mx = (ax + bx) / 2;
      d += ` C ${mx} ${ay}, ${mx} ${by}, ${bx} ${by}`;
      if (k + 1 < pts.length) d += ` L ${pts[k + 1][0]} ${pts[k + 1][1]}`;
    }
    return d;
  };

  return { boxes, width, height, route };
}
