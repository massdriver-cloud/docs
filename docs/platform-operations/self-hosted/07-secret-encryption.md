---
id: self-hosted-secret-encryption
slug: /platform-operations/self-hosted/secret-encryption
title: Encryption at Rest
sidebar_label: Encryption at Rest
image: /img/og/self-hosted-encryption.png
---

Massdriver encrypts secrets and other sensitive values at rest. You do not need to configure anything. This page explains what is encrypted, how the keys rotate, and what you must back up.

## What is encrypted

Massdriver encrypts these values before it writes them to Postgres:

| Value | Encrypted fields |
|---|---|
| Instance secrets | Secret value |
| Event destination credentials | Config, auth and signing secret |
| Integration credentials | Credentials |
| Resource payloads | Payload |
| Sensitive [stash](/guides/stash) entries | Value |
| Deployment configuration | Configuration |

Each organization has its own keys. The key of one organization cannot decrypt the values of another.

For 24 hours after the upgrade to encryption, Massdriver stores each resource payload encrypted and also as plaintext, so that pods from the older version can still read it during the rolling upgrade. After that, Massdriver clears the plaintext. Sensitive stash values and deployment configuration were never stored as plaintext.

## How keys are stored

Each organization has two layers of keys. They are stored in different places.

| Key | What it does | Where it lives |
|---|---|---|
| Data key | Encrypts the values. | The Massdriver bucket (`massdriverBucket`), under the `row-level-encryption/` prefix. It is stored encrypted. |
| Envelope key | Encrypts the data key. | Postgres, table `encryption_keys` |

Massdriver can decrypt a value only when it can read both Postgres and the Massdriver bucket.

The path of the data key in the bucket comes from the envelope key. Nothing stores the path. Nobody can find the data key without the envelope key.

A Postgres dump has the envelope keys but not the data keys. A copy of the bucket has the data keys but not the envelope keys. An attacker needs both.

```mermaid
flowchart LR
  V["Encrypted value in Postgres"] -->|"decrypted with"| D["Data key in the Massdriver bucket"]
  D -->|"decrypted with"| E["Envelope key in Postgres"]
```

## Key rotation

Massdriver rotates the two layers on different schedules.

### Every week: new envelope key

Every Sunday, Massdriver makes a new envelope key for each organization. It writes the data key to a new object in the bucket, encrypted with the new envelope key. Then it replaces the envelope key in Postgres.

No encrypted value changes. The work takes the same time for 10 values and for 200 million values.

After this step, Postgres no longer has the old envelope key. The old envelope key cannot decrypt the new object.

### Every 90 days: new data key

Massdriver makes a new data key when the current one is older than 90 days. The weekly job checks this every Sunday, so the change happens on the first Sunday after day 90.

New writes use the new data key at once. Then Massdriver moves the old values to the new key. This reads and writes every encrypted value of the organization once.

### Old keys stay for the retention period

Two kinds of old data stay for 30 days by default:

- A retired data key. Massdriver deletes it after the retention period, and only when no value uses it.
- An old object in the bucket that a weekly rotation replaced. Massdriver deletes it after the retention period.

### Example

Retention is 30 days. The maximum data key age is 90 days.

- Day 0. Acme gets data key K1 and envelope key E1.
- Day 7. Massdriver makes E2 and a new object for K1. The old object stays. A backup from day 5 has E1, so it still decrypts.
- Day 37. The old object is 30 days past its replacement. Massdriver deletes it. A backup from before day 7 no longer decrypts.
- Day 91. K1 is older than 90 days. Massdriver makes K2 and moves the values of Acme to it.
- Day 121. K1 is 30 days past its retirement and no value uses it. Massdriver deletes it.

## Settings

Set these as environment variables on the Massdriver deployment:

```yaml
massdriver:
  additionalEnvs:
    MD_ENCRYPTION_KEY_RETENTION_DAYS: "30"
    MD_ENCRYPTION_DATA_KEY_MAX_AGE_DAYS: "90"
```

| Variable | Default | Risk of a change |
|---|---|---|
| `MD_ENCRYPTION_KEY_RETENTION_DAYS` | 30 | Too low: a backup older than this value cannot be decrypted, and a restore fails. Too high: a leaked old envelope key and its old object stay useful for longer, and the bucket keeps more objects. |
| `MD_ENCRYPTION_DATA_KEY_MAX_AGE_DAYS` | 90 | Too low: each rotation rewrites every encrypted value of every organization, so large installs get large rewrites. Massdriver refuses to start with a value below 7. Too high: the data key lives longer, so a leaked old envelope key and its old object open the data key for longer. |

If a policy of yours says that data keys change every week, set `MD_ENCRYPTION_DATA_KEY_MAX_AGE_DAYS` to 7. Expect a full rewrite of every encrypted value each week.

## Rotate the keys of one organization now

Run this on a Massdriver pod. Give the organization identifier, which is the short name.

```bash
/app/bin/massdriver eval 'Massdriver.Release.rotate_organization_keys("acme")'
```

To run it from your workstation, replace `<namespace>` with the namespace of the Massdriver release and `<release>` with the Helm release name:

```bash
kubectl exec -n <namespace> deploy/<release>-massdriver -- \
  /app/bin/massdriver eval 'Massdriver.Release.rotate_organization_keys("acme")'
```

