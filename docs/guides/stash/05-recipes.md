---
id: guides-stash-recipes
slug: /guides/stash/recipes
title: Stash Recipes
sidebar_label: Recipes
---

# Stash Recipes

:::caution Alpha
This feature is alpha. Names, fields, and behavior can change or be removed at any time without notice.
:::

These recipes use the [`mass alpha stash` commands](/guides/stash/cli). In a provisioner, `MASSDRIVER_DEPLOYMENT_ID` holds the deployment's UUID. For short examples, such as passing a value between steps, keeping a value for a set time, and running a step once, see [Use cases](/guides/stash#use-cases).

## Record deployment stats

Write a JSON entry with a label. It shows in the **Deployment metadata** section of the deployment's details, with one tile for each field.

```bash
mass alpha stash set "$MASSDRIVER_DEPLOYMENT_ID.stats" \
  "$(jq -n '{duration_s: 412, changed: 3}')" \
  --format json --label "Deployment stats"
```

## Show traffic on the canvas

Write `md/v1/traffic` on the instance that sends the traffic, once a minute, from a scheduled job. The [traffic widget](/guides/annotations/widgets#traffic) shows on every line that leaves the instance. Set a TTL so that the widget goes away when your job stops writing.

```bash
mass alpha stash set "billing-dev-app.md/v1/traffic" \
  '{"rps": 240, "errors_5m": 2, "p95_ms": 180}' \
  --format json --ttl 180
```

## Sync metrics with stash-sync

The [`stash-sync` automation](https://github.com/massdriver-cloud/massdriver-automations/tree/main/automations/stash-sync) reads metrics on an interval and writes them to stash entries. It runs in your cloud, with your credentials.

- **Sources:** AWS CloudWatch metrics and alarms, and Prometheus queries.
- **Metrics:** each entry of `metrics` names a resource type and a jq query for the resource's cloud ID, such as an ARN. stash-sync lists the resources of that type every 5 minutes and fills the entry for each one, so a new instance gets its widgets with no config change. `{{cloud_id}}` in a CloudWatch dimension, an alarm name, a PromQL query, or a fixed value is replaced with the cloud ID.
- **Where it writes:** the instance that produced the resource. `stash` picks a project, an environment, an instance, or a deployment instead, each with a jq query.
- **Simulate mode:** writes changing values from a scenario, with no cloud access. The scenarios are `steady`, `incident`, `postgres-cutover`, and `rollout`. Use it for demos and tests.

A health dot on each load balancer, from its unhealthy hosts:

```yaml
stash-sync:
  metrics:
    - resource_type: aws-alb@~1
      cloud_id: .payload.arn | split(":loadbalancer/") | last
      key: md/v1/health
      field: state
      cloudwatch:
        namespace: AWS/ApplicationELB
        metric: UnHealthyHostCount
        dimensions: {LoadBalancer: "{{cloud_id}}"}
        stat: Maximum
      default: 0
      text:
        - {below: 1, text: healthy}
        - {below: 2, text: degraded, color: amber}
        - {text: down}
```

`md/v1/health` is JSON, so a health metric with `text` rules sets `field: state`. A text rule can also set `color`.

Every write sets a TTL of three intervals. When the automation stops, or a resource goes away, its entries expire and their widgets go away. See the README for the configuration and the permissions that its service account needs.
