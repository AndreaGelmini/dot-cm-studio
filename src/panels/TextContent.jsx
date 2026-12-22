import { t } from "../i18n/index.js";
import React, { useEffect, useRef, useState } from "react";
import { Field } from "./controls";
export function TextContent({ element, vars, patch }) {
  const [draft, setDraft] = useState(element.text);
  const input = useRef(null),
    selection = useRef({ start: 0, end: 0 });
  useEffect(() => {
    setDraft(element.text);
  }, [element.id, element.text]);
  const remember = () => {
    if (input.current)
      selection.current = {
        start: input.current.selectionStart,
        end: input.current.selectionEnd,
      };
  };
  const save = (text) => {
    if (text !== element.text && patch({ text }) === false)
      setDraft(element.text);
  };
  return (
    <>
      <textarea
        aria-label={t("Layer text")}
        ref={input}
        value={draft}
        onFocus={remember}
        onClick={remember}
        onSelect={remember}
        onChange={(e) => {
          setDraft(e.target.value);
          remember();
        }}
        onBlur={() => {
          remember();
          save(draft);
        }}
      />
      <select
        value=""
        aria-label={t("Insert variable")}
        onChange={(e) => {
          const { start, end } = selection.current;
          const token = "{{" + e.target.value + "}}",
            text = draft.slice(0, start) + token + draft.slice(end);
          selection.current = {
            start: start + token.length,
            end: start + token.length,
          };
          setDraft(text);
          save(text);
        }}
      >
        <option value="" disabled>
          {t("Insert variable…")}
        </option>
        {Object.keys(vars).map((k) => (
          <option key={k}>{k}</option>
        ))}
      </select>
      <Field
        label="Font"
        value={element.fontFamily || "Arial"}
        save={(fontFamily) => patch({ fontFamily })}
      />
      <Field
        type="number"
        label={t("Font size")}
        value={element.fontSize}
        save={(fontSize) => patch({ fontSize })}
      />
    </>
  );
}
