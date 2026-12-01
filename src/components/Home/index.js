import React from "react";
import Link from "@docusaurus/Link";
import s from "./styles.module.css";

export { default as HowItFits } from "./HowItFits";

export function Hero() {
  return (
    <header className={s.hero}>
      <p className={s.eyebrow}>Massdriver documentation</p>
      <h1 className={s.title}>
        Deploy infrastructure and applications from versioned bundles, <span className={s.accentText}>environment by environment.</span>
      </h1>
      <p className={s.lede}>
        Platform teams publish IaC as bundles with typed inputs and outputs. Developers compose them into projects. Each environment decides which
        versions, configuration, access, and approvals reach it, and every change runs as a deployment with the instance&#8217;s own credentials and policy.
      </p>
      <div className={s.actions}>
        <Link className={`${s.button} ${s.buttonPrimary}`} to="/onboarding">
          Onboarding
        </Link>
        <Link className={`${s.button} ${s.buttonSecondary}`} to="/getting-started/overview">
          Getting started
        </Link>
      </div>
    </header>
  );
}

const JOBS = [
  {
    tag: "01",
    title: "Stand up a platform",
    body: "Pick a catalog, install the official resource types, and build a platform from an empty account or import the one Terraform already runs.",
    links: [
      ["Onboarding", "/onboarding"],
      ["Catalogs", "/onboarding/catalogs"],
      ["Official resource types", "/onboarding/official-resource-types"],
    ],
  },
  {
    tag: "02",
    title: "Build bundles",
    body: "Package OpenTofu, Terraform, Helm, or Bicep with a params schema, typed connections, and resource outputs, then publish versions to a repository.",
    links: [
      ["Bundle development", "/bundle-development/overview"],
      ["Resource type specification", "/bundle-development/dependencies-resources/resource-type-spec"],
      ["Versions", "/bundle-development/publishing/versioning"],
    ],
  },
  {
    tag: "03",
    title: "Ship changes",
    body: "Choose the canvas and environments of each project. Move bundle versions and configuration from one environment to the next with release channels, promotion, forks, and approvals.",
    links: [
      ["Continuous delivery", "/continuous-delivery"],
      ["Continuous delivery environments", "/continuous-delivery/topologies/choose"],
      ["Promote", "/continuous-delivery/promote"],
      ["Automations", "/continuous-delivery/automations"],
    ],
  },
  {
    tag: "04",
    title: "Run it",
    body: "Manage state, alarms, event destinations, and who can deploy, propose, or approve in each environment.",
    links: [
      ["Platform operations", "/platform-operations/overview"],
      ["Access control", "/platform-operations/security/access-control"],
      ["Monitoring and alarms", "/platform-operations/monitoring-and-alarms"],
    ],
  },
  {
    tag: "05",
    title: "Automate it",
    body: "Drive deployments from CI or a terminal, and manage projects, environments, components, and access policies as Terraform.",
    links: [
      ["GraphQL API", "/api/graphql"],
      ["mass CLI", "/reference/cli/overview"],
      ["Terraform provider", "https://registry.terraform.io/providers/massdriver-cloud/massdriver/latest/docs"],
    ],
  },
];

export function JobCards() {
  return (
    <div className={s.cards}>
      {JOBS.map((job) => (
        <section key={job.title} className={s.card}>
          <span className={s.cardTag}>{job.tag}</span>
          <h3 className={s.cardTitle}>{job.title}</h3>
          <p className={s.cardBody}>{job.body}</p>
          <ul className={s.cardLinks}>
            {job.links.map(([label, to]) => (
              <li key={to}>
                <Link to={to} className={s.cardLink}>
                  {label}
                  <span className={s.arrow} aria-hidden="true">
                    &rarr;
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
