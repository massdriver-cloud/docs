import React from "react";
import StringContent from "@theme-original/CodeBlock/Content/String";
import { parseCodeBlockTitle, parseLanguage } from "@docusaurus/theme-common/internal";

const LABELS = {
  bash: "shell",
  sh: "shell",
  shell: "shell",
  zsh: "shell",
  "shell-session": "terminal",
  yml: "yaml",
  docker: "dockerfile",
  js: "javascript",
  ts: "typescript",
  text: null,
  txt: null,
};

function label(language) {
  if (!language) return null;
  return language in LABELS ? LABELS[language] : language;
}

// Every block gets a header strip: the file name when the fence has a title,
// and the language on the right.
export default function StringContentWrapper(props) {
  const { metastring, title: titleProp, className, language: languageProp } = props;
  const fileTitle = parseCodeBlockTitle(metastring) || titleProp;
  const lang = label(languageProp ?? parseLanguage(className ?? ""));

  if (!fileTitle && !lang) return <StringContent {...props} />;

  const title = (
    <span className="code-header">
      <span className="code-header__file">{fileTitle}</span>
      {lang && <span className="code-header__lang">{lang}</span>}
    </span>
  );
  const strippedMeta = metastring ? metastring.replace(/title=(["'])(.*?)\1/, "").trim() : metastring;

  return <StringContent {...props} metastring={strippedMeta} title={title} />;
}
