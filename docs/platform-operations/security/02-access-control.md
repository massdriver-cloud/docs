---
id: security-access-control
slug: /platform-operations/security/access-control
title: Access Control (ABAC)
sidebar_label: Access Control
image: /img/og/access-control.png
---

# Access Control

Massdriver uses attribute-based access control to manage permissions. Access is determined by attributes on resources, not by assigning users to specific resources. When a new project, environment, or instance is created with the right attributes, existing permissions apply automatically. No manual grants, no permission drift as your infrastructure scales.

## How It Works

Two primitives, cleanly separated:

- **Policies** are *consumer-side*: "members of this group can perform action `X` on entities whose attributes match `C`." Conditions match the **target** of the action.
- **Grants** are *publisher-side*: "this OCI repo / this resource is visible to recipient projects / environments whose attributes match `C`." Conditions match the **recipient**.

You declare **custom attributes** at the organization level to establish your attribute structure. Then you author group **policies** for everyday team RBAC, and **grants** to make a specific repo or resource visible to other projects / environments.

---

## Custom Attributes

Custom attributes define what structural attribute keys exist in your organization, where they are set, and what values are valid. Manage them on the [**Attributes**](https://app.massdriver.cloud/orgs?destination=/settings/attributes) tab in your org's settings.

### Fields

| Field | Description |
|---|---|
| key | The attribute name (e.g., `TEAM`, `TIER`, `DOMAIN`). Identifier-like — 1-64 chars, letters/digits/underscore, starting with a letter or underscore. Case-insensitive. |
| scope | The level where this attribute is set: `project`, `environment`, `component`, or `repo` |
| required | Whether the attribute must be provided when an entity is created at that scope. Later updates to that entity do not have to repeat it, and marking an attribute required does not backfill entities that already exist. |
| values | The closed set of valid values for this attribute. Required, non-empty, all unique. You can add a value at any time; removing one is refused while a policy or grant condition would be left matching no value. See [Changing Custom Attributes](/platform-operations/security/changing-custom-attributes). The literal `"*"` is reserved for a future "any value accepted" semantic and rejected today. |

### Scoping and Cascade

Each attribute key is assigned to exactly one level. If `TEAM` is scoped to `project`, only projects can set it. Environments, components, instances, deployments, and resources below that project inherit the value automatically. Lower levels cannot change or override it.

Resource types are OCI repos: they push `md-resource-type` (a system attribute) onto every resource produced from them, and, like any repo, can carry repo-scoped custom attributes.

Every structural attribute on any entity has a single, unambiguous origin. There is no merge logic and no precedence to debug.

### Allowed Values

The `values` field constrains what values are valid across the organization. The UI presents a closed dropdown of those values; any value outside the set is rejected at the API.

### Two-Layer Validation

Allowed values define what is valid for the entire organization. Policy conditions further narrow what a specific user can set.

1. **Custom attribute** — the org admin says "`DOMAIN` can be one of: payments, identity, platform, network"
2. **Policy condition** — a group policy says "members of this group can create projects where `DOMAIN` is payments"

The user sees the intersection. A payments engineer creating a project sees `DOMAIN` as a required dropdown with one option. An org admin sees all values and can enter new ones.

#### Example

```
Custom attribute:
  key: DOMAIN
  scope: project
  required: true
  values: [payments, identity, platform, network]
```

```
Group: payments-eng
  policy: project:create where DOMAIN: [payments]

Group: platform-eng
  policy: project:create where DOMAIN: [platform, network]
```

- A `payments-eng` member sees the DOMAIN dropdown with one option: `payments`
- A `platform-eng` member sees two options: `platform`, `network`
- An org admin sees all four and can type new values

### Only Declared Attributes Are Accepted

You can only set attributes that have a corresponding custom attribute declared for that scope. If you try to set an attribute key that has not been declared, it will be rejected.

### Reserved Prefix

Attribute keys starting with `md-` are reserved for system attributes. Users cannot create custom attributes or set attribute values with this prefix.

---

## System Attributes

Massdriver automatically injects system attributes on every entity. These use the reserved `md-` prefix, cascade through the resource hierarchy, and cannot be set or overridden by users.

### Resource Hierarchy

<AttributeCascade />

An instance is the intersection of an environment and a component. Deployments and resources carry the attributes of their instance with their own `md-id`. A resource also gets `md-resource-type` from its resource type, which contributes nothing else today. A resource at the bottom carries the attributes of every parent above its instance.

### Attribute Reference

| Attribute | Set at | Example | Cascades to |
|---|---|---|---|
| `md-id` | every entity | `api`, `api-prod`, `api-prod-database.primary` | nowhere — always the entity's own identity |
| `md-project` | project | `api` | environment, component, instance, deployment, resource |
| `md-environment` | environment | `prod` | instance, deployment, resource |
| `md-component` | component | `database` | instance, deployment, resource |
| `md-repo` | component | `aws-aurora` | instance, deployment, resource |
| `md-repo-artifact-type` | repo | `resource-type` | nowhere — repo only |
| `md-instance` | instance | `api-prod-database` | deployment, resource |
| `md-bundle` | instance | `aws-aurora@1.2.3` | deployment, resource |
| `md-resource-type` | resource type | `aws-iam-role@0.0.0` | resource (every resource produced from this type) |

`md-repo-artifact-type` is the repo's kind: `bundle` or `resource-type`. It lets a policy target one kind of repo — for example, `repo:view` where `md-repo-artifact-type: [resource-type]`. It is set on the repo and does not cascade.

`md-bundle` and `md-resource-type` are **version-qualified** (`name@version`): a condition value containing `@` pins exactly one version; a bare name matches every version of that name.

`md-id` is always the *entity's own* identifier, never inherited:

- Project, environment, component, instance: the dotted slug (`api`, `api-prod`, `api-prod-database`)
- Deployment: the deployment's UUID
- Provisioned resource: `{instance}.{field}` (e.g., `api-prod-database.primary`)
- Imported resource: the resource's UUID

Use `md-instance` to target everything produced by a specific instance — the instance itself, every deployment of it, and every resource it has produced.

### Resolution

Effective attributes resolve through the parent chain at evaluation time. Renaming a project, moving an instance between environments, or changing a custom attribute value propagates immediately to every deployment and resource downstream. Audit history of "what was true at deploy time" lives in audit logs.

Imported resources have no parent instance and live at the org level. They carry only `md-id` (their UUID), `md-resource-type` (from the resource type), and any user attributes set directly on the row. They do **not** inherit `md-project` / `md-environment` / `md-component` / `md-instance` — there's no parent chain.

System attributes combine with your custom attributes for fine-grained targeting. A provisioned resource at the bottom of the hierarchy carries attributes from every level above it.

### Example: Full Attribute Set on a Resource

For a resource produced by the `database` component in the `prod` environment of the `api` project, deployed using `aws-aurora@1.2.3`, with custom attribute `TEAM: payments`:

```
TEAM:             payments                   ← custom attribute, set on project, cascaded down
md-project:       api                        ← from project
md-environment:   prod                       ← from environment
md-component:     database                   ← from component
md-instance:      api-prod-database          ← from instance (cascades to deployments + resources)
md-repo:          aws-aurora                 ← from instance (repo name)
md-bundle:        aws-aurora@1.2.3           ← from instance (repo + version)
md-resource-type: aws-iam-role               ← from resource type
md-id:            api-prod-database.primary  ← this resource's identity
```

### Identifiers as Governance Levers

`md-project`, `md-environment`, and `md-component` carry the **local identifier** chosen at create time — the short name like `api`, `prod`, or `database`, not the full hierarchical form. Local identifiers are constrained to `[a-z0-9]{1,20}` and are immutable after creation.

Policy conditions on these attributes are evaluated at create time against the proposed entity, which turns naming conventions into enforceable contracts:

```yaml
group: app-eng
policies:
  - effect: allow
    action: environment:create
    conditions: { md-environment: [dev, staging, prod] }
```

A member of `app-eng` cannot create an environment named `stage`, `qa`, or anything outside the allowed set — the mutation returns `forbidden` before the row is written. The same lever applies to projects and components via `md-project` and `md-component`.

This means you can extend the platform with governed namespaces just by declaring policy. No schema changes, no new entity types — your conventions become the contract, and every existing policy mechanism (creation gating, list filtering, deny rules, UI dropdowns) applies to them automatically.

---

## Policies

A policy grants or denies a principal the ability to perform an action on entities matching attribute conditions.

### Structure

| Field | Description |
|---|---|
| effect | `allow` or `deny` |
| action | The operation being granted or denied (e.g., `instance:deploy`) |
| conditions | Attribute key/value pairs the entity must match, or `*` for any entity of that type |

The action determines what kind of entity the policy applies to — `project:view` applies to projects, `instance:deploy` applies to instances.

### Principals

Policies are attached to **groups**. Group membership determines who the policy applies to; the policy's `action` and `conditions` determine what they can do and against which entities. Manage groups, policies, and members on the [**Groups**](https://app.massdriver.cloud/orgs?destination=/settings/groups) tab in your org's settings.

New organizations start with these custom groups. They have no members. You can rename them, delete them, or change their policies.

| Group | Policies |
|---|---|
| Organization Viewers | Allow `project:view`, `stash:view`, `repo:view`, `resource:view` |
| Developers | Allow `project:view`, `project:design`, `environment:create`, `environment:update`, `environment:configure`, `instance:configure`, `instance:plan`, `instance:propose`, `repo:view`, `repo:pull`, `resource:view`, `stash:view`, `stash:write`, `stash:export` |
| Production Deployers | Allow `project:view`, `stash:view`, `resource:view`. Allow `instance:plan`, `instance:deploy`, `environment:deploy` where `md-environment` is `prod` or `production` |
| Platform Engineers | Allow `repo:view`, `repo:pull`, `repo:push`, `repo:create`, `repo:update`, `repo:grant`, `repo:delete`, `organization:manageResourceTypes`, `organization:manageCustomAttributes`, `project:view`, `resource:view`, `resource:import`, `resource:update`, `resource:grant`, `stash:view` |
| CI / Automation | Allow `project:view`, `repo:view`, `repo:pull`, `repo:push`, `instance:configure`, `instance:plan`, `instance:deploy`, `stash:view`, `stash:write`, `stash:export` |
| Billing | Allow `organization:manageBilling` |

Developers propose deployments, and Production Deployers approve them in production. To let Developers deploy to other environments, add an allow policy for `instance:deploy` with an `md-environment` condition, for example `["dev", "staging"]`.

For per-repo or per-resource sharing — making a specific OCI repo or resource visible to other projects / environments — see [Grants](#grants) below.

### Evaluation Rules

- **Within a single policy**, every reachable attribute condition is AND — every condition whose attribute scope can plausibly appear on the action's entity must match. See [Conditions and Action Reach](#conditions-and-action-reach) for what "reachable" means for each action.
- **Across policies**, evaluation is OR — any single fully-matching policy is sufficient
- **Partial matches never accumulate** — you cannot combine conditions from different policies
- **Deny wins** — if any deny policy matches, access is denied regardless of allow policies
- **Implicit deny** — if no policy matches, access is denied
- **Built-in admin group has full access** — the built-in `organization.admin` group grants its members access to every action in the org. The built-in admin group is fixed — you can't author policies on it, rename it, or delete it. Use a custom group for everything else.
- **`organization:manage` is a one-level umbrella** — a policy whose `actions` includes `organization:manage` satisfies any `organization:manage*` sub-action query. Author it once on a custom group to grant full org-level administrative access without putting people in the built-in admin group. The umbrella does not widen any other namespace, and holding a single sub-action does **not** imply the umbrella.
- **Empty conditions are invalid** — use `*` for wildcard

### Multi-Action Policies and Scope Filtering

A single policy can list actions across different entities:

```yaml
- effect: allow
  action: [project:create, instance:configure]
  conditions:
    team: [eng]       # registered scope: project
    soc2: ["true"]    # registered scope: component
```

The same `conditions` map applies to every listed action, but each condition is evaluated only on the actions whose entity can carry the attribute via the cascade tree:

- `project:create` evaluates with `{team: [eng]}` (soc2 is component-scoped — projects sit above components in the tree and don't inherit from them — it's dropped).
- `instance:configure` evaluates with `{team: [eng], soc2: ["true"]}` (instances inherit `team` from the project cascade and `soc2` from their component).

When a policy's conditions filter to empty for a given action, the policy is a **wildcard match** for that action only. Authoring tip: if you want different gating per action, write multiple policies — every condition you list intends to gate every action it's reachable for.

### Condition Matching

Each condition value is either `"*"` (per-key wildcard — match any value for
that key) or a non-empty list of strings (closed set):

- `TEAM: ["payments"]` — the entity's `TEAM` attribute must be `payments`
- `md-environment: [dev, staging]` — the entity's `md-environment` must be `dev` or `staging`
- `md-project: "*"` — match any value for `md-project` (per-key wildcard)
- `*` (whole-field) — match any entity of that type, regardless of attributes

### What You Can Target

Using system attributes and custom attributes together:

- All resources in a project: `md-project: [api]`
- All production resources: `md-environment: [prod]`
- All database components: `md-component: [database]`
- Everything produced by a specific instance: `md-instance: [api-prod-database]`
- Any version of a bundle: `md-repo: [aws-aurora]`
- A specific bundle release: `md-bundle: [aws-aurora@1.2.3]`
- A specific entity: `md-id: [api-prod-database.primary]`
- Resources by type: `md-resource-type: [aws-iam-role]`
- Your team's non-prod instances: `TEAM: [payments], md-environment: [dev, staging]`
- Any project's prod environment: `md-project: "*", md-environment: [prod]`

### Conditions and Action Reach

This is the table of which attributes are reachable for each action's entity. A condition referencing an attribute that **isn't** in the action's row is dropped from the policy when that action is evaluated; if all conditions drop, the policy is a wildcard for that action.

Use this table to avoid relying on `md-id` wildcards (`md-id: [api-prod-*]`). System attributes like `md-environment: [prod]` already carry the meaning — you don't need to encode it into a wildcarded id pattern.

| Action's entity | Reachable system attributes                                      | Reachable custom attribute scopes              |
|-----------------|------------------------------------------------------------------|------------------------------------------------|
| project         | `md-id`, `md-project`                                            | `:project`                                     |
| environment     | `md-id`, `md-project`, `md-environment`                          | `:project`, `:environment`                     |
| component       | `md-id`, `md-project`, `md-component`, `md-repo`                 | `:project`, `:component`                       |
| instance        | `md-id`, `md-project`, `md-environment`, `md-component`, `md-repo`, `md-instance`, `md-bundle` | `:project`, `:environment`, `:component` |
| resource        | `md-id`, `md-project`, `md-environment`, `md-component`, `md-repo`, `md-instance`, `md-bundle`, `md-resource-type` | `:project`, `:environment`, `:component` |
| group           | `md-id`                                                          | (none — groups are principals, not scoped entities) |
| repo            | `md-id`, `md-repo`                                               | `:repo`                                        |
| resource_type   | `md-id`                                                          | (none today)                                   |
| stash           | The row of the entity that holds the entries: project, environment, component, or instance | The row of that entity |

**Cascade**: a custom attribute registered at scope `:project` is reachable on every descendant — environment, component, instance, resource — because the project's value flows down. Setting `team: payments` at the project level means every instance in that project carries `team=payments` for policy matching, even though the value isn't physically stored on each instance row.

**Examples**:

- `[project:create]` with `conditions: {md-environment: [prod]}` — `md-environment` isn't reachable for `:project`, drops, policy is a wildcard. The `md-environment` filter is meaningless here; rewrite the policy.
- `[instance:deploy]` with `conditions: {team: [eng]}` — `team` (at project scope) cascades to instances. The instance's effective `team` (inherited from its project) must equal `eng`.
- `[project:view, instance:deploy]` with `conditions: {soc2: ["true"]}` (component scope) — `project:view` becomes a wildcard (`soc2` drops); `instance:deploy` requires the instance's component to be tagged `soc2=true`.

---

## Permissions

Massdriver defines 46 permissions using an `entity:verb` format.

### Project

`project:view` is the read gate for all infrastructure. If you can view a project, you can see its environments, instances, and deployments.

| Permission | Description |
|---|---|
| `project:view` | View a project and all its children |
| `project:create` | Create a project |
| `project:update` | Update project name, description, and attributes |
| `project:delete` | Delete a project |
| `project:design` | Modify the project blueprint — add/remove components, create/delete links |

### Environment

| Permission | Description |
|---|---|
| `environment:create` | Create an environment in a project |
| `environment:update` | Update environment name, description, and attributes |
| `environment:delete` | Delete an empty environment — instances must be decommissioned first |
| `environment:configure` | Set or remove environment-level resource defaults |
| `environment:deploy` | Deploy every instance in an environment, in dependency order. Re-triggering an in-flight environment deployment cancels and replaces the prior run. |
| `environment:decommission` | Decommission every instance in an environment, in reverse dependency order. The environment shell is kept so it can be redeployed. |

### Instance

| Permission | Description |
|---|---|
| `instance:configure` | Set parameters, secrets, version, and remote references |
| `instance:deploy` | Deploy infrastructure. Also approves or rejects proposed deployments — anyone who can deploy an instance can decide a proposal for it. |
| `instance:plan` | Run an infrastructure plan without deploying |
| `instance:decommission` | Tear down infrastructure |
| `instance:propose` | Submit a deployment for approval, including a rollback proposal that returns the instance to a past deployment's exact state. Approving or rejecting the proposal is gated by `instance:deploy` — anyone who can deploy can also decide a proposal. |
| `instance:move` | Move an instance, with its configuration, state, and deployment history, to an environment in another project. Checked on the instance before and after the move. The move also needs every permission for what it creates: `project:design` to add the component, `instance:configure` and `resource:view` for each remote reference, and `resource:grant` for each grant. |

### Group

| Permission | Description |
|---|---|
| `group:view` | View group details and membership |
| `group:manage` | Create, update, and delete groups. Manage members and invitations. |

### Repo

| Permission | Description |
|---|---|
| `repo:view` | View a repository in the catalog and UI — bundle repos and resource-type repos alike |
| `repo:pull` | Download a repo's contents — a bundle's files, or a resource type a bundle references |
| `repo:push` | Publish a new version — bundle or resource type |
| `repo:create` | Create a new (empty) OCI repository |
| `repo:update` | Modify a repository's user-settable metadata (e.g. attributes) |
| `repo:grant` | Author or revoke grants sharing this repo with recipient projects. Distinct from `repo:update` (metadata) and `repo:pull` (downloading bundle contents). |
| `repo:delete` | Remove an OCI repository (only when no versions are published) |

### Resource

| Permission | Description |
|---|---|
| `resource:view` | View resource metadata and listings |
| `resource:export` | Download credential payloads — IAM roles, connection strings, certificates |
| `resource:import` | Import external cloud resources into Massdriver |
| `resource:update` | Update an imported resource |
| `resource:grant` | Author or revoke grants sharing this resource with recipient environments. Distinct from `resource:update` (metadata) and `resource:export` (downloading the unmasked payload). |
| `resource:delete` | Delete a resource |

### Resource Type

A resource type is an OCI repo, governed by the same `repo:*` permissions as a bundle repo. There is no separate `resource_type:*` action set — the repo permissions cover it, and the version rides in the type's identity, so there is no per-version permission.

**Seeing a type — `repo:view`.** `repo:view` on the type's repo controls whether you see the type in the catalog and UI. The default is admin-only: org owners and admins see every type, and other members opt in with a `repo:view` policy — for example, `repo:view` where `md-repo-artifact-type: [resource-type]` grants view of resource-type repos. This governs the type only; seeing a *resource* of that type still needs a resource permission (`resource:view`, the project cascade, or a grant).

**Referencing a type from a bundle — vetted at publish, inherited by consumers.** When a bundle declares a dependency or resource of a given type, the access check is on the bundle's **publisher**, not its consumers. Publishing a bundle verifies the publisher holds `repo:pull` on every resource type the bundle references; a publish that references a type the publisher cannot pull is rejected and names it (for example, `no access to postgres-connection@1.2.3`). The check runs once, at publish. After the bundle is published, the referenced types travel with it: anyone who can use the bundle can use those types, with no `repo:view` or `repo:pull` of their own. The canvas, links, and deployments resolve each type through the reference stored in the bundle; a consumer is never checked against a resource type directly.

**Publishing a type — `repo:push`.** Publishing a version of a type is `repo:push` on its repo (the OCI publish path); `repo:create` makes the repo the first time. The transitional GraphQL `publishResourceType` / `deleteResourceType` mutations are gated by `organization:manageResourceTypes` and retire with the v1 CLI.

**Targeting resources by type — `md-resource-type`.** Resource types push `md-resource-type` onto every resource produced from them, as `name@version` (e.g. `aws-iam-role@0.0.0`). Policies target by type with a bare name — `md-resource-type: [aws-iam-role]` matches every version — or pin a version with `md-resource-type: [aws-iam-role@0.0.0]`.

Resource-type repos are not shared through grants — grants are a bundle→project mechanism. A resource type's reach is `repo:view` (who sees it) and `repo:pull` (who can reference it from a bundle).

Resource types push `md-resource-type` onto every resource produced from them, so policies can target by type (`md-resource-type: [aws-iam-role]`).

### Stash

A [stash](/guides/stash) holds key and value entries on a project, environment, component, or instance. The entries of a deployment belong to its instance. Massdriver checks each stash action against the entity that holds the entries. So a condition such as `md-environment: [prod]`, or a custom attribute, applies to the stashes of the entities that match.

`project:view` does not include `stash:view`. Grant it on its own.

| Permission | Description |
|---|---|
| `stash:view` | Read stash entries, without sensitive values, and subscribe to their changes. Notes and widgets need it to show stash values. |
| `stash:write` | Set and delete stash entries |
| `stash:export` | Read sensitive stash values |

A deployment's own credentials do not use these permissions. A deployment can read and write the stashes of its deployment, instance, environment, component, and project. It can also read, but not change, the stash of each instance whose resources its instance uses as dependencies.

### Organization

Organization-level capabilities are split into one umbrella action and nine sub-actions. Authoring a single policy with `organization:manage` covers every sub-action via the engine's umbrella rule; authoring an individual sub-action grants only that capability.

| Permission | Description |
|---|---|
| `organization:manage` | Umbrella. A policy granting `organization:manage` satisfies any of the ten `organization:manage*` sub-actions below. |
| `organization:manageServiceAccounts` | Create, update, delete, list, and inspect service accounts. |
| `organization:manageGroups` | Create new groups. Editing an existing group's membership or policies is gated separately by `group:manage` on that group. |
| `organization:manageBilling` | View and change subscription, payment, seats, and Stripe customer portal. |
| `organization:manageIntegrations` | Configure, enable, disable, and delete third-party integrations (cost reports, metrics, etc.). |
| `organization:manageCustomAttributes` | Declare, update, and delete custom attributes — the org-wide schema that governs user-defined attributes on projects, environments, components, and resources. |
| `organization:manageResourceTypes` | Publish and delete resource types — the org-level catalog of schemas describing each kind of infrastructure output. |
| `organization:manageSettings` | View and change organization-wide behavior settings, such as the default access granted to new bundle repositories. |
| `organization:manageProfile` | Update display name and logo. |
| `organization:manageMembers` | Remove members from the organization, which also revokes their group memberships, invitations, and access tokens. |
| `organization:manageEventDestinations` | Add, change, pause, resume, and delete the destinations that receive the organization's events, see what each destination was sent, and send failed events again. |

Reading the organization's public profile (name, logo, identifier) is open to every org member — no policy required.

---

## Common Patterns

### Product Team with Non-Prod Access

The team can view their projects, design architecture, configure and deploy to dev and staging, and propose production deployments — but cannot approve them.

```yaml
group: payments-eng
policies:
  - effect: allow
    action: [project:view, project:update, project:design]
    conditions: { TEAM: [payments] }

  - effect: allow
    action: [environment:create, environment:update, environment:configure]
    conditions: { TEAM: [payments], md-environment: [dev, staging] }

  - effect: allow
    action: [instance:configure, instance:deploy, instance:plan]
    conditions: { TEAM: [payments], md-environment: [dev, staging] }

  - effect: allow
    action: instance:propose
    conditions: { TEAM: [payments], md-environment: [production] }
```

### SRE with Cross-Cutting Production Access

SRE can see all projects and deploy, decommission, propose rollbacks, or approve proposed deployments anywhere in production. `instance:deploy` covers both running a deployment and deciding a proposal — including rollback proposals — submitted by another team. `instance:propose` lets SRE author rollback proposals themselves when paging through an incident.

```yaml
group: sre
policies:
  - effect: allow
    action: project:view
    conditions: "*"

  - effect: allow
    action: [instance:deploy, instance:decommission, instance:propose]
    conditions: { md-environment: [production] }

  - effect: allow
    action: [environment:deploy, environment:decommission]
    conditions: { md-environment: [production] }
```

### Read-Only Auditor

Full visibility, no write access.

```yaml
group: auditors
policies:
  - effect: allow
    action: [project:view, group:view, repo:view, resource:view]
    conditions: "*"
```

### Compliance Auditor on PCI Projects

Auditors can view and design any project flagged `pci: true`, and the
`audit-tooling` bundle is the only one visible to them on those projects.

```yaml
custom_attribute:
  key: pci
  scope: project
  required: false
  values: ["true", "false"]

group: compliance-auditors
policies:
  - effect: allow
    action: [project:view, project:design]
    conditions: { pci: ["true"] }
```

Bundle visibility is gated on the publisher side. A grant on the
`audit-tooling` repo makes it pullable by recipients whose project
matches `pci: true`:

```yaml
# On the audit-tooling repo
grant:
  source: { repo: audit-tooling }
  action: repo:pull
  recipient_conditions: { pci: ["true"] }
```

The two layers compose: `project:design` lets the auditor touch the
canvas of any PCI project, and `repo:pull` controls which bundles
they can see and attach. To restrict them to only the audit bundle,
don't grant any other `repo:view`/`repo:pull` policies — the bundle
picker will only show what they have access to.

---

## Grants

Grants are how a publisher (the team that owns an OCI repo or a resource) makes
their thing visible to other projects or environments. Policies say "members of
my group can pull repos that match these attributes." Grants say "this specific
repo of mine is visible to projects that match these attributes."

A grant is the inverse direction of a policy: the conditions match the
**recipient** project / environment, not the entity being acted on.

For step-by-step instructions, see [Share Bundles with Projects](/guides/share-bundles) and [Share Resources with Environments](/guides/share-resources).

### Structure

| Field | Description |
|---|---|
| source | Exactly one of `source_repo_id` (an OCI repo) or `source_resource_id` (a resource). The thing being shared. Repo grants share bundle repos; resource-type repos are governed by `repo:view`/`repo:pull`, not grants. |
| action | The action being granted on the source — e.g., `repo:pull`, `resource:export`. The action's entity must match the source kind. |
| recipient_conditions | Either the explicit wildcard `"*"` (every recipient in the org) or attribute conditions the recipient project / environment must satisfy. Same shape as policy `conditions`; required on create. |

A single grant fans out to every project or environment that satisfies its
recipient conditions. There is no recipient FK — recipients are matched at
access-evaluation time. When a new project is created with attributes matching
an existing grant, it picks up that visibility automatically.

### How visibility composes

Group `repo:view` and `resource:view` policies decide what shows up in lists
and metadata reads — "this group can see bundles / resources whose attributes
match." Grants decide what a project or environment can actually *use* —
"this specific bundle is usable by projects that match these attributes;
this specific resource is usable by environments that match these
attributes."

A caller's visible bundles is the union of:

- bundles their groups have a `repo:view` (or higher) policy on, **plus**
- bundles with a grant whose `recipient_conditions` match a project the
  caller has `project:view` on.

A grant adds to what a caller sees beyond their own policies. If a bundle is
granted to any project the caller can view, the caller sees the bundle in the
catalog, even when no `repo:view` policy matches it. A deny `repo:view` policy
removes bundles from the policy side only, so it does not hide a granted
bundle. To keep a bundle out of a group's view, narrow the grant's
`recipient_conditions`, or delete the grant.

Users of a bundle need its repo page to read the changelog and to see the
instances and deployments that use the bundle. The repo page is how a user
tracks a bundle across their projects.

Inside a project, the canvas lists only the bundles granted to that project.
These are the bundles that can be added to it. The **My bundles** list shows
the bundles your own `repo:view` policies match. You cannot add them from
there. Grant a bundle to the project from its Permissions page first.

The `ociRepos` query has two filters that split the list:

- `filter.projectId` returns only the bundles granted to that project. You
  must have `project:view` on the project, or the query returns `NOT_FOUND`.
- `filter.viewer: true` returns only the repos your own `repo:view` policies
  match. `false` returns only the repos you see through a grant. When omitted,
  both are returned.

When both filters are set, a repo must match both. To list a project's bundles
and your own bundles together, make two queries.

Example: you can view projects `checkout` and `billing`, and your group policy
allows `repo:view` on repos with `TEAM=payments`.

| Repo | `TEAM` | Granted to |
|---|---|---|
| `aws-aurora` | `payments` | none |
| `aws-s3` | `payments` | `checkout` |
| `aws-iam-role` | none | `checkout` |
| `aws-vpc` | none | `billing` |

| `filter` | Result |
|---|---|
| none | `aws-aurora`, `aws-iam-role`, `aws-s3`, `aws-vpc` |
| `{ projectId: "checkout" }` | `aws-iam-role`, `aws-s3` |
| `{ projectId: "billing" }` | `aws-vpc` |
| `{ viewer: true }` | `aws-aurora`, `aws-s3` |
| `{ viewer: false }` | `aws-iam-role`, `aws-vpc` |
| `{ projectId: "checkout", viewer: true }` | `aws-s3` |
| `{ projectId: "checkout", viewer: false }` | `aws-iam-role` |
| `{ projectId: "billing", viewer: true }` | empty list |
| `{ projectId: "x" }`, no `project:view` on `x` | `NOT_FOUND` error |

```graphql
query {
  ociRepos(organizationId: "acme", filter: { projectId: "checkout" }) {
    items {
      name
    }
  }
}
```

A caller's visible resources is the union of:

- the project cascade — provisioned resources whose parent project the
  caller has `project:view` on, **plus**
- resources their groups have a `resource:view` policy on, **plus**
- resources with a grant whose `recipient_conditions` match an environment
  the caller can see (envs are visible via their parent project's
  `project:view`).

Org admins bypass.

### Recipient matching

Grants target different recipient kinds depending on the source:

| Source kind | Recipient kind | Match against |
|---|---|---|
| Repo | Project | the recipient project's effective attributes (user attrs + `md-project` + `md-id`) |
| Resource | Environment | the recipient env's effective attributes (env user attrs + project cascade + `md-environment` + `md-project` + `md-id`) |

Matching uses the same condition semantics as group policies:
AND-within-conditions, per-key `"*"` requires the attribute to be present,
list values are any-of. A grant with `recipient_conditions = nil` is the
org-wide wildcard.

Because env effective attributes inherit cascaded project attributes, you
can write a resource grant against a project-scoped attribute like
`md-project`, `TEAM`, or `pci` and it will match envs in projects that
satisfy the condition.

### Use vs. view

- **View** is gated by group `repo:view` / `resource:view` policies.
- **Use** is gated by a grant covering the destination project or
  environment, in addition to the caller's view permission:

| Action | View check | Grant check |
|---|---|---|
| `addComponent` (project blueprint) | `repo:view` on the bundle | a repo grant covering the destination project |
| `setRemoteReference` (instance) | `resource:view` on the resource | a resource grant covering the instance's environment |
| `setEnvironmentDefault` | `resource:view` on the resource | a resource grant covering the destination environment |

Seeing a bundle in the catalog or a resource in the resources list is not
the same as the destination being permitted to consume it. Both gates apply
at the consumption mutation; org admins bypass both.

### Examples

Share the `aws-aurora-postgres` repo with any project tagged `TEAM=payments`:

```yaml
source: { repo: aws-aurora-postgres }
action: repo:pull
recipient_conditions: { TEAM: [payments] }
```

Share a managed-database resource with prod and staging environments:

```yaml
source: { resource: payments-prod-postgres-primary }
action: resource:export
recipient_conditions: { md-environment: [prod, staging] }
```

Share a managed-database resource with every environment in PCI projects:

```yaml
source: { resource: payments-prod-postgres-primary }
action: resource:export
recipient_conditions: { pci: ["true"] }
```

Open a repo to the entire org (wildcard) — every project sees it:

```yaml
source: { repo: shared-vpc-template }
action: repo:pull
recipient_conditions: "*"
```

### Authoring grants

Grant mutations are gated by edit access on the source:

| Mutation | Authorization |
|---|---|
| `createRepoGrant` | `repo:grant` on the source repo |
| `createResourceGrant` | `resource:grant` on the source resource |
| `deleteGrant` | `repo:grant` (repo-source grant) or `resource:grant` (resource-source grant) |

Grants are immutable: to change `recipient_conditions` or `action`, delete and
re-create. There is no `updateGrant`.

---

## Policy Patterns

The patterns above are the basic shape of group RBAC and cross-team grants. The same primitives — custom attributes, group policies, conditions — also compose into higher-order patterns that shape how the platform behaves, not just who can do what.

ABAC isn't only an access mechanism. Once you start treating attributes as a vocabulary for describing your infrastructure, group policies become a way to encode platform conventions — naming, ownership, lifecycle, capability gating, specialist authority — directly into the system that authorizes every action.

### Enforcing Naming Conventions

**Use case:** developers should only ever create environments named `dev`, `staging`, or `prod`. No `bobs-test`, no `temp-2`, no surprises.

Because `md-environment` *is* the slug of the environment, constraining it on `environment:create` constrains what slugs are creatable.

```yaml
group: developers
policies:
  - effect: allow
    action: environment:create
    conditions: { md-environment: [dev, staging, prod] }
```

A user in this group sees the closed set in the UI and gets a rejection at the API for anything else.

The same pattern applies to any system attribute that doubles as an identifier: `md-project` to constrain project naming, `md-component` to constrain what components are creatable in a project, `md-repo` for OCI repo names. The permission system becomes the place where naming conventions live, instead of a wiki page nobody reads.

### Stacking Group Permissions for Specialized Teams

**Use case:** the base `developers` group can create `dev / staging / prod`. The AI team needs an extra `model-build` environment — but only on projects their team owns.

Two pieces compose this. First, declare a project-scope attribute for architectural ownership:

```yaml
Custom attribute:
  key: ARCHITECTURE_TEAM
  scope: project
  required: true
  values: [payments, checkout, ai, platform]
```

Then two groups, each contributing its own slice:

```yaml
group: developers
policies:
  - effect: allow
    action: environment:create
    conditions: { md-environment: [dev, staging, prod] }

group: ai-team
policies:
  - effect: allow
    action: environment:create
    conditions:
      md-environment: [model-build]
      ARCHITECTURE_TEAM: ai
```

A user in both groups gets the union of their slices: `dev / staging / prod` on any project, *and* `model-build` only on AI-owned projects. AND-within-policy, OR-across-policies does the work — the `model-build` allow doesn't bleed onto a payments project because the `ARCHITECTURE_TEAM: ai` condition won't match there.

This is the general shape of *capability extension*: a base group establishes the default surface area, and specialty groups add narrow, attribute-conditioned extensions on top.

### Template Projects

**Use case:** some projects are templates — reference architectures meant to be cloned, not deployed. They should have a single environment named `template` and no real lifecycles.

The decision of "is this a template?" is a project-shape decision, not an access decision. But because policy conditions can read attributes, you can express it through the permission system anyway.

Declare a project-scope attribute distinguishing real projects from templates:

```yaml
Custom attribute:
  key: PROJECT_KIND
  scope: project
  required: true
  values: [standard, template]
```

Split `environment:create` by project kind:

```yaml
group: developers
policies:
  # Standard projects get the normal lifecycle
  - effect: allow
    action: environment:create
    conditions:
      PROJECT_KIND: standard
      md-environment: [dev, staging, prod]

  # Template projects get exactly one environment, named "template"
  - effect: allow
    action: environment:create
    conditions:
      PROJECT_KIND: template
      md-environment: [template]
```

Marking a project as a template at create-time changes what environments are creatable on it. There's no separate template mode in the UI, no code branch — the policy engine *is* the mode switch. The same idea generalizes: any project-shape decision (sandbox vs. production, internal vs. customer-facing, regulated vs. unregulated) can be expressed as a project-scope attribute that conditions downstream actions.

### Naming Ownership by Role

**Use case:** a project isn't owned by just one "team." It has an architecture team that designed it and a development team that builds against it. An environment has an SRE team that operates it and a security team that audits it. A component has a maintenance team responsible for keeping it healthy. Each role needs different access, and a generic `TEAM` attribute flattens distinctions that matter.

Naming each ownership axis by **role** keeps them addressable independently. Roles attach at the scope where the responsibility actually lives:

```yaml
Custom attribute:
  key: ARCHITECTURE_TEAM      # who designed and architecturally owns the project
  scope: project
  required: true
  values: [payments, checkout, ai, platform]

Custom attribute:
  key: DEVELOPMENT_TEAM       # who writes code against this project
  scope: project
  required: true
  values: [payments, checkout, ai, platform, mobile]

Custom attribute:
  key: SRE_TEAM               # who operates this environment
  scope: environment
  required: false
  values: [koalas, otters, pandas]

Custom attribute:
  key: SECURITY_TEAM          # who audits this environment
  scope: environment
  required: false
  values: [appsec, infrasec, compliance]

Custom attribute:
  key: MAINTENANCE_TEAM       # who keeps this component healthy
  scope: component
  required: false
  values: [koalas, otters, pandas, dba, netops]
```

Project-scope attributes cascade down to environments, instances, and resources. Environment-scope attributes cascade to instances, deployments, and resources beneath them. Component-scope attributes cascade to instances and downward. Resource-type-scoped attributes apply to every resource of that type from any project. A single resource at the bottom of the hierarchy can carry every role attribute set above it — and policies can match on any combination.

Each group keys off the role that matches its responsibility:

```yaml
group: koalas-sre
policies:
  - effect: allow
    action: project:view
    conditions: "*"

  - effect: allow
    action: [instance:deploy, instance:decommission]
    conditions: { SRE_TEAM: koalas }

group: appsec
policies:
  - effect: allow
    action: project:view
    conditions: "*"

  - effect: allow
    action: [resource:view, resource:export]
    conditions: { SECURITY_TEAM: appsec }
```

Multiple role attributes coexist on the same entity without conflict. The koalas SRE policy and the appsec security policy describe different actions over different conditions — they never need to know about each other.

Hand-off between teams is a single attribute change. Reassigning operational ownership of `prod` from koalas to otters means setting `SRE_TEAM: otters` on that environment; nothing else moves. No policy rewrite, no group-membership churn, no resource re-tagging.

### Cross-Cutting Specialist Teams

**Use case:** a DBA team needs to manage every database and storage component across the org — regardless of which project or environment it sits in. They don't own any single project or environment; their authority is over a *kind of thing*.

Components can carry a `PURPOSE` attribute classifying what they do:

```yaml
Custom attribute:
  key: PURPOSE
  scope: component
  required: true
  values: [api, web, worker, database, storage, network, cache, queue]
```

A specialist group then keys off purpose rather than ownership:

```yaml
group: dba
policies:
  - effect: allow
    action: project:view
    conditions: "*"

  - effect: allow
    action: [instance:configure, instance:deploy, instance:plan, resource:update]
    conditions: { PURPOSE: [database, storage] }
```

The DBA team can configure, deploy, and decide proposed deployments for any database or storage component across every project and environment. `instance:deploy` covers both running a deployment and approving or rejecting one a product team has proposed. A newly created project doesn't need to grant DBA access — as long as its database components are tagged `PURPOSE: database`, the existing policy applies automatically.

The same shape extends to other specialist functions:

- A **network team** keying off `PURPOSE: [network, cache]`
- A **platform security** group keying off `md-resource-type: aws-iam-role` for blast-radius review
- A **cost engineering** team keying off `PURPOSE: [database, storage, queue]` for high-spend capacity tuning
- An **ML platform** team keying off `PURPOSE: [model-serving, training]`

Specialist authority is defined by the kind of resource the team is responsible for, not by individual project assignment. New infrastructure tagged with the relevant attributes inherits the right operators automatically.

### Capability Gating by Tier

**Use case:** only projects with a high SLA commitment should be allowed to spin up a `load-test` environment. Lower-tier projects shouldn't be able to consume that capacity.

ABAC does exact match, not numeric comparison, so "above 99.9%" has to be expressed as a set of qualifying values or a derived flag. Two ways to do this, depending on how the surrounding policy logic is shaped.

#### Option A — Enum the SLA tier directly

```yaml
Custom attribute:
  key: SLA_TIER
  scope: project
  required: true
  values: ["99", "99.9", "99.95", "99.99"]

group: developers
policies:
  - effect: allow
    action: environment:create
    conditions: { md-environment: [dev, staging, prod] }

  - effect: allow
    action: environment:create
    conditions:
      SLA_TIER: ["99.95", "99.99"]
      md-environment: [load-test]
```

Best when the SLA tier itself is the relevant attribute elsewhere — for reporting, for choosing alerting thresholds, for cost allocation.

#### Option B — Derive a `HIGH_SLA` flag

```yaml
Custom attribute:
  key: SLA
  scope: project
  required: true
  values: ["95", "99", "99.9", "99.99"]

group: developers
policies:
  - effect: allow
    action: environment:create
    conditions:
      SLA: ["99.9", "99.99"]
      md-environment: [load, standby, chaos]
```

High-SLA projects unlock additional `load`, `standby`, and `chaos` environments.

The capability-gating pattern shows up beyond SLA: regulated workloads getting access to a compliance scanner, paid-tier customers getting a higher resource ceiling, projects in a specific region getting a region-bound feature. In each case, attributes describe the project's qualifying status, and policy conditions decide what that status unlocks.

### The Pattern Underneath

Each of these examples does the same thing in a different domain: it uses attributes to express a *structural* fact about a project, environment, or component, and then lets the permission system carry that fact through every action that touches the entity.

A few things follow:

- **Conventions become enforceable.** A naming rule, an ownership scheme, a lifecycle distinction — once it's an attribute condition on a policy, it's no longer aspirational.
- **Group membership composes cleanly.** Specialty groups add slices on top of base groups; conditions narrow within each policy and union across policies. There's no "effective permissions" debugging because there's no implicit precedence.
- **Project-shape decisions become inputs to the policy engine.** The same action behaves differently depending on what attributes the target carries — and changing the target's attributes changes the behavior, without touching policy.
- **Roles can be named, and multiple roles per scope coexist.** Architecture, development, SRE, security, maintenance, purpose — each is its own attribute, each addressable independently. Specialist teams can own a *kind* of thing across the entire org without ever being assigned to a specific project.

The platform isn't customized through configuration toggles or feature flags. It's customized through the attributes you declare and the policies that match them. Adding a new capability, a new tier, a new specialist function doesn't mean writing new code — it means extending the vocabulary and the rules that read it.

---

## Day-2 Operations

Because permissions are attribute-based rather than ID-based, authorization survives the full lifecycle of your infrastructure.

- Deleting and recreating a database does not revoke the ability to manage it — the permission is tied to the attributes, not the specific instance.
- Online migrations where old and new resources coexist are handled naturally — both carry the same attributes.
- A team's access follows the intent encoded in attributes, not a list of identifiers that goes stale.

## Built-in Administration

The organization owner account always bypasses access control checks. The built-in `organization.admin` group has full access to everything in the org. The built-in admin group is fixed — you can't author policies on it, rename it, or delete it. Use a custom group for everything else, and limit admin membership to the small number of people who own the account itself.

## Related

- [ABAC by Example](/platform-operations/security/abac-by-example) — three organizations modeled end to end, with policies, grants, and traced access decisions
- [GraphQL permissions reference](/platform-operations/security/graphql-permissions) — the permission required by every GraphQL operation
- [Service Accounts](/platform-operations/security/service-accounts) — non-human principals that authenticate to the API
- [Share Bundles with Projects](/guides/share-bundles) and [Share Resources with Environments](/guides/share-resources) — step-by-step grant guides
