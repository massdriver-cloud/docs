---
id: self-hosted-install
slug: /platform-operations/self-hosted/install
title: Self-Hosted Installation
sidebar_label: Install
image: /img/og/self-hosted-install.png
---

Massdriver Self-Hosted installs with a Helm chart.

## Prerequisites

### Infrastructure Requirements

- **Kubernetes cluster** running version 1.25 or higher
- **PostgreSQL database** version 13.25 or higher
  - Required extensions: `citext`, `uuid-ossp`, `pg_stat_statements`
- **SMTP server** for account management and email alerts
- **Domain name** where you'll host your Massdriver instance

### Access Requirements

:::info Required from Massdriver Team

Request these from the Massdriver team before you install:

- **DockerHub access token** to pull the application images
- **License key** to run the application

:::

### Dependencies (Included)

The Helm chart includes:

- **S3-compatible object storage** (via MinIO)
- **Argo Workflows** for executing deployments

## Installation Steps

### Step 1: Add the Helm Repository



```bash
helm repo add massdriver https://massdriver-cloud.github.io/helm-charts
helm repo update
```

### Step 2: Download and Configure Values



```bash
curl -o values-custom.yaml https://raw.githubusercontent.com/massdriver-cloud/helm-charts/main/charts/massdriver/values-example.yaml
```

:::note

`values-example.yaml` holds only the mandatory and commonly changed values. The chart's [`values.yaml`](https://github.com/massdriver-cloud/helm-charts/blob/main/charts/massdriver/values.yaml) has all of them.

:::

### Step 3: Configure Required Values

Set the values between the `# BEGIN Mandatory values` and `# END Mandatory values` comments in `values-custom.yaml`:

#### Required Configuration

1. **PostgreSQL Connection**
   ```yaml
   postgres:
     username: "massdriver_user"
     password: "your-secure-password"
     hostname: "your-postgres-host"
     database: "massdriver"
     port: 5432
   ```

2. **SMTP Configuration**
   ```yaml
   smtp:
     username: "your-smtp-username"
     password: "your-smtp-password"
     server: "your-smtp-server"
     port: 587
     fromAddress: "noreply@your-domain.com"
   ```

3. **Domain Configuration**
   ```yaml
   domain: "massdriver.example.com"
   ```

   Massdriver is served on two subdomains of this domain, `app.massdriver.example.com` and `api.massdriver.example.com`. Create DNS records for both pointing at your ingress controller or Gateway's external address (see [Step 4](#step-4-configure-ingress-or-gateway-api)).

4. **Docker Registry Access**
   ```yaml
   dockerhub:
     accessToken: "your-dockerhub-token"  # Provided by Massdriver team
   ```

5. **License Key**
   ```yaml
   licenseKey: "your-license-key"  # Provided by Massdriver team
   ```


#### Optional Configuration

Set Massdriver server environment variables in `massdriver.additionalEnvs`, and sensitive ones in `massdriver.additionalSecrets`:

```yaml
massdriver:
  additionalEnvs:
    MD_AUDIT_LOG_RETENTION_DAYS: "365"
```

**Documentation link**

`massdriver.docsUrl` sets the documentation link in the sidebar. The default is `https://docs.massdriver.cloud`.

**Session length**

`massdriver.sessionTtlHours` sets how many hours a login session lasts, whether or not the user is active. The default is `720`.

**Audit log retention**

Massdriver keeps every audit log event by default. To delete old events, set `MD_AUDIT_LOG_RETENTION_DAYS` to the number of days to keep. A value below `1` keeps every event.

