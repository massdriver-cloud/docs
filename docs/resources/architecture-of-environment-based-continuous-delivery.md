---
id: architecture-of-environment-based-continuous-delivery
slug: /resources/architecture-of-environment-based-continuous-delivery
title: Architecture of Environment-Based Continuous Delivery
sidebar_label: Environment-Based CD Architecture
description: A reference architecture for environment-based continuous delivery, compared with pipeline-based delivery, with Massdriver as the reference implementation.
image: /img/og/architecture-of-environment-based-continuous-delivery.png
---

## Abstract

This document defines a reference architecture for environment-based continuous delivery (CD), a delivery model in which environments are persistent, addressable objects with configuration, state, resource relationships, access policies, and deployment histories.

The architecture separates the publication of infrastructure artifacts, the authorization of infrastructure changes, and the execution of those changes into distinct responsibilities with independent trust boundaries.

Requesters submit operations against an environment. A delivery system evaluates those operations against the environment's policies and executes authorized changes using a platform-maintained runtime with an environment-scoped execution identity.

This document describes the components of the architecture, their composition, deployment lifecycle, security properties, operational characteristics, and conformance requirements. It compares the model with pipeline-based continuous delivery and identifies Massdriver as a reference implementation.

## Status

Version: 0.1

Date: December 2026

Status: Draft reference architecture

This document defines a logical architecture. Component boundaries represent distinct responsibilities and security principals. Implementations determine their physical deployment topology, storage systems, transport protocols, and execution technologies.

The key words MUST, MUST NOT, REQUIRED, SHALL, SHALL NOT, SHOULD, SHOULD NOT, RECOMMENDED, MAY, and OPTIONAL in this document are interpreted according to BCP 14, RFC 2119 and RFC 8174, when written in uppercase.

## 1. Terminology

**Environment**

A persistent representation of infrastructure and applications operating within a defined operational and security context. An environment contains instances, configuration, resource relationships, policies, and deployment history.

**Instance**

An individually addressable occurrence of an infrastructure or application component within an environment. An instance references an artifact version, accepts configuration, consumes dependencies, and maintains deployment state.

**Artifact**

An immutable, versioned unit of deployable software or infrastructure code. An artifact includes or references the schemas and execution requirements necessary to instantiate it.

**Registry**

A service responsible for storing, identifying, distributing, and managing the availability of registered artifact versions.

**Requester**

An authenticated identity that submits operations against the delivery system. Requesters include engineers, CI systems, automations, business applications, and AI agents.

**Request**

A declaration of an intended infrastructure operation against a specific instance, identifying a registered artifact version and its associated configuration.

**Policy**

A rule governing whether an identity is authorized to perform an operation against an environment, instance, or resource.

**Approval**

An authorization decision made by an eligible identity against a specific proposed change.

**Provisioner**

A platform-maintained execution runtime responsible for applying an authorized operation using registered artifacts, approved execution tooling, and deployment-scoped credentials.

**Execution identity**

An identity representing the infrastructure context of a deployment, used to obtain or exercise permissions within a cloud provider or other infrastructure provider.

**Deployment record**

A durable record of an attempted infrastructure operation, including its target, artifact version, configuration, requesting identity, authorization decisions, execution evidence, and outcome.

## 2. The Pipeline Model

Pipeline-based continuous delivery represents delivery as a sequence of executable jobs. These jobs define the steps necessary to retrieve code, resolve configuration, acquire credentials, execute infrastructure tooling, and report results.

A typical pipeline-based delivery system consists of:

- A source repository containing infrastructure code and workflow definitions.
- A workflow engine that schedules jobs in response to events.
- A runner that executes repository-defined instructions.
- A secret store or identity federation mechanism accessible to eligible jobs.
- Infrastructure state accessible to the runner.
- External infrastructure providers.
- Job logs and execution history.

![Pipeline reference model: branch code enters a runner that holds credentials for every environment](/img/architecture/pipeline-reference-model.svg)

