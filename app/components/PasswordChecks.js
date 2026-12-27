import { getPasswordChecks } from "@/app/lib/validate";

export function FieldStatus({ status }) {
  if (!status?.message) return null;

  return (
    <p
      role={status.valid ? "status" : "alert"}
      className={`mt-1.5 flex items-start gap-1.5 text-xs font-medium ${
        status.valid ? "text-emerald-600" : "text-rose-600"
      }`}
    >
      <span aria-hidden="true" className="leading-4">
        {status.valid ? "✓" : "✕"}
      </span>
      <span>{status.message}</span>
    </p>
  );
}

export function PasswordChecklist({ password }) {
  const checks = getPasswordChecks(password);
  if (!password) return null;

  return (
    <ul className="mt-2 grid gap-1 sm:grid-cols-2">
      {checks.map((check) => (
        <li
          key={check.key}
          className={`flex items-center gap-1.5 text-[11.5px] font-medium ${
            check.passed ? "text-emerald-600" : "text-rose-500"
          }`}
        >
          <span aria-hidden="true">{check.passed ? "✓" : "✕"}</span>
          <span>{check.label}</span>
        </li>
      ))}
    </ul>
  );
}
