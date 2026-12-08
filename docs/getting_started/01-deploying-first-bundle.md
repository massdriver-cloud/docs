---
id: getting-started-deploying-first-bundle
slug: /getting-started/deploying-first-bundle
title: Deploying Your First Bundle
sidebar_label: Deploying Your First Bundle
image: /img/og/getting-started-first-bundle.png
---

This guide publishes the catalog's `network` bundle and the `virtual-network` resource type it produces, then configures and deploys the bundle from the Massdriver UI.

You will learn:

- How resource types and bundles are published to repositories in your organization
- How a bundle's `params` schema becomes a validated form
- How presets and immutable fields work
- How to deploy an instance and follow its logs

## Prerequisites

Complete the [prerequisites](/getting-started/overview#prerequisites): a Massdriver account and the Mass CLI configured for your organization.

## Step 1: Clone the catalog

```bash
git clone https://github.com/massdriver-cloud/massdriver-catalog.git
cd massdriver-catalog
```

The `network` bundle is in `bundles/network`:

- `massdriver.yaml`: the bundle's name, version, params, dependencies, resources, and steps
- `src/`: the OpenTofu module. It creates a `random_pet` and emits a `virtual-network` resource with `massdriver_resource`.
- `operator.md`: the runbook shown in the Massdriver UI

## Step 2: Publish the resource type

The `network` bundle produces a `virtual-network` resource, so publish that resource type first. Each resource type and each bundle is published to its own repository in your organization's catalog. Create the repository once, then publish versions to it:

```bash
mass resource-type create virtual-network
mass resource-type publish resource-types/virtual-network
```

## Step 3: Publish the bundle

```bash
mass bundle create network
mass bundle publish bundles/network
```

`mass bundle publish` builds and lints the bundle, then publishes the `version` in its `massdriver.yaml`. A published version is immutable. The catalog's bundles use version `0.0.0`, which can be republished while you experiment.

:::tip
`make publish-all` in the catalog creates the repositories and publishes every resource type and bundle in one step.
:::

## Step 4: Add the bundle to a project

1. Log into [Massdriver](https://app.massdriver.cloud).
2. Open **Projects** and create a project, then create an environment in it, such as `staging`.
3. Open the environment's canvas and click the bundle icon (**Open bundles**).
4. Under **My bundles**, find `network` and drag it onto the canvas.
5. Enter a **Component Name** and a **Component ID**, then click **Add**. The component ID becomes part of every instance ID, for example `<project>-staging-<component>`.

<video controls loop muted playsInline width="100%">
  <source src="/img/screenshots/add-component.webm" type="video/webm" />
</video>

## Step 5: Configure the instance

Click the component on the canvas to open the instance panel, then open the **Config** tab. The form is generated from the `params` schema in `bundles/network/massdriver.yaml`.

### Presets

Open **Config options** and choose a preset under **Fill in form with preset data...**:

- **Small (/24 dev)**
- **Medium (staging)**
- **Large (production multi-AZ)**

Each preset is an entry in `params.examples`. Its `__name` is the label, and its other keys fill the form.

### Validation

- **Network CIDR** has a `pattern` and a custom `message`. Enter `10.0.0.0` and the form shows "Must be a valid IPv4 CIDR block, like 10.0.0.0/16."
- **Subnets** is an array with `minItems: 1` and `maxItems: 12`. You can add, remove, and reorder items.
- **Flow Log Retention (days)** allows 1 to 365.

### Immutable fields

**Network CIDR** sets `$md.immutable: true`. After the first deployment the field cannot be changed, because changing a network's address range replaces the network.

See [Massdriver Annotations](/bundle-development/schema-design/massdriver-annotations) for `$md.immutable` and the other annotations.

## Step 6: Deploy

Click **Deploy**. Massdriver starts a deployment and opens its logs in a drawer.

<video controls loop muted playsInline width="100%">
  <source src="/img/screenshots/deploy-instance.webm" type="video/webm" />
</video>

When the deployment completes, open the **Resources** tab. It lists the `virtual-network` resource the bundle produced. Click **Show resource data** to see its payload.

The **History** tab lists every deployment of the instance, with its logs.

## Next

[Connecting Bundles](/getting-started/connecting-bundles) links a PostgreSQL bundle to this network.
