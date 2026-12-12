---
id: automation-rollback-on-failure
slug: /continuous-delivery/automations/rollback-on-failure
title: rollback-on-failure
sidebar_label: rollback-on-failure
description: Link, propose, or approve a rollback to an instance's last completed deployment when a deployment fails.
image: /img/og/automation-rollback-on-failure.png
---

When a `PROVISION` deployment of an opted-in instance fails, rollback-on-failure helps the instance back to its most
recent `COMPLETED` `PROVISION` deployment. The instance's `autorollback` attribute picks how much the automation
does: post a link, propose the rollback, or propose and approve it.

`autorollback` is a custom attribute you create in your organization. Massdriver does not define it; this
automation reads it. Use any key, and set `attribute.key` to match.

[Roll back a deployment](/continuous-delivery/rollback) describes what a rollback restores.

## Policies

| `autorollback` | What happens when a deployment fails |
|---|---|
| `manual` | A notice links to the last completed deployment, where a person can roll back. Nothing else. |
| `propose` | `rollbackDeployment` proposes a new `PROVISION` deployment with the bundle version, params, and dependency connections of the completed deployment. A person approves it. |
| `auto` | The automation proposes the rollback, plans it, and approves it when the plan deletes and replaces nothing. Otherwise the rollback stays a proposal, as with `propose`. |
| Any other value, or no value | Nothing. The instance has not opted in. |

The automation does nothing when:

- the failed deployment is itself a rollback. A failed rollback needs a person, so the automation posts a notice
  and stops.
- a deployment of the instance is `PENDING`, `APPROVED`, or `RUNNING`.
- the instance has no `COMPLETED` `PROVISION` deployment.
- a `PROVISION` that started after the failed one has completed.

When the environment has separation of duty turned on, the service account cannot approve its own proposal. With
`auto`, the proposal stays `PROPOSED` for a person to approve, and the notice says so.

Notices go to Slack with `SLACK_BOT_TOKEN` and a `slack.channel`, or with `SLACK_WEBHOOK_URL`. Without either, they
go to the logs only. With the bot token, the guard's decision and the result of each rollback, completed or failed,
are replies in the thread of its notice.

### Check the plan before approving

A rollback can destroy things. Going back to an older version can delete a resource that the newer version added,
or replace a database whose engine version went up. Before `auto` approves a rollback, the automation checks it:

1. It proposes the rollback, then runs `planDeployment` on the proposal. The plan is a `PLAN` deployment in the
   instance's history.
