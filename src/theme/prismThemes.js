// Code colors follow the site's diagrams: the primary green carries structure
// (keywords, keys), one warm tone carries values, and the rest stay quiet.

function theme(c) {
  return {
    plain: { color: c.text, backgroundColor: c.bg },
    styles: [
      { types: ["comment", "prolog", "doctype", "cdata"], style: { color: c.comment, fontStyle: "italic" } },
      { types: ["punctuation", "operator"], style: { color: c.punct } },
      { types: ["keyword", "atrule", "important", "selector", "tag", "rule"], style: { color: c.keyword } },
      { types: ["property", "attr-name", "key", "namespace"], style: { color: c.key } },
      { types: ["string", "char", "attr-value", "url", "inserted", "regex", "template-string"], style: { color: c.string } },
      { types: ["number", "boolean", "constant", "symbol", "null"], style: { color: c.number } },
      { types: ["function", "function-variable", "builtin", "class-name", "maybe-class-name"], style: { color: c.func } },
      { types: ["variable", "parameter", "interpolation", "entity"], style: { color: c.variable } },
      { types: ["deleted"], style: { color: c.deleted } },
      { types: ["bold"], style: { fontWeight: "bold" } },
      { types: ["italic"], style: { fontStyle: "italic" } },
    ],
  };
}

const light = theme({
  bg: "#f6f8f7",
  text: "#1f2328",
  comment: "#6e7781",
  punct: "#57606a",
  keyword: "#1f7a4a",
  key: "#0b5c8a",
  string: "#9a5b00",
  number: "#b4461a",
  func: "#6639ba",
  variable: "#953800",
  deleted: "#cf222e",
});

const dark = theme({
  bg: "#141517",
  text: "#e3e3e3",
  comment: "#7d8590",
  punct: "#9da5b0",
  keyword: "#25c2a0",
  key: "#79c0ff",
  string: "#e3b341",
  number: "#f0883e",
  func: "#d2a8ff",
  variable: "#ffa657",
  deleted: "#ff7b72",
});

module.exports = { light, dark };