The command makes a new data key and moves the organization's values to it. It prints `:ok` or `{:error, reason}`. It is safe to run while people use the organization.

- A write during the rotation uses the key that is current when the write starts. Both the old key and the new key decrypt.
- A value that a slow write puts on the old key stays on it until the next weekly job moves it.
- Two rotations at the same time end with one current key. The second one fails with an error.
- Massdriver never deletes a retired key while a value uses it.

## After a suspected leak

1. Rotate the keys of the organization that is at risk with the command above. New writes use a new data key at once, and the old values move to it.
2. Wait for the retention period to pass. A leaked envelope key and its old object still open the old data key until Massdriver deletes both. Lower `MD_ENCRYPTION_KEY_RETENTION_DAYS` for a short time if you cannot wait. This also shortens the time that a backup stays readable.
3. Rotate the secrets themselves, for example the cloud credentials. A new data key does not change a value that the attacker has already read.

## Backups

Back up Postgres and the Massdriver bucket together. A Postgres backup without the bucket objects under `row-level-encryption/` cannot decrypt the encrypted values.

- Do not put an expiration or lifecycle rule on the `row-level-encryption/` prefix.
- Turn on object versioning for the Massdriver bucket if your storage supports it.
- When you [move to a different storage backend](/platform-operations/self-hosted/cloud-storage), copy the full Massdriver bucket. The `rclone copy` commands on that page include `row-level-encryption/`.
- If the bucket loses the current object of a data key and you have no copy, the data key is lost. Massdriver cannot decrypt the values that it encrypted.

### Retention

A restored Postgres backup can decrypt only the values whose keys were not yet deleted. A backup that is not older than the retention period can be decrypted. The backup has the old envelope key, and the old object is still in the bucket.

If you keep Postgres backups longer than 30 days, set `MD_ENCRYPTION_KEY_RETENTION_DAYS` to at least your backup retention:

```yaml
massdriver:
  additionalEnvs:
    MD_ENCRYPTION_KEY_RETENTION_DAYS: "90"
```

A longer retention keeps more old objects in the bucket.

## Upgrading

Starting with the release that includes this change, the weekly job makes a new envelope key. It makes a new data key only when the current one is older than `MD_ENCRYPTION_DATA_KEY_MAX_AGE_DAYS`. Before, it made a new data key every week.

- The upgrade adds one table, `encryption_key_retired_wraps`. It drops nothing and rewrites no value.
- Old and new pods can run together during a rolling upgrade.
- Run the migration before the first weekly job of the new version. The job needs the new table. If the job runs first, it fails and tries again.
- The weekly re-wrap holds a database row lock during one write to the bucket. A very slow bucket makes the weekly job slow. It does not block reads.

## Downgrading

Roll the code back. You do not need a data step.

- The older version reads every key, including one that the weekly job re-wrapped.
- The older version makes a new data key every week, as it did before.
- The older version does not delete the old objects that the new table lists. A later upgrade deletes them when they are past the retention period.
- Do not roll the migration back unless you must. The rollback drops the list of old objects. The old objects stay in the bucket and nothing deletes them. They cannot be decrypted once their envelope keys are past retention, but they use space.

To go back to a version from before encryption, follow the next section.

## When an organization is deleted

Massdriver deletes the keys of the organization. The objects stay in the bucket, but nothing can read them because their envelope keys are gone.

## Rolling back to a version from before encryption

A version from before encryption reads only the plaintext columns. The current version clears those columns for instance secrets, event destination credentials, integration credentials and resource payloads. If you roll back without a restore, the older version reads empty values:

- Deployments get empty secrets.
- Deployments get null values for their dependencies.
- Event destinations have no credentials.
- Integrations have no credentials.

Restore the plaintext values before you roll back.

### Restore the plaintext values

Run the restore on the current version, while it still runs, just before the rollback. Replace `<namespace>` with the namespace of the Massdriver release and `<release>` with the Helm release name. The Helm chart names the deployment `{{ fullname }}-massdriver`.

```bash
kubectl exec -n <namespace> deploy/<release>-massdriver -- \
  /app/bin/massdriver rpc 'IO.inspect(Massdriver.Encryption.restore_plaintext())'
```

| Output | Meaning | Next step |
|---|---|---|
| `:ok` | Massdriver restored every value. | Roll back. |
| `{:error, ...}` | Some values did not decrypt. | Do not roll back. Make sure that Massdriver can read the `row-level-encryption/` prefix in the Massdriver bucket. |

### Timing

The current version encrypts the values again in some conditions, and clears the plaintext each time:

- Roll back right after the restore.
- Do not run the restore near 04:41 UTC. At this time, a daily sweep encrypts the values.
- Do not run the restore near 03:23 UTC on Sunday. At this time, the weekly key rotation encrypts the values.
- A pod of the current version that restarts runs the same sweep at boot.
- Between the restore and the end of the rollback, do not change instance secrets, event destinations or integrations. The current version writes them encrypted only, and the older version cannot read those changes.

### After the rollback

After the rollback is complete, you do not need to do more. When you upgrade again, Massdriver encrypts the values again at boot.

A rollback from one version with encryption to a different version with encryption does not need a restore.
