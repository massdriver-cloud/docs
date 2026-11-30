---
id: bootstrap-platform
slug: /guides/bootstrap-platform
title: Bootstrap Your Platform
sidebar_label: Bootstrap Your Platform
image: /img/og/guide-bootstrap-platform.png
---

# Bootstrap Your Platform

The Massdriver Catalog is a starting repository of resource types, bundles, credential types, and bundle templates. Use it to model your platform and test the developer experience before you write infrastructure code.

**[→ Massdriver Catalog on GitHub](https://github.com/massdriver-cloud/massdriver-catalog)**

## Model first, implement later

The catalog's bundles have complete schemas and placeholder IaC. Publish them, then create projects and environments, add components, link them, and set their configuration in the UI. When the design holds up, replace the placeholder IaC with your OpenTofu or Terraform.

Questions to settle this way: separate `postgres` and `mysql` bundles, or one `database` bundle? One `network` resource type, or separate `public-subnet` and `private-subnet` types? Which params do developers need?

## Contents

| Directory | Contents |
|---|---|
| `platforms/` | Credential resource types for AWS, Azure, GCP, DigitalOcean, Kubernetes, OVH, Scaleway, Snowflake, UpCloud, and Vercel |
| `resource-types/` | Resource types for networks, PostgreSQL and MySQL databases, object storage, and workloads |
| `bundles/` | Bundles with params, dependencies, resources, and UI schemas, and placeholder IaC |
| `templates/` | [Bundle templates](/bundle-development/publishing/bundle-templates) for `mass bundle new`: `opentofu`, `terraform`, `helm-chart`, `bicep` |

## Workflow

1. **Model**: publish the catalog to your organization, add components to a canvas, link them, and set their configuration.
2. **Implement**: replace the placeholder IaC with your OpenTofu or Terraform.
3. **Iterate**: add bundles, create [custom resource types](/guides/custom-resource-type), and use [release channels](/bundle-development/publishing/versioning#release-channels).

## Prerequisites

- A Massdriver organization, on Massdriver Cloud or a [self-hosted installation](/platform-operations/self-hosted/install)
- The [Massdriver CLI](/reference/cli/overview)

## Get started

Setup and publishing instructions are in the repository's README.

**[→ Massdriver Catalog](https://github.com/massdriver-cloud/massdriver-catalog)**

## Related

- [Custom Resource Types](/guides/custom-resource-type)
- [Massdriver resource types](/bundle-development/dependencies-resources/massdriver-resource-types)
- [Massdriver Slack](https://massdriver.cloud/slack)

