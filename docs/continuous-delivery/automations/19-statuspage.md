---
id: automation-statuspage
slug: /continuous-delivery/automations/statuspage
title: statuspage
sidebar_label: statuspage
description: Serve a public status page from alarms, instances, deployments, and stash health.
image: /img/og/automation-statuspage.png
---

A public status site for your Massdriver environments. It needs no login.

At start, statuspage reads its settings and loads each configured environment from the Massdriver API: its instances, their status, their alarms with the current state of each alarm, and the latest deployment of each instance. With [`stash`](#stash) on, it also reads the health of each instance and the banner of each environment from the stash. After that, events keep the site current. Each event renders the site again at once.

The site has:

- an overall status banner, and one section for each environment, with one row for each component
- a bar for each day of the last 90 days, and the uptime of each component
- active incidents, past incidents, and active or scheduled maintenance
- announcements from the config, and environment banners from the stash
- `/api/status.json`, an Atom feed of incidents, and an SVG status badge for each page

The site shows only the titles in the config and the names of instances. It does not show identifiers of projects, environments, instances, or alarms.

## Component status

Each row has one of these statuses. The row takes the worst status of its instances. An environment takes the worst status of its rows, and a page takes the worst status of its environments.

| Status | When |
|---|---|
| Major outage | An alarm fires on an instance whose impact is `major_outage`. Or the stash health of an instance is down, and no impact is set. |
| Partial outage | The instance is `FAILED`: its last `PROVISION` or `DECOMMISSION` deployment failed. Or an alarm fires, or the stash health is down, on an instance whose impact is `partial_outage`. |
| Degraded performance | An alarm fires. This is the default impact of an alarm. Or the stash health of an instance is degraded. |
| Under maintenance | A `PROVISION` or `DECOMMISSION` deployment of the instance runs, and `deploys_as_maintenance` is on. Or a scheduled maintenance window from the config is open. |
| Operational | None of the above. |

An outage is worse than maintenance, so an alarm that fires during maintenance still shows.

An alarm counts only after it fires for `min_duration`. An alarm that clears before then leaves no incident.

The impact of an alarm and of a down stash health comes from, in order:

1. the `status_impact` attribute of the instance (`degraded`, `partial_outage`, or `major_outage`)
2. the `impact` of the component in the config
3. `degraded` for an alarm, and `major_outage` for a down stash health

The site shows only instances that are `PROVISIONED` or `FAILED`. It hides instances that are `INITIALIZED` or `DECOMMISSIONED`, and instances with the attribute `status_hidden=true`.

`status_impact`, `status_hidden`, and `status_title` are custom attributes you create in your organization. Massdriver does not define them; statuspage reads them. Use any keys, and set `attributes.impact`, `attributes.hidden`, and `attributes.title` to match.

An incident opens when a row becomes degraded or worse, and resolves when the row is operational or under maintenance again. Uptime counts partial and major outages as downtime. Degraded performance and maintenance are not downtime.

## Stash

[stash-sync](https://github.com/massdriver-cloud/massdriver-automations/tree/main/automations/stash-sync) and other tools write live state to the [`md/v1/` keys](/guides/stash/well-known-keys). statuspage reads two of them:

| Key | Scope | On the page |
|---|---|---|
| `md/v1/health` | instance | A `red` color shows the impact of the instance, or major outage. `amber` shows degraded performance. Any other color adds nothing. Without a color, the `state` sets the status: `healthy`, `ok`, and `up` add nothing. `degraded`, `warning`, and `recovering` show degraded performance. `down`, `failed`, and `error` show the impact of the instance, or major outage. |
| `md/v1/banner` | environment | A notice with the environment title, on every page that has the environment. `info` and `warning` show as those levels, and `error` as critical. A banner changes no status. |

The stash adds to the alarms. A row takes the worse of the two, so a firing alarm still shows when the health is `healthy`. A missing, expired, or unknown health changes nothing: it is not healthy and not down. Uptime counts a stash outage as it counts an alarm.

Events bring each change at once. Every 30 seconds statuspage also reads the keys again, to catch what an event missed, such as an entry set before it started. An entry that expires disappears within 30 seconds, without an event.

## Paths

The site is under `/statuspage/` of the host. Set `site.base_url` to match, such as `https://status.example.com/statuspage`.

| Path | |
|---|---|
| `/statuspage/` | The first page. |
| `/statuspage/<slug>/` | Each page. |
| `/statuspage/<slug>/feed.atom`, `/statuspage/feed.atom` | Atom feed of the incidents of a page. |
| `/statuspage/<slug>/badge.svg`, `/statuspage/badge.svg` | Status badge of a page. |
| `/statuspage/api/status.json` | Status, components, uptime, incidents, and scheduled maintenance of every page. |
| `POST /statuspage/hooks/massdriver` | Events from Massdriver. |

`output_dir` gets the same files at the same paths, such as `index.html`, `acme/index.html`, and `api/status.json`. Links are relative, so you can sync the directory to S3 or GitHub Pages.

## Settings

The settings are the `statuspage` section of the [config file](/continuous-delivery/automations#config-file). An unknown key stops the automation at start. [`config.example.yaml`](https://github.com/massdriver-cloud/massdriver-automations/blob/main/automations/statuspage/config.example.yaml) has every key, with comments. The smallest config is:

```yaml
statuspage:
  pages:
    - title: Acme
      environments:
        - id: api-prod
          title: Production
```

| Key | Default | |
|---|---|---|
| `site.title` | `Status` | The name in the header, the feed, and the browser tab. |
| `site.base_url` | | The public URL of the site, with the `/statuspage` path. Absolute links in the feed and `status.json` start with it. |
| `site.logo` | | The URL of a logo image. |
| `site.accent_color` | `#2563eb` | A hex color for links. |
| `site.timezone` | `UTC` | An IANA zone, such as `Europe/Berlin`. Dates and day boundaries use it. |
| `site.template` | | A Go `html/template` file that replaces the built-in page. The path is relative to the config file. |
| `site.show_alarm_details` | `false` | Adds alarm names and provider messages to incident updates. They can name internal resources. |
| `site.footer_links` | | A list of `title` and `url`. |
| `output_dir` | | A directory that gets the static site after each change. Empty writes no files. |
| `history_days` | `90` | Days of uptime bars and incident history, from 1 to 365. |
| `deploys_as_maintenance` | `true` | Shows a running deployment as maintenance. Each environment can override it. |
| `min_duration` | `0s` | How long an alarm must fire before it counts, such as `2m`. |
| `attributes.title` | `status_title` | The attribute that sets the row title of an instance. |
| `attributes.hidden` | `status_hidden` | The attribute that hides an instance when its value is `true`. |
| `attributes.impact` | `status_impact` | The attribute that sets the impact of the alarms of an instance. |
| `stash.health` | `false` | Reads `md/v1/health` of each instance. |
| `stash.banners` | `false` | Shows `md/v1/banner` of each environment as a notice. |
| `stash.min_level` | `info` | The lowest banner level that shows: `info`, `warning`, or `error`. |
| `announcements` | | Banners: `message`, `level` (`info`, `warning`, `critical`), `url`, `pages` (slugs), `starts_at`, `ends_at`. |
| `maintenance` | | Windows: `title`, `description`, `starts_at`, `ends_at`, `environments` (ids), `components` (titles). |
| `pages[].title` | | Required. |
| `pages[].slug` | from the title | The path of the page. The first page is also at `/statuspage/`. |
| `pages[].description` | | Text under the header. |
| `pages[].environments[].id` | | Required. The environment identifier, such as `api-prod`. |
| `pages[].environments[].title` | | Required. The title that the page shows. |
| `pages[].environments[].deploys_as_maintenance` | `deploys_as_maintenance` | Overrides the top-level value for this environment. |
| `pages[].environments[].components` | | Rows, each with `title`, `description`, `match`, and `impact`. |

With `components`, an instance appears in the first component whose `match` attributes it has, such as `{md-component: database}`. Instances that match no component do not appear, and a component with no visible instance does not appear. Without `components`, each instance has its own row. Its title is the value of `status_title`, or the instance name.

Times in the config are RFC 3339, such as `2026-12-06T10:00:00Z`.

```yaml
statuspage:
  site:
    title: Acme Status
    base_url: https://status.acme.com/statuspage
  stash:
    health: true
    banners: true
    min_level: warning
  maintenance:
    - title: Database upgrade
      starts_at: 2026-12-06T10:00:00Z
      ends_at: 2026-12-06T11:00:00Z
      environments: [api-prod]
      components: [Database]
  pages:
    - title: Acme
      slug: acme
      environments:
        - id: api-prod
          title: Production
          components:
            - title: API
              match: {md-component: api}
            - title: Database
              match: {md-component: database}
              impact: partial_outage
        - id: web-prod
          title: Dashboard
          deploys_as_maintenance: false
```

The bundle's **Settings** params have the keys of the `statuspage` section, with these differences:

- The form has no `site.template` and no `deploys_as_maintenance` for each environment.
- A row's **Impact** defaults to `major_outage`, and **Minimum alarm duration** defaults to `2m`.
- `output_dir` must be an absolute path other than `/`, `/tmp`, `/etc/massdriver-automations`, `/var/lib/massdriver-automations`, and `/scripts`.

## Secrets

statuspage reads no secrets of its own. It also reads `STATE_DIR`, a directory for incident and uptime history (`statuspage.json`), which the bundle sets to a volume. The `MASSDRIVER_*` variables are in the [common settings](/continuous-delivery/automations#common-settings).

## Permissions

- `project:view` on the projects of the configured environments.
- With `stash.health` or `stash.banners`, `stash:view` on those environments and their instances. Without it, the stash reads fail, the logs say `stash read failed`, and the page shows the alarms and deployments only.
- Deployed with the bundle, `organization:manageEventDestinations`.

## Host

The bundle serves the site at **Ingress > Host**, such as `status.acme.com`. On ECS, an empty host uses `statuspage.<domain of the cluster's hosted zone>`. The site is under `/statuspage/` of the host, and every path must be public. The bundle produces a `website` resource with the URL of the site, `https://<host>/statuspage/`.

On Kubernetes, **History storage (GiB)** sizes the volume for `STATE_DIR`, and **Site storage (GiB)** sizes a second volume, mounted at `output_dir` when it is set. Other pods on the same node can mount its claim, `<instance>-site`, to serve or copy the files. On ECS, both are on EFS. Refer to [Deploy](/continuous-delivery/automations/deploy).

## Event destination

The bundle creates a destination for `alarm.*`, `alarm_state.created`, `deployment.started`, `deployment.completed`, `deployment.failed`, `deployment.aborted`, and `instance.*`, plus `stash_entry.set` and `stash_entry.deleted` when `stash.health` or `stash.banners` is on. It writes the condition from the environment `id`s of the pages, and adds the attributes of **Event attributes**.

To create it yourself:

<Tabs groupId="interface" defaultValue="cli">
<TabItem value="cli" label="CLI">

```bash
mass event destination create \
  --name statuspage \
  --url https://automations.example.com/statuspage/hooks/massdriver \
  --event-type 'alarm.*' \
  --event-type alarm_state.created \
  --event-type deployment.started \
  --event-type deployment.completed \
  --event-type deployment.failed \
  --event-type deployment.aborted \
  --event-type 'instance.*' \
  --event-type stash_entry.set \
  --event-type stash_entry.deleted \
  --condition '(.data.attributes["md-project"] + "-" + .data.attributes["md-environment"]) as $env
    | ($env | IN("api-prod", "web-prod", "api-staging"))
      and (.data.metadata.deployment_action // "PROVISION") != "PLAN"
      and ((.type | startswith("stash_entry.") | not) or (.data.entity.key | IN("md/v1/health", "md/v1/banner")))'
```

</TabItem>
<TabItem value="terraform" label="Terraform">

```hcl
resource "massdriver_event_destination" "statuspage" {
  name    = "statuspage"
  adapter = "HTTP"
  config  = jsonencode({ url = "https://automations.example.com/statuspage/hooks/massdriver" })

  event_types = [
    "alarm.*",
    "alarm_state.created",
    "deployment.started",
    "deployment.completed",
    "deployment.failed",
    "deployment.aborted",
    "instance.*",
    "stash_entry.set",
    "stash_entry.deleted",
  ]

  condition = <<-EOT
    (.data.attributes["md-project"] + "-" + .data.attributes["md-environment"]) as $env
    | ($env | IN("api-prod", "web-prod", "api-staging"))
      and (.data.metadata.deployment_action // "PROVISION") != "PLAN"
      and ((.type | startswith("stash_entry.") | not) or (.data.entity.key | IN("md/v1/health", "md/v1/banner")))
  EOT
}
```

</TabItem>
</Tabs>

List the environment identifiers of your config in `IN(...)`. When every environment is in one project, also add the attribute `md-project=<project>`. Leave out the two `stash_entry` types when `stash` is off. The last line drops the other stash keys, such as `md/v1/usage`, which stash-sync writes every interval.

Copy the signing secret from the destination's **Overview** tab into `MASSDRIVER_SIGNING_SECRET_STATUSPAGE`.

## Run

```bash
docker run -p 8080:8080 \
  -v "$PWD/config.yaml:/etc/massdriver-automations/config.yaml:ro" \
  -v "$PWD/state:/state" \
  -e MASSDRIVER_ORGANIZATION_ID=acme \
  -e MASSDRIVER_API_KEY=md_... \
  -e MASSDRIVER_SIGNING_SECRET_STATUSPAGE=whsec_... \
  -e STATE_DIR=/state \
  ghcr.io/massdriver-cloud/massdriver-automations:0.4 run statuspage
```

The image runs as user `65532`. That user must be able to write to `STATE_DIR` and `output_dir`.

## Limits

- Without `STATE_DIR`, history starts when statuspage starts. A restart loses past incidents and uptime.
- statuspage does not backfill history from before its first start. The API gives only the current state of each alarm. The audit log has past states, but reading it needs `organization:manage`.
- statuspage exits when it cannot load an environment at start. Massdriver retries events that fail while it restarts.
- Run one replica. State is in memory and in one file.
- Attributes are set on projects, environments, and components, not on single instances. Each custom attribute has a fixed list of values, so declare each `status_title` value on the attribute first.
- Massdriver has no event for the end of an environment deployment. Each instance deployment is shown on its own.
- A deployment shows as maintenance only while it runs. Queued and proposed deployments do not.
- The page does not read `md/v1/traffic`. A high error rate shows only through an alarm or `md/v1/health`.
- `output_dir` does not delete files of a page that you remove from the config.
