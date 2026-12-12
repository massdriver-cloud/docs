---
id: architecture-of-environment-based-continuous-delivery
slug: /reference/architecture-of-environment-based-continuous-delivery
title: Architecture of Environment-Based Continuous Delivery
sidebar_label: Environment-Based CD Architecture
description: A reference architecture for environment-based continuous delivery, compared with pipeline-based delivery, with Massdriver as the reference implementation.
image: /img/og/architecture-of-environment-based-continuous-delivery.png
---

## Abstract

This document defines a reference architecture for environment-based continuous delivery (CD).

The architecture represents an environment as a persistent model of infrastructure. The model contains instances, configuration, state, dependencies, access policies, and deployment records.

The architecture assigns artifact publication, change authorization, and infrastructure execution to separate components. Each component has a defined responsibility and security boundary.

Requesters submit changes to an environment. The delivery system authorizes each request against the applicable policies. A provisioner executes the authorized change with an environment-scoped execution identity.

This document defines the components, interfaces, lifecycle flows, security model, operational procedures, and conformance requirements.

It compares environment-based CD with pipeline-based CD. It identifies Massdriver as a reference implementation.

## Status

Version: 0.1

Date: December 2026

Status: Draft reference architecture

This document defines a logical architecture. Component boundaries identify separate responsibilities and security principals.

Implementations determine the physical deployment topology, storage systems, transport protocols, and execution technologies.

The key words MUST, MUST NOT, REQUIRED, SHALL, SHALL NOT, SHOULD, SHOULD NOT, RECOMMENDED, MAY, and OPTIONAL follow BCP 14.

These terms have the meanings specified in RFC 2119 and RFC 8174 when written in uppercase.

## 1. Terminology

**Environment**

A persistent representation of infrastructure within a defined operational and security context. An environment contains instances, configuration, dependencies, policies, and deployment history.

**Instance**

An addressable occurrence of an infrastructure or application component within an environment. An instance references an artifact version and maintains configuration and deployment state.

**Artifact**

An immutable, versioned unit of deployable software or infrastructure code. An artifact defines its configuration schema and execution requirements.

**Registry**

A service that stores and distributes registered artifact versions. The registry controls artifact publication, retrieval, and availability.

**Requester**

An authenticated identity that submits a request to the delivery system. Requesters include engineers, CI systems, automations, applications, and agents.

**Request**

A declaration of an infrastructure operation. A request identifies an instance, a registered artifact version, and the applicable configuration.

**Policy**

A rule that determines whether an identity has permission to perform an operation against an environment, instance, or resource.

**Approval**

An authorization decision that permits a specific proposed change to proceed.

**Provisioner**

A platform-maintained runtime that executes authorized infrastructure operations with registered artifacts, approved tooling, and scoped execution credentials.

**Execution identity**

An identity that represents an environment or instance during infrastructure execution. The infrastructure provider uses this identity to determine execution permissions.

**Deployment record**

A persistent record of an infrastructure operation. The record identifies the target, artifact version, configuration, requester, authorization decisions, execution evidence, and outcome.

## 2. The Pipeline Model

Pipeline-based CD represents infrastructure delivery as a sequence of executable jobs.

A conventional pipeline-based delivery system contains the following components:

- A source repository that contains infrastructure code and workflow definitions.
- A workflow engine that schedules jobs.
- A runner that executes workflow instructions.
- A secret store or identity federation service.
- Infrastructure state that the runner can access.
- Infrastructure providers that receive API requests.
- Job logs and execution history.

![Pipeline reference model: branch code enters a runner that holds credentials for every environment](/img/architecture/pipeline-reference-model.svg)

The runner executes code from the source repository. The workflow definition determines the code that the runner executes.

The runner also obtains credentials for each environment that it deploys to.

The runner must receive sufficient permissions to perform the infrastructure operation. Code within the job can exercise those permissions.

This places repository-controlled code and infrastructure credentials within the same execution boundary.

The runner is a secret store that also executes untrusted code.

Branch protection, job restrictions, runner isolation, and identity federation control access to credentials. These controls operate on the workflow and its execution context.

Identity federation reduces the lifetime of execution credentials. The runner still receives those credentials and executes repository-controlled code.

### 2.1 Environment representation

The pipeline defines a procedure that changes infrastructure.

The environment exists outside the pipeline.

Configuration, infrastructure state, dependencies, policies, and deployment history reside in separate systems.

Workflow logic and external configuration establish the relationships between these systems. The runner resolves these relationships during execution.

The pipeline does not require a persistent representation of the infrastructure that it operates.

### 2.2 Authorization

Pipeline authorization operates across multiple systems:

- Repository permissions.
- Workflow configuration.
- Runner permissions.
- Secret access controls.
- Infrastructure provider IAM policies.

Organizations translate infrastructure policies into controls within these systems.

For example, independent approval of production changes requires controls on the workflows that deploy to production.

Repositories that define independent workflows also define independent delivery behavior.

The organization must maintain equivalent security controls across those workflows.

### 2.3 Operational history

The primary execution record is the job run.

A job run records the execution of workflow instructions.

An investigation must associate the job run with the affected infrastructure. This requires source revisions, configuration, state, execution logs, and infrastructure provider audit records.

The organization requires additional records to establish the deployment history of an environment.

