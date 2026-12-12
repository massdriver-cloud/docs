---
id: automation-bundle-scanner
slug: /continuous-delivery/automations/bundle-scanner
title: bundle-scanner
sidebar_label: bundle-scanner
description: Scan each new bundle version with Trivy and Checkov, and post the findings to Slack.
image: /img/og/automation-bundle-scanner.png
---

When a new bundle version is published, bundle-scanner pulls it from the Massdriver OCI registry and scans its IaC
with [Trivy](https://trivy.dev) (`trivy config`) and [Checkov](https://www.checkov.io). It posts a summary of the
findings to Slack.

The `repo.published` event names the bundle but not the version. The automation scans the newest version of the
bundle that was published at or before the time of the event.

A version fails when a finding has the severity in `fail_severity` or higher. Checkov reports no severity without a
Prisma Cloud API key, so its findings count as `unrated` and do not fail a version. The Slack message has the count
for each severity and lists the first 10 findings that cause a failure.

Scans run one at a time, after the automation responds to Massdriver. Each bundle version is scanned once.

A `.checkov.yml` at the root of the bundle applies to the Checkov scan. Trivy uses the checks built into its pinned
version.

## Settings

The settings are the `bundle-scanner` section of the [config file](/continuous-delivery/automations#config-file). Every key is
optional. An unknown key stops the automation at start.
[`config.example.yaml`](https://github.com/massdriver-cloud/massdriver-automations/blob/main/automations/bundle-scanner/config.example.yaml)
has every key, with comments.

| Key | Default | |
|---|---|---|
| `scanners` | `[trivy, checkov]` | The scanners to run. |
| `fail_severity` | `HIGH` | `UNKNOWN`, `LOW`, `MEDIUM`, `HIGH`, or `CRITICAL`. A version fails at this severity or above. |
| `result_attribute` | | The repo custom attribute that records the result. Empty sets no attribute. |
| `timeout` | `10m` | The longest time for one bundle version: the pull and every scanner. |
| `slack.channel` | | The channel for results, with `SLACK_BOT_TOKEN`. Ignored with only `SLACK_WEBHOOK_URL`. Without a channel or a webhook, results go to the logs only. |

```yaml
bundle-scanner:
  scanners: [trivy, checkov]
  fail_severity: HIGH
  result_attribute: iac_scan
  timeout: 10m
  slack:
    channel: "#bundles"
```

The bundle's **Settings** params have the keys of the `bundle-scanner` section. **Event attributes** adds an attribute filter to
the destination, such as `md-repo` = `aws-aurora`.

### Result attribute

With `result_attribute`, the automation records the result on the bundle's repo as `<key>=passed` or
`<key>=failed`. It keeps the repo's other attributes. A scan that cannot finish does not change the attribute. The
key must be a [custom attribute](/platform-operations/security/access-control#custom-attributes) of your
organization for repos.

The attribute is on the repo, not on the bundle version, so it shows the result of the newest scanned version only.
Bundle versions do not carry attributes of their own. Repo attributes do not cascade to instances, so a policy on
`instance:deploy` cannot use the attribute to block a deploy of a failed version. Use the attribute to find failed
bundles, and the Slack message to act.

## Secrets

| Variable | |
|---|---|
| `SLACK_BOT_TOKEN` | The `xoxb-` token of the [Slack app](/continuous-delivery/automations#slack). Posts go to `slack.channel`. |
| `SLACK_WEBHOOK_URL` | A Slack [incoming webhook](https://api.slack.com/messaging/webhooks), for a workspace without the app. Every post goes to its one channel. Ignored when the bot token is set. |
| `OTEL_EXPORTER_OTLP_HEADERS` | Headers for the OTLP endpoint of **Tracing**, such as `authorization=Bearer abc123`. |

`MASSDRIVER_SIGNING_SECRET_BUNDLE_SCANNER`, `MASSDRIVER_ORGANIZATION_ID`, `MASSDRIVER_API_KEY`, and `MASSDRIVER_URL` are
[common settings](/continuous-delivery/automations#common-settings). All are required. The registry is at
`MASSDRIVER_URL`.

## Permissions

The service account needs:

- `repo:view` and `repo:pull` on the bundle repos
- `repo:update` on the bundle repos, with `result_attribute`
- `organization:manageEventDestinations`, when deployed with the bundle

## Host

The bundle serves the automation at **Ingress > Host**, such as `bundle-scanner.automations.acme.com`. Only
`/bundle-scanner/hooks/massdriver` must be public. On ECS, an empty host uses `bundle-scanner.<domain of the cluster's hosted zone>`.
Refer to [Deploy](/continuous-delivery/automations/deploy).

The bundle runs the `<tag>-scanner` image, with more CPU and memory than the other automations: 250m CPU and 512Mi
memory, up to 2 CPUs and 2Gi, on Kubernetes, and 1 vCPU and 2 GiB on ECS.

## Event destination

The bundle creates a destination for `repo.published` events with the condition
`.data.entity.artifact_type == "application/vnd.massdriver.bundle.v1+json"`, plus the attributes of **Event
attributes**.

To create it yourself with [mass](/reference/cli/overview) 2.6.0 or later, or with the Terraform provider:

<Tabs groupId="interface" defaultValue="cli">
<TabItem value="cli" label="CLI">

```bash
mass event destination create \
  --name bundle-scanner \
  --url https://automations.example.com/bundle-scanner/hooks/massdriver \
  --event-type repo.published \
  --condition '.data.entity.artifact_type == "application/vnd.massdriver.bundle.v1+json"'
```

</TabItem>
<TabItem value="terraform" label="Terraform">

```hcl
resource "massdriver_event_destination" "bundle_scanner" {
  name        = "bundle-scanner"
  adapter     = "HTTP"
  config      = jsonencode({ url = "https://automations.example.com/bundle-scanner/hooks/massdriver" })
  event_types = ["repo.published"]
  condition   = ".data.entity.artifact_type == \"application/vnd.massdriver.bundle.v1+json\""
}
```

</TabItem>
</Tabs>

To scan one bundle only, add the attribute `md-repo=aws-aurora`.

Copy the signing secret from the destination's **Overview** tab into `MASSDRIVER_SIGNING_SECRET_BUNDLE_SCANNER`.

## Run

The scanners are in the `-scanner` image, not in the `massdriver-automations` image. It runs bundle-scanner by
default.

```bash
docker run -p 8080:8080 \
  -v "$PWD/config.yaml:/etc/massdriver-automations/config.yaml:ro" \
  -e MASSDRIVER_ORGANIZATION_ID=acme \
  -e MASSDRIVER_API_KEY=md_... \
  -e MASSDRIVER_SIGNING_SECRET_BUNDLE_SCANNER=whsec_... \
  -e SLACK_BOT_TOKEN=xoxb-... \
  ghcr.io/massdriver-cloud/massdriver-automations:0.4-scanner
```

The image pins Trivy 0.76.2 and Checkov 3.4.11. To change the versions, edit
[`automations/bundle-scanner/Dockerfile`](https://github.com/massdriver-cloud/massdriver-automations/blob/main/automations/bundle-scanner/Dockerfile)
and build from the root of the repository:

```bash
docker build -f automations/bundle-scanner/Dockerfile -t bundle-scanner .
```

## Limits

- The queue holds 100 bundle versions, in memory. When it is full, the automation responds `500`, and Massdriver
  sends the event again later. A restart loses the queue.
- Duplicate events are dropped by id for one hour, and each version is scanned once per process. Run one replica.
- A failed pull or scanner is posted to Slack and logged. Massdriver does not send the event again.
- A bundle larger than 512 MiB is not scanned.
