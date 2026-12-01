import React, { useEffect, useState } from "react";
import Link from "@docusaurus/Link";
import CodeBlock from "@theme/CodeBlock";
import { Topology, Canvas } from "@site/src/components/Topology";
import { BLUEPRINTS, CANVASES, ENVIRONMENT_PATTERNS, SHORT_LIVED, SPECIAL } from "./data";
import { terraformFile } from "./terraform";
import ProjectMap from "./ProjectMap";
import s from "./styles.module.css";

const T = "/continuous-delivery/topologies";
const RUNS_ON_PLATFORM = ["application", "tenant", "data"];
const FORKABLE = ["application", "tenant", "data"];
const MAP_TIERS = { organization: 0, network: 0, compute: 1, shared: 1, application: 2, tenant: 2, data: 2, edge: 3 };

const QUESTIONS = [
  {
    key: "canvas",
    title: "What does this project deploy?",
    options: Object.entries(CANVASES).map(([value, c]) => ({ value, label: c.label, detail: c.detail })),
  },
  {
    key: "envs",
    title: "What does one production environment stand for?",
    when: (a) => a.canvas === "application",
    options: [
      { value: "stages", label: "A stage", detail: "`dev`, `staging`, `prod`, with one production region" },
      { value: "stages-regions", label: "A stage, and a region in production", detail: "`dev`, `staging`, `produseast`, `prodeuwest`" },
      { value: "regions", label: "A region", detail: "Every environment is production" },
      { value: "cells", label: "A cell", detail: "A fixed share of tenants per identical copy" },
      { value: "sites", label: "A physical site", detail: "A store, factory or clinic. There can be hundreds." },
    ],
  },
  {
    key: "envs",
    title: "How are customers placed?",
    when: (a) => a.canvas === "tenant",
    options: [
      { value: "customers", label: "Every customer alone", detail: "One environment per customer" },
      { value: "pool-and-dedicated", label: "Pool, and dedicated for a tier", detail: "Most share one environment, enterprise gets its own" },
      { value: "cells", label: "Cells", detail: "A fixed share of customers per identical copy" },
    ],
  },
  {
    key: "prod",
    title: "How does production survive a failure or a release?",
    when: (a) => a.canvas === "application" && a.envs !== "cells" && a.envs !== "sites",
    options: [
      { value: "inplace", label: "Deploys in place", detail: "No second copy of production" },
      { value: "standby", label: "A standby in another region", detail: "Takes traffic only during a failover" },
      { value: "blue-green", label: "Blue/green", detail: "An idle copy takes the next release or the rollback" },
    ],
  },
  {
    key: "infra",
    title: "Where do the network and cluster come from?",
    when: (a) => RUNS_ON_PLATFORM.includes(a.canvas),
    options: [
      { value: "platform", label: "Another Massdriver project", detail: "A network or compute platform project" },
      { value: "blueprint", label: "This blueprint", detail: "The network or cluster is on this canvas" },
      { value: "imported", label: "Terraform outside Massdriver", detail: "A monolith or another team's pipeline runs them" },
    ],
  },
  {
    key: "forks",
    multi: true,
    title: "Which short-lived environments does it need?",
    when: (a) => FORKABLE.includes(a.canvas),
    options: Object.entries(SHORT_LIVED).map(([value, f]) => ({ value, label: f.label, detail: f.detail })),
  },
  {
    key: "state",
    title: "Does the blueprint hold data a preview cannot copy?",
    when: (a) => FORKABLE.includes(a.canvas) && (a.forks || []).includes("previews"),
    options: [
      { value: "no", label: "No", detail: "A preview can start with an empty or seeded database" },
      { value: "yes", label: "Yes", detail: "Data that has to survive, or is too large to copy" },
    ],
  },
  {
    key: "special",
    multi: true,
    title: "Does any of this apply?",
    options: Object.entries(SPECIAL).map(([value, x]) => ({ value, label: x.label, detail: x.detail })),
  },
];

const DEFAULT_ANSWERS = { canvas: "application", envs: "stages", prod: "inplace", infra: "platform", forks: [], state: "no", special: [] };

