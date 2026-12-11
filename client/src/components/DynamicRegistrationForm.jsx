import { Loader2 } from "lucide-react";

export default function DynamicRegistrationForm({
  fields = [],
  values = {},
  errors = {},
  onChange,
  onSubmit,
  submitLabel = "Complete Registration",
  submitting = false,
  primaryColor = "#4f46e5",
}) {
  function handleFieldChange(fieldKey, nextVal) {
    if (onChange) {
      onChange(fieldKey, nextVal);
    }
  }

  function handleCheckboxToggle(fieldKey, option) {
    const current = Array.isArray(values[fieldKey]) ? values[fieldKey] : [];
    const next = current.includes(option)
      ? current.filter((item) => item !== option)
      : [...current, option];
    handleFieldChange(fieldKey, next);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {fields.map((field) => {
        const key = field.fieldKey;
        const value = values[key] ?? (field.type === "CHECKBOX" ? [] : "");
        const errorMsg = errors[key];
        const baseInputClass = `mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm transition focus:outline-none focus:ring-2 ${
          errorMsg
            ? "border-red-300 focus:border-red-500 focus:ring-red-500/20"
            : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20"
        }`;

        return (
          <div key={field.id || key}>
            <label className="block text-sm font-semibold text-slate-800">
              {field.label}
              {field.required && <span className="ml-1 text-red-500">*</span>}
            </label>

            {field.type === "LONG_TEXT" ? (
              <textarea
                rows={3}
                value={value}
                onChange={(e) => handleFieldChange(key, e.target.value)}
                placeholder={field.placeholder || ""}
                className={baseInputClass}
              />
            ) : field.type === "DROPDOWN" ? (
              <select
                value={value}
                onChange={(e) => handleFieldChange(key, e.target.value)}
                className={baseInputClass}
              >
                <option value="">
                  {field.placeholder || "Select an option"}
                </option>
                {(field.options || []).map((opt, idx) => (
                  <option key={idx} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            ) : field.type === "RADIO" ? (
              <div className="mt-2 space-y-2">
                {(field.options || []).map((opt, idx) => (
                  <label
                    key={idx}
                    className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-700 hover:bg-slate-100/70 transition"
                  >
                    <input
                      type="radio"
                      name={key}
                      value={opt}
                      checked={value === opt}
                      onChange={() => handleFieldChange(key, opt)}
                      className="h-4 w-4 text-indigo-600"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            ) : field.type === "CHECKBOX" ? (
              <div className="mt-2 space-y-2">
                {(field.options || []).map((opt, idx) => {
                  const checked = Array.isArray(value) && value.includes(opt);
                  return (
                    <label
                      key={idx}
                      className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-700 hover:bg-slate-100/70 transition"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => handleCheckboxToggle(key, opt)}
                        className="h-4 w-4 rounded text-indigo-600"
                      />
                      <span>{opt}</span>
                    </label>
                  );
                })}
              </div>
            ) : (
              <input
                type={
                  field.type === "EMAIL"
                    ? "email"
                    : field.type === "PHONE"
                    ? "tel"
                    : field.type === "NUMBER"
                    ? "number"
                    : field.type === "DATE"
                    ? "date"
                    : "text"
                }
                value={value}
                onChange={(e) => handleFieldChange(key, e.target.value)}
                placeholder={field.placeholder || ""}
                className={baseInputClass}
              />
            )}

            {errorMsg && (
              <p className="mt-1 text-xs font-medium text-red-600">
                {errorMsg}
              </p>
            )}
          </div>
        );
      })}

      <button
        type="submit"
        disabled={submitting || fields.length === 0}
        style={{ backgroundColor: primaryColor }}
        className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-sm hover:opacity-95 transition disabled:opacity-60"
      >
        {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
        {submitLabel}
      </button>
    </form>
  );
}
