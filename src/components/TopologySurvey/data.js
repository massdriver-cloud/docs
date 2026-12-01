const T = "/continuous-delivery/topologies";

export const CANVASES = {
  organization: {
    label: "Things the company has one of",
    detail: "Root DNS zone, SSO roles, container registry, CI runners, audit log archive",
    name: "Organization",
    to: `${T}/canvas-design#organization`,
    diagram: "organization",
    perCopy: "Organization",
    environments: "One, such as `global`.",
    connects:
      "Other projects use its resources by remote reference. Anything every environment needs, such as the registry, is set as an environment default in each of them.",
  },
  network: {
    label: "Networks",
    detail: "VPCs or VNets, private DNS zones, VPNs and interconnects",
    name: "Network",
    to: `${T}/canvas-design#network`,
    diagram: "network",
    perCopy: "Region and account tier",
    environments:
      "One per region, split by account tier: `nonuseast`, `produseast`, `prodeuwest`. Dev and staging share the non-production network. A transit hub is its own project.",
    connects: "Each network is the environment default in the environments deployed into it.",
  },
  compute: {
    label: "Clusters",
    detail: "Kubernetes or container service clusters, ingress, cert-manager, external-dns",
    name: "Compute Platform",
    to: `${T}/canvas-design#compute-platform`,
    diagram: "compute-platform",
    perCopy: "Network",
    environments:
      "The same as the network when each network has one cluster. More when a network holds several clusters. One team owning both can merge it with the network project.",
    connects: "The cluster is an environment default for application environments. Add-ons are linked to the cluster on this canvas.",
  },
  shared: {
    label: "Shared services",
    detail: "Event bus, observability backend, secrets store, a database several services use",
    name: "Shared Services",
    to: `${T}/canvas-design#shared-services`,
    diagram: "shared-services",
    perCopy: "Account tier, or region and tier",
    environments: "One per account tier, or one per region and tier when traffic has to stay in its region.",
    connects:
      "Environment default when an environment has exactly one of the resource type. Remote reference when a consumer has to pick one, such as a specific database.",
  },
  edge: {
    label: "Edge",
    detail: "CDN, WAF, global load balancer or failover routing, public DNS records",
    name: "Edge",
    to: `${T}/canvas-design#edge`,
    diagram: "edge",
    perCopy: "Stage",
    environments: "One per stage. One production edge, however many regions sit behind it.",
    connects:
      "It consumes and is not consumed. Its instances hold remote references to the application environments behind it, so it is the traffic switch for blue/green and failover.",
  },
  application: {
    label: "A service or product",
    detail: "APIs, workers, jobs, and the databases, caches and queues only they use",
    name: "Application",
    to: `${T}/canvas-design#application`,
    diagram: "application",
    perCopy: "Stage, and region in production",
    environments: "One per stage, and one per region in production when the service runs in several.",
    connects: "Components are linked on the canvas. The network, cluster and credentials arrive as environment defaults.",
  },
  data: {
    label: "Data platform",
    detail: "Warehouse, lake storage, pipelines and orchestration",
    name: "Data Platform",
    to: `${T}/canvas-design#data-platform`,
    diagram: "data-platform",
    perCopy: "Stage",
    environments: "Usually two: `dev` and `prod`.",
    connects: "Pipelines read application databases by remote reference. Applications do not depend on it.",
  },
  tenant: {
    label: "A copy per customer",
    detail: "The runtime and database each customer gets privately",
    name: "Tenant Stack",
    to: `${T}/canvas-design#tenant-stack`,
    diagram: "tenant-stack",
    perCopy: "Customer or cell",
    environments: "One per customer or per cell.",
    connects:
      "Each tenant environment holds a remote reference to the shared control plane, which is an application project with one environment per stage.",
  },
};

