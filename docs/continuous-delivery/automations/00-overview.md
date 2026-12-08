---
id: automations-overview
slug: /continuous-delivery/automations
title: Automations
sidebar_label: Overview
description: Services that act on Massdriver events with a service account.
image: /img/og/automations.png
---

An automation is a service that acts on [Massdriver events](/platform-operations/event-destinations). It receives events from an [HTTP event destination](/platform-operations/event-destinations/http), verifies the [Standard Webhooks](https://www.standardwebhooks.com) signature, and calls the Massdriver API as a service account, or calls another service such as Slack or GitHub.

The automations are open source in [massdriver-automations](https://github.com/massdriver-cloud/massdriver-automations). All of them ship in one image. One process runs any set of them from one config file, and serves each one under its own path.

The config file has one section for each automation, under its name:

```yaml title="config.yaml"
autodeploy-downstream:
  rules:
    - name: dev
      downstream: {autodeploy: "true"}
rollback-on-failure:
  slack:
    channel: "#deploys"
```

```bash
docker run -p 8080:8080 \
  -v "$PWD/config.yaml:/etc/massdriver-automations/config.yaml:ro" \
  -e MASSDRIVER_ORGANIZATION_ID=acme \
  -e MASSDRIVER_API_KEY=md_... \
  -e MASSDRIVER_SIGNING_SECRET_AUTODEPLOY_DOWNSTREAM=whsec_... \
  -e MASSDRIVER_SIGNING_SECRET_ROLLBACK_ON_FAILURE=whsec_... \
  ghcr.io/massdriver-cloud/massdriver-automations:0.4 run
```

`run` starts every automation in the config file. `run autodeploy-downstream` starts only the ones it names. `list` prints every automation. Images are multi-arch (`linux/amd64`, `linux/arm64`), run as non-root on distroless, and carry an SBOM and a signed build provenance attestation.

| Automation | Events | Does |
|---|---|---|
| [audit-archiver](/continuous-delivery/automations/audit-archiver) | every event | Archives every event, unchanged, in S3, Splunk, Datadog, or on disk. |
| [autodeploy-downstream](/continuous-delivery/automations/autodeploy-downstream) | `deployment.completed` | Deploys opted-in dependents when an instance deploys. |
| [bundle-scanner](/continuous-delivery/automations/bundle-scanner) | `repo.published` | Scans each new bundle version with Trivy and Checkov. Uses the `-scanner` image tag. |
| [chaos-monkey](https://github.com/massdriver-cloud/massdriver-automations/tree/main/automations/chaos-monkey) | `deployment.completed`, `deployment.failed`, `deployment.aborted`, `deployment.rejected` | Sends random presets, merged presets, mutated params, and gibberish to the instances that match its attributes, as proposals, plans, or deployments. |
| [cost-explorer](https://github.com/massdriver-cloud/massdriver-automations/tree/main/automations/cost-explorer) | `deployment.completed` | Serves a dashboard of instance costs that you can group, filter, and chart over time. |
| [drift](/continuous-delivery/automations/drift) | `deployment.completed`, `deployment.failed`, `deployment.aborted` | Plans instances on a schedule, alerts Slack about drift, and can re-apply the deployed configuration. |
| [freeze-guard](/continuous-delivery/automations/freeze-guard) | `group.created`, `group.updated`, `group.deleted` | Adds deny policies for deployment actions to groups during change freeze windows. |
| [github-deployments](/continuous-delivery/automations/github-deployments) | `deployment.*` | Shows Massdriver deployments as GitHub Deployments. |
| [leaderboard](https://github.com/massdriver-cloud/massdriver-automations/tree/main/automations/leaderboard) | none; reads GitHub on an interval | Ranks the authors of GitHub pull requests and writes the top players to environment leaderboards. |
| [log-results](https://github.com/massdriver-cloud/massdriver-automations/tree/main/automations/log-results) | `deployment.completed`, `deployment.failed` | Reads each finished deployment's logs with your rules, such as plan changes, Helm releases, and Checkov findings, and writes the results to the deployment's stash. |
| [oncall](https://github.com/massdriver-cloud/massdriver-automations/tree/main/automations/oncall) | none; reads PagerDuty or incident.io on an interval | Writes who is on call now, by escalation level, to environment on-call cards. |
| [params-to-git](https://github.com/massdriver-cloud/massdriver-automations/tree/main/automations/params-to-git) | `deployment.completed` | Writes the params of each successful deployment to `params.json` in a GitHub repository, by push or pull request. |
| [pr-sync](https://github.com/massdriver-cloud/massdriver-automations/tree/main/automations/pr-sync) | none; reads GitHub on an interval | Writes the pull requests of a project's GitHub repositories to the project's stash, with their review, check, and merge state. |
| [proposal-chatops](/continuous-delivery/automations/proposal-chatops) | `deployment.proposed`, `deployment.approved`, `deployment.rejected` | Approve or reject proposed deployments from Slack. |
| [release-notes](/continuous-delivery/automations/release-notes) | `repo.published` | Posts new bundle versions, and the instances that can upgrade, to Slack and Teams. |
| [rollback-on-failure](/continuous-delivery/automations/rollback-on-failure) | `deployment.failed`, `deployment.completed`, `deployment.aborted` | Links, proposes, or approves a rollback to an opted-in instance's last completed deployment when a deployment fails. Before it approves, it plans the rollback, and leaves one that deletes or replaces resources for a person. |
| [router](/continuous-delivery/automations/router) | configured per route | Runs HTTP requests, commands, and Massdriver API calls for the events that match configured routes. Commands use the `-scripts` image tag. |
| [sandbox-on-join](/continuous-delivery/automations/sandbox-on-join) | `group_membership.*`, `deployment.completed` | Forks a sandbox environment for each new group member, and removes it when they leave. |
| [scorecards](https://github.com/massdriver-cloud/massdriver-automations/tree/main/automations/scorecards) | `deployment.completed`, `deployment.failed`, `deployment.aborted`, `deployment.rejected`, `alarm.*`, `alarm_state.created`, `instance.*`, `repo.published`, `group_membership.*`, `stash_entry.*` | Scores instances against scorecards of jq checks over stash results and the API, rolls the scores up to environments and projects, and writes the facts they use: delivery, reliability, freshness, pending changes, parity, and ownership. |
| [stale-proposals](https://github.com/massdriver-cloud/massdriver-automations/tree/main/automations/stale-proposals) | none; reads the API on a schedule | Posts a digest of proposed deployments that wait too long for approval, with Slack mentions, and can reject the oldest. |
| [stash-sync](https://github.com/massdriver-cloud/massdriver-automations/tree/main/automations/stash-sync) | none; reads metrics on an interval | Copies CloudWatch and Prometheus metrics into stash entries for health, usage, traffic, and banner widgets. |
| [statuspage](/continuous-delivery/automations/statuspage) | `alarm.*`, `alarm_state.created`, `deployment.*`, `instance.*`, `stash_entry.*` | Serves a public status page from alarms, instances, deployments, and stash health and banners. |
| [upgrade-train](https://github.com/massdriver-cloud/massdriver-automations/tree/main/automations/upgrade-train) | `repo.published`, `deployment.completed`, `deployment.failed`, `deployment.aborted`, `deployment.rejected` | Moves each new bundle version through stages of instances, such as dev, staging, and prod, with a soak time and an alarm check between stages. |

Each automation's page or README has its settings, secrets, permissions, and the `mass event destination create` command that sends it only the events it uses. The [telehealth example](https://github.com/massdriver-cloud/massdriver-automations/tree/main/examples/telehealth) has a full set of configs for one company.

## Build your own with router

When no automation does what you need, configure a route in [router](/continuous-delivery/automations/router). A route selects events by type, attributes, and an expression, then runs HTTP requests, commands, and Massdriver API calls in order. Routes are YAML, not Go.

## How an automation acts

An automation has the access of its service account and nothing more. Policies decide what the service account can do in each environment, the same as for a person. An automation that proposes a deployment in an environment with [separation of duty](/concepts/deployments#separation-of-duty) cannot approve its own proposal, so a person approves it. A [freeze window](/continuous-delivery/automations/freeze-guard) denies the service accounts in frozen groups like the people in them.

Automations that opt instances in, such as autodeploy-downstream and rollback-on-failure, read an attribute such as `autodeploy=true` or `autorollback=auto`. Massdriver does not define these keys. Each one is a [custom attribute](/platform-operations/security/access-control#custom-attributes) that you create in your organization before you set it, and each automation's settings name the key it reads. Set the attribute on a project, an environment, or a component, and every instance below it gets it.

Automations that record results write them to the [stash](/guides/stash) of a deployment, instance, environment, or project. Their service accounts need `stash:write`.

## Deploy

Each automation has a Kubernetes bundle, `massdriver-<automation>`, and an Amazon ECS bundle, `massdriver-<automation>-ecs`. Deploy one instance per automation, each with its own service account. Refer to [Deploy the automations](/continuous-delivery/automations/deploy).

## Common settings

| Variable | Default | |
|---|---|---|
| `MASSDRIVER_SIGNING_SECRET_<NAME>` | | Required for each automation that runs. The `whsec_` signing secret of its event destination. `<NAME>` is the automation's name in upper case with underscores, such as `MASSDRIVER_SIGNING_SECRET_STASH_SYNC`. The automation's `signing_secret_env` setting names another variable. |
| `MASSDRIVER_ORGANIZATION_ID` | | Your organization's identifier. Required by automations that call the API. |
| `MASSDRIVER_API_KEY` | | An `md_` access token of a [service account](/platform-operations/security/service-accounts). Required by automations that call the API. |
| `MASSDRIVER_URL` | `https://api.massdriver.cloud` | The URL of your Massdriver installation. |
| `CONFIG_FILE` | `/etc/massdriver-automations/config.yaml` | The config file. |
| `PORT` | `8080` | |
| `LOG_FORMAT` | `auto` | `auto`, `json`, or `text`. `auto` writes colored text when stderr is a terminal and JSON otherwise. `NO_COLOR` turns off the colors. |
| `LOG_LEVEL` | `info` | `debug`, `info`, `warn`, or `error`. |

`MASSDRIVER_API_KEY`, `MASSDRIVER_ORGANIZATION_ID`, `MASSDRIVER_URL`, and the Slack variables are shared by every automation in the process.

### Routes

One server on `PORT` serves every automation under its name. Each automation receives events on `POST /<name>/hooks/massdriver`, such as `/statuspage/hooks/massdriver`, and serves its other routes under `/<name>/`, such as the status page at `/statuspage/` and `POST /drift/run`. `GET /healthz` answers `204` for the process once every automation has started.

### Config file

Environment variables hold credentials and deployment wiring only. Every other setting is in one YAML config file, read once at start. Each top-level key is the name of an automation, and its value is that automation's settings. Each automation has a commented `config.example.yaml` in its directory, with only its own section.

A top-level key that is not an automation, a key that the automation does not know, a value of the wrong type, or a value that does not validate stops the process with one `invalid config` log record. The record names the file, the automation, the line or the key, and the problem, never the value. An automation whose settings are all optional runs with an empty section, such as `rollback-on-failure:`.

Besides its own settings, each section takes `signing_secret_env`, the environment variable that holds the signing secret of its event destination:

```yaml
stash-sync:
  signing_secret_env: STASH_SYNC_WHSEC   # default: MASSDRIVER_SIGNING_SECRET_STASH_SYNC
  interval: 1m
```

A setting that needs a credential names the environment variable that holds it, such as `token_env: GITHUB_TOKEN`. A config file never holds a credential.

### Failures

An automation that fails to start, from its settings or a missing variable, stops the process with a `start failed` or `invalid config` record that names it. The other automations do not start either. After start, each automation's errors are its own. A failed event answers `500` to its own destination only. A panic in a request answers `500` and is logged. The loops of interval-based automations log a failed cycle and try again on the next one. A panic outside a request stops the process, and the platform restarts it with every automation.

### Logs

Each log record is one line on stderr. Every record has `time`, `level`, `msg`, and `version`, and every record of an automation's work has `automation`. Records about an event also have `event_id` and `event_type`. Each request writes one `request` record; health checks write theirs at `debug`. While a trace span is active, records also have `trace_id` and `span_id`.

```json
{"time":"2026-11-25T22:05:42.539271Z","level":"INFO","msg":"request","version":"v1.4.0","automation":"router","method":"POST","path":"/router/hooks/massdriver","status":204,"duration_ms":10.42,"bytes":0,"event_id":"evt-local-1","event_type":"deployment.completed"}
```

### Tracing

Every automation can send [OpenTelemetry](https://opentelemetry.io) traces to an OTLP endpoint. Tracing is off until `OTEL_EXPORTER_OTLP_ENDPOINT` or `OTEL_EXPORTER_OTLP_TRACES_ENDPOINT` is set.

| Variable | Default | |
|---|---|---|
| `OTEL_EXPORTER_OTLP_ENDPOINT` | | The base URL of an OTLP collector, such as `http://otel-collector:4318`. Spans go to `<endpoint>/v1/traces`. |
| `OTEL_EXPORTER_OTLP_TRACES_ENDPOINT` | | The full URL for spans, in place of the base URL. |
| `OTEL_EXPORTER_OTLP_PROTOCOL` | `http/protobuf` | `http/protobuf` or `grpc`. With `grpc`, the endpoint is the collector's gRPC port, such as `http://otel-collector:4317`. |
| `OTEL_EXPORTER_OTLP_HEADERS` | | Headers for the collector, such as `authorization=Bearer abc123`. |
| `OTEL_SERVICE_NAME` | `massdriver-automations` | |
| `OTEL_RESOURCE_ATTRIBUTES` | | More resource attributes, such as `deployment.environment.name=prod`. |

The other standard `OTEL_*` variables of the OTLP exporter, the batch span processor, and the sampler also apply. `OTEL_SDK_DISABLED=true` or `OTEL_TRACES_EXPORTER=none` turns tracing off. Each span has the resource attributes `service.name` and `service.version`.

- Each request gets a server span, such as `POST /router/hooks/massdriver` or `GET /statuspage/`, with `automation`, `http.request.method`, `http.route`, and `http.response.status_code`. `/healthz` gets none. The span of an event also has `cloudevents.event_id`, `cloudevents.event_type`, and `cloudevents.event_subject`. A handler error marks the span as failed.
- Each outgoing HTTP request gets a client span. A Massdriver API call is named for its operation, such as `graphql Groups`, and a Slack Web API call for its method, such as `slack chat.postMessage`. Other calls are named `<method> <host>`. `url.full` is the scheme and host only. Spans never hold variables, bodies, or headers.

The span of an event continues the trace in the event's `traceparent` and `tracestate` attributes ([CloudEvents distributed tracing](https://github.com/cloudevents/spec/blob/main/cloudevents/extensions/distributed-tracing.md)), then in a `traceparent` header, and otherwise starts a trace. Massdriver sends both, so an automation's spans join the trace of the work that caused the event. Each outgoing request sends a `traceparent` header. The Massdriver API starts its own trace with a link to the calling span.

## Slack

One Slack app serves every automation:

1. Create a Slack app from scratch at [api.slack.com/apps](https://api.slack.com/apps).
2. Under **OAuth & Permissions**, add the bot scopes `chat:write` and `chat:write.public`. Without `chat:write.public`, invite the app to each channel it posts to.
3. For proposal-chatops, under **Interactivity & Shortcuts**, turn on interactivity and set the request URL to `https://<host>/proposal-chatops/slack/interactions`.
4. Install the app in your workspace. Set the bot token (`xoxb-...`) as `SLACK_BOT_TOKEN`, and the signing secret from **Basic Information** as `SLACK_SIGNING_SECRET`, on each automation that posts.

Each automation posts to `slack.channel` in its config, and some accept a channel per check, window, or instance. A channel is a name, such as `#infra`, or a channel ID. Without a channel, an automation does not post to Slack. drift and rollback-on-failure reply in the thread of an alert with its outcome.

| Automation | Posts | Channel settings |
|---|---|---|
| bundle-scanner | Scan results | `slack.channel` |
| chaos-monkey | What each run sent, and how each of its deployments ended | `slack.channel` |
| drift | Drift alerts, the outcome of each resolution in the alert's thread, and run totals | `slack.channel`, `checks[].slack.channel` |
| freeze-guard | Window starts, ends, and lifts | `slack.channel`, `windows[].slack.channel` |
| proposal-chatops | Proposals with Approve and Reject buttons | `slack.channel`, `slack.channel_attribute` |
| release-notes | New bundle versions | `slack.channel` |
| rollback-on-failure | Rollback notices, and the result of each rollback in the notice's thread | `slack.channel` |
| stale-proposals | A digest of proposals that wait too long, and the ones it rejected | `slack.channel` |
| upgrade-train | Each stage start, soak, and stop, and the end of each run | `slack.channel`, `trains[].slack.channel` |

### Incoming webhook

Without the app, set `SLACK_WEBHOOK_URL` to an [incoming webhook](https://api.slack.com/messaging/webhooks). Every message goes to the webhook's channel, and the channels in the config do nothing; an automation logs one `slack channels ignored` warning at start when its config names any. A webhook cannot reply in a thread, so a reply is a message of its own. proposal-chatops needs the app, because a webhook cannot update a message or receive a click. When both are set, the bot token wins.

Errors and logs never hold the bot token or the webhook URL.

## Run locally

Run automations on your computer, and give Massdriver a public URL with a tunnel.

### 1. Start the automations

From a clone of the repository:

```bash
export MASSDRIVER_ORGANIZATION_ID=acme
export MASSDRIVER_API_KEY=md_...
export MASSDRIVER_SIGNING_SECRET_AUTODEPLOY_DOWNSTREAM=whsec_...   # set after step 3; any whsec_ value works until then
export CONFIG_FILE=automations/autodeploy-downstream/config.example.yaml
go run ./cmd/massdriver-automations run
```

Or with Docker:

```bash
docker run --rm -p 8080:8080 \
  -v "$PWD/automations/autodeploy-downstream/config.example.yaml:/etc/massdriver-automations/config.yaml:ro" \
  -e MASSDRIVER_ORGANIZATION_ID -e MASSDRIVER_API_KEY -e MASSDRIVER_SIGNING_SECRET_AUTODEPLOY_DOWNSTREAM \
  ghcr.io/massdriver-cloud/massdriver-automations:0.4 run
```

To run more automations, put their sections in one file. The process listens on port 8080. Set `PORT` to change it.

### 2. Open a tunnel

Massdriver refuses a destination URL whose host is a private address. Use a tunnel that prints a public `https://` URL and forwards to port 8080, such as `ngrok http 8080` or `cloudflared tunnel --url http://localhost:8080`. Refer to [Send events to your computer](/platform-operations/event-destinations/http#send-events-to-your-computer) for more tunnels.

### 3. Create the event destination

Use the destination settings on the automation's page, with the tunnel URL and the automation's `/<name>/hooks/massdriver` path:

<Tabs groupId="interface" defaultValue="cli">
<TabItem value="cli" label="CLI">

```bash
mass event destination create \
  --name autodeploy-downstream-local \
  --url https://<tunnel-host>/autodeploy-downstream/hooks/massdriver \
  --event-type deployment.completed \
  --condition '.data.metadata.deployment_action == "PROVISION"'
```

</TabItem>
<TabItem value="terraform" label="Terraform">

```hcl
resource "massdriver_event_destination" "autodeploy_downstream_local" {
  name        = "autodeploy-downstream-local"
  adapter     = "HTTP"
  config      = jsonencode({ url = "https://<tunnel-host>/autodeploy-downstream/hooks/massdriver" })
  event_types = ["deployment.completed"]
  condition   = ".data.metadata.deployment_action == \"PROVISION\""
}
```

</TabItem>
</Tabs>

Copy the signing secret from the destination's **Overview** tab into `MASSDRIVER_SIGNING_SECRET_AUTODEPLOY_DOWNSTREAM`, and restart the process. Click **Send test event** on the destination. The automation answers `204` to the `event_destination.tested` event when the URL and the secret work.

When the tunnel URL changes, update the destination:

<Tabs groupId="interface" defaultValue="cli">
<TabItem value="cli" label="CLI">

```bash
mass event destination update <id> --url https://<new-tunnel-host>/autodeploy-downstream/hooks/massdriver
```

</TabItem>
<TabItem value="terraform" label="Terraform">

```hcl
resource "massdriver_event_destination" "autodeploy_downstream_local" {
  name        = "autodeploy-downstream-local"
  adapter     = "HTTP"
  config      = jsonencode({ url = "https://<new-tunnel-host>/autodeploy-downstream/hooks/massdriver" })
  event_types = ["deployment.completed"]
  condition   = ".data.metadata.deployment_action == \"PROVISION\""
}
```

</TabItem>
</Tabs>

Events that arrived while the tunnel was down wait as failed deliveries. Send them again with `mass event destination redeliver <id>`.

### Send an event without Massdriver

`scripts/send-event.sh` signs a CloudEvent file the way Massdriver does and posts it. It needs `jq`, `openssl`, `xxd`, and `curl`.

```bash
cat > event.json <<'JSON'
{"specversion":"1.0","id":"4b0b5a8e-0f6c-4a53-9d0c-5a1f4ad5c1c2","type":"deployment.completed",
 "subject":"mri:acme:api:prod:database","time":"2026-11-24T05:54:03Z",
 "data":{"entity":{"id":"b9dc3d18-19fc-429c-8d36-6753615fe17c","action":"PROVISION"},
         "attributes":{"md-instance":"api-prod-database"},
         "metadata":{"deployment_action":"PROVISION"}}}
JSON
MASSDRIVER_SIGNING_SECRET=whsec_... scripts/send-event.sh event.json http://localhost:8080/autodeploy-downstream/hooks/massdriver
```

It prints the status code. Each automation drops an event id it has already handled, so change `id` to send the same event again. To copy real events, run `mass event destination preview --event-type <type> -o json`.

## Write an automation

For a reaction that needs no code, such as an HTTP request, a script, or one GraphQL call, configure a route in [router](/continuous-delivery/automations/router).

Otherwise, an automation is a Go package that implements one method:

```go
type Automation interface {
	Handle(ctx context.Context, ev automation.Event) error
}
```

- `pkg/automation` verifies the signature, drops repeated event ids, and calls `Handle`. Return an error to respond `500`, so Massdriver sends the event again. Massdriver waits 10 seconds for a response, so start long work in a goroutine.
- Implement `Routes(mux *http.ServeMux)` to serve more routes, such as a callback from Slack or a web page. The runner serves them under `/<name>/`, so register `/run`, not `/<name>/run`, and link pages with relative URLs.
- `Definition.New` gets a context and the automation's section of the config file. Decode it with `section.Decode(&cfg)`, which refuses unknown keys. Give the config a `Validate() error` method to check it and fill its defaults. Start background loops from the context: it carries a logger with the automation's name, and ends at shutdown. Read only credentials and deployment wiring from the environment.
- Call other services with `automation.HTTPClient(timeout)`, so the calls are in the event's trace.
- `pkg/slack` posts to Slack with the bot token or the webhook. Give the config a `slack` section of type `slack.Config`.
- `pkg/massdriver` calls the [V2 GraphQL API](/api/graphql). Put each operation in a `.graphql` file under `queries/` and load it with `//go:embed`.
- Export a `Definition` and add it to `automations/registry.go`. Set its `Test` to give the automation a `massdriver-automations test <name>` command that checks a config against local input.
- Test with `automation.Handler` and `automation.SignRequest`, against `httptest` fakes of the APIs you call.

[`autodeploy-downstream`](https://github.com/massdriver-cloud/massdriver-automations/tree/main/automations/autodeploy-downstream) is a short, complete example.

`pkg/automation`, `pkg/massdriver`, and `pkg/slack` are importable, so you can build automations in your own repository.
