import { useState } from "react";
import { CheckCircle2, FileUp, Loader2, Trash2 } from "lucide-react";

export default function DynamicRegistrationForm({
  fields = [],
  values = {},
  errors = {},
  onChange,
  onFileUpload,
  onSubmit,
  submitLabel = "Complete Registration",
  submitting = false,
  primaryColor = "#4f46e5",
}) {
  const [uploadingKey, setUploadingKey] = useState("");
  const [uploadErrors, setUploadErrors] = useState({});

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

  async function handleFileSelect(fieldKey, e) {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowed = new Set([
      "application/pdf",
      "image/jpeg",
      "image/png",
      "image/webp",
    ]);
    if (!allowed.has(file.type)) {
      setUploadErrors((prev) => ({
        ...prev,
        [fieldKey]: "Only PDF, JPG, PNG, or WebP files are allowed",
      }));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadErrors((prev) => ({
        ...prev,
        [fieldKey]: "File must be 5 MB or smaller",
      }));
      return;
    }

    setUploadErrors((prev) => ({ ...prev, [fieldKey]: "" }));

    if (!onFileUpload) {
      // Preview mode inside Form Builder
      handleFieldChange(fieldKey, `/uploads/preview/${file.name}`);
      return;
    }

    setUploadingKey(fieldKey);
    try {
      const url = await onFileUpload(file);
      if (url) {
        handleFieldChange(fieldKey, url);
      }
    } catch (err) {
      setUploadErrors((prev) => ({
        ...prev,
        [fieldKey]: err.message || "File upload failed",
      }));
    } finally {
      setUploadingKey("");
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {fields.map((field) => {
        const key = field.fieldKey;
        const value = values[key] ?? (field.type === "CHECKBOX" ? [] : "");
        const errorMsg = uploadErrors[key] || errors[key];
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

            {field.type === "FILE" ? (
              <div className="mt-1.5">
                {value ? (
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                    <span className="inline-flex items-center gap-2 truncate">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      <span className="truncate">
                        Uploaded: {String(value).split("/").pop()}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleFieldChange(key, "")}
                      className="rounded p-1 text-slate-500 hover:bg-white hover:text-red-600"
                      aria-label="Remove uploaded file"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-xs sm:text-sm font-medium text-slate-600 hover:border-indigo-400 hover:bg-indigo-50/40 transition">
                    {uploadingKey === key ? (
                      <Loader2 className="h-4 w-4 animate-spin text-indigo-600 shrink-0" />
                    ) : (
                      <FileUp className="h-4 w-4 text-indigo-600 shrink-0" />
                    )}
                    <span>
                      {uploadingKey === key
                        ? "Uploading file..."
                        : field.placeholder || "Upload PDF or Image (max 5 MB)"}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,image/png,image/jpeg,image/webp"
                      onChange={(e) => handleFileSelect(key, e)}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            ) : field.type === "LONG_TEXT" ? (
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
        disabled={submitting || Boolean(uploadingKey) || fields.length === 0}
        style={{ backgroundColor: primaryColor }}
        className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-sm hover:opacity-95 transition disabled:opacity-60"
      >
        {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
        {submitLabel}
      </button>
    </form>
  );
}
