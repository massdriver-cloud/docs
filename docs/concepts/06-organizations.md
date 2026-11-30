---
id: concepts-organizations
slug: /concepts/organizations
title: Organizations
sidebar_label: Organizations
image: /img/og/concepts-organizations.png
---

An organization is the top-level entity in Massdriver. Projects, repositories, resources, groups, and service accounts belong to it, and access is granted within it.

## Add a member to your organization

Members are added through groups. Every user belongs to one or more groups, and each group's policies decide what its members can do. See [Access Control](/platform-operations/security/access-control).

1. Open the [**Groups**](https://app.massdriver.cloud/orgs?destination=/settings/groups) tab in your organization's settings.
2. Click the group to add the user to, such as `Developers` or `Organization Admin`.
3. In the **Members** section, click **Add member**.
4. Enter the user's email address and click **Add member**.

An existing organization member is added to the group directly. Anyone else receives an invitation email.

<video controls loop muted playsInline width="100%">
  <source src="/img/screenshots/add-member-to-group.webm" type="video/webm" />
</video>

## Find your organization ID

The organization ID is the path segment after `/orgs/` in every Massdriver URL. In `https://app.massdriver.cloud/orgs/sandbox/projects`, it is `sandbox`. **Organization settings** also has a **Copy organization ID** button.

### Use your organization ID in the Mass CLI

Set `MASSDRIVER_ORGANIZATION_ID` (or its alias `MASSDRIVER_ORG_ID`), or `organization_id` in a profile of the CLI configuration file. See [Mass CLI configuration](/reference/cli/overview#configuration).

```bash
export MASSDRIVER_ORGANIZATION_ID=your-org-id
```