The runner performs the infrastructure operation. Consequently, it must receive credentials sufficient to execute that operation against the target environment.

A runner authorized to deploy to multiple environments receives the corresponding credentials during its executions. The code executing within a job operates within the permissions granted by those credentials.

This composition places credential access and repository-controlled code execution within the same execution boundary. A conventional CI/CD pipeline is effectively a secret store that also runs untrusted code.

Security controls such as protected branches, restricted deployment jobs, isolated runners, and workload identity federation constrain when that code receives credentials. Their effectiveness depends on the configuration of the workflow system and the associated identity trust policies.

### 2.1 Environment representation

The pipeline describes the procedure used to change infrastructure. The environment exists outside that procedure.

Configuration, infrastructure state, dependency relationships, access policies, and deployment history reside in separate systems. Their relationships are established through workflow logic, naming conventions, external configuration, and infrastructure tooling.

The pipeline must resolve this information during execution.

### 2.2 Authorization

Authorization is distributed across repository permissions, workflow configuration, runner access, secret availability, and infrastructure provider IAM policies.

An organizational requirement such as independent approval of production changes must be translated into controls governing the relevant workflows and identities.

Where repositories independently define delivery behavior, the organization must maintain these controls across those repositories.

### 2.3 Operational history

The primary execution record is the job run.

Determining the infrastructure affected by a job requires correlating the execution record with its source revision, configuration, infrastructure state, and provider activity.

The job history describes the execution of a procedure. Additional records and relationships are required to establish the operational history of an environment.

## 3. The Environment Model

Environment-based continuous delivery represents the infrastructure being operated as a persistent model.

The environment is addressable independently of any execution. Its instances, configuration, dependencies, artifact versions, and deployment histories exist before and after a deployment.

A change is an operation against this model.

The architecture consists of the following logical components:

- A CI system responsible for building and publishing artifacts.
- A registry responsible for artifact storage and distribution.
- Requesters responsible for declaring intended changes.
- An environment record responsible for representing infrastructure.
- A policy and approval subsystem responsible for authorization.
- A provisioner responsible for executing authorized changes.
- An infrastructure provider responsible for enforcing execution identity permissions.
- A deployment record subsystem responsible for retaining execution history.

![Environment reference model: requesters, control plane, execution and cloud, with the interfaces between them](/img/architecture/environment-reference-model.svg)

The architecture establishes independent trust boundaries around artifact publication, change authorization, and infrastructure execution.

The environment model provides the common context through which those responsibilities compose.

A request identifies the infrastructure being changed. Authorization evaluates that infrastructure and the requesting identity. Execution receives an authorized configuration and a corresponding infrastructure identity. The resulting deployment record is associated with the affected instance.

The environment remains addressable throughout this process.

## 4. Separation of Responsibilities

Each architectural responsibility MUST have one authoritative owner.

Components MUST expose explicit interfaces through which other components invoke their responsibilities. A component MUST NOT inherit another component's privileges solely because it interacts with that component.

A physical service MAY implement multiple logical responsibilities. Incompatible privileges MUST remain separated through independently enforced authorization and execution boundaries.

For example, a CI system MAY publish an artifact and request a deployment. Publication and deployment authorization remain distinct permissions.

![Responsibility matrix: the runner holds seven of eight responsibilities; the environment model gives each to one component](/img/architecture/responsibility-matrix.svg)

### 4.1 Continuous Integration

**Responsibilities**

Build, test, validate, package, and publish artifacts.

CI is responsible for establishing the contents of an artifact before it becomes available to the delivery system.

**Inputs**

- Source code and build configuration.
- Build dependencies and tooling.
- Artifact publication credentials.

**Outputs**

- Versioned artifacts.
- Build and test results.
- Available publication evidence.

**Requirements**

- CI MUST authenticate to the registry using publication-scoped credentials.
- CI MUST publish artifacts under identifiable versions.
- CI MUST NOT receive the infrastructure execution credentials used by CD.
- CI SHOULD perform artifact validation, dependency analysis, and security scanning before publication.
- CI SHOULD produce artifact provenance.
- CI MAY submit infrastructure change requests using independently assigned requester permissions.

