---
id: provisioners-terraform
slug: /bundle-development/provisioners/terraform
title: Terraform Provisioner
sidebar_label: Terraform
image: /img/og/provisioners-terraform.png
---

# Terraform Provisioner

Runs a step with [Terraform](https://www.terraform.io/). Source: [provisioner-terraform](https://github.com/massdriver-cloud/provisioner-terraform). For new bundles, prefer the [OpenTofu provisioner](/bundle-development/provisioners/opentofu).

## Usage

Each step is one Terraform root module with its own state. A bundle with several Terraform steps has one module, and one state, per step. Params and dependencies arrive as the module's variables. Resources are published with the Massdriver provider or rendered from the module's outputs (see [Resources](#resources)).

## Structure

The step's `path` holds a Terraform module.

To use a [dependency lock file](https://developer.hashicorp.com/terraform/language/files/dependency-lock) (`.terraform.lock.hcl`), keep it in the module directory when you publish, and check it into source control.

State is kept in Massdriver's HTTP state backend, one state per instance and step. The provisioner writes the backend configuration, so the module must not declare a backend.

## Actions

| Action | Runs |
|--------|------|
| `plan` | `terraform plan`, then Checkov against the plan |
| `provision` | `terraform plan`, Checkov, `terraform apply`, then publishes [resources](#resources) |
| `decommission` | `terraform plan -destroy`, `terraform apply`, then deletes the step's resources |

## Tooling

* [Terraform](https://developer.hashicorp.com/terraform/docs) runs the step.
* [Checkov](https://www.checkov.io/) scans the plan for policy and compliance violations on `plan` and `provision`.

Images are tagged by Terraform's major and minor version, plus `latest`.

## Configuration

| Key | Type | Default | Description |
|-|-|-|-|
| `log_level` | string | | Sets `TF_LOG`: `TRACE`, `DEBUG`, `INFO`, `WARN`, `ERROR`, `JSON`, or `OFF`. |
| `json` | boolean | `false` | Adds `-json` to plan and apply. |
| `checkov.enable` | boolean | `true` | Runs Checkov. |
| `checkov.quiet` | boolean | `true` | Shows only failed checks (`--quiet`). |
| `checkov.halt_on_failure` | boolean | `false` | Fails the deployment on a failed check (drops `--soft-fail`). |
| `ssh.private_key` | string | | SSH private key for private module repositories. When set, the provisioner rewrites `https://` git URLs to SSH. |

## Inputs

Terraform [reads variables from JSON files](https://developer.hashicorp.com/terraform/language/values/variables#variable-definitions-tfvars-files), so the provisioner copies `params.json` and `connections.json` into the module directory unchanged, as `_params.auto.tfvars.json` and `_connections.auto.tfvars.json`. Each param and each dependency is a variable of the same name.

`mass bundle build` writes `_massdriver_variables.tf` with a typed variable declaration for each param and dependency. To reshape a value, use a [`locals`](https://developer.hashicorp.com/terraform/language/values/locals) block.

## Resources

A step publishes the resources declared in the bundle's `resources` block in one of two ways.

### `massdriver_resource`

The [`massdriver_resource`](https://registry.terraform.io/providers/massdriver-cloud/massdriver/latest/docs/resources/resource) resource of the Massdriver provider:

```hcl
resource "massdriver_resource" "bucket" {
  field = "bucket"
  name  = "S3 bucket ${aws_s3_bucket.main.bucket}"
  resource = jsonencode({
    arn    = aws_s3_bucket.main.arn
    region = var.region
  })
}
```

`field` is the resource's name in `massdriver.yaml`. `resource` is the payload, which must match the resource type's schema.

### jq templates

After `terraform apply`, the provisioner renders a jq template for each resource. The template is `steps[].resources.<name>.template` in `massdriver.yaml`, or a `resource_<name>.jq` file in the module directory. See [Provisioners: Resources](/bundle-development/provisioners/overview#resources).

The template reads `params`, `connections`, `envs`, `secrets`, and `outputs`, where `outputs` holds the module's outputs.

Take a bucket bundle with one param, one dependency, and one resource:

```yaml title="massdriver.yaml"
steps:
  - path: src
    provisioner: terraform

params:
  required:
    - region
  properties:
    region:
      type: string

dependencies:
  aws_authentication:
    resource_type: aws-iam-role@~1
    required: true

resources:
  bucket:
    resource_type: aws-s3-bucket@~1
    required: true
```

Output only the values the resource needs:

```hcl
output "bucket_arn" {
  value = aws_s3_bucket.main.arn
}
```

The template's input is:

```json
{
  "params": {
    "region": "us-east-1"
  },
  "connections": {
    "aws_authentication": {
      "arn": "arn:aws:iam::012345678910:role/role_name",
      "external_id": "s0mes3cr3tv@lue"
    }
  },
  "envs": {},
  "secrets": {},
  "outputs": {
    "bucket_arn": "arn:aws:s3:::the_bucket_name"
  }
}
```

Build the resource in `src/resource_bucket.jq`:

```jq title="src/resource_bucket.jq"
{
  "arn": .outputs.bucket_arn,
  "region": .params.region
}
```

Or inline, in `massdriver.yaml`:

```yaml
steps:
  - path: src
    provisioner: terraform
    resources:
      bucket:
        template: '{arn: .outputs.bucket_arn, region: .params.region}'
```

To build the whole payload in Terraform instead, output it as an object and return it from the template, such as `.outputs.bucket`.
