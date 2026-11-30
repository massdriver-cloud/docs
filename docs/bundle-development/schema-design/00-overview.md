---
id: schema-design-overview
slug: /bundle-development/schema-design/overview
title: Schema Design
sidebar_label: Overview
image: /img/og/schema-design.png
---

A bundle's `params` block is a JSON Schema (draft-07), written in YAML in `massdriver.yaml`. It defines the instance's configuration form and the IaC inputs.

- **[Validation Patterns](./validation-patterns)**: enums with labels, conditionals, ranges, sets, and custom error messages.
- **[Massdriver Annotations](./massdriver-annotations)**: `$md.*` keywords for immutable fields, dynamic enums, organization pickers, copy rules, and sensitive resource fields.
- **[UI Schema](./ui-schema)**: field order, widgets, and array item titles.