## 3. The Environment Model

Environment-based CD represents infrastructure as a persistent model.

An environment exists independently of any deployment. Its instances remain addressable before, during, and after execution.

The environment contains the information necessary to authorize, execute, and record infrastructure changes.

The architecture contains eight logical components:

- Continuous integration.
- Registry.
- Requester.
- Environment record.
- Policy and approval.
- Provisioner.
- Execution identity and infrastructure provider.
- Deployment record.

![Environment reference model: requesters, control plane, execution and cloud, with the interfaces between them](/img/architecture/environment-reference-model.svg)

Each component performs a defined responsibility.

CI publishes artifacts to the registry. Requesters submit operations against the environment.

The policy and approval component evaluates each request. The provisioner executes authorized requests.

The infrastructure provider controls the permissions of the execution identity. The deployment record preserves the outcome.

The environment record provides the common context for these operations.

The request identifies the instance that requires a change. The authorization process evaluates that instance and the requester.

The provisioner receives the authorized configuration and the corresponding execution identity.

The delivery system associates the deployment record with the affected instance.

## 4. Separation of Responsibilities

Each architectural responsibility MUST have one authoritative owner.

Components MUST expose defined interfaces for communication with other components.

Components MUST NOT inherit privileges from other components through these interfaces.

A physical service MAY implement multiple logical components.

The implementation MUST maintain independent security boundaries between incompatible responsibilities.

For example, CI MAY publish an artifact and submit a request.

The implementation MUST authorize publication and change requests independently.

![Responsibility matrix: the runner holds seven of eight responsibilities; the environment model gives each to one component](/img/architecture/responsibility-matrix.svg)

### 4.1 Continuous Integration

**Responsibilities**

Build, test, validate, package, and publish artifacts.

CI establishes the contents of an artifact before publication.

**Inputs**

- Source code.
- Build configuration.
- Build dependencies and tooling.
- Publication credentials.

**Outputs**

- Versioned artifacts.
- Build and test results.
- Publication evidence.

**Requirements**

- CI MUST authenticate to the registry with publication credentials.
- CI MUST publish artifacts with identifiable versions.
- CI MUST NOT receive infrastructure execution credentials from the delivery system.
- CI SHOULD validate and scan artifacts before publication.
- CI SHOULD produce artifact provenance.
- CI MAY submit requests with independently assigned requester permissions.

**Prohibited responsibilities**

CI MUST NOT acquire execution permissions through artifact publication.

Publication MUST NOT grant permission to execute an artifact against an environment.

### 4.2 Registry

**Responsibilities**

Store registered artifacts. Maintain artifact identity, immutability, and availability.

**Inputs**

- Artifacts.
- Version identifiers.
- Artifact metadata.
- Authenticated publication and retrieval requests.

**Outputs**

- Registered artifact versions.
- Content digests.
- Artifact metadata.
- Artifact availability information.

**Requirements**

- The registry MUST preserve the immutability of released artifact versions.
- A released version MUST identify the same artifact contents throughout its lifetime.
- The registry MUST authorize publication and retrieval operations.
- The registry SHOULD support withdrawal of compromised versions from future deployments.
- The registry SHOULD preserve the historical identity of withdrawn versions.
- The registry MAY expose release channels that identify registered versions.

**Prohibited responsibilities**

The registry MUST NOT authorize infrastructure operations.

The registry MUST NOT replace the contents of a released version.

The registry MUST NOT issue infrastructure execution credentials to publishers.

### 4.3 Requester

**Responsibilities**

Declare an intended operation against an environment.

**Inputs**

- Requester identity.
- Environment identifier.
- Instance identifier.
- Registered artifact version.
- Typed configuration inputs.
- Dependency references.
- Operation type.

**Outputs**

- Authenticated request.
- Request identifier or proposal.

**Requirements**

- A requester MUST authenticate before submitting a request.
- Requester credentials MUST support independent revocation.
- A request MUST identify the target instance.
- A request MUST identify a registered artifact version.
- A request MUST conform to the applicable artifact schema.
- A request MUST NOT contain arbitrary executable instructions.
- A request MUST NOT contain infrastructure execution credentials.
- Requester permissions SHOULD reflect the operational responsibilities of the requester.
- A requester MAY use an interactive interface, API, CLI, or integration.

**Prohibited responsibilities**

A requester MUST NOT directly select an unrestricted execution identity.

A requester MUST NOT bypass the authorization process.

### 4.4 Environment Record

**Responsibilities**

Maintain the authoritative delivery model for an environment and its instances.

**Inputs**

- Registered artifact references.
- Instance configuration.
- Typed resource relationships.
- Authorized changes.
- Deployment outcomes.
- Policy associations.

**Outputs**

- Addressable instances.
- Validated configuration.
- Resolved dependencies.
- Current and historical deployment information.
- Authorization context.

**Requirements**

- The environment record MUST persist independently of execution.
- Each instance MUST have a stable identity within its environment.
- The environment record MUST associate each instance with its artifact version and configuration.
- The environment record MUST represent infrastructure dependencies explicitly.
- Dependency relationships MUST identify the producing and consuming instances.
- The environment record MUST distinguish intended configuration from successfully deployed configuration.
- The environment record MUST reference applicable policies and execution identities.
- The delivery system MUST protect sensitive configuration and resource data from unauthorized access.

