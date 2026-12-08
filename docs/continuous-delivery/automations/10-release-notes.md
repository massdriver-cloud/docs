---
id: automation-release-notes
slug: /continuous-delivery/automations/release-notes
title: release-notes
sidebar_label: release-notes
description: Post new bundle versions, and the instances that can upgrade, to Slack and Teams.
image: /img/og/automation-release-notes.png
---

When a new bundle version is published, release-notes posts it to Slack, Microsoft Teams, or both. The message has:

- the bundle name and version
- the changelog of that version, when the publisher included one
- the instances that can upgrade to it, by project and environment, with the version each one is on
- the instances on a release channel, such as `~1` or `latest`, that Massdriver moves to the new version and
  deploys, with the version each one has deployed

An instance is listed only when it is `PROVISIONED` or `FAILED`. An instance can upgrade when its
`availableUpgrade` is the new version.

Development versions, such as `1.3.1-dev.20261124T055403Z`, are skipped unless `include_development` is `true`.

## Settings

The settings are the `release-notes` section of the [config file](/continuous-delivery/automations#config-file). An unknown key stops the automation at start. [`config.example.yaml`](https://github.com/massdriver-cloud/massdriver-automations/blob/main/automations/release-notes/config.example.yaml)
has every key, with comments.

| Key | Default | |
|---|---|---|
| `include_development` | `false` | Post development versions too. |
| `slack.channel` | | The channel for release notes, with `SLACK_BOT_TOKEN`. Empty posts nothing to Slack. Ignored with only `SLACK_WEBHOOK_URL`, which always posts to its one channel. |
| `teams.enabled` | `false` | Post an Adaptive Card to Microsoft Teams. |
| `teams.webhook_url_env` | `TEAMS_WEBHOOK_URL` | The environment variable that holds the Teams webhook URL. |

Post to Slack (`SLACK_BOT_TOKEN` and `slack.channel`, or `SLACK_WEBHOOK_URL`), to Teams, or to both. With neither,
the automation does not start.

```yaml
release-notes:
  include_development: false

  slack:
    channel: "#releases"

  teams:
    enabled: true
    webhook_url_env: TEAMS_WEBHOOK_URL
```

The bundle's **Settings** params have the keys of the `release-notes` section, except `teams.webhook_url_env`: the bundle always
reads the webhook from the `TEAMS_WEBHOOK_URL` secret.

## Secrets

| Variable | |
|---|---|
| `SLACK_BOT_TOKEN` | The `xoxb-` token of the [Slack app](/continuous-delivery/automations#slack). Posts go to `slack.channel`. |
| `SLACK_WEBHOOK_URL` | A Slack [incoming webhook](https://api.slack.com/messaging/webhooks), for a workspace without the app. Every post goes to its one channel. Ignored when the bot token is set. |
| `TEAMS_WEBHOOK_URL` | A Microsoft Teams Workflows webhook URL, from the "Post to a channel when a webhook request is received" template. Required with `teams.enabled`. |
| `OTEL_EXPORTER_OTLP_HEADERS` | Headers for the OTLP endpoint of **Tracing**, such as `authorization=Bearer abc123`. |

`MASSDRIVER_SIGNING_SECRET_RELEASE_NOTES`, `MASSDRIVER_ORGANIZATION_ID`, `MASSDRIVER_API_KEY`, and `MASSDRIVER_URL` are
[common settings](/continuous-delivery/automations#common-settings). All are required.

## Permissions

The service account needs:

- `repo:view` on the bundle repos
- `project:view` on the projects whose instances are listed. Instances in projects it cannot view are left out.
- `organization:manageEventDestinations`, when deployed with the bundle

## Host

The bundle serves the automation at **Ingress > Host**, such as `release-notes.automations.acme.com`. Only
`/release-notes/hooks/massdriver` must be public. On ECS, an empty host uses `release-notes.<domain of the cluster's hosted zone>`.
Refer to [Deploy](/continuous-delivery/automations/deploy).

## Event destination

The bundle creates a destination for `repo.published` events with the attribute `md-repo-artifact-type=bundle`.

To create it yourself:

<Tabs groupId="interface" defaultValue="cli">
<TabItem value="cli" label="CLI">

```bash
mass event destination create \
  --name release-notes \
  --url https://automations.example.com/release-notes/hooks/massdriver \
  --event-type repo.published \
  --attribute md-repo-artifact-type=bundle
```

</TabItem>
<TabItem value="terraform" label="Terraform">

```hcl
resource "massdriver_event_destination" "release_notes" {
  name        = "release-notes"
  adapter     = "HTTP"
  config      = jsonencode({ url = "https://automations.example.com/release-notes/hooks/massdriver" })
  event_types = ["repo.published"]
  attributes  = { "md-repo-artifact-type" = "bundle" }
}
```

</TabItem>
</Tabs>

To post only some bundles, add a condition, such as
`.data.entity.name | startswith("aws-")`.

Copy the signing secret from the destination's **Overview** tab into `MASSDRIVER_SIGNING_SECRET_RELEASE_NOTES`.

## Run

```bash
docker run -p 8080:8080 \
  -v "$PWD/config.yaml:/etc/massdriver-automations/config.yaml:ro" \
  -e MASSDRIVER_ORGANIZATION_ID=acme \
  -e MASSDRIVER_API_KEY=md_... \
  -e MASSDRIVER_SIGNING_SECRET_RELEASE_NOTES=whsec_... \
  -e SLACK_BOT_TOKEN=xoxb-... \
  ghcr.io/massdriver-cloud/massdriver-automations:0.4 run release-notes
```

## Limits

- The `repo.published` event names the repo, not the version. The automation posts the newest version that was
  published at or before the time of the event.
- The event cannot tell a development version apart, so the destination cannot skip them with a condition. The
  automation skips them.
- Each version is posted once while the automation runs, in memory. Run one replica.
- The automation responds before it posts. A failed post is logged, and Massdriver does not send the event again.
- Slack shows the first 2,900 characters of the changelog and of each instance list.
- Slack and Teams do not show Markdown headings. The automation shows them in bold.
