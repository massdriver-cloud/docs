---
id: guides-customizing-cloud-support
slug: /guides/customizing-cloud-support
title: Customizing Cloud Support
sidebar_label: Customizing Cloud Support
---

Deploying to a cloud requires a [resource type](/concepts/resources-and-types) for that cloud's credentials. Users import credentials of that type and set them as [environment defaults](/guides/sharing-infrastructure#using-environment-defaults), and bundles declare the type as a dependency.

On Massdriver Cloud, the AWS, Azure, and GCP credential types are installed for you. On a self-hosted installation, publish them yourself. Either way, you can publish your own types to change how a cloud authenticates or to add providers such as Oracle, OVH, or internal platforms.

A credential type's `massdriver.yaml` sets:

- the schema of the credential, which generates the **Import Resource** form
- the import instructions shown next to the form (`ui.instructions`)
- how the type appears on the canvas and in the environment defaults dialog (`ui.connectionOrientation`, `ui.environmentDefaultGroup`; the `credentials` group is listed separately)

See [Custom Resource Types](/guides/custom-resource-type) for the format. The [Massdriver Catalog](https://github.com/massdriver-cloud/massdriver-catalog/tree/main/platforms) has credential types for AWS, Azure, GCP, DigitalOcean, Kubernetes, OVH, Scaleway, Snowflake, UpCloud, and Vercel.