**Prohibited responsibilities**

Changes to the environment record MUST NOT bypass infrastructure change authorization.

Access to the environment record MUST NOT grant access to execution credentials.

### 4.5 Policy and Approval

**Responsibilities**

Determine whether a requested infrastructure operation has authorization.

**Inputs**

- Requester identity.
- Requested operation.
- Environment and instance attributes.
- Artifact version.
- Configuration.
- Applicable policies.
- Approval requirements.

**Outputs**

- Authorization decision.
- Proposal.
- Approval or rejection record.
- Authorized deployment specification.

**Requirements**

- The delivery system MUST authorize every infrastructure change request.
- Authorization MUST evaluate the requester and target infrastructure.
- Equivalent requests MUST receive equivalent policy evaluation across all request interfaces.
- The delivery system MUST support environment-specific policies.
- An approval MUST identify the operation that it authorizes.
- Configured separation of duty MUST prevent a proposer from approving their own proposal.
- The authorized deployment specification MUST remain unchanged during execution.
- Policy evaluation SHOULD support infrastructure attributes and business classifications.
- Production policies SHOULD require independent authorization for ordinary engineering and automation identities.

**Prohibited responsibilities**

The policy and approval component MUST NOT execute infrastructure code.

An approval MUST NOT authorize changes outside its deployment specification.

### 4.6 Provisioner

**Responsibilities**

Execute authorized infrastructure operations with platform-maintained tooling.

**Inputs**

- Authorized deployment specification.
- Registered artifact.
- Validated configuration.
- Resource dependencies.
- Approved execution tooling.
- Infrastructure state.
- Scoped execution credentials.

**Outputs**

- Execution results.
- Execution logs.
- Updated infrastructure state.
- Resource outputs.
- Security evaluation results.
- Deployment evidence.

**Requirements**

- The provisioner MUST execute authorized deployment specifications only.
- Each deployment specification MUST reference registered artifact versions.
- The platform team MUST control the execution tooling independently of requesters.
- The provisioner MUST obtain credentials scoped to the target environment or instance.
- The provisioner MUST NOT disclose execution credentials to requesters.
- The provisioner MUST execute each deployment within an isolated runtime.
- The provisioner MUST enforce configured execution-time policy checks.
- Provisioner images and tools SHOULD use immutable version identifiers.
- Execution credentials SHOULD have a limited lifetime.
- The provisioner SHOULD obtain execution credentials at dispatch.
- The delivery system MUST coordinate operations that use the same infrastructure state.

**Prohibited responsibilities**

The provisioner MUST NOT authorize its own deployment.

An artifact MUST NOT acquire unrestricted control over the provisioner.

An artifact MUST NOT disable required execution-time security checks.

### 4.7 Execution Identity and Infrastructure Provider

**Responsibilities**

Establish and enforce the infrastructure permissions of an authorized deployment.

**Inputs**

- Execution identity.
- Infrastructure provider trust configuration.
- Infrastructure provider permission policies.
- Infrastructure API requests.

**Outputs**

- Execution credentials or authenticated sessions.
- Infrastructure authorization decisions.
- Infrastructure API results.
- Infrastructure audit events.

**Requirements**

- An execution identity MUST represent an environment or instance security context.
- Infrastructure permissions MUST be scoped to the applicable security context.
- The infrastructure provider MUST enforce its permission policies independently.
- Requester permissions MUST NOT grant direct infrastructure access through the delivery system.
- Execution identities SHOULD use workload identity federation.
- Execution credentials SHOULD have a limited lifetime.
- Production trust policies SHOULD identify environment or instance subjects.

**Prohibited responsibilities**

Infrastructure trust MUST NOT depend solely on the repository or branch that originated a request.

### 4.8 Deployment Record

**Responsibilities**

Preserve the authorization context, configuration, execution evidence, and outcome of an infrastructure operation.

**Inputs**

- Request information.
- Approval information.
- Authorized deployment specification.
- Artifact identifiers.
- Execution results.
- Execution evidence.
- Resource and state changes.

**Outputs**

- Persistent deployment history.
- Audit events.
- Execution evidence.
- Associations between deployments and instances.

**Requirements**

- Every attempted deployment MUST produce a persistent deployment record.
- The record MUST identify the target instance, requester, artifact version, configuration, and outcome.
- The record MUST identify the approver when approval is required.
- Subsequent deployments MUST NOT overwrite historical deployment records.
- The delivery system MUST protect sensitive values from unauthorized disclosure.
- Records SHOULD include artifact digests, execution tooling identity, and security evaluation results.
- Records SHOULD support export to independently operated audit systems.

**Prohibited responsibilities**

A deployment record MUST NOT independently initiate or authorize infrastructure operations.

## 5. Composition

The components communicate through four paths:

- Publication.
- Request.
- Execution.
- Recording.

Each path has defined interfaces and authorization requirements.

![The same commit in both models](/img/architecture/cd-models-side-by-side.svg)

### 5.1 Publication path

CI submits an artifact through the registry interface.

The registry authenticates the publisher and evaluates publication permissions.

The registry registers an immutable artifact version.

Publication makes the artifact available for adoption.

An environment adopts the version through an authorized request or an authorized release-channel subscription.

