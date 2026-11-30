---
id: overview
slug: /reference/integrations/overview
title: Integrations
sidebar_label: Overview
image: /img/og/integrations.png
---

# Integrations

Integrations connect Massdriver to your cloud accounts and identity provider.

| Integration | Provider | Purpose |
|-------------|----------|---------|
| [AWS Cost and Usage Reports](./aws-cost-and-usage-reports) | AWS | Cost per instance from Cost and Usage Reports |
| [Azure Cost Management Exports](./azure-cost-management-exports) | Azure | Cost per instance from Cost Management exports |
| [SCIM](./scim) | Okta, Microsoft Entra ID, any SCIM 2.0 client | Provision users and groups from your identity provider |

An organization has at most one integration of each type. Managing integrations requires the `organization:manageIntegrations` action.

## Cost integrations

1. Apply the OpenTofu module for the integration from the [integrations repository](https://github.com/massdriver-cloud/integrations). It creates the storage, the report or export, and a least-privilege identity for Massdriver.
2. Enter the module's outputs under **Organization settings → Integrations**, or pass them to the `createIntegration` mutation.
3. Massdriver checks that it can reach the storage and enables the integration.
4. Massdriver collects cost data every 24 hours and attributes each cost to an instance by its `md-instance` tag, or the legacy `md-package` tag.

The cost modules need an account that can create the resources, and [OpenTofu](https://opentofu.org/) or Terraform.
