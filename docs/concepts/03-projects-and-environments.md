---
id: concepts-projects-and-environments
slug: /concepts/projects-and-environments
title: Projects & Environments
sidebar_label: Projects & Environments
image: /img/og/concepts-projects-environments.png
---

## Projects

A project is the blueprint of an architecture: the components on its canvas and the links between them. A project is the parity boundary for deploying that architecture to several environments.

<video controls loop muted playsInline width="100%">
  <source src="/img/screenshots/create-project.webm" type="video/webm" />
</video>

Every environment in a project has the same components and links. Param values, bundle versions, and credentials can differ per environment. This supports:

* Staging or [preview environments](/applications/preview_environments/overview) with architectural parity to production, at lower cost
* Isolated environments per tenant
* Replicating infrastructure and applications across regions

## Environments

An environment is where a project's components are deployed. Each component becomes an [instance](/concepts/components-instances-deployments#instances) in each environment. Environments were previously called **targets**, and some API fields and `md_metadata` keys keep that name.

Massdriver does not prescribe how you divide environments. Common schemes:

- **Stage**: production, staging, development
- **Region**: prod-usw, prod-eu
- **Developer**: alice-dev, bob-dev (ephemeral)

<video controls loop muted playsInline width="100%">
  <source src="/img/screenshots/create-environment.webm" type="video/webm" />
</video>

### Environment defaults

An environment default supplies a resource, such as a cloud credential or a shared network, to every instance in the environment that depends on its resource type. Set them from the canvas header with **Set environment defaults**, or with `mass environment default`. An environment has at most one default per resource type. See [Share Resources with Environments](/guides/share-resources).

## Environment comparison

Open an environment and click **Compare** to pick two environments in the same project. The diff covers every component and its params. Filter to one component, toggle **Hide identical**, or search by component or path.

<video controls loop muted playsInline width="100%">
  <source src="/img/screenshots/compare-environments.webm" type="video/webm" />
</video>

`mass environment compare` produces the same diff from the CLI.

## Related Documentation

- [Getting Started](/getting-started/overview) - Deploy your first infrastructure
- [Components, Instances & Deployments](/concepts/components-instances-deployments) - The deployment lifecycle
- [Preview Environments](/applications/preview_environments/overview) - Per-PR clones of an existing environment