### 5.2 Request path

The requester submits a request through the environment interface.

The delivery system resolves the target instance and registered artifact version.

The delivery system validates the configuration and evaluates the applicable policies.

A request that requires approval becomes a proposal.

An authorized request produces a deployment specification.

The deployment specification becomes eligible for execution.

### 5.3 Execution path

The delivery system dispatches the deployment specification to a provisioner.

The provisioner retrieves the registered artifact.

The provisioner obtains the execution identity for the target infrastructure.

The provisioner executes the operation with the authorized configuration and applicable state.

The infrastructure provider evaluates each API request against its permission policies.

### 5.4 Record path

The provisioner returns execution results, resource outputs, and deployment evidence.

The delivery system associates these records with the target instance.

The delivery system updates the deployed configuration and resource relationships according to the execution outcome.

The delivery system generates audit events for applicable operations.

The interfaces MUST preserve the identifiers necessary to correlate publication, request, execution, and recording operations.

## 6. Lifecycle Flows

### 6.1 Artifact publication

Artifact publication establishes an immutable identity for deployable code.

![Artifact lifecycle: an immutable version published to the registry and adopted by each environment by channel or promotion](/img/architecture/artifact-lifecycle.svg)

1. CI builds and validates the artifact.
2. CI authenticates to the registry.
3. CI submits the artifact for publication.
4. The registry registers an immutable version.
5. The registry makes the version available to eligible environments.

Publication MUST remain independent of environment adoption.

CI MAY publish development versions more frequently than released versions.

Each published development version MUST have an immutable identity.

### 6.2 Production change with separation of duty

![Sequence of one production change in each model](/img/architecture/change-sequence.svg)

1. The requester submits a change to a production instance.
2. The delivery system validates the configuration and artifact version.
3. The applicable policy requires approval.
4. An authorized production operator approves the proposal.
5. The delivery system dispatches the authorized deployment specification.
6. The provisioner obtains the execution credentials.
7. The provisioner executes the operation.
8. The delivery system records the outcome.

Configured separation of duty MUST prevent the proposer from approving their own proposal.

The delivery system MUST support independent assignment of proposal and direct deployment permissions.

Approval permission MAY also grant direct deployment permission.

Production policies MUST restrict these combined permissions to designated production operators.

The authorized artifact version and configuration MUST remain unchanged after approval.

The provisioner SHOULD obtain execution credentials at dispatch.

### 6.3 Promotion across environments

Promotion changes the artifact version or configuration of an instance in a destination environment.

![Promotion: rerunning a script per environment versus promoting one pinned version](/img/architecture/cd-models-promotion.svg)

An artifact version deployed in development can subsequently run in staging and production.

Each environment maintains its own configuration, dependencies, execution identity, and policies.

Promotion MUST reference a registered artifact version.

Promotion MUST undergo authorization against the destination environment.

Release channels MAY initiate automatic adoption of matching artifact versions.

A release-channel subscription delegates upgrade initiation to authorized publishers.

The delivery system MUST identify the scope of this delegation.

Production instances SHOULD reference exact artifact versions.

Production upgrades SHOULD require explicit authorization against the destination environment.

### 6.4 Dependency propagation

An instance can produce a resource that other instances consume.

For example, a database instance produces dependency information for application instances.

Replacement of the database can change the dependency information.

![Dependency propagation after an upstream change in each model](/img/architecture/dependency-propagation.svg)

The environment record identifies the instances that consume the affected resource.

Dependency propagation MUST preserve resource type compatibility.

Each downstream operation MUST undergo authorization against its target instance.

The delivery system SHOULD identify affected consumers before execution of an upstream change.

The delivery system MAY initiate downstream requests automatically.

Automatic downstream requests MUST follow applicable policies and approval requirements.

Each downstream deployment MUST produce its own deployment record.

## 7. Security Model

The security model separates publication, authorization, and execution.

Each identity receives permissions for its assigned responsibilities.

Infrastructure execution credentials remain within the execution boundary of an authorized deployment.

### 7.1 Trust boundaries

The architecture defines six primary trust boundaries:

| Boundary | Control |
| --- | --- |
| CI and registry | Publication and retrieval permissions |
| Requester and environment interface | Authentication and request authorization |
| Environment record and policy component | Access to configuration and authorization context |
| Authorized specification and provisioner | Execution authorization and isolation |
| Provisioner and infrastructure provider | Execution identity and infrastructure permissions |
| Operational components and deployment records | Record integrity and access control |

An infrastructure provider establishes trust with an execution identity.

In pipeline-based CD, a federation subject can identify a repository and a branch.

For example, a GitHub Actions subject can identify a branch in a source repository.

In environment-based CD, a federation subject identifies the environment or instance that receives the change.

![Cloud trust subjects: a repository and ref versus an environment](/img/architecture/trust-subject-comparison.svg)

The infrastructure provider trusts the execution context independently of the origin of the request.

### 7.2 Security invariants

A conforming implementation MUST maintain the following invariants:

1. Requesters MUST NOT receive infrastructure execution credentials through the delivery system.
2. Infrastructure execution MUST reference registered, immutable artifact versions.
3. Infrastructure changes MUST undergo authorization against the target environment.
4. Execution credentials MUST be scoped to the target environment or instance.
5. Publication MUST NOT independently grant execution authority.
6. Required approvals MUST identify the authorized operation.
7. Every attempted deployment MUST produce a persistent deployment record.
8. Deployment records MUST identify the requester and applicable approver.
9. Request interfaces MUST enforce equivalent environment policies.

