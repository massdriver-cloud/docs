---
id: concepts-projects-and-environments
slug: /concepts/projects-and-environments
title: Projects & Environments
sidebar_label: Projects & Environments
description: A project is one blueprint. Each environment of the project deploys that blueprint with its own params, secrets, versions, and connections.
image: /img/og/concepts-projects-environments.png
---

A **project** is one blueprint: a set of [components](/concepts/components-instances-deployments#components) and the links between them. An **environment** is one copy of that blueprint, such as `dev`, `prod`, or `produseast`. Each environment has one [instance](/concepts/components-instances-deployments#instances) of each component, with its own params, secrets, bundle version, and connections.

<Topology id="stages" />

Every environment of a project has the same components, connected the same way. Environments differ only in configuration. A change to the blueprint, such as a new component or a new link, is in every environment at once. A change to an instance, such as a larger database, is in one environment until you [promote](/continuous-delivery/promote) it.

## What is the same and what differs

| Same in every environment of a project | Can differ per environment |
|---|---|
| Components, and the bundle each one uses | Params of each instance, such as size, region, and replica count |
| Links between components | Bundle version and release channel of each instance |
| Project attributes, such as `team` | Secrets of each instance |
| | [Environment defaults](#environment-defaults) and [remote references](/concepts/dependencies) |
| | Environment attributes, and the access policies that match them |
| | [Separation of duty](/concepts/deployments#separation-of-duty) and [decommission protection](#protect-an-environment) |

If two environments need different components, they belong in different projects. Projects share resources through environment defaults and remote references, so a network, a cluster, or a database lives in one project and the others use it. [Projects That Work Together](/continuous-delivery/topologies/projects) shows the common shapes, such as a platform layer under application projects. [Choose a Topology](/continuous-delivery/topologies/choose) asks a few questions about each project and gives its canvas, its environments, and the projects it gets resources from.

## Projects

The project overview shows the project's identifier, cost, scorecards, attributes, and environments.

![The Care project overview](/img/screenshots/project-overview.png)

The **Components** tab lists each component, its bundle, and the bundle version deployed in each environment.

![The Care project's components and their versions in each environment](/img/screenshots/project-components.png)

### Create a project

A project has an identifier and a name. The identifier is 1 to 20 lowercase letters and digits, such as `care` or `billing`. You cannot change it after you create the project. It is the first part of every environment and instance ID in the project.

Create a project in the UI with **Projects → Create Project**:

<video controls loop muted playsInline width="100%">
  <source src="/img/screenshots/create-project.webm" type="video/webm" />
</video>

Create the project, its components, and the links between them with the CLI or the [Terraform provider](https://registry.terraform.io/providers/massdriver-cloud/massdriver/latest/docs):

<Tabs groupId="interface" defaultValue="cli">
<TabItem value="cli" label="CLI">

```bash
mass project create care --name "Care" --attributes team=clinical
mass component add care postgres --id charts --name "Charts"
mass component add care tendwell-care --id care --name "Care"
mass component link care-charts.database care-care.database
```

</TabItem>
<TabItem value="terraform" label="Terraform">

```hcl
resource "massdriver_project" "care" {
  identifier = "care"
  name       = "Care"
  attributes = { team = "clinical" }
}

resource "massdriver_component" "charts" {
  project_id  = massdriver_project.care.id
  identifier  = "charts"
  name        = "Charts"
  bundle_name = "postgres"
}

resource "massdriver_component" "care" {
  project_id  = massdriver_project.care.id
  identifier  = "care"
  name        = "Care"
  bundle_name = "tendwell-care"
}

resource "massdriver_component_link" "charts_to_care" {
  from_component_id = massdriver_component.charts.id
  from_field        = "database"
  to_component_id   = massdriver_component.care.id
  to_field          = "database"
}
```

</TabItem>
</Tabs>

Field names come from the bundles' `resources` and `dependencies`.

### Copy a project

| To get | Use |
|---|---|
| A new project with the same blueprint and no environments | `mass project clone care care2`, or **Clone Project** on the project overview |
| A new project with the same blueprint and one environment, with the bundle versions of an existing environment | **Copy to New Project** on the environment canvas, or [`createProjectFromEnvironment`](/api/graphql/operations/mutations/create-project-from-environment) |

After either copy, the two blueprints are independent. Secrets, remote references, and environment defaults are not copied.

### Delete a project

Delete each environment of the project first: [decommission](#deploy-decommission-and-delete) it to remove its cloud resources, then delete it. Then `mass project delete care`, or **Settings → Danger zone** on the project, deletes the project. You cannot undo it.

## Environments

Environments were previously called **targets**, and some API fields and `md_metadata` keys keep that name.

An environment's ID is `<project>-<environment>`, such as `care-dev`. The local part is 1 to 20 lowercase letters and digits, and you cannot change it. Each instance's ID adds the component: `care-dev-charts`.

Open an environment to see its canvas: every instance, its status and cost, and the connections between instances. The menu at the top switches environments, and the toolbar has **Fork**, **Copy to New Project**, and **Compare**.

![The Care project's dev environment](/img/screenshots/environment-canvas.png)

The **Environments** tab of the project lists each environment with its identifier, protection, separation of duty, and attributes.

![The Care project's environments](/img/screenshots/project-environments.png)

### Create an environment

In the UI, use **Create Environment** on the project overview or the **Environments** tab:

<video controls loop muted playsInline width="100%">
  <source src="/img/screenshots/create-environment.webm" type="video/webm" />
</video>

Create the environment. In the CLI, the project is the first part of the environment ID:

<Tabs groupId="interface" defaultValue="cli">
<TabItem value="cli" label="CLI">

```bash
mass environment create care-staging --name "Staging"
```

</TabItem>
<TabItem value="terraform" label="Terraform">

```hcl
resource "massdriver_environment" "staging" {
  project_id = massdriver_project.care.id
  identifier = "staging"
  name       = "Staging"
}
```

</TabItem>
</Tabs>

The Terraform resource also sets separation of duty and decommission protection:

```hcl
resource "massdriver_environment" "prod" {
  project_id              = massdriver_project.care.id
  identifier              = "prod"
  name                    = "Production"
  separation_of_duty      = true
  decommission_protection = true
}
```

A new environment has an instance of each component, and none of them is deployed. To start from an existing environment's params, [fork](#fork-an-environment) it instead.

### What the environments stand for

Pick one meaning for the environments of each project. Most organizations use several across their projects.

| Environments | Example IDs | Use when |
|---|---|---|
| [Stages](/continuous-delivery/topologies/environments#stages) | `dev`, `staging`, `prod` | A change moves through steps toward production |
| [Regions](/continuous-delivery/topologies/environments#regions) | `useast`, `euwest` | The same service runs in several production regions |
| [Standby](/continuous-delivery/topologies/environments#standby) | `primary`, `standby` | A second production copy takes traffic during a failover |
| [Blue/Green](/continuous-delivery/topologies/environments#blue-green) | `blue`, `green` | An idle copy takes the next release or the rollback |
| [Customers](/continuous-delivery/topologies/environments#customers) | `acme`, `globex` | Each customer gets its own copy |
| [Pool and Dedicated](/continuous-delivery/topologies/environments#pool-and-dedicated) | `pool`, `acme` | Most customers share one copy, and a higher tier gets its own |
| [Cells](/continuous-delivery/topologies/environments#cells) | `cell1`, `cell2` | Each copy serves a fixed share of tenants |
| [Sites](/continuous-delivery/topologies/environments#sites) | `store1`, `store2` | Each store, factory, or clinic gets a copy |

Short-lived environments, such as [pull request previews](/continuous-delivery/preview), developer [sandboxes](/continuous-delivery/automations/sandbox-on-join), and [forks](/continuous-delivery/fork-environment) for a load test, are environments too. Refer to [Short-Lived Environments](/continuous-delivery/topologies/short-lived).

### Environment defaults

An environment default fills every dependency of one resource type in the environment, such as the network, the Kubernetes cluster, or the cloud credential. The resource can be in another project, such as a platform project that owns the network.

On every deploy, Massdriver fills each dependency of an instance from the first of these that matches:

1. A **remote reference** on that instance, pointing at a resource in another environment.
2. A **link** on the blueprint, to a component deployed in the same environment.
3. An **environment default** for the dependency's resource type.

Refer to [Dependencies & Links](/concepts/dependencies).

<video controls loop muted playsInline width="100%">
  <source src="/img/screenshots/set-env-default-network.webm" type="video/webm" />
</video>

```bash
mass environment default care-prod <resource-id>
```

A resource from another environment needs a [resource grant](/guides/share-resources) that covers this environment. The **Permissions** tab of the environment's settings lists the grants on resources that this environment provides.

### Protect an environment

The environment's **Settings → General** sets its name, description, and attributes, and two protections:

| Setting | Effect |
|---|---|
| **Decommission Protection** | Refuses `decommissionEnvironment` and every `DECOMMISSION` deployment of an instance in the environment. |
| **Separation of Duty** | A proposal must be approved by someone other than the person or service account that proposed it. Refer to [Separation of duty](/concepts/deployments#separation-of-duty). |

![Environment settings](/img/screenshots/environment-settings.png)

Environment attributes, such as `owner` or `data_classification`, are conditions in access policies. The system attribute `md-environment` is the environment's identifier, so a policy on it can let developers deploy to `dev` and only propose in `prod`. Refer to [Access control](/platform-operations/security/access-control#common-patterns).

### Fork an environment

A fork is a new environment in the same project. Each instance starts with the params, bundle version, and release channel of the parent environment. Environment defaults, secrets, and remote references are copied only when you ask for them.

```bash
mass environment fork care-prod loadtest --copy-environment-defaults --copy-secrets
```

Refer to [Fork an Environment](/continuous-delivery/fork-environment).

### Compare environments

**Compare** on the environment canvas shows the differences between two environments of the same project, component by component: bundle versions and params. Filter to one component, toggle **Hide identical**, or search for a path.

<video controls loop muted playsInline width="100%">
  <source src="/img/screenshots/compare-environments.webm" type="video/webm" />
</video>

```bash
mass environment compare care-staging care-prod
```

Environment defaults and attributes are not in the comparison.

### Deploy, decommission, and delete

| Command | Effect |
|---|---|
| `mass environment deploy care-staging` | Deploys every instance, in dependency order. |
| `mass environment decommission care-staging` | Decommissions every instance, in reverse dependency order. The empty environment stays, so you can deploy it again. Refused when the environment has decommission protection. |
| `mass environment delete care-staging` | Deletes the environment. It does not remove cloud resources, so decommission first. |
| `mass environment export care-staging` | Writes the params, resources, bundle, and state of each provisioned instance to local files. |

## Related documentation

- [Components, Instances & Deployments](/concepts/components-instances-deployments): what is in each environment
- [Dependencies & Links](/concepts/dependencies): how an instance gets the resources it needs
- [Continuous Delivery](/continuous-delivery): how a change moves from one environment to the next
- [Environment Topologies](/continuous-delivery/topologies): the shapes projects and environments take
- [Choose a Topology](/continuous-delivery/topologies/choose): an interactive guide for each project