2. When the plan finishes, it reads the plan's logs with the `opentofu-changes` rule of
   [log-results](https://github.com/massdriver-cloud/massdriver-automations/tree/main/automations/log-results),
   the same rule that fills the changes widget.
3. If the plan deletes any resource, or replaces a resource whose type is not in `guard.replaceable_types`, the rollback stays a proposal, and the notice lists each resource
   and its action. Otherwise the automation approves it.

The rollback stays a proposal, and the notice says why, when:

- the plan deletes a resource, or replaces a resource whose type is not in `guard.replaceable_types`, unless
  `guard.allow_replace` is `true`, or the instance's `guard.allow_replace_attribute` attribute is `true`.
- the plan fails, is aborted, or cannot start.
- the plan's logs have no OpenTofu or Terraform plan summary, such as the logs of a Helm bundle, or cannot be read.
- the rollback changes the bundle version, or a dependency changed since the completed deployment. Massdriver plans
  a proposal with the instance's current bundle version and dependencies, not the rollback's, so the plan would not
  show what the rollback does. The automation does not plan these, and leaves the proposal at once.

`guard.allow_replace_attribute` names another custom attribute you create, such as `rollback_allow_replace`. An
instance with the value `true` accepts deletes and replacements.

Massdriver cannot yet apply a saved plan. The approved rollback plans again when it runs, and that plan can differ if
the cloud changed in between.

- The guard adds the time the plan takes to run to automatic recovery, usually a few minutes.
- A failed deployment can leave partial state, such as a resource it created before it failed. The plan, and the
  rollback, start from that state, so the plan can delete what the failed deployment left behind.

### Opt in

Attribute keys must match `^[A-Za-z_][A-Za-z0-9_]{0,63}$`, and a key must be a
[custom attribute](/platform-operations/security/access-control#custom-attributes) before you set it. Create a
component-scope custom attribute with the key `autorollback` and the values `manual`, `propose`, and `auto`. Set
**Required** to off, so that components without it stay valid. Then set the attribute on each component to recover.
The attribute applies to the instances of the component in every environment.

`true` and `false` do nothing. An instance that used `autorollback=true` before 0.4 needs one of the three values.

### Results in the stash

Entries in a deployment's stash are immutable. They record what already happened, and when Massdriver sends an
event again, the first value stays.

| Key | Stash | Label | Value |
|---|---|---|---|
| `md/v1/step/rollback` | The failed deployment | Rollback | `{"tool": "rollback-on-failure", "action": "apply", "status": "succeeded", "finished_at": "...", "message": "Policy: auto. Outcome: approved by rollback-on-failure. Rollback <id> to deployment <id> (v1.2.3). Plan <id>: 0 to add, 1 to change, 0 to destroy."}`. The message starts with the policy and the outcome: `manual`, `proposed`, or `approved`. It ends with why a rollback waits for approval. `status` is `skipped` for `manual`. |
| `md/v1/changes/rollback` | The failed deployment | Rollback plan | With `auto`, when the plan was read: `{"tool": "opentofu", "add": 1, "change": 1, "destroy": 2, "replace": 1, "resources": [{"address": "aws_db_instance.main", "action": "replace"}]}`. `resources` lists only the deletes and replacements. |
| `md/v1/step/rollback` | The rollback deployment | Rollback | `{"tool": "rollback-on-failure", "action": "apply", "status": "succeeded", "finished_at": "...", "message": "Rolls back failed deployment <id> to deployment <id> (v1.2.3)"}`. The message says when the rollback waits for approval. |

A failed write is logged at `debug` and never fails the event, so Massdriver does not send it again.

## Settings

The settings are the `rollback-on-failure` section of the [config file](/continuous-delivery/automations#config-file).
Every key is optional. An unknown key stops the automation at start. The bundle's **Settings** params have the keys
of that section. The full commented file is
[config.example.yaml](https://github.com/massdriver-cloud/massdriver-automations/blob/main/automations/rollback-on-failure/config.example.yaml).

| Key | Default | |
|---|---|---|
| `attribute.key` | `autorollback` | The custom attribute whose value is the instance's policy. |
| `guard.allow_replace` | `false` | `true` lets `auto` approve a rollback whose plan deletes or replaces resources, on every instance. |
| `guard.allow_replace_attribute` | | A custom attribute key. An instance whose value for it is `true` lets `auto` approve deletes and replacements. Empty reads no attribute. |
| `guard.replaceable_types` | `[aws_ecs_task_definition]` | Resource types whose replacement does not stop `auto` from approving. An ECS task definition is an immutable revision, and the old revision stays registered. |
| `slack.channel` | | The channel for notices, with `SLACK_BOT_TOKEN`. Empty posts nothing. Ignored with only `SLACK_WEBHOOK_URL`. |
| `massdriver.app_url` | `https://app.massdriver.cloud` | The Massdriver UI, for the links in notices. |
| `results.prefix` | `md/v1` | The start of the [result](#results-in-the-stash) keys. |

```yaml
rollback-on-failure:
  attribute:
    key: autorollback
  guard:
    allow_replace: false
    allow_replace_attribute: rollback_allow_replace
  slack:
    channel: "#deploys"
```

In the bundle form, the guard is **Destructive-change guard**, with **Allow deletes and replacements** and **Allow
attribute**.

## Secrets

| Variable | |
|---|---|
| `SLACK_BOT_TOKEN` | The `xoxb-` token of the [Slack app](/continuous-delivery/automations#slack). Posts to the channel in the settings. |
| `SLACK_WEBHOOK_URL` | An incoming webhook, when there is no Slack app. Posts every message to its one channel. Ignored when the bot token is set. |

`MASSDRIVER_SIGNING_SECRET_ROLLBACK_ON_FAILURE`, `MASSDRIVER_ORGANIZATION_ID`, and `MASSDRIVER_API_KEY` are
required. They and the other shared variables are in the
[common settings](/continuous-delivery/automations#common-settings).

## Permissions

The service account needs these permissions on the opted-in instances:

- `project:view` on their projects, to read the deployment history
- `instance:propose`, for `rollbackDeployment`, with `propose` and `auto`
- `instance:plan`, for `planDeployment`, with `auto`
- `instance:deploy`, for `approveDeployment`, with `auto`
- `stash:write`, for the results

Deployed with the bundle, it also needs `organization:manageEventDestinations`.

## Host

The bundle serves the automation at **Ingress > Host**. `/rollback-on-failure/hooks/massdriver` must be public. See
[Deploy](/continuous-delivery/automations/deploy) for the platform details.

## Event destination

The bundle creates a destination for `deployment.failed`, `deployment.completed`, and `deployment.aborted`, with a
condition built from `attribute.key`. The condition sends a failed `PROVISION`, a finished rollback, and, for `auto`,
a finished plan of a proposal. It drops instances that did not opt in, so Massdriver marks those events `SKIPPED`
and does not send them. **Event attributes** sets the destination's attribute filter, such as `md-environment` =
`prod` to act on one environment only. Empty sends events of any attributes.

To create it yourself with [mass](/reference/cli/overview) 2.6.0 or later, or with the Terraform provider:

<Tabs groupId="interface" defaultValue="cli">
<TabItem value="cli" label="CLI">

```bash
mass event destination create \
  --name rollback-on-failure \
  --url https://automations.example.com/rollback-on-failure/hooks/massdriver \
  --event-type deployment.failed \
  --event-type deployment.completed \
  --event-type deployment.aborted \
  --condition '((.data.attributes["autorollback"] // "") | IN("manual", "propose", "auto")) and ((.data.metadata.deployment_action == "PROVISION" and (.type == "deployment.failed" or ((.data.entity.message // "") | startswith("Rollback to deployment ")))) or (.data.metadata.deployment_action == "PLAN" and .data.attributes["autorollback"] == "auto" and ((.data.entity.message // "") | startswith("Planning deployment "))))'
```

</TabItem>
<TabItem value="terraform" label="Terraform">

```hcl
resource "massdriver_event_destination" "rollback_on_failure" {
  name        = "rollback-on-failure"
  adapter     = "HTTP"
  config      = jsonencode({ url = "https://automations.example.com/rollback-on-failure/hooks/massdriver" })
  event_types = ["deployment.failed", "deployment.completed", "deployment.aborted"]
  condition   = "((.data.attributes[\"autorollback\"] // \"\") | IN(\"manual\", \"propose\", \"auto\")) and ((.data.metadata.deployment_action == \"PROVISION\" and (.type == \"deployment.failed\" or ((.data.entity.message // \"\") | startswith(\"Rollback to deployment \")))) or (.data.metadata.deployment_action == \"PLAN\" and .data.attributes[\"autorollback\"] == \"auto\" and ((.data.entity.message // \"\") | startswith(\"Planning deployment \"))))"
}
```

</TabItem>
</Tabs>

If you change `attribute.key`, change `autorollback` in the condition to match. To act on one environment only,
add the attribute `md-environment=prod`.

Copy the signing secret from the destination's **Overview** tab into `MASSDRIVER_SIGNING_SECRET_ROLLBACK_ON_FAILURE`.

## Run

```bash
docker run -p 8080:8080 \
  -v "$PWD/config.yaml:/etc/massdriver-automations/config.yaml:ro" \
  -e MASSDRIVER_ORGANIZATION_ID=acme \
  -e MASSDRIVER_API_KEY=md_... \
  -e MASSDRIVER_SIGNING_SECRET_ROLLBACK_ON_FAILURE=whsec_... \
  -e SLACK_BOT_TOKEN=xoxb-... \
  ghcr.io/massdriver-cloud/massdriver-automations:0.4 run rollback-on-failure
```

## Limits

- Duplicate events are dropped by ID for one hour, in memory. Run one replica.
- The rollback restores the bundle version, params, and dependency connections of the completed deployment. It
  does not restore data, or changes made outside Massdriver.
- The approval pins the instance to the bundle version of the completed deployment and saves its params on the
  instance. To move forward again, set the instance's version and params.
- When the API call fails, the automation responds `500` and Massdriver retries the event. A retry uses the
  proposal from the earlier attempt instead of proposing a second one.
- The guard acts only on a plan that the automation's service account started for its own proposal. A person who
  plans the proposal to preview it does not approve it.
- The guard reads OpenTofu and Terraform plans. A bundle with another provisioner, such as Helm, always stays a
  proposal under `auto`.