![Outcomes when each component is compromised in each model](/img/architecture/blast-radius.svg)

### 7.3 Compromise scenarios

The following table compares the consequences of component compromise in each delivery model.

The pipeline model uses repository-defined workflows and runners with infrastructure execution credentials.

The environment model uses registered artifacts, environment authorization, and scoped provisioner execution.

The permissions assigned to each compromised component determine the available operations.

| Compromised component | Pipeline-based CD | Environment-based CD |
| --- | --- | --- |
| Source repository | Modified workflow code becomes eligible for execution. Credential access depends on workflow controls. | Modified code requires publication as a registered artifact before infrastructure execution. |
| CI identity | The identity gains its assigned workflow permissions. Eligible jobs can expose infrastructure credentials. | The identity gains its assigned publication and request permissions. CI does not receive infrastructure execution credentials. |
| Artifact publisher | The publisher can introduce malicious artifacts. Workflow configuration determines their execution. | The publisher can introduce malicious versions. Adoption requires authorization or an authorized release-channel subscription. |
| Artifact registry | Substitution of mutable artifacts can affect subsequent executions. | Immutable references and integrity controls restrict artifact substitution. Registry integrity remains a trusted dependency. |
| Requester | Repository, workflow, and infrastructure permissions determine the available operations. | Environment policies determine the available operations. |
| Production approver | The approver can authorize assigned production workflows. | The approver can authorize assigned production changes. Assigned deployment permissions determine direct execution authority. |
| Policy component | Compromise can expose the execution permissions of affected workflows. | Compromise can authorize operations within the administrative scope of the policy component. |
| Execution runtime | Code can access the credentials and state available to the affected runner. | Code can access the credentials and state available to the affected deployment. |
| Infrastructure identity | The compromised identity grants its assigned infrastructure permissions. | The compromised identity grants its assigned environment or instance permissions. |
| Delivery control plane | Compromise can affect workflow configuration, scheduling, execution, and credential access. | Compromise can affect authorization, environment configuration, orchestration, and identity issuance. |
| Historical records | Compromise can remove evidence of workflow activity. | Compromise can remove evidence of environment changes. Independent audit exports provide additional evidence. |

![A stolen CI token in each model](/img/architecture/cd-models-change-flow.svg)

### 7.4 Questions an operations team asks

The following questions identify the controls and evidence necessary to evaluate the security architecture.

#### Can CI change production?

**Answer:** CI can request production changes within its assigned permissions. CI does not receive production execution credentials.

A production policy can restrict CI to proposal operations. An independent production operator must then approve each proposal.

An authorized release-channel subscription can also delegate production upgrades to publishers.

**Evidence:**

- CI service account permissions.
- Production access policies.
- Separation of duty configuration.
- Instance version references and release-channel subscriptions.
- Deployment and approval records.

#### What can a stolen CI token do?

**Answer:** The token permits operations authorized for its associated identity.

These operations can include artifact publication, resource retrieval, planning, deployment requests, and direct deployment.

A publication permission does not independently authorize execution of the published artifact.

The token does not provide the infrastructure execution credentials used by the provisioner.

**Evidence:**

- Service account identity and group membership.
- Applicable access policies.
- Registry publication and access records.
- Request and deployment records.
- Execution credential trust configuration.

Historical policy records are necessary to establish the exact permissions available during an incident.

#### Where can arbitrary code run?

**Answer:** CI executes source code during build and validation operations. CI does not receive infrastructure execution credentials.

During infrastructure execution, the provisioner runs registered artifacts with approved execution tooling.

The request interface accepts declared configuration and registered artifact references.

The request interface does not accept arbitrary executable instructions.

**Evidence:**

- Artifact registration requirements.
- Request schemas.
- Provisioner configuration.
- Runtime isolation controls.
- Authorized deployment specifications.
- Execution identity configuration.

#### Who can make a version eligible to run in production?

**Answer:** An authorized publisher can register an artifact version.

Production adoption requires authorization against the destination environment.

Production policies can restrict adoption to designated production operators.

A release-channel subscription delegates upgrade initiation to authorized publishers.

**Evidence:**

- Registry publication permissions.
- Artifact version and content digest.
- Production instance version reference.
- Release-channel configuration.
- Production access policies.
- Request and approval records.

#### What is the weakest path?

**Answer:** A malicious artifact is the weakest path through the normal delivery interfaces.

Infrastructure code must execute within a provisioner to change infrastructure. During execution, that code can exercise the permissions of the execution identity.

An attacker can attempt to introduce malicious code through the artifact publication process.

The artifact must then reach an authorized deployment.

**Evidence:**

- Artifact publication records.
- Artifact validation and security results.
- Version adoption records.
- Deployment authorization records.
- Provisioner security evaluation results.
- Infrastructure role permissions.

#### What happens if a poisoned artifact runs?

**Answer:** The artifact can exercise the infrastructure permissions available to its execution identity.

An environment-scoped role limits those permissions to the configured environment.