const PRESETS = [
  {
    name: "Shared platform",
    body: "A platform team runs the network and the cluster. Each product team owns a service project, deploys it through dev, staging and prod, and opens a preview for each pull request.",
    projects: [
      ["org", { canvas: "organization" }],
      ["network", { canvas: "network" }],
      ["compute", { canvas: "compute" }],
      ["catalog", { forks: ["previews"] }],
      ["checkout", { forks: ["previews"] }],
    ],
    connections: [
      ["network.vpc", "compute.cluster"],
      ["compute.cluster", "catalog.api"],
      ["compute.cluster", "checkout.api"],
      ["org.registry", "checkout.api"],
      ["catalog.api", "checkout.api"],
    ],
  },
  {
    name: "Enterprise boundaries",
    body: "Network, compute and application teams are separate, with their own access and release timing. Search runs in two production regions with a standby, documents release blue/green, and billing deploys by stage.",
    projects: [
      ["network", { canvas: "network" }],
      ["compute", { canvas: "compute" }],
      ["search", { envs: "stages-regions", prod: "standby", forks: ["previews"] }],
      ["documents", { prod: "blue-green", forks: ["previews"], state: "yes" }],
      ["billing", { forks: ["previews"] }],
    ],
    connections: [
      ["network.vpc", "compute.cluster"],
      ["compute.cluster", "search.api"],
      ["compute.cluster", "documents.api"],
      ["compute.cluster", "billing.api"],
      ["network.vpc", "billing.db"],
      ["documents.api", "search.worker"],
      ["search.api", "billing.api"],
    ],
  },
  {
    name: "Dedicated tenants",
    body: "A SaaS vendor serves most customers from a shared pool and gives each enterprise customer an environment of its own. A control plane manages the tenants, and the edge sends each customer to its environment.",
    projects: [
      ["network", { canvas: "network" }],
      ["compute", { canvas: "compute" }],
      ["controlplane", { forks: ["previews"] }],
      ["tenants", { canvas: "tenant", envs: "pool-and-dedicated" }],
      ["edge", { canvas: "edge" }],
    ],
    connections: [
      ["network.vpc", "compute.cluster"],
      ["compute.cluster", "controlplane.api"],
      ["compute.cluster", "tenants.runtime"],
      ["controlplane.api", "tenants.runtime"],
      ["tenants.runtime", "edge.lb"],
    ],
  },
];

function loadPreset(preset) {
  const projects = preset.projects.map(([name, answers]) => ({ name, answers: { ...DEFAULT_ANSWERS, ...answers } }));
  const at = (end) => {
    const [project, component] = end.split(".");
    return [projects.findIndex((p) => p.name === project), component];
  };
  return { projects, connections: preset.connections.map(([from, to]) => ({ from: at(from), to: at(to) })) };
}

function freshProject(i) {
  return { name: i === 0 ? "billing" : `project${i + 1}`, answers: { ...DEFAULT_ANSWERS } };
}

function visible(answers) {
  return QUESTIONS.filter((q) => !q.when || q.when(answers));
}

function envAnswer(answers) {
  if (answers.canvas === "tenant") {
    return ["customers", "pool-and-dedicated", "cells"].includes(answers.envs) ? answers.envs : "customers";
  }
  return ["stages", "stages-regions", "regions", "cells", "sites"].includes(answers.envs) ? answers.envs : "stages";
}

function environmentPatterns(a) {
  switch (a.canvas) {
    case "organization":
      return ["singleton"];
    case "network":
    case "compute":
      return ["regions"];
    case "edge":
    case "data":
      return ["stages"];
    case "shared":
      return [];
    case "tenant":
      return [envAnswer(a)];
    default: {
      const env = envAnswer(a);
      const out = env === "stages-regions" ? ["stages", "regions"] : [env];
      if (!["cells", "sites"].includes(env) && a.prod !== "inplace" && ENVIRONMENT_PATTERNS[a.prod]) out.push(a.prod);
      return out;
    }
  }
}

