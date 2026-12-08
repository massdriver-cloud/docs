---
id: concepts-components-instances-deployments
slug: /concepts/components-instances-deployments
title: Components, Instances & Deployments
sidebar_label: Components, Instances & Deployments
image: /img/og/concepts-components-instances.png
---

## Components

A **component** is a [bundle](/concepts/bundles) added to a project's blueprint for one use case. Components were previously called **manifests**.

A project can use one bundle for several components. For example, the `aws-elasticache-redis` bundle can be one component for `user-sessions` and another for `caching`.

Below, an **SNS Topic** is added to a project to track created orders in an e-commerce application.

<video controls loop muted playsInline width="100%">
  <source src="/img/screenshots/add-component.webm" type="video/webm" />
</video>

## Instances

An **instance** is a component in one [environment](/concepts/projects-and-environments), such as production or US West. It is the intersection of an environment and a component. Instances were previously called **packages**.

The instance ID is `<project>-<environment>-<component>`, for example `ecomm-prod-db`. Massdriver also gives each instance a name prefix for the cloud resources it creates, from the organization's [naming convention](/concepts/organization-settings#naming-convention). The instance ID is on the instance's **Overview** tab under **Identifiers → Instance ID**.

![Instance details panel](/img/screenshots/instance-details.png)

Click a component on the canvas to open its instance. The instance panel has these tabs: **Overview**, **Config**, **History**, **Signals**, **Inventory**, **Secrets** (when the bundle declares secrets), **Monitor**, **Guide**, **Dependencies**, and **Resources**.

### Alarms

The **Monitor** tab lists the instance's alarms. See [Monitoring & Alarms](/platform-operations/monitoring-and-alarms) for how bundles declare them.

<video controls loop muted playsInline width="100%">
  <source src="/img/screenshots/instance-alarms.webm" type="video/webm" />
</video>

### Resources

The **Resources** tab lists the [resources](/concepts/resources-and-types) the instance produced and the instances that consume each one. Expand a resource with **Show resource data** to see its payload, with sensitive fields masked. Each resource's menu has **Copy resource ID** and **Download as JSON/YAML…**.

<video controls loop muted playsInline width="100%">
  <source src="/img/screenshots/instance-resources.webm" type="video/webm" />
</video>

## Deployments

A deployment is the record of one attempt to provision, plan, or decommission an instance. Massdriver keeps every deployment. See [Deployments](/concepts/deployments) for statuses, the queue, and approvals.

<video controls loop muted playsInline width="100%">
  <source src="/img/screenshots/deploy-instance.webm" type="video/webm" />
</video>

### Deployment comparison

On an instance's **History** tab, click **Compare deployments** and pick two. Massdriver shows the params and bundle version side by side. Toggle **Hide identical** or search by path. `mass deployment compare` does the same from the CLI.

<video controls loop muted playsInline width="100%">
  <source src="/img/screenshots/compare-deployments.webm" type="video/webm" />
</video>

## Lifecycle

<ConceptLifecycle />

1. **Bundle**: a reusable infrastructure template, such as "PostgreSQL Database"
2. **Component**: a bundle added to a project for one purpose, such as "User Database"
3. **Instance**: a component in one environment, such as "User Database in Production"
4. **Deployment**: one provision, plan, or decommission of that instance

## Related Documentation

- [Bundles](/concepts/bundles) - Understanding bundle structure
- [Projects & Environments](/concepts/projects-and-environments) - Organizing your infrastructure
- [Resources & Resource Types](/concepts/resources-and-types) - How instances connect
- [Deployments](/concepts/deployments) - Statuses, the queue, and approvals
