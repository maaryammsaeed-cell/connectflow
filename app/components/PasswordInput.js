"use client";

import { useState } from "react";
import { inputClass, inputErrorClass } from "./ui";

export default function PasswordInput({
  id,
  value,
  onChange,
  onBlur,
  onFocus,
  onPointerDown,
  placeholder = "Enter your password",
  autoComplete = "current-password",
  minLength,
  invalid = false,
  describedBy,
  readOnly = false,
  inputRef,
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input
        ref={inputRef}
        id={id}
        name={id}
        type={visible ? "text" : "password"}
        className={`${invalid ? inputErrorClass : inputClass} pr-16`}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        onFocus={onFocus}
        onPointerDown={onPointerDown}
        placeholder={placeholder}
        autoComplete={autoComplete}
        minLength={minLength}
        readOnly={readOnly}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        required
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="absolute inset-y-0 right-0 px-4 text-xs font-semibold text-slate-500 hover:text-emerald-600"
        aria-label={visible ? "Hide password" : "Show password"}
        tabIndex={-1}
      >
        {visible ? "Hide" : "Show"}
      </button>
    </div>
  );
}