function recommend(a) {
  const canvas = CANVASES[a.canvas];
  const patterns = environmentPatterns(a).map((k) => ({ key: k, ...ENVIRONMENT_PATTERNS[k] }));
  const forks = FORKABLE.includes(a.canvas) ? (a.forks || []).map((k) => SHORT_LIVED[k]) : [];
  const together = [];
  const fixes = [];

  const self = "self";
  if (["network", "compute"].includes(a.canvas)) {
    const network = a.canvas === "network";
    together.push({
      name: "Platform Layer",
      add: network
        ? { need: "build the cluster", projects: [{ canvas: "compute" }], links: [[self, "vpc", 0, "cluster"]] }
        : { need: "build the network", projects: [{ canvas: "network" }], links: [[0, "vpc", self, "cluster"]] },
      to: `${T}/projects#platform-layer`,
      body: "Its resources are environment defaults for the environments of application projects. Several application environments can share one platform environment, such as `nonprod`.",
    });
  }
  if (a.canvas === "organization") {
    together.push({
      name: "Singleton",
      to: `${T}/projects#singleton`,
      body: "Application environments set its container registry as an environment default. Delegated zones and account bundles reference it by remote reference.",
    });
  }
  if (RUNS_ON_PLATFORM.includes(a.canvas)) {
    if (a.infra === "platform") {
      together.push({
        name: "Platform Layer",
        add: {
          need: "build the network and cluster",
          projects: [{ canvas: "network" }, { canvas: "compute" }],
          links: [
            [0, "vpc", 1, "cluster"],
            [1, "cluster", self, null],
          ],
        },
        to: `${T}/projects#platform-layer`,
        body: "Each environment sets the platform's network and cluster as environment defaults. They never appear on this blueprint.",
      });
    } else if (a.infra === "imported") {
      together.push({
        name: "Imported platform",
        to: "/onboarding/brownfield",
        body: "Import the network and cluster as resources from the Terraform that runs them, grant them to this project's environments, and set them as environment defaults.",
      });
    } else {
      fixes.push({
        name: "Move the network and cluster to their own projects",
        to: `${T}/canvas-design#one-copy-per-what`,
        body: "A network is needed once per region and account tier, and this project once per stage. Put them in network and compute platform projects and set them here as environment defaults. Then a new region is a new environment, not a new blueprint.",
      });
    }
  }
  if (a.canvas === "application" || a.canvas === "tenant") {
    together.push({
      name: "Singleton",
      add: {
        need: "build the registry and other company-wide resources",
        projects: [{ canvas: "organization" }],
        links: [[0, "registry", self, null]],
      },
      to: `${T}/projects#singleton`,
      body: "The container registry and other company-wide resources come from the organization project as environment defaults.",
    });
  }
  if (a.canvas === "tenant") {
    together.push({
      name: "Control plane",
      add: { need: "build the control plane", projects: [{ canvas: "application" }], links: [[0, "api", self, "runtime"]] },
      to: `${T}/canvas-design#application`,
      body: "The shared control plane is an application project with one environment per stage. Each tenant environment holds a remote reference to it.",
    });
  }
  if (patterns.some((p) => p.key === "blue-green")) {
    together.push({
      name: "Database project",
      add: { need: "build the database project", projects: [{ canvas: "shared" }], links: [[0, "sharedb", self, null]] },
      to: `${T}/environments#blue-green`,
      body: "The database leaves this blueprint for a project with one environment per stage. Both colors fill their database slot with a remote reference to it.",
    });
  }
  if (patterns.some((p) => p.key === "standby" || p.key === "blue-green") || a.canvas === "edge") {
    together.push({
      name: "Edge",
      add: a.canvas === "edge" ? null : { need: "build the edge", projects: [{ canvas: "edge" }], links: [[self, null, 0, "lb"]] },
      to: `${T}/canvas-design#edge`,
      body: "The traffic switch for failover and blue/green lives in the edge project, with a remote reference to each production environment.",
    });
  }
  if (forks.length && a.state === "yes" && (a.forks || []).includes("previews")) {
    fixes.push({
      name: "Move data that cannot be forked off this blueprint",
      to: `${T}/canvas-design#one-copy-per-what`,
      body: "A canvas forked for previews should not carry state a fork cannot copy. Put that data store in its own project and fill its slots by remote reference.",
    });
  }
  (a.special || []).forEach((k) => {
    const x = SPECIAL[k];
    const copy = { copy: true, special: (a.special || []).filter((s) => s !== k) };
    (x.warn ? fixes : together).push(x.need ? { ...x, add: { need: x.need, projects: [copy], links: [] } } : x);
  });

  return { canvas, patterns, forks, together, fixes };
}

