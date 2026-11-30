---
id: self-hosted-overview
slug: /platform-operations/self-hosted/overview
title: Self-Hosted Overview
sidebar_label: Overview
image: /img/og/self-hosted.png
---

# Massdriver Self-Hosted Overview

Massdriver Self-Hosted runs the whole platform in your own cloud or data center, from a Helm chart that includes its dependencies (Argo Workflows, MinIO). It has the same features as Massdriver Cloud.

- **Data stays in your boundary.** It fits FISMA, NIST 800-53, and agency Authority to Operate (ATO) processes. Because it is not delivered as SaaS, FedRAMP authorization is not required.
- **Air-gap friendly.** It does not depend on external SaaS services, so it runs in disconnected environments.
- **You operate it.** You manage uptime, monitoring, and upgrades, and connect your identity providers and observability systems.
- **Policy checks on IaC.** The OpenTofu and Terraform provisioners run Checkov policies on each deployment.

## Next Steps

- [Install Massdriver Self-Hosted](/platform-operations/self-hosted/install)
- [Bootstrap Your Platform](/guides/bootstrap-platform): model your platform architecture with the Massdriver Catalog