export const ENVIRONMENT_PATTERNS = {
  stages: {
    name: "Stages",
    to: `${T}/environments#stages`,
    diagram: "stages",
    body: "Each environment is a step toward production: `dev`, `staging`, `prod`. Comparing two stages should show only size and credentials.",
  },
  regions: {
    name: "Regions",
    to: `${T}/environments#regions`,
    diagram: "regions",
    body: "Each environment is a production region. A new region is a new environment and its environment defaults. The blueprint does not change.",
  },
  standby: {
    name: "Standby",
    to: `${T}/environments#standby`,
    diagram: "standby",
    body: "A second production copy in another location that takes traffic only during a failover. Nothing in the standby uses resources from the primary's region. The failover routing lives in the edge project.",
  },
  "blue-green": {
    name: "Blue/Green",
    to: `${T}/environments#blue-green`,
    diagram: "blue-green",
    body: "`blue` and `green` deploy the stateless components. The database moves to its own one-environment project, and each color fills its slot with a remote reference. The edge project switches traffic.",
  },
  customers: {
    name: "Customers",
    to: `${T}/environments#customers`,
    diagram: "customers",
    body: "One production environment per customer. A new customer is a new environment. Shared services such as the control plane are in another project.",
  },
  "pool-and-dedicated": {
    name: "Pool and Dedicated",
    to: `${T}/environments#pool-and-dedicated`,
    diagram: "pool-and-dedicated",
    body: "Most customers share `pool`, and each higher-tier customer gets an environment of its own. The pool and dedicated environments differ only in size and region.",
  },
  cells: {
    name: "Cells",
    to: `${T}/environments#cells`,
    diagram: "cells",
    body: "Identical environments `cell1` to `cellN`, each serving a fixed share of tenants. A full cell is forked into the next one. The router is in another project with a remote reference to each cell.",
  },
  sites: {
    name: "Sites",
    to: `${T}/environments#sites`,
    diagram: "sites",
    body: "One environment per store, factory or clinic. Each site sets its own on-site cluster and credentials as environment defaults. A new site is a fork of an existing one.",
  },
  singleton: {
    name: "Singleton",
    to: `${T}/projects#singleton`,
    diagram: "singleton",
    body: "One environment, such as `global`. Every other project uses it.",
  },
};

export const SHORT_LIVED = {
  previews: {
    label: "Pull request previews",
    detail: "An environment per open pull request",
    name: "Pull Request Preview",
    to: `${T}/short-lived#pull-request-preview`,
    body: "`mass environment preview` forks staging when a pull request opens and decommissions it when it closes. Copy the environment defaults so the preview runs on the non-production cluster.",
  },
  workspaces: {
    label: "Developer or agent workspaces",
    detail: "A fork per person or per task that deploys only what is changing",
    name: "Workspace",
    to: `${T}/short-lived#workspace`,
    body: "Fork dev, deploy only the components being changed, and point their slots at the parent's resources by remote reference. The sandbox-on-join automation can run the fork.",
  },
  purpose: {
    label: "Hotfix, load test, demo or training",
    detail: "A fork made for one job, then removed",
    name: "Purpose Fork",
    to: `${T}/short-lived#purpose-fork`,
    body: "Fork the environment the job needs, change what the job needs, and decommission it afterward. A load test gets its own cluster as an environment default so it does not load production.",
  },
};

export const SPECIAL = {
  migration: {
    label: "Replacing an older architecture",
    detail: "The old and new architectures run at the same time while traffic moves",
    name: "Migration Pair",
    need: "build the new architecture",
    to: `${T}/projects#migration-pair`,
    body: "The old and new architectures are two projects. Shared state, such as the database, stays in the old project, and the new project references it until it moves.",
  },
  multicloud: {
    label: "The same app on another cloud",
    detail: "AWS and Azure, or AWS and GCP",
    name: "Multi-Cloud",
    need: "build it on the other cloud",
    to: `${T}/projects#multi-cloud`,
    body: "One project per cloud, because the infrastructure components differ. The application bundle can be the same when its dependencies are resource types every cloud produces.",
  },
  boundary: {
    label: "Some environments in a regulated boundary",
    detail: "GovCloud, a sovereign region, an isolated account",
    name: "Isolated Boundary",
    need: "build the boundary as its own project",
    to: `${T}/projects#isolated-boundary`,
    body: "Same project when only credentials and region differ, so comparing the boundary environment with prod shows exactly what differs. A different project when the boundary needs different components. Defaults and references inside the boundary point only inside it.",
  },
  owners: {
    label: "Another team owns part of it",
    detail: "Access or release timing differs inside the blueprint",
    warn: true,
    name: "Split by owner",
    to: `${T}/canvas-design#one-copy-per-what`,
    body: "Access and release timing follow the project. Move the other team's components to their own project and join them by environment default or remote reference.",
  },
  tier: {
    label: "A customer tier needs extra components",
    detail: "A higher tier gets components that the pool does not have",
    warn: true,
    name: "A tier with more components is another blueprint",
    to: `${T}/environments#pool-and-dedicated`,
    body: "Environments of one project differ only in params. A tier that needs components the others do not have is a separate project.",
  },
};