function blueGreen(a) {
  return environmentPatterns(a).includes("blue-green");
}

function projectComponents(a) {
  const { components } = BLUEPRINTS[a.canvas];
  return blueGreen(a) ? components.filter((x) => x.id !== "db") : components;
}

function environmentIds(a) {
  switch (a.canvas) {
    case "organization":
      return ["global"];
    case "network":
    case "compute":
      return ["nonuseast", "produseast", "prodeuwest"];
    case "shared":
      return ["nonprod", "prod"];
    case "data":
      return ["dev", "prod"];
    case "edge":
      return ["dev", "staging", "prod"];
    case "tenant":
      return { customers: ["acme", "globex", "initech"], "pool-and-dedicated": ["pool", "acme"], cells: ["cell1", "cell2", "cell3"] }[
        envAnswer(a)
      ];
    default: {
      const env = envAnswer(a);
      if (env === "cells") return ["cell1", "cell2", "cell3"];
      if (env === "sites") return ["store1", "store2", "store3"];
      const prod = { stages: ["prod"], "stages-regions": ["produseast", "prodeuwest"], regions: ["useast", "euwest"] }[env];
      const nonprod = env === "regions" ? [] : ["dev", "staging"];
      if (a.prod === "blue-green") return [...nonprod, "blue", "green"];
      if (a.prod === "standby") return [...nonprod, ...(env === "stages" ? ["primary"] : prod), "standby"];
      return [...nonprod, ...prod];
    }
  }
}

function terraformProject(name, a, incoming) {
  const bp = BLUEPRINTS[a.canvas];
  const comments = [...(bp.comments || [])];
  let links = bp.links;
  if (blueGreen(a)) {
    links = links.filter((l) => !l.startsWith("db."));
    comments.push("No database component: both colors fill their database slots with a remote reference to the database project.");
  }
  return { name, environments: environmentIds(a), components: projectComponents(a), links, comments, incoming };
}

function encode(projects) {
  try {
    return window.btoa(unescape(encodeURIComponent(JSON.stringify(projects))));
  } catch (e) {
    return "";
  }
}

function decode(str) {
  try {
    const parsed = JSON.parse(decodeURIComponent(escape(window.atob(str))));
    if (!Array.isArray(parsed) || !parsed.length) return null;
    return parsed.map((p, i) => ({
      name: typeof p.name === "string" ? p.name.slice(0, 40) : freshProject(i).name,
      answers: { ...DEFAULT_ANSWERS, ...(p.answers || {}) },
    }));
  } catch (e) {
    return null;
  }
}

function decodeConnections(str) {
  try {
    const parsed = JSON.parse(decodeURIComponent(escape(window.atob(str))));
    const end = (e) => Array.isArray(e) && Number.isInteger(e[0]) && typeof e[1] === "string";
    return Array.isArray(parsed) ? parsed.filter((c) => c && end(c.from) && end(c.to)) : [];
  } catch (e) {
    return [];
  }
}

function Inline({ text }) {
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((p, i) => (p.startsWith("`") && p.endsWith("`") ? <code key={i}>{p.slice(1, -1)}</code> : p));
}

function Card({ item, tone, onAdd }) {
  return (
    <li className={`${s.card} ${tone ? s[tone] : ""}`}>
      <Link className={s.cardTitle} to={item.to}>
        {item.name}
      </Link>
      <p className={s.cardText}>
        <Inline text={item.body} />
      </p>
      {item.add && onAdd && (
        <p className={s.need}>
          Need to {item.add.need}?{" "}
          <button type="button" className={s.needAdd} onClick={() => onAdd(item.add)}>
            Add
          </button>
        </p>
      )}
    </li>
  );
}

function Section({ title, items, tone, onAdd }) {
  if (!items.length) return null;
  return (
    <section className={s.section}>
      <h4 className={s.sectionTitle}>{title}</h4>
      <ul className={s.cards}>
        {items.map((item) => (
          <Card key={item.name} item={item} tone={tone} onAdd={onAdd} />
        ))}
      </ul>
    </section>
  );
}

function envSummary(a) {
  const names = environmentPatterns(a).map((k) => ENVIRONMENT_PATTERNS[k].name);
  return names.length ? names.join(" + ") : CANVASES[a.canvas].perCopy;
}