**Prohibited responsibilities**

CI MUST NOT acquire infrastructure execution authority as a consequence of artifact publication.

Publishing an artifact MUST NOT implicitly grant permission to execute it against an environment.

### 4.2 Registry

**Responsibilities**

Maintain the identity, contents, availability, and distribution of registered artifacts.

**Inputs**

- Published artifacts.
- Version identifiers and artifact metadata.
- Authorized publication and retrieval requests.

**Outputs**

- Immutable artifact versions.
- Artifact metadata and content digests.
- Artifact availability information.

**Requirements**

- The registry MUST preserve the immutability of released artifact versions.
- A published version MUST resolve to the same artifact contents throughout its lifetime.
- Publication and retrieval MUST require appropriate authorization.
- The registry SHOULD support withdrawing compromised or otherwise unsuitable versions from future deployments.
- The registry SHOULD preserve historical artifact identity when a version is withdrawn.
- The registry MAY expose release channels that resolve to registered versions.

**Prohibited responsibilities**

The registry MUST NOT authorize infrastructure changes.

It MUST NOT replace the contents of an existing released version or grant infrastructure execution credentials to publishers.

### 4.3 Requester

**Responsibilities**

Declare intended operations against the environment model.

A requester represents the person or software initiating a change.

**Inputs**

- An authenticated requester identity.
- An environment and instance identifier.
- A registered artifact version.
- Typed configuration inputs and dependency references.
- An intended operation.

**Outputs**

- An authenticated change request.
- A request identifier or corresponding proposal.

**Requirements**

- A requester MUST identify the target instance and intended artifact version.
- Requests MUST conform to the schemas associated with their artifacts.
- Requesters MUST authenticate using independently revocable identities.
- Requesters MUST NOT supply arbitrary executable code through the change request interface.
- Requesters MUST NOT supply infrastructure execution credentials through that interface.
- Requesters SHOULD receive permissions scoped to their operational responsibilities.
- Requesters MAY submit changes through interactive interfaces, APIs, CI integrations, or automation systems.

**Prohibited responsibilities**

A requester MUST NOT determine the execution identity or bypass the authorization process.

A request expresses an intended operation. Its execution remains the responsibility of the delivery system.

### 4.4 Environment Record

**Responsibilities**

Maintain the authoritative delivery model for an environment and its instances.

**Inputs**

- Registered artifact references.
- Instance configuration.
- Typed resource relationships.
- Authorized changes.
- Deployment outcomes.
- Environment policy associations.

**Outputs**

- Addressable infrastructure instances.
- Validated configuration.
- Resolved dependencies.
- Current and historical deployment information.
- Authorization context.

**Requirements**

- The environment record MUST persist independently of deployment execution.
- Each instance MUST have a stable identity within its environment.
- The record MUST associate instances with their artifact versions and configuration.
- Infrastructure relationships MUST be represented explicitly.
- Dependency relationships MUST identify their producing and consuming instances.
- The record MUST distinguish intended configuration from successfully deployed configuration.
- The environment MUST reference the policies and execution identities applicable to its instances.
- Sensitive configuration and resource data MUST be protected against unauthorized retrieval.

**Prohibited responsibilities**

Updating the environment record MUST NOT bypass infrastructure change authorization.

The record MUST NOT grant execution credentials to identities authorized only to inspect or modify configuration.

### 4.5 Policy and Approval

**Responsibilities**

Determine whether a requested operation is authorized against its target environment.

**Inputs**

- The authenticated requester.
- The requested operation.
- Target environment and instance attributes.
- Artifact and configuration information.
- Applicable access policies and approval requirements.

**Outputs**

- An authorization decision.
- A pending proposal, where approval is required.
- An approval or rejection record.
- An authorized deployment specification.

**Requirements**

