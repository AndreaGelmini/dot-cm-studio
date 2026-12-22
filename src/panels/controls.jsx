import { t } from "../i18n/index.js";
import React from "react";
import { Button } from "../ui/button";
export const ToolButton = ({ name, children, ...rest }) => (
  <Button variant="ghost" title={name} aria-label={name} {...rest}>
    {children || name}
  </Button>
);
export const panelTabs = (labels, current, set) => (
  <nav>
    {labels.map((label) => (
      <ToolButton
        key={label}
        name={t(label)}
        className={label === current ? "on" : ""}
        onClick={() => set(label)}
      />
    ))}
  </nav>
);
export function Field({ label, value, save, type = "text", ...rest }) {
  return (
    <label>
      {label}
      <input
        key={String(value)}
        type={type}
        defaultValue={value}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.target.blur();
        }}
        onBlur={(e) => {
          let v = e.target.value;
          if (type === "number") {
            if (!v.trim() || !Number.isFinite(Number(v))) {
              e.target.value = String(value);
              return;
            }
            v = Number(v);
          }
          if (v !== value && save(v) === false) e.target.value = String(value);
        }}
        {...rest}
      />
    </label>
  );
}
export const download = (blob, name) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
};