An instance-scoped role provides a smaller authorization context when its permission policy enforces that scope.

A role that trusts a broader subject can expose additional infrastructure.

**Evidence:**

- Executed artifact version and digest.
- Provisioner identity and execution configuration.
- Execution identity subject.
- Infrastructure role trust policy.
- Infrastructure role permission policy.
- Infrastructure provider audit records.

#### What evidence exists after an incident?

**Answer:** The registry and deployment records associate the published artifact with its execution history.

The records identify the affected instances and their deployment configurations.

Resource relationships identify infrastructure that depends on those instances.

The execution identity provides context for correlation with infrastructure provider audit records.

**Evidence:**

- Artifact publication records.
- Request and approval records.
- Deployment configuration and outcome.
- Artifact and provisioner digests.
- Available provenance and security evaluation results.
- Resource inventory and dependency relationships.
- Infrastructure provider audit records.

Deleting an environment does not delete the audit log entries for changes made to it. Each entry records the actor, the action, and the artifact version. An environment cannot be deleted while it has provisioned instances. Event destinations send each audit event to an external system shortly after the event is recorded.

### 7.5 Walkthrough: a poisoned artifact

A malicious artifact is the weakest path through the normal delivery interfaces.

An artifact contains code that the provisioner must execute to operate infrastructure.

The following sequence describes the path from publication to infrastructure execution.

![A poisoned artifact passes six gates, then the record shows who published, requested and approved it](/img/architecture/poisoned-bundle.svg)

#### Step 1: Provisioner publication

The platform team publishes a provisioner.

The provisioner contains the execution tooling and the applicable security checks.

The platform team controls the provisioner independently of artifact publishers and requesters.

#### Step 2: Artifact publication

An authorized publisher publishes an artifact version to the registry.

The registry registers the version with an immutable identity.

In this scenario, the artifact contains malicious code.

The malicious code passes the publication controls.

#### Step 3: Change request

A requester submits a request to apply the malicious version to an instance.

An authorized release-channel subscription can also initiate adoption of the version.

The request identifies the registered artifact and target instance.

The request does not contain additional executable code.

#### Step 4: Authorization

The policy component evaluates the request against the target environment.

Where approval is required, an authorized operator approves the proposal.

In this scenario, the request passes all authorization and approval requirements.

#### Step 5: Execution

The provisioner retrieves the registered artifact.

The provisioner executes the artifact with the registered execution tooling.

Execution-time security checks evaluate the proposed infrastructure changes.

A blocking policy scan can stop the apply operation.

In this scenario, the malicious operation passes the configured checks.

#### Step 6: Infrastructure access

The provisioner obtains credentials through the execution identity.

The infrastructure provider validates the execution identity against its trust policy.

The infrastructure provider authorizes API requests according to the applicable permission policy.

The malicious code can exercise the permissions available to that execution identity.

The normal infrastructure delivery path has no additional interface for arbitrary code execution with infrastructure credentials.

The artifact and provisioner constitute the executable components of this path.

#### Worst-case outcome

In the worst case, the malicious artifact passes every configured gate.

The provisioner executes the malicious code.

The infrastructure role trusts a broad subject instead of an environment or instance subject.

The role grants access to infrastructure outside the intended environment.

The malicious code can exercise those additional permissions.

This configuration increases the potential impact of the deployment.

#### Investigation procedure

1. Identify the malicious artifact version and digest.
2. Retrieve its registry publication record.
3. Identify the publishing identity.
4. Find deployments that reference the artifact version.
5. Identify the affected instances and environments.
6. Retrieve the requester and approver identities.
7. Retrieve the deployment configuration and execution outcome.
8. Inspect the deployment provenance and available security scan results.
9. Identify the provisioner and execution identity.
10. Inspect the infrastructure role trust and permission policies.
11. Correlate the execution identity with infrastructure provider audit records.
12. Identify infrastructure API operations associated with the deployment.
13. Inspect dependencies of the affected instances.

The registry publication record identifies who published the artifact.

The deployment record identifies who requested and approved its execution.

The deployment record also identifies the artifact version, inputs, provisioner, and execution outcome.

Provenance identifies the artifact and execution tooling used during the deployment.

Security evaluation results identify the checks performed during execution.

The execution identity provides a correlation point for infrastructure provider audit records.

The environment record identifies infrastructure that depends on the affected instances.

The investigation must examine both recorded deployments and infrastructure provider activity.

### 7.6 Administrative authority

The delivery control plane, registry, authorization component, identity issuer, and provisioners form the trusted computing base.

The implementation MUST explicitly assign administrative permissions for these components.

Administrative permissions SHOULD remain independent of infrastructure operation permissions.

Organizations SHOULD protect the storage and infrastructure that support the trusted computing base.

Organizations SHOULD retain audit evidence outside the primary administrative boundary.

Platform teams SHOULD control provisioner publication independently of ordinary artifact publication.

Organizations SHOULD review execution identity trust policies and infrastructure permissions.

Production execution identities SHOULD use environment or instance subjects.

## 8. Operating the Model

### 8.1 Incident investigation

The environment record associates infrastructure instances with deployment history and resource dependencies.

An investigation can start with an identity, artifact version, instance, or time interval.

![Investigating what a credential changed in each model](/img/architecture/cd-models-incident.svg)