- Every infrastructure change request MUST undergo authorization.
- Authorization MUST evaluate the target infrastructure and requesting identity.
- Equivalent requests MUST undergo equivalent policy evaluation regardless of their origin.
- An environment MUST support independently defined access policies.
- Where approval is required, the approval MUST identify the change being authorized.
- Where separation of duty is enabled, the requesting identity MUST NOT approve its own proposal.
- The approved deployment specification MUST remain stable throughout execution.
- Policy enforcement SHOULD support infrastructure attributes and organizational classifications.
- Production environments SHOULD require independent authorization for changes initiated by ordinary engineering and automation identities.

**Prohibited responsibilities**

Policy and approval components MUST NOT execute infrastructure code.

An approval MUST NOT authorize unrelated modifications to the approved deployment specification.

### 4.6 Provisioner

**Responsibilities**

Execute authorized infrastructure operations using platform-maintained tooling.

**Inputs**

- An authorized deployment specification.
- A registered artifact.
- Validated parameters and resource connections.
- Approved execution tooling.
- Infrastructure state.
- Deployment-scoped execution credentials.

**Outputs**

- Execution results and logs.
- Updated infrastructure state.
- Resource outputs.
- Security evaluation results.
- Deployment evidence.

**Requirements**

- A provisioner MUST execute only authorized deployment specifications referencing registered artifact versions.
- Execution tooling MUST be governed independently of the requester.
- The provisioner MUST obtain execution credentials appropriate to the target environment or instance.
- The provisioner MUST NOT expose those credentials to the requester.
- Execution MUST occur within an isolated runtime.
- Execution-time policy checks MUST be enforced according to platform-defined configuration.
- Provisioner images and tools SHOULD be versioned and referenced by immutable identifiers.
- Credentials SHOULD be short-lived and acquired at execution time.
- Concurrent operations against the same infrastructure state MUST be coordinated.

**Prohibited responsibilities**

A provisioner MUST NOT authorize its own deployment.

An artifact MUST NOT acquire unrestricted control over the execution infrastructure or disable required security checks.

### 4.7 Execution Identity and Infrastructure Provider

**Responsibilities**

Establish and enforce the infrastructure permissions available to an authorized deployment.

**Inputs**

- The deployment's execution identity.
- Infrastructure provider trust configuration.
- Infrastructure provider permission policies.
- Requested infrastructure API operations.

**Outputs**

- Execution credentials or authenticated sessions.
- Infrastructure authorization decisions.
- Infrastructure API results and audit events.

**Requirements**

- Execution identities MUST represent an environment or instance security context.
- Infrastructure permissions MUST be scoped to that context.
- The infrastructure provider MUST independently enforce its permission policies.
- The authority to request a deployment MUST NOT imply authority to authenticate directly to the infrastructure provider.
- Execution identities SHOULD use workload identity federation and short-lived credentials.
- Production trust policies SHOULD use environment-level or instance-level identity subjects.

**Prohibited responsibilities**

Infrastructure access MUST NOT be granted solely on the basis of the source repository or branch from which a deployment request originated.

### 4.8 Deployment Record

**Responsibilities**

Preserve the identity, authorization context, configuration, and outcome of infrastructure operations.

**Inputs**

- Request and approval information.
- Authorized deployment specifications.
- Artifact identifiers.
- Execution results and evidence.
- Resource and state changes.

**Outputs**

- Durable deployment history.
- Audit events.
- Execution evidence.
- Queryable associations between deployments and infrastructure instances.

**Requirements**

- Every attempted deployment MUST have a durable record.
- Records MUST identify the target instance, requester, artifact version, configuration, and outcome.
- Approval records MUST identify the approving identity where approval was required.
- Historical deployment records MUST NOT be overwritten by subsequent deployments.
- Records MUST protect sensitive values from unauthorized disclosure.
- Records SHOULD include artifact digests, execution tooling identity, and available security results.
- Records SHOULD be exportable to independently operated audit systems.

**Prohibited responsibilities**

A deployment record MUST NOT independently initiate or authorize infrastructure operations.

## 5. Composition

