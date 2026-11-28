---
id: guides-stash-scorecards
slug: /guides/stash/scorecards
title: Scorecards
sidebar_label: Scorecards
---

# Scorecards

:::caution Alpha
This feature is alpha. Names, fields, and behavior can change or be removed at any time without notice.
:::

The [`scorecards` automation](https://github.com/massdriver-cloud/massdriver-automations/tree/main/automations/scorecards) checks your instances against rules that you write, such as "the instance has alarms" or "the last tests passed". It gives each instance a score and a level, such as **gold**, **silver**, or **bronze**. It writes the scores, and the facts that it computes, to [well-known stash keys](/guides/stash/well-known-keys#scorecard-keys). The Massdriver UI shows them on the canvas, on the instance **Metadata** tab, in the canvas legend, and on the project overview.

The automation runs in your cloud, next to your other automations. It reads the Massdriver API with a service account.

## What it computes

| Key | Set on | What the automation computes |
|---|---|---|
| `md/v1/delivery` | Instance | The deployments in a window of days (30 by default): how many, how many failed, how many went back to a lower version, how many a service account started, the median time, and how the last one ended |
| `md/v1/reliability` | Instance | The alarm changes in the window, from the audit log: how many alarms, how many fire now, how many times they fired, the time in alarm, and the median time to recover |
| `md/v1/currency` | Instance | The deployed bundle version against the stable versions of its bundle |
| `md/v1/pending` | Instance | Whether the next deployment would change the instance: its params differ from its latest provision, or it resolves to another bundle version |
| `md/v1/parity` | Environment | The differences from a reference environment that you name in the config |
| `md/v1/ownership` | Project and environment | The groups whose policies allow an action that you name in the config |
| `md/v1/scorecard/<name>` | Instance | The result of each check, the score, and the level |
| `md/v1/scorecard/<name>` | Environment and project | The rollup of the instances in it |

The automation writes a value only when it changes. Its values have no TTL, because it computes them again.

## When it runs

An [event destination](/platform-operations/event-destinations) sends events to the automation. These events start a computation:

- `deployment.completed`, `deployment.failed`, `deployment.aborted`, `deployment.rejected`
- `alarm_state.created`, `alarm.created`, `alarm.updated`, `alarm.deleted`
- `instance.created`, `instance.updated`, `instance.deleted`, `instance.moved`, `instance.orphaned`, `instance.copied`
- `repo.published`
- `group_membership.added`, `group_membership.removed`
- `stash_entry.set`, `stash_entry.deleted`

Set this condition on the destination. It drops the stash events of the keys that the automation writes, so its own writes do not start more work:

```jq
(.type | startswith("stash_entry.") | not) or (.data.entity.key | test("^md/v1/(scorecard/|(delivery|reliability|currency|pending|parity|ownership)$)") | not)
```

The automation also ignores a stash event for a key that no check reads.

The automation also computes every scored instance again on an interval (1 hour by default). This catches changes that come with time, such as a deployment that leaves the window.

## It computes again from the current state

Each event names an instance, an environment, a project, or a bundle. The automation reads the current state of that entity from the API and computes all its values again. It does not add the event to a stored total. So a late event or a repeated event writes the same values, and nothing changes. The automation keeps no state between runs.

## Configuration

The config is YAML. Mount it at `/etc/massdriver-automations/config.yaml`, or set `CONFIG_FILE`.

```yaml
interval: 1h

delivery:
  window: 30d

reliability:
  window: 30d

ownership:
  environment_action: environment:deploy
  project_action: project:update

parity:
  - environment: api-prod
    reference: api-staging

scorecards:
  - name: production-readiness
    match:
      md-environment: [prod, staging]
    checks:
      - id: no-drift
        stash: md/v1/drift
        pass: .status == "none"
        max_age: 2d
      - id: has-alarms
        stash: md/v1/reliability
        pass: .alarms > 0
      - id: tests-passed
        stash: {key: md/v1/tests, scope: deployment}
        pass: .failed == 0
      - id: owned
        stash: {key: md/v1/ownership, scope: environment}
        pass: (.groups | length) > 0
      - id: not-firing
        query: instance
        pass: .firingAlarmCount == 0
    levels:
      gold: 100
      silver: 80
      bronze: 50
```

| Setting | Default | Meaning |
|---|---|---|
| `interval` | `1h` | How often every scored instance is computed again. At least `1m`. |
| `delivery.window`, `reliability.window` | `30d` | The days that the counts cover. A whole number of days. |
| `ownership.environment_action` | `environment:deploy` | A group owns an environment when its policies allow this action there. |
| `ownership.project_action` | `project:update` | A group owns a project when its policies allow this action. |
| `parity` | none | Pairs of an environment and its reference environment. |
| `scorecards[].name` | required | The name in `md/v1/scorecard/<name>`: 1 to 63 lowercase letters, digits, `_`, and `-`. |
| `scorecards[].match` | none | Effective attributes that an instance must have to be scored. A list matches any of its values. With no `match`, every instance is scored. |
| `scorecards[].checks` | required | 1 to 50 checks. |
| `scorecards[].levels` | `gold: 100`, `silver: 80`, `bronze: 50` | Up to 9 level names, each with the score it needs, from 0 to 100. |

Durations are Go durations, such as `90m` or `1h`, or a number of days, such as `30d`.

### Checks

Each check reads one input and runs a jq expression on it. The check passes when the expression returns a value other than `false` or `null`.

| Field | Meaning |
|---|---|
| `id` | 1 to 64 characters. It shows in the check list. |
| `stash` | A key on the instance, such as `md/v1/drift`. Or `{key, scope}`, where `scope` is `instance`, `deployment` (the instance's latest provision), `environment`, or `project`. A JSON value is an object in jq. A TEXT value is a string. |
| `query: instance` | Reads the instance instead of a stash key: `id`, `status`, `deployedVersion`, `resolvedVersion`, `firingAlarmCount`, `effectiveAttributes`, `params`, `environment`, and `project`. |
| `pass` | The jq expression. |
| `max_age` | Optional. An input older than this is unknown. |

Set either `stash` or `query`, not both.

### Unknown is not failed

A check is **unknown**, not failed, when:

- Its stash key has no value, or the value expired.
- The value is older than `max_age`.
- A JSON value is not valid JSON.
- The jq expression fails or returns nothing.

An unknown check does not count against the score. Its message says why, such as `No value for md/v1/drift.`

## Score and level

- The **score** is `passed / (passed + failed) × 100`, rounded to two decimal places. Unknown checks are left out.
- The **level** is the highest level whose score the instance reaches. When the score reaches no level, the level is `none`.
- When every check is unknown, the score is `0` and the level is `none`.

## Rollups

For each scorecard, the automation also writes a rollup on each environment and each project that has scored instances:

- `instances`: the number of scored instances.
- `levels`: the number of instances at each level.
- `lowest_level`: the lowest level of any instance.
- `score`: the mean of the instance scores. `level` is the level of that mean.

## Permissions

The service account needs:

- `stash:write` on the scored instances, their environments, and their projects.
- `organization:manageGroups`, to read the group policies for `md/v1/ownership`.

The jq expressions run with no environment variables, so they cannot read the API key.

## Where the results show

See [Where scorecards show](/guides/stash/well-known-keys#where-scorecards-show). In short: a level pill on each instance node, a **Scorecards** card on the instance **Metadata** tab, rollups and parity in the canvas legend, and a **Scorecards** card with ownership on the project overview. All of them follow the **Widgets** button in the canvas toolbar.