Massdriver deletes a whole month of events at a time, after the last day of the month is older than this number of days. So it keeps at least this number of days, and up to one month more. The value cannot be less than `MD_EVENT_DESTINATIONS_FAILED_RETENTION_DAYS` (default `30`), because [event destinations](/platform-operations/event-destinations#self-hosted-settings) read failed events from the audit log when you send them again. A smaller value of `1` or more is raised to it, and Massdriver logs a warning.

**Stash limits**

`MD_STASH_MAX_VALUE_BYTES` (default `65536`) limits the size of one [stash](/guides/stash) value. `MD_STASH_MAX_KEYS_PER_SCOPE` (default `1000`) limits the number of keys in one stash.

**Query cost limit**

Every API query has a cost. A query that asks for one thing costs little. A query that asks for lists inside lists costs the product of their sizes, so asking for 100 projects, each with 100 environments, each with its instances, costs thousands. Massdriver adds up the cost before it runs the query and refuses a query above the limit, with an error like `Operation Nested is too complex: complexity is 30100 and maximum is 10000`. This stops a single request from making the server and its database do an unreasonable amount of work.

`MD_GRAPHQL_V2_MAX_COMPLEXITY` sets the limit. The default is `10000`, and the minimum is `1000`: Massdriver refuses to start with a lower value, because ordinary queries from the web interface and CLI would be refused. The limit applies to the V2 API, which the web interface, the CLI and the MCP server use.

The cost is a score, not a measurement. It estimates how many records a query asks for, and it is not seconds, rows or memory. Doubling the limit does not make queries twice as slow, and halving it does not make them twice as fast. Most queries cost far less than the limit and are unaffected by it. The limit only decides where the largest queries are cut off.

Queries that ask for many records at once are the ones that load your PostgreSQL database. The server turns each list in a query into database work, so a query near the limit can mean many large database reads, and a few of them at once can slow the whole installation for everyone. Raising the limit allows bigger queries through, and each one of those can use more database time than any query could before. Give the database more headroom before you raise the limit.

- **Leave it at the default** unless you see the error above in normal use.
- **Raise it** if your own scripts or integrations ask for large nested lists and get refused. Prefer asking for smaller pages or fewer nested lists first. Raise it in small steps and watch database load.
- **Lower it**, down to `1000`, to protect a small installation or database.

Massdriver records the cost of each query and the limit on the request's trace, as `graphql.query.complexity` and `graphql.query.max_complexity`, including for queries that are refused. To pick a value, sort your traces by `graphql.query.complexity` and look at the highest costs your real clients send. Set the limit comfortably above them.

**UI notice lifetime**

When a project or environment is created, Massdriver shows a [notice](/guides/stash/well-known-keys#mdv1ui-ephemeral-notice) in the notification bell. `MD_UI_NOTICE_TTL_SECONDS` sets how many seconds a notice stays. The default is `600`.

:::info Custom Release Name (Optional)

For a release name other than `massdriver`, search for `release name` in the values file and update those values.

:::

### Step 4: Configure Ingress or Gateway API

Use either a Kubernetes [Ingress](#ingress-controller) or the [Gateway API](#gateway-api), not both.

#### Ingress Controller

`values-example.yaml` enables the ingress. In the chart's `values.yaml`, it is disabled by default.

```yaml
massdriver:
  ingress:
    enabled: true
    ingressClassName: "nginx"  # Update to match your ingress controller, or leave blank to use the default ingress controller
```

#### TLS Configuration

Massdriver requires a TLS certificate valid for the following subdomains:
- `app.<your-domain>`
- `api.<your-domain>`

**Option 1: Using cert-manager (Recommended)**

If [cert-manager](https://cert-manager.io/) runs in the cluster and manages the domain in `domain`, set its annotation:

```yaml
massdriver:
  ingress:
    annotations:
      cert-manager.io/cluster-issuer: "letsencrypt-prod"  # Your issuer name
    tls:
      createSecret: true
```

**Option 2: Provide Your Own Certificate Managed By Helm**

To have the chart create the secret from your certificate:

```yaml
massdriver:
  ingress:
    tls:
      createSecret: true
      cert: |
        -----BEGIN CERTIFICATE-----
        # Your certificate content
        -----END CERTIFICATE-----
      key: |
        -----BEGIN PRIVATE KEY-----
        # Your private key content
        -----END PRIVATE KEY-----
```

**Option 3: Provide Your Own Certificate Managed Manually**

To manage the secret yourself, create it:

```bash
kubectl create secret tls massdriver-tls --cert=path/to/tls.crt --key=path/to/tls.key
```

Then reference it:

```yaml
massdriver:
  ingress:
    tls:
      createSecret: false
      secretName: massdriver-tls
```

**Option 4: Disable TLS (NOT recommended for production)**

:::warning Do NOT disable TLS in Production!!

Without TLS, sensitive data travels unencrypted. Use it only for short-term development and testing.

:::

```yaml
massdriver:
  ingress:
    tls:
      enabled: false
```

#### Gateway API

If your cluster uses the [Gateway API](https://gateway-api.sigs.k8s.io/), Massdriver can attach `HTTPRoute` resources to an existing `Gateway` instead of creating an Ingress. This requires the Gateway API CRDs and a Gateway with listeners for `app.<your-domain>` and `api.<your-domain>`. If the Gateway is in a different namespace than Massdriver, its listeners' `allowedRoutes` must permit routes from the Massdriver namespace.

Disable the ingress, which `values-example.yaml` enables, and enable `httpRoute`:

```yaml
massdriver:
  ingress:
    enabled: false
  httpRoute:
    enabled: true
    parentRefs:
      - name: "external-gateway"         # Name of your Gateway
        namespace: "gateway-system"      # Optional: defaults to the Massdriver namespace
        # sectionName: "https"           # Optional: attach to a specific listener
    tls:
      enabled: true
```

TLS is terminated on the Gateway, so the certificate for both subdomains is configured on the Gateway's listeners, not in the Massdriver chart. `httpRoute.tls.enabled` only tells Massdriver whether to generate `https` URLs. Set it to `false` if your Gateway serves plain HTTP (NOT recommended for production).

### Step 5: Configure Access

Massdriver authenticates users with one or more [OpenID Connect (OIDC)](https://openid.net/connect/) providers. See [OIDC Configuration](./oidc).

**QuickStart Login**

:::warning Do NOT use QuickStart in Production!!

QuickStart login is for short-term access after installation. Use OIDC in production.

:::

For initial testing, QuickStart creates a single user without OIDC:

```yaml
quickstart:
  email: you@example.com
  password: p@ssw0rd
```

Once OIDC is configured, disable QuickStart by removing the section from `values-custom.yaml` or setting it to an empty object (`quickstart: {}`).

### Step 6: Install Massdriver



```bash
helm install massdriver massdriver/massdriver \
  -n massdriver \
  --create-namespace \
  -f values-custom.yaml
```

### Step 7: Verify Installation

Check that all pods are running, then check the ingress or, with the Gateway API, that both routes are accepted:

```bash
kubectl get pods -n massdriver
```

```bash
kubectl get ingress -n massdriver
kubectl get httproute -n massdriver
```

## Accessing Your Installation

- **Application (OIDC login)**: `https://app.<your-domain>/login`
- **Application (QuickStart login)**: `https://api.<your-domain>/auth/quickstart`
- **GraphQL API**: `https://api.<your-domain>/api/v2`
- **API workbench**: `https://app.<your-domain>/api-workbench`

### Setup CLI

Point the mass CLI at the installation with `MASSDRIVER_URL=https://api.<your-domain>/`, or add a profile to its configuration file. See [CLI configuration](/reference/cli/overview#configuration).

## Updating Your Installation

Review the chart changelog for required values changes, then upgrade:

```bash
helm repo update
helm upgrade massdriver massdriver/massdriver \
  -n massdriver \
  -f values-custom.yaml
```

## Troubleshooting

### Common Issues

**Pods failing to start**
- Verify your DockerHub access token is correct
- Check that your license key is valid
- Ensure PostgreSQL connectivity

**Ingress or Gateway not working**
- Verify your ingress controller or Gateway is running
- For the Gateway API, run `kubectl describe httproute -n massdriver` and check the `Accepted` and `ResolvedRefs` conditions
- Check that DNS is properly configured
- Ensure TLS certificates are valid for all required subdomains

**Database connection issues**
- Verify PostgreSQL credentials and connectivity
- Ensure the database exists and the user has proper permissions

### Getting Help

Ask in the [Slack community](https://join.slack.com/t/massdrivercommunity/shared_invite/zt-1smvckvdj-jVFpBG2jF5XiYzX2njDCWA), or contact the Massdriver team for enterprise support.

## Next Steps

* The [Massdriver Catalog](https://github.com/massdriver-cloud/massdriver-catalog) is a repository of resource types and bundles to clone and customize. Use it to model your platform architecture before you write infrastructure code.
