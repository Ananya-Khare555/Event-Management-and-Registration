import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  ClipboardList,
  GripVertical,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import DynamicRegistrationForm from "../components/DynamicRegistrationForm";
import { apiRequest } from "../lib/api";
import {
  FIELD_TYPES,
  OPTION_TYPES,
  QUICK_ADD_PRESETS,
  toClientFieldKey,
  validateClientFormResponses,
} from "../lib/formFieldPresets";

function makeUniqueClientKey(label, fields, currentIdx = -1) {
  const existing = new Set(
    fields
      .filter((_, idx) => idx !== currentIdx)
      .map((f) => f.fieldKey)
      .filter(Boolean)
  );
  const base = toClientFieldKey(label);
  let candidate = base;
  let counter = 2;
  while (existing.has(candidate)) {
    candidate = `${base}_${counter}`;
    counter += 1;
  }
  return candidate;
}

export default function FormBuilderPage() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [fields, setFields] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [expandedIndex, setExpandedIndex] = useState(0);
  const [mobilePane, setMobilePane] = useState("editor");
  const [draggedIndex, setDraggedIndex] = useState(null);

  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [saveError, setSaveError] = useState("");

  // Interactive test state for right-hand preview
  const [previewValues, setPreviewValues] = useState({});
  const [previewErrors, setPreviewErrors] = useState({});
  const [previewValidated, setPreviewValidated] = useState(false);

  const loadForm = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiRequest(`/events/${id}/form-fields`);
      setEvent(data.event);
      setFields(data.fields || []);
      setDirty(false);
    } catch (err) {
      setError(err.message || "Could not load form builder");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadForm();
  }, [loadForm]);

  function commitFields(nextFields) {
    setFields(nextFields.map((f, idx) => ({ ...f, order: idx })));
    setDirty(true);
    setSaveMessage("");
    setSaveError("");
  }

  function addPresetField(preset) {
    const fieldKey = makeUniqueClientKey(preset.label, fields);
    const next = [
      ...fields,
      {
        id: `temp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label: preset.label,
        fieldKey,
        type: preset.type,
        placeholder: preset.placeholder || "",
        required: Boolean(preset.required),
        options: preset.options ? [...preset.options] : null,
        validationRules: preset.validationRules
          ? { ...preset.validationRules }
          : null,
      },
    ];
    commitFields(next);
    setExpandedIndex(next.length - 1);
  }

  function addCustomField() {
    const label = `Custom Field ${fields.length + 1}`;
    addPresetField({
      label,
      type: "SHORT_TEXT",
      placeholder: "Enter response",
      required: false,
    });
  }

  function updateField(index, patch) {
    const next = [...fields];
    const current = { ...next[index], ...patch };

    if (patch.label !== undefined && String(current.id || "").startsWith("temp-")) {
      current.fieldKey = makeUniqueClientKey(patch.label, next, index);
    }

    if (patch.type !== undefined) {
      if (OPTION_TYPES.has(patch.type) && (!current.options || current.options.length === 0)) {
        current.options = ["Option 1", "Option 2"];
      } else if (!OPTION_TYPES.has(patch.type)) {
        current.options = null;
      }
      if (
        patch.type !== "SHORT_TEXT" &&
        patch.type !== "LONG_TEXT" &&
        patch.type !== "NUMBER"
      ) {
        current.validationRules = null;
      }
    }

    next[index] = current;
    commitFields(next);
  }

  function moveField(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= fields.length) return;
    const next = [...fields];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    commitFields(next);
    setExpandedIndex(target);
  }

  function handleDropField(targetIndex) {
    if (draggedIndex === null || draggedIndex === targetIndex) {
      setDraggedIndex(null);
      return;
    }
    const next = [...fields];
    const [moved] = next.splice(draggedIndex, 1);
    next.splice(targetIndex, 0, moved);
    setDraggedIndex(null);
    commitFields(next);
    setExpandedIndex(targetIndex);
  }

  function removeField(index) {
    const next = [...fields];
    next.splice(index, 1);
    commitFields(next);
    setExpandedIndex((prev) => Math.max(0, Math.min(prev, next.length - 1)));
  }

  async function handleSave() {
    if (fields.length === 0) {
      setSaveError("Add at least one field before saving");
      return;
    }
    setSaving(true);
    setSaveError("");
    setSaveMessage("");
    try {
      const data = await apiRequest(`/events/${id}/form-fields`, {
        method: "PUT",
        body: JSON.stringify({ fields }),
      });
      setFields(data.fields || []);
      setDirty(false);
      setSaveMessage("Registration form saved!");
    } catch (err) {
      setSaveError(err.message || "Could not save registration form");
    } finally {
      setSaving(false);
    }
  }

  function handlePreviewChange(key, value) {
    setPreviewValues((prev) => ({ ...prev, [key]: value }));
    setPreviewErrors((prev) => ({ ...prev, [key]: "" }));
    setPreviewValidated(false);
  }

  function handleTestPreviewSubmit(e) {
    e.preventDefault();
    const errs = validateClientFormResponses(fields, previewValues);
    setPreviewErrors(errs);
    setPreviewValidated(Object.keys(errs).length === 0);
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 gap-2">
        <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
        <span className="text-sm font-medium">Loading Form Builder...</span>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md w-full rounded-2xl border border-red-200 bg-white p-6 text-center space-y-3">
          <AlertCircle className="h-8 w-8 text-red-600 mx-auto" />
          <p className="text-sm font-semibold text-slate-900">
            {error || "Unable to load form builder"}
          </p>
          <Link
            to={`/events/${id}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Event Workspace
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-100">
      {/* Top Studio Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to={`/events/${id}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Workspace
          </Link>
          <div className="min-w-0">
            <h1 className="truncate text-sm sm:text-base font-bold text-slate-900">
              Registration Form Builder — {event.title}
            </h1>
            <p className="text-[11px] text-slate-500">
              {fields.length} field{fields.length === 1 ? "" : "s"} •{" "}
              {dirty ? "Unsaved changes" : "All changes saved"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg bg-slate-100 p-0.5 lg:hidden">
            <button
              type="button"
              onClick={() => setMobilePane("editor")}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                mobilePane === "editor"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600"
              }`}
            >
              Builder
            </button>
            <button
              type="button"
              onClick={() => setMobilePane("preview")}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                mobilePane === "preview"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600"
              }`}
            >
              Preview
            </button>
          </div>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm hover:opacity-95 transition disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {saving ? "Saving..." : "Save Form"}
          </button>
        </div>
      </header>

      {(saveMessage || saveError) && (
        <div
          className={`px-4 py-2 text-xs font-medium flex items-center justify-center gap-2 ${
            saveError
              ? "bg-red-50 text-red-700 border-b border-red-200"
              : "bg-emerald-50 text-emerald-700 border-b border-emerald-200"
          }`}
        >
          {saveError ? (
            <AlertCircle className="h-4 w-4" />
          ) : (
            <CheckCircle2 className="h-4 w-4" />
          )}
          <span>{saveError || saveMessage}</span>
        </div>
      )}

      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* Left Editor Panel */}
        <aside
          className={`w-full lg:w-[490px] xl:w-[530px] shrink-0 border-r border-slate-200 bg-white flex flex-col ${
            mobilePane === "preview" ? "hidden lg:flex" : "flex"
          }`}
        >
          <div className="flex-1 overflow-y-auto p-5 space-y-6">
            {/* Quick-add presets */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
                  <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                  Quick-Add Common Fields
                </span>
                <button
                  type="button"
                  onClick={addCustomField}
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-700 transition"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Custom Field
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_ADD_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => addPresetField(preset)}
                    className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 transition"
                  >
                    <Plus className="h-3 w-3" />
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Active Fields List */}
            <div className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Form Fields (Drag or use arrows to reorder)
              </h2>

              {fields.length === 0 && (
                <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                  No fields yet. Click any preset above or add a Custom Field.
                </div>
              )}

              {fields.map((field, idx) => {
                const isExpanded = expandedIndex === idx;
                const hasOptions = OPTION_TYPES.has(field.type);
                const isText =
                  field.type === "SHORT_TEXT" || field.type === "LONG_TEXT";
                const isNum = field.type === "NUMBER";
                const typeLabel =
                  FIELD_TYPES.find((t) => t.value === field.type)?.label ||
                  field.type;

                return (
                  <div
                    key={field.id || `${field.fieldKey}-${idx}`}
                    draggable
                    onDragStart={() => setDraggedIndex(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleDropField(idx)}
                    className={`rounded-xl border p-3.5 transition ${
                      isExpanded
                        ? "border-indigo-300 bg-white shadow-soft"
                        : "border-slate-200 bg-slate-50/70"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedIndex(isExpanded ? -1 : idx)
                        }
                        className="flex flex-1 items-center gap-2 text-left min-w-0"
                      >
                        <GripVertical className="h-4 w-4 text-slate-400 shrink-0 cursor-grab" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-semibold text-slate-900">
                              {field.label || "Untitled field"}
                            </span>
                            {field.required && (
                              <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700 ring-1 ring-inset ring-rose-200">
                                Required
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500">
                            {typeLabel}
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => moveField(idx, -1)}
                          disabled={idx === 0}
                          className="rounded p-1 text-slate-500 hover:bg-slate-200 disabled:opacity-30"
                          aria-label="Move field up"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveField(idx, 1)}
                          disabled={idx === fields.length - 1}
                          className="rounded p-1 text-slate-500 hover:bg-slate-200 disabled:opacity-30"
                          aria-label="Move field down"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeField(idx)}
                          className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          aria-label="Remove field"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="mt-3.5 pt-3.5 border-t border-slate-100 space-y-3">
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <label className="block text-xs font-medium text-slate-600">
                              Field Label *
                            </label>
                            <input
                              type="text"
                              value={field.label}
                              onChange={(e) =>
                                updateField(idx, { label: e.target.value })
                              }
                              className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-slate-600">
                              Field Type
                            </label>
                            <select
                              value={field.type}
                              onChange={(e) =>
                                updateField(idx, { type: e.target.value })
                              }
                              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                            >
                              {FIELD_TYPES.map((t) => (
                                <option key={t.value} value={t.value}>
                                  {t.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          {field.type !== "RADIO" &&
                            field.type !== "CHECKBOX" &&
                            field.type !== "DATE" && (
                              <div className="flex-1">
                                <label className="block text-xs font-medium text-slate-600">
                                  Placeholder
                                </label>
                                <input
                                  type="text"
                                  value={field.placeholder || ""}
                                  onChange={(e) =>
                                    updateField(idx, {
                                      placeholder: e.target.value,
                                    })
                                  }
                                  placeholder="Optional helper text"
                                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                                />
                              </div>
                            )}

                          <label className="inline-flex cursor-pointer items-center gap-2 pt-4 sm:pt-5 text-xs font-semibold text-slate-700">
                            <input
                              type="checkbox"
                              checked={Boolean(field.required)}
                              onChange={(e) =>
                                updateField(idx, { required: e.target.checked })
                              }
                              className="h-4 w-4 rounded text-indigo-600"
                            />
                            Mandatory field
                          </label>
                        </div>

                        {/* Options Editor for Dropdown / Radio / Checkbox */}
                        {hasOptions && (
                          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
                            <label className="block text-xs font-semibold text-slate-700">
                              Options
                            </label>
                            {(field.options || []).map((opt, optIdx) => (
                              <div
                                key={optIdx}
                                className="flex items-center gap-2"
                              >
                                <input
                                  type="text"
                                  value={opt}
                                  onChange={(e) => {
                                    const opts = [...(field.options || [])];
                                    opts[optIdx] = e.target.value;
                                    updateField(idx, { options: opts });
                                  }}
                                  className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    const opts = [...(field.options || [])];
                                    opts.splice(optIdx, 1);
                                    updateField(idx, { options: opts });
                                  }}
                                  disabled={(field.options || []).length <= 1}
                                  className="p-1 text-slate-400 hover:text-red-600 disabled:opacity-30"
                                  aria-label="Remove option"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ))}
                            <button
                              type="button"
                              onClick={() =>
                                updateField(idx, {
                                  options: [
                                    ...(field.options || []),
                                    `Option ${(field.options || []).length + 1}`,
                                  ],
                                })
                              }
                              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              Add Option
                            </button>
                          </div>
                        )}

                        {/* Optional Custom Validation Rules */}
                        {(isText || isNum) && (
                          <div className="grid grid-cols-2 gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
                            {isText ? (
                              <>
                                <div>
                                  <label className="block text-[11px] font-medium text-slate-600">
                                    Min Length (optional)
                                  </label>
                                  <input
                                    type="number"
                                    min={0}
                                    value={field.validationRules?.minLength ?? ""}
                                    onChange={(e) =>
                                      updateField(idx, {
                                        validationRules: {
                                          ...(field.validationRules || {}),
                                          minLength: e.target.value
                                            ? Number(e.target.value)
                                            : undefined,
                                        },
                                      })
                                    }
                                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[11px] font-medium text-slate-600">
                                    Max Length (optional)
                                  </label>
                                  <input
                                    type="number"
                                    min={1}
                                    value={field.validationRules?.maxLength ?? ""}
                                    onChange={(e) =>
                                      updateField(idx, {
                                        validationRules: {
                                          ...(field.validationRules || {}),
                                          maxLength: e.target.value
                                            ? Number(e.target.value)
                                            : undefined,
                                        },
                                      })
                                    }
                                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                                  />
                                </div>
                              </>
                            ) : (
                              <>
                                <div>
                                  <label className="block text-[11px] font-medium text-slate-600">
                                    Min Value (optional)
                                  </label>
                                  <input
                                    type="number"
                                    value={field.validationRules?.min ?? ""}
                                    onChange={(e) =>
                                      updateField(idx, {
                                        validationRules: {
                                          ...(field.validationRules || {}),
                                          min:
                                            e.target.value === ""
                                              ? undefined
                                              : Number(e.target.value),
                                        },
                                      })
                                    }
                                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[11px] font-medium text-slate-600">
                                    Max Value (optional)
                                  </label>
                                  <input
                                    type="number"
                                    value={field.validationRules?.max ?? ""}
                                    onChange={(e) =>
                                      updateField(idx, {
                                        validationRules: {
                                          ...(field.validationRules || {}),
                                          max:
                                            e.target.value === ""
                                              ? undefined
                                              : Number(e.target.value),
                                        },
                                      })
                                    }
                                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                                  />
                                </div>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Right Interactive Live Preview */}
        <section
          className={`flex-1 overflow-y-auto p-4 sm:p-8 ${
            mobilePane === "editor" ? "hidden lg:block" : "block"
          }`}
        >
          <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-elevated space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <ClipboardList className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Registration Form Preview
                  </h2>
                  <p className="text-xs text-slate-500">
                    Test filling out fields &amp; validation below
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPreviewValues({});
                  setPreviewErrors({});
                  setPreviewValidated(false);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            </div>

            {previewValidated && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>All form fields and validations passed!</span>
              </div>
            )}

            <DynamicRegistrationForm
              fields={fields}
              values={previewValues}
              errors={previewErrors}
              onChange={handlePreviewChange}
              onSubmit={handleTestPreviewSubmit}
              submitLabel="Test Form Validation"
            />
          </div>
        </section>
      </div>
    </div>
  );
}