const c = (id, bundle, name) => ({ id, bundle, name });

export const BLUEPRINTS = {
  organization: {
    components: [
      c("dns", "root-dns-zone", "Root DNS Zone"),
      c("sso", "sso-identity", "SSO and Roles"),
      c("registry", "container-registry", "Container Registry"),
      c("runners", "ci-runners", "CI Runners"),
      c("audit", "audit-log-archive", "Audit Log Archive"),
    ],
    links: ["sso.identity -> registry.identity", "sso.identity -> runners.identity", "registry.registry -> runners.registry"],
  },
  network: {
    components: [c("vpc", "aws-vpc", "VPC"), c("privatedns", "private-dns-zone", "Private DNS Zone"), c("vpn", "site-to-site-vpn", "VPN")],
    links: ["vpc.network -> privatedns.network", "vpc.network -> vpn.network"],
  },
  compute: {
    comments: ["No network component: each environment sets its network as an environment default."],
    components: [
      c("cluster", "aws-eks-cluster", "Kubernetes Cluster"),
      c("ingress", "ingress-nginx", "Ingress Controller"),
      c("certs", "cert-manager", "Cert Manager"),
      c("dns", "external-dns", "External DNS"),
    ],
    links: ["cluster.kubernetes -> ingress.kubernetes", "cluster.kubernetes -> certs.kubernetes", "cluster.kubernetes -> dns.kubernetes"],
  },
  shared: {
    components: [
      c("eventbus", "aws-eventbridge-bus", "Event Bus"),
      c("telemetry", "observability-stack", "Metrics, Logs, and Traces"),
      c("kms", "aws-kms-key", "Encryption Key"),
      c("secrets", "secrets-store", "Secrets Store"),
      c("sharedb", "aws-aurora-postgres", "Shared Database"),
    ],
    links: ["kms.key -> secrets.encryption", "kms.key -> sharedb.encryption", "kms.key -> eventbus.encryption"],
  },
  edge: {
    comments: ["The application endpoints behind the load balancer are remote references, set on each edge environment."],
    components: [
      c("waf", "aws-waf", "Web Application Firewall"),
      c("lb", "global-load-balancer", "Global Load Balancer"),
      c("cdn", "cloudfront-cdn", "CDN"),
      c("records", "public-dns-records", "Public DNS Records"),
    ],
    links: ["waf.firewall -> cdn.firewall", "lb.loadbalancer -> cdn.origin", "cdn.distribution -> records.target"],
  },
  application: {
    comments: ["No network or cluster components: both arrive as environment defaults."],
    components: [
      c("api", "web-service", "API"),
      c("worker", "worker-service", "Worker"),
      c("cron", "scheduled-job", "Scheduled Job"),
      c("db", "aws-rds-postgres", "Database"),
      c("cache", "aws-elasticache-redis", "Cache"),
      c("queue", "aws-sqs-queue", "Queue"),
      c("alarms", "service-alarms", "Alarms and Dashboards"),
    ],
    links: [
      "db.database -> api.database",
      "db.database -> worker.database",
      "db.database -> cron.database",
      "cache.redis -> api.cache",
      "queue.queue -> api.jobs",
      "queue.queue -> worker.jobs",
      "api.service -> alarms.service",
    ],
  },
  data: {
    comments: ["Pipelines read application databases through remote references, set on each data environment."],
    components: [c("lake", "s3-data-lake", "Data Lake"), c("warehouse", "redshift-serverless", "Warehouse"), c("pipelines", "managed-airflow", "Pipelines")],
    links: ["lake.bucket -> warehouse.lake", "lake.bucket -> pipelines.lake", "warehouse.warehouse -> pipelines.warehouse"],
  },
  tenant: {
    comments: ["runtime.controlplane is a remote reference to the control plane, set on each tenant environment."],
    components: [c("runtime", "tenant-runtime", "Tenant Runtime"), c("db", "aws-rds-postgres", "Tenant Database")],
    links: ["db.database -> runtime.database"],
  },
};