The components compose into four principal paths: publication, request, execution, and recording.

![The same commit in both models](/img/architecture/cd-models-side-by-side.svg)

### 5.1 Publication path

CI publishes an artifact through the registry interface.

The registry authenticates the publisher, validates publication requirements, and registers an immutable version.

The publication path terminates at the registry. Adoption of that version by an environment is a separate operation, governed by explicit authorization or a previously authorized release-channel subscription.

### 5.2 Request path

A requester submits an operation through the environment interface.

The delivery system resolves the target instance, validates its inputs, identifies the registered artifact, and evaluates the applicable policies.

Requests requiring approval become proposals. Authorized requests produce deployment specifications eligible for execution.

### 5.3 Execution path

The deployment specification is dispatched to a provisioner.

The provisioner retrieves the registered artifact and obtains an execution identity associated with the target infrastructure. It executes the operation using the applicable configuration and state.

The infrastructure provider evaluates the resulting API operations against its own permission policies.

### 5.4 Record path

Execution produces a deployment outcome, resource outputs, and associated evidence.

The delivery system associates these records with the target instance and updates its deployed configuration and resource relationships.

Audit events make the operation visible to external consumers.

The interfaces MUST preserve the identities and relationships necessary to correlate these paths.

## 6. Lifecycle Flows

### 6.1 Artifact publication

The publication lifecycle establishes a stable identity for deployable code.

![Artifact lifecycle: an immutable version published to the registry and adopted by each environment by channel or promotion](/img/architecture/artifact-lifecycle.svg)

1. CI builds and validates an artifact.
2. CI authenticates to the registry.
3. The registry registers an immutable version.
4. The version becomes available to eligible environments.
5. The registry exposes its metadata and availability.

Artifact publication MUST preserve the distinction between availability and adoption.

Development versions MAY be published at higher frequency than stable releases. Each published development version MUST retain its own immutable identity.

### 6.2 Production change with separation of duty

![Sequence of one production change in each model](/img/architecture/change-sequence.svg)

1. A requester identifies a production instance and submits a change.
2. The delivery system validates its configuration and artifact reference.
3. Policy evaluation determines that the request requires approval.
4. An independently authorized operator approves the proposal.
5. The deployment system dispatches the authorized configuration.
6. The provisioner obtains the applicable execution credentials and performs the operation.
7. The delivery system records the outcome against the instance.

Where separation of duty is required, the authorization model MUST prevent the proposer from approving their own request.

Direct deployment permission and proposal permission MUST be independently assignable. Where approval authority also grants direct deployment authority, that permission MUST be restricted to the designated production operators.

The approved artifact version and configuration MUST remain fixed after authorization. Execution credentials SHOULD be resolved at dispatch.

### 6.3 Promotion across environments

Promotion changes the artifact version or configuration associated with an instance in a destination environment.

![Promotion: rerunning a script per environment versus promoting one pinned version](/img/architecture/cd-models-promotion.svg)

A version successfully deployed in development becomes eligible for adoption by staging and production.

Each environment retains its own execution identity, configuration, dependencies, and access policies.

Promotion MUST reference an existing registered artifact version. Promotion MUST undergo authorization against the destination environment.

Release channels MAY automatically adopt matching artifact versions. Subscribing an instance to a release channel delegates upgrade initiation to publishers authorized for that channel.

The scope of this delegation MUST be explicit and governed by policy.

Production instances SHOULD pin exact artifact versions and promote those versions through explicit destination authorization.

### 6.4 Dependency propagation

An instance MAY produce resources consumed by other instances.

For example, a database instance produces connection information consumed by application instances. Replacing the database can change the information required by those applications.

![Dependency propagation after an upstream change in each model](/img/architecture/dependency-propagation.svg)

The delivery system maintains the dependency relationship and identifies affected consumers when a resource changes.

Dependency propagation MUST preserve resource type compatibility.

An operation initiated by a dependency change MUST undergo the applicable authorization and approval process for its target.

Implementations SHOULD identify affected consumers before executing changes to upstream infrastructure.

