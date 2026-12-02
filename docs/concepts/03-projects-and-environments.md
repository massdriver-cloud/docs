---
id: concepts-projects-and-environments
slug: /concepts/projects-and-environments
title: Projects & Environments
sidebar_label: Projects & Environments
image: /img/og/concepts-projects-environments.png
---

## Projects

A project is one blueprint: the components on its canvas and the links between them. Every environment in the project deploys that blueprint. If two environments need different components, they belong in different projects.

<video controls loop muted playsInline width="100%">
  <source src="/img/screenshots/create-project.webm" type="video/webm" />
</video>

Projects share resources with each other through environment defaults and remote references, so a network, a cluster, or a database lives in one project and the others use it. [Projects That Work Together](/continuous-delivery/topologies/projects) shows the common shapes, such as a platform layer under application projects.

## Environments

An environment is one deployment of a project's blueprint. It has one [instance](/concepts/components-instances-deployments#instances) of every component. Params and secrets are set per instance, so environments of the same project can differ in size, region, and credentials and keep the same architecture. An instance does not have to be deployed.

What an environment stands for is your choice: a stage, a region, a customer, a standby, a pull request. [Environments in a Project](/continuous-delivery/topologies/environments) covers each of these, and [Choose a Topology](/continuous-delivery/topologies/choose) picks one for each project.

<video controls loop muted playsInline width="100%">
  <source src="/img/screenshots/create-environment.webm" type="video/webm" />
</video>

Environments were previously called **targets**, and some API fields and `md_metadata` keys keep that name.

### Where dependencies come from

On every deploy, Massdriver fills each dependency of an instance from the first of these that matches:

1. A **remote reference** on that instance, pointing at a resource in another environment.
2. A **link** on the blueprint, to a component deployed in the same environment.
3. An **environment default** for the dependency's resource type.

The resource needs a [resource grant](/guides/share-resources) that covers the consuming environment. [Environment Topologies](/continuous-delivery/topologies) explains how these combine.

### Environment defaults

An environment default supplies a resource, such as a cloud credential, a network, or a cluster, to every instance in the environment that depends on its resource type and isn't filled by a remote reference or link. Set them from the canvas header with **Set environment defaults**, or with `mass environment default`. An environment has at most one default per resource type. See [Share Resources with Environments](/guides/share-resources).

### Forks

A fork is a new environment in the same project that starts with the params of the environment it came from. Preview environments, developer workspaces, and one-off test environments are forks. See [Fork an Environment](/continuous-delivery/fork-environment) and [Short-Lived Environments](/continuous-delivery/topologies/short-lived).

## Environment comparison

Environments of one project share a blueprint, so comparing them shows only what you meant to differ. Open an environment and click **Compare** to pick two environments in the same project. The diff covers every component and its params. Filter to one component, toggle **Hide identical**, or search by component or path.

<video controls loop muted playsInline width="100%">
  <source src="/img/screenshots/compare-environments.webm" type="video/webm" />
</video>

`mass environment compare` produces the same diff from the CLI.

## Related Documentation

- [Environment Topologies](/continuous-delivery/topologies) - The shapes projects and environments take
- [Choose a Topology](/continuous-delivery/topologies/choose) - Pick the topology for each project
- [Components, Instances & Deployments](/concepts/components-instances-deployments) - The deployment lifecycle
- [Preview Environments](/applications/preview_environments/overview) - Per-PR forks of an existing environment
