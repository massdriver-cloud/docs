---
id: cardinality
slug: /bundle-development/dependencies-resources/cardinality
title: Cardinality
sidebar_label: Cardinality
---

# Cardinality

A dependency's `cardinality` says how many resources fill it. `one`, the default, takes a single resource. `many` takes any number of resources of the same resource type, so a worker can drain every queue it is linked to without declaring `queue_1`, `queue_2` and `queue_3`.

```yaml
dependencies:
  queues:
    resource_type: aws-sqs-queue@~2.0
    required: true
    cardinality: many
```

Only dependencies have a cardinality. Each resource a bundle produces is still one resource.

## What the IaC receives

`mass bundle build` declares a `one` dependency as an object and a `many` dependency as a map of those objects:

```hcl
# cardinality: one
variable "queues" {
  type = object({
    arn = string
  })
}

# cardinality: many
variable "queues" {
  type = map(object({
    arn = string
  }))
}
```

Each value in the map is the same object a `one` dependency receives. Each key is a resource ID: `<instance>.<field>` for a resource that an instance created, such as `ecom-prod-mailer.queue`, or the ID of an imported resource. A resource keeps its ID until its instance moves to another environment or component, so `for_each` can take the map directly, and adding or removing one source leaves the others alone:

```hcl
resource "aws_lambda_event_source_mapping" "queues" {
  for_each         = var.queues
  event_source_arn = each.value.arn
  function_name    = aws_lambda_function.worker.arn
}
```

The keys include the source instance, so they are different in every environment. Do not hardcode them. A `many` dependency with no resources is `{}`, never `null`.

`app.envs`, step `config`, `$md.enum` and the operator guide read the same map: `.dependencies.queues` is an object from resource ID to resource.

## Filling a `many` dependency

