const PROVIDER = `terraform {
  required_providers {
    massdriver = {
      source  = "massdriver-cloud/massdriver"
      version = "~> 2.0"
    }
  }
}`;

const quote = (v) => JSON.stringify(v);
const pad = (rows) => {
  const width = Math.max(...rows.map(([k]) => k.length));
  return rows.map(([k, v]) => `  ${k.padEnd(width)} = ${v}`).join("\n");
};
const block = (type, name, rows, trailing = {}) =>
  `resource "${type}" "${name}" {\n${pad(rows)
    .split("\n")
    .map((line, i) => (trailing[i] ? `${line} # ${trailing[i]}` : line))
    .join("\n")}\n}`;

// One project: the project, its environments, its components and the links
// inside its blueprint. Lines from other projects become comments, because
// they are environment defaults or remote references, set per environment.
export function projectTerraform({ name, environments, components, links, comments, incoming }) {
  const p = name;
  const out = [];
  if (comments.length) out.push(comments.map((c) => `# ${c}`).join("\n"));
  out.push(
    block("massdriver_project", p, [
      ["identifier", quote(p)],
      ["name", quote(p)],
    ]),
  );
  environments.forEach((env) =>
    out.push(
      block("massdriver_environment", `${p}_${env}`, [
        ["project_id", `massdriver_project.${p}.id`],
        ["identifier", quote(env)],
      ]),
    ),
  );
  components.forEach((c) =>
    out.push(
      block(
        "massdriver_component",
        `${p}_${c.id}`,
        [
          ["project_id", `massdriver_project.${p}.id`],
          ["identifier", quote(c.id)],
          ["name", quote(c.name)],
          ["bundle_name", quote(c.bundle)],
        ],
        { 3: "Replace with your bundle." },
      ),
    ),
  );
  links.forEach((l) => {
    const [from, to] = l.split(" -> ");
    const [fc, ff] = from.split(".");
    const [tc, tf] = to.split(".");
    out.push(
      block("massdriver_component_link", `${p}_${fc}_to_${tc}_${tf}`, [
        ["from_component_id", `massdriver_component.${p}_${fc}.id`],
        ["from_field", quote(ff)],
        ["to_component_id", `massdriver_component.${p}_${tc}.id`],
        ["to_field", quote(tf)],
      ]),
    );
  });
  if (incoming.length) {
    const env = environments[0];
    out.push(
      [
        "# From other projects. Set these per environment: grant the resource to the",
        "# environment, then set it as an environment default, or as a remote",
        "# reference on one instance.",
        ...incoming.map((c) => `#   ${c.from} -> ${c.to}`),
        "#",
        `#   mass resource grant create <resource-id> --condition <attribute>=<value>`,
        `#   mass environment default ${p}-${env} <resource-id>`,
        `#   mass instance remote-reference set ${p}-${env}-<component> <field> <resource-id>`,
      ].join("\n"),
    );
  }
  return out.join("\n\n");
}

export function terraformFile(projects) {
  return [
    "# Bundle and field names are examples. Replace them with the ones in your organization.",
    PROVIDER,
    ...projects.map(projectTerraform),
  ].join("\n\n");
}
