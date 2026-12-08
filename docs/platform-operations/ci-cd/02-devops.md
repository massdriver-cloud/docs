---
id: ci-cd-azure-devops
slug: /platform-operations/ci-cd/azure-devops
title: Azure DevOps Pipeline
sidebar_label: Azure DevOps Pipeline
image: /img/og/ci-cd-azure-devops.png
---

# Azure DevOps Pipeline

An Azure DevOps pipeline installs the [mass CLI](/reference/cli/overview) with the `mass-cli-install@0` task of the [Mass CLI extension](https://marketplace.visualstudio.com/items?itemName=Massdriver.mass-cli), then runs `mass` commands in script steps.

:::warning

The extension's other tasks (`mass-image-push@0`, `mass-bundle-publish@0`, `mass-app-patch@0`, `mass-app-deploy@0`) run commands and flags that mass 2.x no longer has. `mass-cli-install@0` installs the latest mass release, so these tasks fail. Use script steps as shown below.

:::

You need:

- A Massdriver [service account](/platform-operations/security/service-accounts) in a group that can publish to the bundle's repository and deploy the instance.
- An Azure DevOps repository with the application code or the bundle.
- The [Mass CLI extension](https://marketplace.visualstudio.com/items?itemName=Massdriver.mass-cli) installed in your Azure DevOps organization.

## Credentials

Set these pipeline variables:

| Name | Type | Value |
|---|---|---|
| `MASSDRIVER_ORG_ID` | variable | Your [organization ID](/concepts/organizations#find-your-organization-id) |
| `MASSDRIVER_API_KEY` | secret | The service account secret |

Azure Pipelines does not pass secret variables to scripts on its own. Map them in each step's `env`, as the pipelines below do.

## Deploy an application

Publish the application and add it to the project once by hand. Follow [Create an Application](/applications/create), then drag the application from the bundle bar onto the canvas, fill in its fields, and click **Save**.

This pipeline builds and pushes an image with the built-in `Docker@2` task, publishes the bundle, and deploys the instance with the new image tag. `acr-connection` is a Docker registry service connection to your registry.

```yaml title="azure-pipelines.yml"
trigger:
  branches:
    include:
    - main

pool:
  vmImage: 'ubuntu-latest'

stages:
- stage: DeployToMassdriver
  jobs:
  - job: push_and_deploy
    steps:
    - checkout: self

    - task: Docker@2
      displayName: 'Build and push image'
      inputs:
        command: buildAndPush
        containerRegistry: acr-connection
        repository: my-app
        tags: $(Build.SourceVersion)

    - task: mass-cli-install@0
      displayName: 'Install Massdriver CLI'

    - script: mass bundle publish --bundle-directory ./massdriver
      displayName: 'Publish bundle'
      env:
        MASSDRIVER_ORG_ID: $(MASSDRIVER_ORG_ID)
        MASSDRIVER_API_KEY: $(MASSDRIVER_API_KEY)

    - script: mass instance deploy inventory-staging-api --patch '.image.tag = "$(Build.SourceVersion)"'
      displayName: 'Deploy instance'
      env:
        MASSDRIVER_ORG_ID: $(MASSDRIVER_ORG_ID)
        MASSDRIVER_API_KEY: $(MASSDRIVER_API_KEY)
```

The argument of [`mass instance deploy`](/cli/commands/mass_instance_deploy) is the instance ID, `<project>-<environment>-<component>`. It is on the instance's **Overview** tab.

![Instance details panel](/img/screenshots/instance-details.png)

The path in `--patch` is the path to the field in the bundle's params. For this `params` section of `massdriver.yaml`, the path to the tag is `.image.tag`:

```yaml title="massdriver.yaml"
params:
  required:
    - image
  properties:
    image:
      type: object
      title: Container Image
      required:
        - tag
      properties:
        tag:
          title: Image tag
          type: string
          default: latest
```

## Publish a bundle

Publish the bundle and add it to a project once by hand. Follow [Creating Bundles](/getting-started/creating-bundles).

```yaml title="azure-pipelines.yml"
trigger:
  branches:
    include:
    - main

pool:
  vmImage: 'ubuntu-latest'

stages:
- stage: PublishToMassdriver
  jobs:
  - job: publish
    steps:
    - checkout: self

    - task: mass-cli-install@0
      displayName: 'Install Massdriver CLI'

    - script: mass bundle publish --bundle-directory ./massdriver
      displayName: 'Publish bundle'
      env:
        MASSDRIVER_ORG_ID: $(MASSDRIVER_ORG_ID)
        MASSDRIVER_API_KEY: $(MASSDRIVER_API_KEY)
```

See [`mass bundle publish`](/cli/commands/mass_bundle_publish) for `--development`, `--skip-lint` and `--fail-warnings`.

Both pipelines run on pushes to `main`. Change the trigger to match your branching.