export default function TopologySurvey() {
  const [projects, setProjects] = useState([freshProject(0)]);
  const [connections, setConnections] = useState([]);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const q = params.get("projects");
    const restored = q && decode(q);
    if (restored) setProjects(restored);
    const c = params.get("connections");
    if (c) setConnections(decodeConnections(c));
  }, []);

  const writeUrl = (key, value) => {
    const q = new URLSearchParams(window.location.search);
    if (value) q.set(key, value);
    else q.delete(key);
    window.history.replaceState(null, "", `${window.location.pathname}?${q.toString()}${window.location.hash}`);
  };
  const save = (next) => {
    setProjects(next);
    writeUrl("projects", encode(next));
  };
  const saveConnections = (next) => {
    setConnections(next);
    writeUrl("connections", next.length ? encode(next) : "");
  };

  const idx = Math.min(current, projects.length - 1);
  const project = projects[idx];
  const a = project.answers;

  const update = (patch) => save(projects.map((p, i) => (i === idx ? { ...p, ...patch } : p)));
  const answer = (q, value) => {
    if (!q.multi) return update({ answers: { ...a, [q.key]: value } });
    const set = new Set(a[q.key] || []);
    set.has(value) ? set.delete(value) : set.add(value);
    return update({ answers: { ...a, [q.key]: [...set] } });
  };
  const add = () => {
    save([...projects, freshProject(projects.length)]);
    setCurrent(projects.length);
  };
  const remove = () => {
    if (projects.length === 1) return;
    save(projects.filter((_, i) => i !== idx));
    const shift = (e) => [e[0] > idx ? e[0] - 1 : e[0], e[1]];
    saveConnections(
      connections.filter((c) => c.from[0] !== idx && c.to[0] !== idx).map((c) => ({ from: shift(c.from), to: shift(c.to) })),
    );
    setCurrent(Math.max(0, idx - 1));
  };

  const addFor = (spec) => {
    const taken = new Set(projects.map((p) => p.name));
    let n = 1;
    const nextName = () => {
      while (taken.has(`newproject${n}`)) n += 1;
      taken.add(`newproject${n}`);
      return `newproject${n}`;
    };
    const added = spec.projects.map(({ copy, ...answers }) => ({
      name: nextName(),
      answers: copy ? { ...a, ...answers } : { ...DEFAULT_ANSWERS, ...answers },
    }));
    const next = [...projects, ...added];
    const at = (end) => (end === "self" ? idx : projects.length + end);
    const first = (i) => projectComponents(next[i].answers)[0].id;
    const links = spec.links.map(([f, fc, t, tc]) => ({
      from: [at(f), fc || first(at(f))],
      to: [at(t), tc || first(at(t))],
    }));
    save(next);
    if (links.length) saveConnections([...connections, ...links]);
    setCurrent(projects.length);
  };

  const names = projects.map((p, i) => p.name || `project${i + 1}`);
  const tfProjects = projects.map((p, i) =>
    terraformProject(
      names[i],
      p.answers,
      connections
        .filter((c) => c.to[0] === i && c.from[0] !== i && projects[c.from[0]])
        .map((c) => ({ from: `${names[c.from[0]]}.${c.from[1]}`, to: c.to[1] })),
    ),
  );

  const r = recommend(a);
  const primary = r.patterns.find((p) => p.diagram);

  return (
    <div className={s.survey}>
      <section className={s.presets}>
        <h4 className={s.sectionTitle}>Start from an example</h4>
        <ul className={s.cards}>
          {PRESETS.map((preset) => (
            <li key={preset.name} className={s.card}>
              <span className={s.cardTitle}>{preset.name}</span>
              <p className={s.cardText}>{preset.body}</p>
              <p className={s.need}>
                {preset.projects.map(([name]) => name).join(", ")}{" "}
                <button
                  type="button"
                  className={s.needAdd}
                  onClick={() => {
                    const loaded = loadPreset(preset);
                    save(loaded.projects);
                    saveConnections(loaded.connections);
                    setCurrent(0);
                  }}
                >
                  Load
                </button>
              </p>
            </li>
          ))}
        </ul>
      </section>

      {projects.length > 1 && (
        <ProjectMap
          projects={projects.map((p, i) => ({
            name: p.name || `project${i + 1}`,
            canvas: CANVASES[p.answers.canvas].name,
            tier: MAP_TIERS[p.answers.canvas],
            components: projectComponents(p.answers),
          }))}
          connections={connections}
          onChange={saveConnections}
          terraform={terraformFile(tfProjects)}
        />
      )}

      <div className={s.tabs} role="tablist">
        {projects.map((p, i) => (
          <button
            key={i}
            type="button"
            role="tab"
            aria-selected={i === idx}
            className={`${s.tab} ${i === idx ? s.tabActive : ""}`}
            onClick={() => setCurrent(i)}
          >
            {p.name || `project${i + 1}`}
          </button>
        ))}
        <button type="button" className={s.tabAdd} onClick={add}>
          + Project
        </button>
      </div>

      <div className={s.nameRow}>
        <label className={s.legend} htmlFor="topology-survey-name">
          Project
        </label>
        <input
          id="topology-survey-name"
          className={s.nameInput}
          value={project.name}
          maxLength={40}
          onChange={(e) => update({ name: e.target.value.replace(/[^a-z0-9]/gi, "").toLowerCase() })}
        />
        {projects.length > 1 && (
          <button type="button" className={s.remove} onClick={remove}>
            Remove
          </button>
        )}
      </div>

      <div className={s.questions}>
        {visible(a).map((q) => (
          <fieldset key={`${q.key}-${q.title}`} className={s.question}>
            <legend className={s.legend}>
              {q.title}
              {q.multi && <span className={s.multiTag}>any</span>}
            </legend>
            <div className={s.options}>
              {q.options.map((o) => {
                const active = q.multi ? (a[q.key] || []).includes(o.value) : a[q.key] === o.value || (q.key === "envs" && envAnswer(a) === o.value);
                return (
                  <button
                    key={o.value}
                    type="button"
                    aria-pressed={active}
                    className={`${s.option} ${active ? s.active : ""}`}
                    onClick={() => answer(q, o.value)}
                  >
                    <span className={s.optionLabel}>{o.label}</span>
                    <span className={s.optionDetail}>
                      <Inline text={o.detail} />
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        ))}
      </div>

      <div className={s.result}>
        <div className={s.resultHead}>
          <span className={s.resultName}>{project.name}</span>
          <Link to={r.canvas.to} className={s.resultCanvas}>
            {r.canvas.name} canvas
          </Link>
        </div>
        <dl className={s.facts}>
          <dt>One copy per</dt>
          <dd>{r.canvas.perCopy}</dd>
          <dt>Environments</dt>
          <dd>
            <Inline text={r.canvas.environments} />
          </dd>
          <dt>Connects</dt>
          <dd>
            <Inline text={r.canvas.connects} />
          </dd>
        </dl>

        {primary ? <Topology id={primary.diagram} /> : <Canvas id={r.canvas.diagram} />}

        <Section title="Fix first" items={r.fixes} tone="warn" />
        <Section title="Environments" items={r.patterns} />
        <Section title="Short-lived environments" items={r.forks} />
        <Section title="Works with" items={r.together} onAdd={addFor} />

        <section className={s.section}>
          <h4 className={s.sectionTitle}>Terraform</h4>
          <CodeBlock language="hcl" title={`${names[idx]}.tf`}>
            {terraformFile([tfProjects[idx]])}
          </CodeBlock>
        </section>
      </div>

      {projects.length > 1 && (
        <table className={s.summary}>
          <thead>
            <tr>
              <th>Project</th>
              <th>Canvas</th>
              <th>Environments</th>
              <th>Short-lived</th>
            </tr>
          </thead>
          <tbody>
            {projects.map((p, i) => (
              <tr key={i}>
                <td>
                  <button type="button" className={s.linkButton} onClick={() => setCurrent(i)}>
                    {p.name}
                  </button>
                </td>
                <td>{CANVASES[p.answers.canvas].name}</td>
                <td>{envSummary(p.answers)}</td>
                <td>
                  {FORKABLE.includes(p.answers.canvas) && (p.answers.forks || []).length
                    ? p.answers.forks.map((f) => SHORT_LIVED[f].name).join(", ")
                    : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
