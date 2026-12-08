---
id: getting-started-overview
slug: /getting-started/overview
title: Getting Started with Massdriver
sidebar_label: Overview
image: /img/og/getting-started.png
---

These guides take you from publishing your first bundle to building your own. They use the example bundles and resource types in the [Massdriver Catalog](https://github.com/massdriver-cloud/massdriver-catalog). The catalog's IaC creates only `random` and `null` resources, so no cloud account is needed.

:::tip Setting up an organization?
[Onboarding](/onboarding) covers choosing a catalog, installing the official resource types, greenfield and brownfield platforms, and running automations. [Bootstrap Your Platform](/guides/bootstrap-platform) covers using the catalog as the starting point for your own platform.
:::

## Guides

1. **[Deploying Your First Bundle](/getting-started/deploying-first-bundle)**: publish a resource type and a bundle, then configure and deploy it
2. **[Connecting Bundles](/getting-started/connecting-bundles)**: link one bundle's resource to another bundle's dependency
3. **[Creating Your Own Bundle](/getting-started/creating-bundles)**: turn an existing OpenTofu module into a bundle
4. **[Using Bundle Deployment Metadata](/getting-started/using-bundle-metadata)**: use `md_metadata` for naming, tagging, and conditional logic

Each guide builds on the previous one.

## Prerequisites

- A Massdriver account. [Create one](https://app.massdriver.cloud/register).
- The [Mass CLI](/reference/cli/overview), version 2.0.0 or later, configured with your organization ID and an API key. `mass version` prints the CLI version.
- Git.

## Key concepts

- **[Bundle](/concepts/bundles)**: a versioned package of IaC, its params schema, and the resources it consumes and produces
- **[Resource type](/concepts/resources-and-types)**: the JSON Schema contract for data that one bundle passes to another
- **[Resource](/concepts/resources-and-types)**: data that a deployed bundle produces, validated against its resource type

:::tip Need help?
Join the [Slack community](https://join.slack.com/t/massdrivercommunity/shared_invite/zt-1smvckvdj-jVFpBG2jF5XiYzX2njDCWA).
:::
