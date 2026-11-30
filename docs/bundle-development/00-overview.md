---
id: bundle-development-overview
slug: /bundle-development/overview
title: Bundle Development
sidebar_label: Overview
image: /img/og/bundle-development.png
---

A bundle is a `massdriver.yaml` plus the IaC it runs. You publish bundles to repositories in your organization's catalog, and instances deploy them.

- **[Bundle YAML Specification](./bundle-yaml-spec)**: every field of `massdriver.yaml`.
- **[Runtimes and Applications](./runtimes-and-applications)**: runtimes that applications run on, with no IaC in the application repository.
- **[Schema Design](./schema-design/overview)**: JSON Schema patterns and `$md.*` annotations for params forms.
- **[Dependencies & Resources](./dependencies-resources/overview)**: how bundles consume and produce resources, and how resource types version.
- **[Provisioners](./provisioners/overview)**: OpenTofu, Terraform, Helm, and Bicep steps.
- **[Publishing](./publishing/versioning)**: versions, development releases, templates, and module layout.

## Quick start

1. Scaffold a bundle. `mass bundle new` prompts for a name, a [template](./publishing/bundle-templates), and dependencies:
   ```bash
   mass bundle new
   ```

2. Declare `params`, `dependencies`, and `resources` in `massdriver.yaml`.

3. Write the IaC in each step's directory, such as `src/` for an OpenTofu step.

4. Create the bundle's repository once:
   ```bash
   mass bundle create my-bundle
   ```

5. Publish a development release and deploy it to test instances:
   ```bash
   mass bundle publish --development
   ```

6. Publish the stable release:
   ```bash
   mass bundle publish
   ```

New to bundles? Start with the [Getting Started](/getting-started/overview) tutorials.