Implementations MAY automate downstream redeployments through explicitly authorized policies.

Each resulting deployment MUST receive its own deployment record.

## 7. Security Model

The security model follows from the separation of publication, authorization, and execution.

An identity authorized to perform one responsibility receives the privileges necessary for that responsibility.

Infrastructure credentials become available only within the execution boundary of an authorized deployment.

### 7.1 Trust boundaries

The primary trust boundaries are:

- Between CI and the artifact registry.
- Between requesters and the environment interface.
- Between the environment model and authorization subsystem.
- Between authorized deployment specifications and provisioners.
- Between provisioners and infrastructure providers.
- Between operational components and historical deployment records.

An infrastructure provider evaluates the identity associated with a deployment.

In a conventional pipeline federation model, the trust subject identifies a repository, branch, workflow, or related CI execution context.

In environment-based delivery, the trust subject identifies the environment or instance being operated.

![Cloud trust subjects: a repository and ref versus an environment](/img/architecture/trust-subject-comparison.svg)

This establishes infrastructure trust independently of the source of a change request.

### 7.2 Security invariants

The following invariants MUST hold for a conforming implementation:

1. Requesters do not receive infrastructure execution credentials through the delivery system.
2. Infrastructure execution references registered, immutable artifact versions.
3. Infrastructure changes require authorization against their target environment.
4. Execution credentials are scoped to the applicable environment or instance.
5. Publishing an artifact does not independently authorize its execution.
6. Required approvals are associated with the specific operation being authorized.
7. Every attempted infrastructure change produces a durable deployment record.
8. The requester and any required approving identity remain identifiable.
9. Changing the request origin does not bypass environment policy.

![Outcomes when each component is compromised in each model](/img/architecture/blast-radius.svg)

### 7.3 Compromise scenarios

The following table compares the authority available following compromise of a component in each architecture.

The pipeline column describes a conventional repository-driven delivery system. Its effective permissions follow from the configured workflow, runner, and infrastructure trust policies.

| Compromised component | Pipeline-based delivery | Environment-based delivery |
| --- | --- | --- |
| Source repository | Repository-controlled instructions become eligible for execution in configured runners. | Compromised code must become a registered artifact before it is eligible for deployment. |
| CI identity | The identity gains its assigned workflow privileges and potential access to runner-held infrastructure credentials. | The identity gains its assigned publication and request privileges. Infrastructure execution credentials remain outside CI. |
| Artifact publisher | A malicious artifact can enter the delivery supply chain. Workflow behavior determines where it executes. | A malicious immutable version can enter the registry. Adoption requires explicit authorization or an authorized release-channel subscription. |
| Artifact registry | Artifact substitution can affect workflows consuming mutable references. | Integrity controls and immutable artifact references constrain substitution. Registry integrity remains a trusted dependency. |
| Requester | Available repository, workflow, and infrastructure permissions determine the reachable operations. | The compromised identity can perform operations authorized by its environment access policies. |
| Production approver | The identity can authorize the workflows and environments assigned to it. | The identity can authorize the production operations assigned to it. Direct deployment authority follows its assigned permissions. |
| Policy subsystem | Compromise of workflow authorization can expose the execution privileges available to affected jobs. | Compromise of the authorization subsystem can admit unauthorized deployment specifications within its administrative scope. |
| Execution runtime | Arbitrary code obtains access to credentials and state available to the affected runner. | Arbitrary code obtains access to credentials and state available to the affected deployment runtime. Scope follows the execution identity and runtime isolation. |
| Infrastructure identity | The compromised identity grants the cloud permissions assigned to the corresponding role. | The compromised identity grants the cloud permissions assigned to the environment or instance role. |
| Delivery control plane | Compromise can affect workflow scheduling, execution, credentials, and configuration under its control. | Compromise can affect authorization, environment configuration, deployment orchestration, and identity issuance under its control. |
| Historical records | Compromise can obstruct reconstruction of workflow activity. | Compromise can obstruct reconstruction of environment changes. Independent audit exports preserve additional evidence. |