- Draw a link from each source. A `many` dependency takes any number of links. A second link into a `one` dependency is refused.
- A [remote reference](/guides/sharing-infrastructure#using-remote-references) adds one resource to the set. A `many` dependency takes any number of remote references, one per resource.
- [Environment defaults](/guides/sharing-infrastructure#using-environment-defaults) fill only `one` dependencies. To add a shared resource to a set, use a remote reference.
- A required `many` dependency needs at least one resource, from any source. A link whose source has no resource in an environment adds nothing there, and the instance deploys with the resources that exist.

## Picking one resource from the set

When one resource in the set matters to the application, such as the queue for email, add a param that picks it with [`$md.enum`](/bundle-development/schema-design/massdriver-annotations#mdenum). `$md.enum` runs its `options` filter on the map:

```yaml
params:
  properties:
    email_queue:
      type: string
      $md.enum:
        dependency: queues
        options: to_entries
        value: .key
        label: .value.arn
```

The IaC reads `var.queues[var.email_queue]`, and `app.envs` reads `.dependencies.queues[.params.email_queue]`. Each environment picks its own resource. If the picked resource goes away, the saved value matches no option in the dropdown, and Massdriver refuses the deployment until the user picks again.

### Do not copy the pick

The value of this param is a resource ID that exists only in its own environment. By default Massdriver does not copy a `$md.enum` param when it copies or promotes an instance, forks an environment or creates a project from an environment. The copy replaces the target's params, so the target has no pick afterwards. When the param is required, Massdriver refuses the target's next deployment until someone picks a resource there.

Setting [`$md.copyable: true`](/bundle-development/schema-design/massdriver-annotations#mdcopyable) on this param copies the resource ID into an environment that does not have that resource. The value then matches no option in the target's dropdown, and Massdriver refuses the next deployment there. Leave `$md.copyable` unset on a `$md.enum` param that reads a `many` dependency.

## What `many` does not do, and what to use instead

| `many` does not | Use instead |
|---|---|
| Let a bundle produce several resources from one field. `cardinality` on `resources` is refused. | One resource whose type holds the group, or one resource field for each role. |
| Name the members of a set. | A `one` dependency for each role, a `$md.enum` param that picks a member, or a field in the resource type that each member carries, such as `name` or `role`. |
| Send one member of a set into a `one` dependency. | A reducer bundle between the two that picks the member. |
| Take an environment default. | A remote reference. |
| Keep the members in an order. A map has none. | Sort in the IaC. |

### A bundle that would produce several resources

A set of outputs hides a structure that belongs in a resource type. Subnets belong to a VPC, so the `aws-vpc` resource type holds a `subnets` array, and each subnet has its `id`, `cidr`, `availability_zone_id` and `tier`. A consumer depends on the one VPC and reads the subnets it needs.

When the resources play different roles, give each role its own resource field. The [full bundle YAML example](/bundle-development/bundle-yaml-spec) produces `database` and `read_replica`, both of type `postgresql-authentication`. A consumer links to the role it needs.

### Identity for members

When each resource has a role the application knows ahead of time, declare a `one` dependency for each role instead of a set. Each link then says which role it fills.

When the members of a set need identity, put it in the resource type's schema, so each member carries it. The `aws-sqs-queue` resource type requires a `name` for each queue. A resource type of your own can add a `role` or `name` property in the same way. A consumer, or a reducer bundle between the two, can then pick or filter members by that field:

```hcl
locals {
  queues_by_name = { for id, queue in var.queues : queue.name => queue }
}
```

Keying by your own field works only while each value is unique in the set. The plan fails if two members share a value.

### One member of a set into a `one` dependency

Massdriver supports sending one member of a `many` dependency into a `one` dependency through a reducer bundle. A link cannot do it alone, because someone must pick the member in each environment. The reducer bundle takes the `many` dependency, picks one member with a `$md.enum` param, and produces that member as a single resource that links into the `one` consumer.

The members share a resource type. This one keeps three fields of a queue and requires a `name`, so each member can be told apart in the dropdown:

```yaml
name: aws-sqs-queue
version: 2.0.0
label: AWS SQS Queue

schema:
  title: AWS SQS Queue
  type: object
  additionalProperties: false
  required:
    - name
    - arn
    - url
  properties:
    name:
      title: Queue Name
      type: string
      minLength: 1
    arn:
      title: Queue ARN
      type: string
      pattern: "^arn:aws(-[a-z]+)*:sqs:"
    url:
      title: Queue URL
      type: string
      pattern: ^https://
```

The reducer bundle's `massdriver.yaml` declares the set, the param that picks from it, and one resource of the same type:

```yaml
name: queue-picker
description: Picks one queue from a set and provides it as a single queue.
version: 1.0.0

dependencies:
  queues:
    resource_type: aws-sqs-queue@~2.0
    required: true
    cardinality: many

params:
  required:
    - queue
  properties:
    queue:
      title: Queue
      type: string
      $md.enum:
        dependency: queues
        options: to_entries
        value: .key
        label: .value.name

resources:
  queue:
    resource_type: aws-sqs-queue@~2.0
    required: true

steps:
  - path: src
    provisioner: opentofu

ui:
  ui:order:
    - queue
```

Its `src/main.tf` reads the picked member from the map and produces it as the `queue` resource:

```hcl
terraform {
  required_providers {
    massdriver = {
      source  = "massdriver-cloud/massdriver"
      version = "~> 2.0"
    }
  }
}

resource "massdriver_resource" "queue" {
  field    = "queue"
  name     = "SQS ${var.queues[var.queue].name}"
  resource = jsonencode(var.queues[var.queue])
}
```

Link the sources into the reducer bundle, and link its `queue` resource into the consumer. The pick lives in the reducer bundle's params, so each environment picks its own queue, and the consumer keeps its `one` dependency.

## Changing a dependency's cardinality

Changing a dependency between `one` and `many` is a breaking change for the bundle's IaC. The variable changes between `object` and `map(object)`, so the IaC in that bundle version must change with it. Massdriver sets no rules for how you number bundle versions. Publish the change as a new major version, so instances on a release channel such as `~1` do not move to it by themselves.

The same rules apply however an instance moves to the new version: **Edit Version**, a rollback, or a [release channel](/bundle-development/publishing/versioning#release-channels). A rollback deployment itself uses the dependencies stored on the deployment it restores. The rules below apply to the deployments after it.

### `one` to `many`

The connection stays and becomes the only entry in the map. Every other link into the dependency connects from the resource its source already has in the environment. The sources do not need to deploy.

### `many` to `one`

Massdriver cannot know which resource to keep, so it removes every connection into the dependency, also when only one source fills it. The links stay on the project and the remote references stay on the instance.

- When exactly one link covers the instance's new version, that link connects again.
- When more than one link covers it, no link connects. A required dependency then has no resource, and unless a single remote reference or an environment default fills it, Massdriver refuses the deployment with an error that names the links. Remove the extra links. The last one connects.
- When one remote reference is left on the instance, the dependency uses it. When several are left, the dependency ignores them while it is `one`.
- A release channel upgrade that removes connections this way does not deploy the instance by itself, also when a link connects again. The instance shows that its dependencies changed.

To keep several sources and still give the consumer a single resource, link the sources into a [reducer bundle](#one-member-of-a-set-into-a-one-dependency) and link the reducer bundle into the consumer.

### Back to `many`

The links and remote references apply again, so changing the dependency back restores the set.

## Related documentation

- [Bundle YAML: dependencies](/bundle-development/bundle-yaml-spec#dependencies)
- [Bundle Versioning](/bundle-development/publishing/versioning)
- [Massdriver Annotations](/bundle-development/schema-design/massdriver-annotations)
- [Version Resolution](./version-resolution)
