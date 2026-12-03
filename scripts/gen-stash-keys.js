#!/usr/bin/env node
/**
 * Renders docs/reference/stash-keys.mdx from schema/widget-catalog.json.
 * Run `make sync-stash-keys` to fetch the catalog and render the page.
 */
const fs = require('fs');
const path = require('path');

const catalogPath = path.join(__dirname, '../schema/widget-catalog.json');
const pagePath = path.join(__dirname, '../docs/reference/stash-keys.mdx');

const { widgets } = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));

const titleCase = (word) => word.charAt(0).toUpperCase() + word.slice(1);

// MDX reads `{`, `}` and `<` in prose as JSX. Code spans keep them as written.
const escapeProse = (text) =>
  text
    .split(/(`[^`]*`)/)
    .map((part) =>
      part.startsWith('`')
        ? part
        : part
            .replace(/\{/g, '&#123;')
            .replace(/\}/g, '&#125;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;'),
    )
    .join('');

const cell = (text) => escapeProse(text).replace(/\|/g, '\\|').replace(/\n/g, ' ');

const anchor = (widget) => `${widget.name.replace(/[._]/g, '-')}-v${widget.version}`;

const segments = (widget) =>
  widget.key_segments.length === 0
    ? 'None'
    : widget.key_segments
        .map((name) => {
          const values = widget.segment_values[name];
          return values ? `\`${name}\`: one of ${values.map((v) => `\`${v}\``).join(', ')}` : `\`${name}\``;
        })
        .join('; ');

const inputsTable = (inputs) => [
  '| Input | Field | Type | Required | Description |',
  '|---|---|---|---|---|',
  ...inputs.map(
    (input) =>
      `| \`${input.name}\` | ${input.field ? `\`${input.field}\`` : 'The whole value'} | ${input.type} | ${
        input.required ? 'Yes' : 'No'
      } | ${cell(input.description)} |`,
  ),
];

const section = (widget) => [
  `## \`${widget.key}\` on ${widget.scope === 'environment' || widget.scope === 'instance' ? 'an' : 'a'} ${widget.scope} {#${anchor(widget)}}`,
  '',
  escapeProse(widget.description),
  '',
  '| | |',
  '|---|---|',
  `| Key | \`${widget.key}\` |`,
  `| Set on | ${titleCase(widget.scope)} |`,
  `| Shows on | ${titleCase(widget.entity)} |`,
  `| Widget | \`${widget.name}\` |`,
  `| Version | ${widget.version} |`,
  `| Format | ${widget.format.toUpperCase()} |`,
  `| Key segments | ${cell(segments(widget))} |`,
  `| Schema | \`${widget.schema.$id}\` |`,
  '',
  ...inputsTable(widget.inputs),
  '',
  '<details>',
  '<summary>JSON Schema</summary>',
  '',
  '```json',
  JSON.stringify(widget.schema, null, 2),
  '```',
  '',
  '</details>',
  '',
];

const byKey = [...widgets].sort(
  (a, b) => a.key.localeCompare(b.key) || a.scope.localeCompare(b.scope) || a.version - b.version,
);

const page = [
  '---',
  'id: stash-keys',
  'slug: /reference/stash-keys',
  'title: Stash Key Reference',
  'sidebar_label: Stash Keys',
  '---',
  '',
  'Every well-known `md/` stash key, the kind of entity whose stash holds it, its version, and the JSON Schema its value must match. See [Well-Known Keys](/guides/stash/well-known-keys) for how to set each key and what the UI shows.',
  '',
  'Download every key\'s JSON Schema: [widget-catalog.json](https://api.massdriver.cloud/json-schemas/stash/widget-catalog.json).',
  '',
  '| Key | Set on | Version | Format | Widget |',
  '|---|---|---|---|---|',
  ...byKey.map(
    (widget) =>
      `| [\`${widget.key}\`](#${anchor(widget)}) | ${titleCase(widget.scope)} | ${widget.version} | ${widget.format.toUpperCase()} | \`${widget.name}\` |`,
  ),
  '',
  ...byKey.flatMap(section),
].join('\n');

fs.writeFileSync(pagePath, page.replace(/\n+$/, '\n'));
console.log(`Wrote ${widgets.length} stash keys to ${path.relative(process.cwd(), pagePath)}`);