![A stolen CI token in each model](/img/architecture/cd-models-change-flow.svg)

### 7.4 Administrative authority

The delivery control plane, registry, authorization subsystem, identity issuance infrastructure, and execution tooling form the trusted computing base.

Administrative permissions over these components MUST be explicitly assigned.

The authority to operate infrastructure through the delivery system SHOULD remain separate from the authority to administer the delivery system itself.

Organizations SHOULD independently protect the storage and infrastructure supporting these components and retain audit evidence outside their primary administrative boundary.

## 8. Operating the Model

### 8.1 Incident investigation

The environment model provides a persistent association between infrastructure, deployment activity, and resource dependencies.

An investigation begins with an identity, artifact version, instance, or time interval.

![Investigating what a credential changed in each model](/img/architecture/cd-models-incident.svg)

The delivery system MUST support retrieval of deployment records associated with individual instances.

Implementations SHOULD support investigation through queries that identify:

- Operations initiated by a specified requester.
- Environments and instances running a specified artifact version.
- Configuration changes associated with a deployment.
- Requesters and approving identities.
- Execution outcomes and available security evidence.
- Infrastructure consuming resources produced by affected instances.

Historical records provide evidence of executed operations. Establishing the complete historical authority of an identity also requires retained policy and identity configuration.

Cloud-native audit records provide evidence of infrastructure API activity, including operations performed outside the delivery system.

Deployment identities and execution records SHOULD provide sufficient context to correlate delivery activity with infrastructure provider audit records.

### 8.2 Rollback

Rollback is a new infrastructure operation referencing a previous deployment's artifact version and configuration.

The historical deployment record supplies the configuration required to construct the rollback request.

A rollback MUST undergo the current authorization and approval requirements of its destination environment.

It MUST produce a new deployment record.

Rollback operates against current infrastructure state. Restoration of application data remains a separate operation governed by the infrastructure's recovery procedures.

### 8.3 Drift

Drift is a difference between recorded deployed configuration and observed infrastructure state.

The delivery system SHOULD support detecting drift against an instance's deployed configuration.

Drift detection operations MUST use appropriately authorized execution identities. Access to infrastructure state MUST be treated as access to potentially sensitive infrastructure data.

Detection and remediation MUST remain independently authorizable operations.

Implementations MAY initiate remediation requests automatically. Automated remediation MUST undergo the same policy evaluation as equivalent requests from other identities.

## 9. Conformance

An implementation conforms to this reference architecture when it satisfies all applicable MUST and MUST NOT requirements defined in this document.

The following checklist summarizes the principal conformance criteria.

### 9.1 Mandatory requirements

| ID | Requirement |
| --- | --- |
| EBCD-01 | Environments and instances MUST exist independently of execution. |
| EBCD-02 | Instances MUST have stable identities and persistent configuration. |
| EBCD-03 | Released artifact versions MUST be immutable. |
| EBCD-04 | Artifact publication MUST NOT independently grant deployment authority. |
| EBCD-05 | CI MUST NOT receive infrastructure execution credentials used by CD. |
| EBCD-06 | Change requests MUST identify a target instance and registered artifact version. |
| EBCD-07 | Requests MUST use validated inputs and MUST NOT carry arbitrary executable instructions. |
| EBCD-08 | All infrastructure changes MUST undergo environment-aware authorization. |
| EBCD-09 | Authorization MUST be enforced consistently across request interfaces. |
| EBCD-10 | Required approvals MUST identify the operation being authorized. |
| EBCD-11 | Configured separation of duty MUST prevent self-approval. |
| EBCD-12 | Approved deployment specifications MUST remain stable. |
| EBCD-13 | Provisioners MUST execute within isolated, platform-governed runtimes. |
| EBCD-14 | Execution credentials MUST be scoped to the target infrastructure. |
| EBCD-15 | Requesters MUST NOT receive provisioner execution credentials. |
| EBCD-16 | Infrastructure dependencies MUST be represented explicitly. |
| EBCD-17 | Operations sharing infrastructure state MUST coordinate execution. |
| EBCD-18 | Every attempted deployment MUST produce a durable historical record. |
| EBCD-19 | Deployment records MUST identify requesters and required approvers. |
| EBCD-20 | Automated changes, promotions, and rollbacks MUST undergo applicable authorization. |
| EBCD-21 | Sensitive configuration, state, credentials, and execution records MUST be protected from unauthorized access. |

