---
id: guides-share-bundles
slug: /guides/share-bundles
title: Share Bundles with Projects
sidebar_label: Share Bundles
---

A **repo grant** gives projects `repo:pull` on a repository, which lets them add components from its bundles. Without a grant, a project cannot add a component from the bundle, even if its members can see the bundle in the catalog.

Grants match **recipient projects by attribute**. Every current and future project with matching attributes receives the grant.

## Default access for new repositories

New repositories are restricted until a grant exists. To give every new repository an organization-wide `repo:pull` grant, turn on **Grant new bundle repositories to all projects** under [**Organization settings → General**](https://app.massdriver.cloud/orgs?destination=/settings). In the API, this is `defaultBundleAccess: ALL_PROJECTS` on `updateOrganizationSettings`. The grant can be revoked like any other. Existing repositories are not affected.

<video controls loop muted playsInline width="100%">
  <source src="/img/screenshots/default-bundle-access.webm" type="video/webm" />
</video>

To share one repository, or to share with some projects, follow the steps below.

## Prerequisites

* `repo:grant` on the repository. Organization admins have it. Otherwise, add it to a [group policy](/platform-operations/security/access-control#policies).
* To match projects by a tag such as `team`, a [custom attribute](/platform-operations/security/access-control#custom-attributes) that applies to projects. Not needed to share by project id or with the whole organization.

## 1. Tag the recipient projects

On each project that should receive the bundle, open the **Settings** tab and set the attribute, for example `team` = `payments`.

<details>
<summary>Prefer the CLI or Terraform?</summary>

<Tabs groupId="interface" defaultValue="cli">
<TabItem value="cli" label="CLI">

```shell
mass project update ecomm -a team=payments
```

`-a` replaces all of the project's custom attributes. Include the ones you want to keep.

</TabItem>
<TabItem value="terraform" label="Terraform">

```hcl
resource "massdriver_project" "ecomm" {
  identifier = "ecomm"
  attributes = {
    team = "payments"
  }
}
```

`attributes` replaces all of the project's custom attributes. Include the ones you want to keep.

</TabItem>
</Tabs>

</details>

## 2. Create the grant

Open the repository under **Repositories**, open the **Permissions** tab, and click **Add permission**. Set the recipient conditions.

<video controls loop muted playsInline width="100%">
  <source src="/img/screenshots/create-repo-grant.webm" type="video/webm" />
</video>

<details>
<summary>Prefer the CLI or Terraform?</summary>

<Tabs groupId="interface" defaultValue="cli">
<TabItem value="cli" label="CLI">

```shell
mass repository grant create aws-aurora-postgres --condition team=payments
mass repository grant create aws-aurora-postgres --all-projects
```

Repeat `--condition` with the same key to accept several values, or pass `key=*` to accept any value.

</TabItem>
<TabItem value="terraform" label="Terraform">

```hcl
resource "massdriver_oci_repository_grant" "aurora_payments" {
  repository_id        = "aws-aurora-postgres"
  recipient_conditions = jsonencode({ team = ["payments"] })
}

resource "massdriver_oci_repository_grant" "aurora_all_projects" {
  repository_id        = "aws-aurora-postgres"
  recipient_conditions = "*"
}
```

List several values in one key to accept any of them. An empty list accepts any value.

</TabItem>
</Tabs>

List the grants on the repository:

```shell
mass repository grant list aws-aurora-postgres
```

</details>

### Recipient conditions

Each condition is a **key** and one or more **values**. A project matches when it has every key with one of the listed values. More conditions narrow the match; more values widen it. `*` as the value matches any project that has the key.

| Share with | Key | Values |
|---|---|---|
| Projects with the custom attribute `team` equal to `payments` | `team` | `payments` |
| Projects with the custom attribute `team` equal to `payments` or `checkout` | `team` | `payments` `checkout` |
| Only the project with the id `ecomm` | `md-project` | `ecomm` |
| Any project that has the custom `team` attribute set | `team` | `*` |
| Every project in the org | `*` | `*` |

Grants can also be managed with the [`createRepoGrant` mutation](/api/graphql/operations/mutations/create-repo-grant) and the Terraform provider's [`massdriver_oci_repository_grant`](https://registry.terraform.io/providers/massdriver-cloud/massdriver/latest/docs/resources/oci_repository_grant) resource. Matching rules are in [Access Control](/platform-operations/security/access-control#recipient-matching).

## 3. Verify

In a recipient project, open the **Bundles** drawer on the canvas and add a component from the shared bundle. If the bundle is missing or the add fails, check that:

* The project's attributes match the grant's conditions.
* Your group has `repo:view` on the repository. Grants control use; group policies control who can see the repository.

## Revoke

Grants are immutable. To change one, delete it from the repository's **Permissions** tab, or with `mass repository grant delete <grant-id>`, and create a new one.

## Related

* [Share Resources with Environments](/guides/share-resources)
* [Access Control: Grants](/platform-operations/security/access-control#grants)