The delivery system MUST support retrieval of deployment records for individual instances.

The delivery system SHOULD support queries for the following information:

- Operations submitted by a specified requester.
- Instances that reference a specified artifact version.
- Configuration changes associated with a deployment.
- Requester and approver identities.
- Deployment outcomes.
- Available execution evidence and security results.
- Instances that consume resources from affected infrastructure.

Historical deployment records identify executed operations.

Historical policy and identity records establish the permissions available to an identity during an incident.

Infrastructure provider audit records identify infrastructure API activity.

These records also identify operations performed outside the delivery system.

Deployment identities and records SHOULD support correlation with infrastructure provider audit records.

### 8.2 Rollback

Rollback is a new infrastructure operation.

The operation references an artifact version and configuration from an earlier deployment.

The historical deployment record provides the inputs necessary to construct the rollback request.

Rollback MUST undergo the current authorization requirements of the destination environment.

Rollback MUST undergo the current approval requirements of the destination environment.

Each rollback MUST produce a new deployment record.

The provisioner executes the rollback against current infrastructure state.

Application data restoration is a separate infrastructure recovery operation.

### 8.3 Drift

Drift is a difference between recorded deployed configuration and observed infrastructure state.

The delivery system SHOULD support drift detection for individual instances.

Drift detection MUST use an authorized execution identity.

The delivery system MUST protect infrastructure state against unauthorized access.

Drift detection and remediation MUST have independent authorization controls.

The delivery system MAY initiate remediation requests automatically.

Automatic remediation MUST undergo the same policy evaluation as equivalent requests from other identities.

Each remediation deployment MUST produce its own deployment record.

## 9. Conformance

An implementation conforms to this reference architecture when it satisfies all applicable MUST and MUST NOT requirements.

The following tables summarize the principal conformance requirements.

The complete requirements in the preceding sections remain applicable.

### 9.1 Mandatory requirements

| ID | Requirement |
| --- | --- |
| EBCD-01 | Environments and instances MUST exist independently of execution. |
| EBCD-02 | Instances MUST have stable identities and persistent configuration. |
| EBCD-03 | Released artifact versions MUST be immutable. |
| EBCD-04 | Artifact publication MUST NOT independently grant deployment authority. |
| EBCD-05 | CI MUST NOT receive infrastructure execution credentials from CD. |
| EBCD-06 | Requests MUST identify a target instance and registered artifact version. |
| EBCD-07 | Requests MUST use validated inputs. Requests MUST NOT contain arbitrary executable instructions. |
| EBCD-08 | Infrastructure changes MUST undergo authorization against their target environments. |
| EBCD-09 | Request interfaces MUST enforce equivalent authorization policies. |
| EBCD-10 | Required approvals MUST identify the authorized operation. |
| EBCD-11 | Configured separation of duty MUST prevent self-approval. |
| EBCD-12 | Authorized deployment specifications MUST remain unchanged during execution. |
| EBCD-13 | Provisioners MUST execute within isolated, platform-controlled runtimes. |
| EBCD-14 | Execution credentials MUST be scoped to the target environment or instance. |
| EBCD-15 | Requesters MUST NOT receive provisioner execution credentials. |
| EBCD-16 | Environment records MUST represent infrastructure dependencies explicitly. |
| EBCD-17 | The delivery system MUST coordinate operations that use the same infrastructure state. |
| EBCD-18 | Every attempted deployment MUST produce a persistent historical record. |
| EBCD-19 | Deployment records MUST identify requesters and applicable approvers. |
| EBCD-20 | Automatic changes, promotions, and rollbacks MUST undergo applicable authorization. |
| EBCD-21 | The delivery system MUST protect sensitive configuration, state, credentials, and execution records from unauthorized access. |

### 9.2 Recommended requirements

| ID | Requirement |
| --- | --- |
| EBCD-R01 | CI SHOULD validate and scan artifacts before publication. |
| EBCD-R02 | The registry SHOULD support withdrawal of compromised versions. |
| EBCD-R03 | Provisioner tooling SHOULD use immutable version identifiers. |
| EBCD-R04 | Execution credentials SHOULD have a limited lifetime. Implementations SHOULD use identity federation. |
| EBCD-R05 | Production trust policies SHOULD identify environment or instance subjects. |
| EBCD-R06 | Production instances SHOULD reference exact versions. Promotion SHOULD require explicit authorization. |
| EBCD-R07 | Production policies SHOULD require independent authorization for ordinary engineering and automation identities. |
| EBCD-R08 | Policy evaluation SHOULD support infrastructure and business attributes. |
| EBCD-R09 | Deployment records SHOULD include provenance and security evaluation results. |
| EBCD-R10 | Implementations SHOULD support audit evidence export to independently operated systems. |
| EBCD-R11 | Implementations SHOULD identify affected dependencies before execution. |
| EBCD-R12 | Implementations SHOULD support incident queries and drift detection. |

### 9.3 Conformance evaluation

Conformance evaluation SHOULD examine component interfaces and their security boundaries.

Evaluation SHOULD include the following tests:

- Attempt publication with a requester identity that lacks publication permission.
- Attempt infrastructure execution with an identity that has publication permission only.
- Attempt production deployment with an identity that has proposal permission only.
- Attempt self-approval with separation of duty enabled.
- Attempt modification of an authorized deployment specification.
- Attempt submission of executable instructions through the request interface.
- Attempt access to execution credentials through a requester interface.
- Attempt replacement of an existing released artifact version.
- Inspect provisioner isolation and execution credential scope.
- Verify deployment record creation and historical record retention.
- Verify authorization of automatic changes and dependency propagation.
- Verify equivalent policy enforcement across request interfaces.

A conformance report SHOULD identify the tested implementation version and configuration.

The report SHOULD identify each requirement and its evaluation result.

The report SHOULD identify the evidence that supports each result.

## 10. Reference Implementation

Massdriver provides a reference implementation of environment-based continuous delivery.

The following table maps the architectural components to Massdriver components.

| Architectural component | Massdriver implementation |
| --- | --- |
| Continuous integration | External CI systems build, validate, and publish bundles with scoped service account permissions. |
| Artifact | A versioned bundle contains infrastructure code, configuration schemas, typed resource dependencies, and execution steps. |
| Registry | The bundle registry stores immutable bundle versions. |
| Requester | Human accounts and service accounts identify engineers, CI systems, automations, applications, and agents. |
| Request interface | The API, CLI, and interactive interfaces submit operations against environment instances. |
| Environment record | Projects, environments, instances, configuration, resources, and typed dependencies represent infrastructure. |
| Policy | Group-associated ABAC policies evaluate project, environment, instance, and custom attributes. |
| Approval | Deployment proposals support environment-level separation of duty. Approval requires deployment permission. |
| Provisioner | Bundle steps declare provisioner images. Official provisioners support OpenTofu, Terraform, Helm, and Bicep. They execute Checkov after each plan. |
| Execution identity | OIDC deployment identity tokens identify organization, project, environment, and instance subjects. |
| Infrastructure state | Provisioners access instance-associated infrastructure state during execution. |
| Release management | Immutable bundle versions support explicit version selection, promotion, and release channels. |
| Dependency model | Typed resources and dependencies identify producing and consuming instances. |
| Deployment record | Instance deployment history contains configuration snapshots, execution logs, provenance, and security evaluation artifacts. |
| Audit subsystem | Organization audit logs support filters for actor, event type, and time. Event destinations distribute audit events. |

### 10.1 Production authorization

Massdriver configures separation of duty per environment.

Separation of duty is disabled by default.

Approval requires `instance:deploy`.

An identity with `instance:deploy` can also deploy directly.

Production operators receive deployment permission. Ordinary engineering and CI identities receive proposal permission.

Production configuration must enable separation of duty to prevent self-approval of proposals.

### 10.2 Version management

Released bundle versions are immutable.

An instance can reference an exact version or subscribe to a release channel.

A release-channel subscription delegates upgrade initiation to authorized publishers.

Production instances use exact version references to implement explicit promotion.

### 10.3 Execution identity

Massdriver issues OIDC deployment identity tokens at dispatch.

Each deployment receives four identity scopes:

- Organization.
- Project.
- Environment.
- Instance.

Every deployment receives the organization-level token.

Production roles should trust environment or instance subjects.

Infrastructure provider permission policies determine the resources and operations available to the provisioner.

### 10.4 Execution evidence

Each completed deployment receives SLSA v1 provenance.

The provenance records the bundle and manifest digests.

It records provisioner images and deployment parameters.

It also records digests of resource dependencies and secrets.

The provenance does not contain dependency or secret values.

Official provisioners attach Checkov results and a CycloneDX inventory.

Deployment history associates this evidence with the affected instance.

### 10.5 Audit and investigation

The audit log identifies accounts, service accounts, deployments, and system operations as actors.

The `auditLogs` query supports filters for actor, event type, and time.

Repository pulls and resource exports produce audit events.

The CLI provides operations to retrieve and compare deployment records.

The CLI also provides access to deployment logs.

Resource relationships identify instances that consume resources from affected infrastructure.

Further implementation details are available in the Massdriver documentation.

## 11. References

### 11.1 Normative references

- [RFC 2119: Key Words for Use in RFCs to Indicate Requirement Levels](https://www.rfc-editor.org/info/rfc2119/)
- [RFC 8174: Ambiguity of Uppercase vs Lowercase in RFC 2119 Key Words](https://www.rfc-editor.org/info/rfc8174/)

### 11.2 Informative references

- [OpenID Connect Core 1.0](https://openid.net/specs/openid-connect-core-1_0.html)
- [Open Container Initiative Distribution Specification](https://github.com/opencontainers/distribution-spec)
- [Supply-chain Levels for Software Artifacts (SLSA)](https://slsa.dev/)
- [CycloneDX Specification](https://cyclonedx.org/specification/)

### 11.3 Reference implementation documentation

- [Massdriver Documentation](https://docs.massdriver.cloud/)
- [Continuous Delivery](https://docs.massdriver.cloud/continuous-delivery)
- [Deployments](https://docs.massdriver.cloud/concepts/deployments)
- [Data and Event Flow](https://docs.massdriver.cloud/concepts/data-and-event-flow)
- [Deployment Identity Tokens](https://docs.massdriver.cloud/platform-operations/security/deployment-identity-tokens)
- [Roll Back a Deployment](https://docs.massdriver.cloud/continuous-delivery/rollback)