### 9.2 Recommended requirements

| ID | Requirement |
| --- | --- |
| EBCD-R01 | CI SHOULD validate and scan artifacts before publication. |
| EBCD-R02 | Registries SHOULD support withdrawal of compromised versions. |
| EBCD-R03 | Provisioner tooling SHOULD use immutable version references. |
| EBCD-R04 | Execution credentials SHOULD be short-lived and obtained through federation. |
| EBCD-R05 | Production cloud trust SHOULD be scoped to environments or instances. |
| EBCD-R06 | Production instances SHOULD pin artifact versions and promote explicitly. |
| EBCD-R07 | Production change policies SHOULD require independent authorization. |
| EBCD-R08 | Policy evaluation SHOULD support infrastructure and business attributes. |
| EBCD-R09 | Deployment records SHOULD include provenance and security evaluation evidence. |
| EBCD-R10 | Audit evidence SHOULD be exportable to independently operated systems. |
| EBCD-R11 | Dependency impact SHOULD be discoverable before execution. |
| EBCD-R12 | Implementations SHOULD support incident queries and drift detection. |

Conformance evaluation SHOULD include inspection of component interfaces, credential flows, authorization behavior, execution isolation, artifact immutability, and retained deployment records.

## 10. Reference Implementation

Massdriver implements environment-based continuous delivery using a persistent environment model, an immutable bundle registry, attribute-based access control, and isolated infrastructure provisioners.

The following table maps the logical components defined in this document to their corresponding Massdriver components.

| Architectural component | Massdriver implementation |
| --- | --- |
| Continuous integration | External CI systems build, validate, and publish bundles using scoped service accounts. |
| Artifact | A versioned bundle containing infrastructure code, configuration schemas, typed resource dependencies, and declared execution steps. |
| Registry | The immutable bundle registry. |
| Requester | Human accounts and service accounts used by CI, automations, API clients, and agents. |
| Request interface | Massdriver API, CLI, and interactive interfaces operating against environment instances. |
| Environment record | Projects, environments, instances, configuration, resources, and typed connections. |
| Policy | Group-associated ABAC policies evaluated against project, environment, instance, and custom attributes. |
| Approval | Deployment proposals and environment-level separation of duty, with approval requiring deployment permission. |
| Provisioner | Platform-maintained execution images declared by bundle steps. Official provisioners support OpenTofu, Terraform, Helm, and Bicep, with Checkov evaluation after each plan. |
| Execution identity | OIDC deployment identity tokens representing organization, project, environment, and instance subjects. Environment-level or instance-level trust provides scoped production identities. |
| Infrastructure state | Instance-associated state accessed during provisioner execution. |
| Release management | Immutable bundle versions, explicit version selection, promotion, and release channels. |
| Dependency model | Typed resources and connections between producing and consuming instances. |
| Deployment record | Per-instance deployment history, configuration snapshots, execution logs, provenance, and security evaluation artifacts. |
| Audit subsystem | Organization audit logs with actor, event type, and time filters, and configurable event destinations. |

The reference implementation supports different authorization and execution configurations.

Separation of duty is configured per environment and is disabled by default. Production authorization requires assigning proposal and deployment permissions to the appropriate identities.

Release-channel subscriptions delegate upgrade initiation to authorized publishers. Explicit version selection establishes independently authorized promotion.

Cloud trust configuration determines the infrastructure permissions available to each deployment. Production deployments use environment-scoped or instance-scoped identities and corresponding provider permission policies to satisfy the execution identity requirements of this architecture.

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
