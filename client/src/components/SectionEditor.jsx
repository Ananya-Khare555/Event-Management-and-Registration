import { useState } from "react";
import { ImagePlus, Loader2, Plus, Trash2 } from "lucide-react";
import { resolveMediaUrl } from "../lib/media";

export default function SectionEditor({ section, onChange, onUploadImage }) {
  const [uploadingIdx, setUploadingIdx] = useState(null);
  const content = section.content || {};

  function updateContent(patch) {
    onChange({
      ...section,
      content: { ...content, ...patch },
    });
  }

  function updateArrayItem(index, patch) {
    const items = Array.isArray(content.items) ? [...content.items] : [];
    items[index] = { ...items[index], ...patch };
    updateContent({ items });
  }

  function addArrayItem(blankItem) {
    const items = Array.isArray(content.items) ? [...content.items] : [];
    items.push(blankItem);
    updateContent({ items });
  }

  function removeArrayItem(index) {
    const items = Array.isArray(content.items) ? [...content.items] : [];
    items.splice(index, 1);
    updateContent({ items });
  }

  async function handleItemImage(index, field, file) {
    if (!file || !onUploadImage) return;
    setUploadingIdx(`${index}-${field}`);
    try {
      const url = await onUploadImage(file);
      if (url) {
        updateArrayItem(index, { [field]: url });
      }
    } finally {
      setUploadingIdx(null);
    }
  }

  return (
    <div className="mt-3 pt-3 border-t border-slate-100 space-y-3">
      <div>
        <label className="block text-xs font-medium text-slate-600">
          Section Heading
        </label>
        <input
          type="text"
          value={section.title}
          onChange={(e) => onChange({ ...section, title: e.target.value })}
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
        />
      </div>

      {section.type === "about" && (
        <div>
          <label className="block text-xs font-medium text-slate-600">
            About Content
          </label>
          <textarea
            rows={4}
            value={content.body || ""}
            onChange={(e) => updateContent({ body: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      )}

      {section.type === "schedule" && (
        <div className="space-y-2.5">
          {(content.items || []).map((slot, idx) => (
            <div
              key={idx}
              className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  value={slot.time || ""}
                  onChange={(e) =>
                    updateArrayItem(idx, { time: e.target.value })
                  }
                  placeholder="10:00 AM"
                  className="w-28 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                />
                <input
                  type="text"
                  value={slot.title || ""}
                  onChange={(e) =>
                    updateArrayItem(idx, { title: e.target.value })
                  }
                  placeholder="Session title"
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                />
                <button
                  type="button"
                  onClick={() => removeArrayItem(idx)}
                  className="p-1 text-slate-400 hover:text-red-600"
                  aria-label="Remove schedule item"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <input
                type="text"
                value={slot.description || ""}
                onChange={(e) =>
                  updateArrayItem(idx, { description: e.target.value })
                }
                placeholder="Short session details"
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
              />
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              addArrayItem({ time: "11:00 AM", title: "", description: "" })
            }
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Schedule Slot
          </button>
        </div>
      )}

      {section.type === "speakers" && (
        <div className="space-y-2.5">
          {(content.items || []).map((sp, idx) => {
            const photoSrc = resolveMediaUrl(sp.photoUrl);
            const busy = uploadingIdx === `${idx}-photoUrl`;
            return (
              <div
                key={idx}
                className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={sp.name || ""}
                    onChange={(e) =>
                      updateArrayItem(idx, { name: e.target.value })
                    }
                    placeholder="Speaker name"
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => removeArrayItem(idx)}
                    className="p-1 text-slate-400 hover:text-red-600"
                    aria-label="Remove speaker"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <input
                  type="text"
                  value={sp.role || ""}
                  onChange={(e) =>
                    updateArrayItem(idx, { role: e.target.value })
                  }
                  placeholder="Role / Company"
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                />
                <input
                  type="text"
                  value={sp.bio || ""}
                  onChange={(e) => updateArrayItem(idx, { bio: e.target.value })}
                  placeholder="Short bio"
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                />
                <div className="flex items-center gap-2">
                  {photoSrc && (
                    <img
                      src={photoSrc}
                      alt={sp.name}
                      className="h-8 w-8 rounded-full object-cover border border-slate-200"
                    />
                  )}
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100">
                    {busy ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <ImagePlus className="h-3 w-3 text-indigo-600" />
                    )}
                    {photoSrc ? "Change Photo" : "Upload Photo"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleItemImage(idx, "photoUrl", e.target.files?.[0])
                      }
                    />
                  </label>
                </div>
              </div>
            );
          })}
          <button
            type="button"
            onClick={() =>
              addArrayItem({ name: "", role: "", bio: "", photoUrl: "" })
            }
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Speaker
          </button>
        </div>
      )}

      {section.type === "sponsors" && (
        <div className="space-y-2.5">
          {(content.items || []).map((sp, idx) => {
            const logoSrc = resolveMediaUrl(sp.logoUrl);
            const busy = uploadingIdx === `${idx}-logoUrl`;
            return (
              <div
                key={idx}
                className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={sp.name || ""}
                    onChange={(e) =>
                      updateArrayItem(idx, { name: e.target.value })
                    }
                    placeholder="Sponsor name"
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                  />
                  <input
                    type="text"
                    value={sp.tier || ""}
                    onChange={(e) =>
                      updateArrayItem(idx, { tier: e.target.value })
                    }
                    placeholder="Tier (e.g. Gold)"
                    className="w-28 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => removeArrayItem(idx)}
                    className="p-1 text-slate-400 hover:text-red-600"
                    aria-label="Remove sponsor"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <input
                  type="url"
                  value={sp.website || ""}
                  onChange={(e) =>
                    updateArrayItem(idx, { website: e.target.value })
                  }
                  placeholder="Website URL (optional)"
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                />
                <div className="flex items-center gap-2">
                  {logoSrc && (
                    <img
                      src={logoSrc}
                      alt={sp.name}
                      className="h-8 max-w-[80px] object-contain rounded border border-slate-200 bg-white p-0.5"
                    />
                  )}
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100">
                    {busy ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <ImagePlus className="h-3 w-3 text-indigo-600" />
                    )}
                    {logoSrc ? "Change Logo" : "Upload Logo"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleItemImage(idx, "logoUrl", e.target.files?.[0])
                      }
                    />
                  </label>
                </div>
              </div>
            );
          })}
          <button
            type="button"
            onClick={() =>
              addArrayItem({ name: "", tier: "Partner", logoUrl: "", website: "" })
            }
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Sponsor
          </button>
        </div>
      )}

      {section.type === "venue" && (
        <div className="space-y-2">
          <div className="grid grid-cols-3 gap-2">
            <select
              value={content.mode || "OFFLINE"}
              onChange={(e) => updateContent({ mode: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="OFFLINE">Offline</option>
              <option value="ONLINE">Online</option>
            </select>
            <input
              type="text"
              value={content.location || ""}
              onChange={(e) => updateContent({ location: e.target.value })}
              placeholder="Venue or platform"
              className="col-span-2 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
            />
          </div>
          <input
            type="text"
            value={content.notes || ""}
            onChange={(e) => updateContent({ notes: e.target.value })}
            placeholder="Directions / check-in notes"
            className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
          />
          <input
            type="url"
            value={content.mapLink || ""}
            onChange={(e) => updateContent({ mapLink: e.target.value })}
            placeholder="Google Maps / Join link (optional)"
            className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
          />
        </div>
      )}

      {section.type === "faqs" && (
        <div className="space-y-2.5">
          {(content.items || []).map((faq, idx) => (
            <div
              key={idx}
              className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  value={faq.question || ""}
                  onChange={(e) =>
                    updateArrayItem(idx, { question: e.target.value })
                  }
                  placeholder="Question"
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                />
                <button
                  type="button"
                  onClick={() => removeArrayItem(idx)}
                  className="p-1 text-slate-400 hover:text-red-600"
                  aria-label="Remove FAQ"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <textarea
                rows={2}
                value={faq.answer || ""}
                onChange={(e) =>
                  updateArrayItem(idx, { answer: e.target.value })
                }
                placeholder="Answer"
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
              />
            </div>
          ))}
          <button
            type="button"
            onClick={() => addArrayItem({ question: "", answer: "" })}
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            <Plus className="h-3.5 w-3.5" />
            Add FAQ
          </button>
        </div>
      )}

      {section.type === "contact" && (
        <div className="space-y-2">
          <input
            type="text"
            value={content.organizer || ""}
            onChange={(e) => updateContent({ organizer: e.target.value })}
            placeholder="Organizer name"
            className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
          />
          <input
            type="text"
            value={content.contact || ""}
            onChange={(e) => updateContent({ contact: e.target.value })}
            placeholder="Contact email / phone"
            className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
          />
          <input
            type="text"
            value={content.note || ""}
            onChange={(e) => updateContent({ note: e.target.value })}
            placeholder="Additional contact note (optional)"
            className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
          />
        </div>
      )}
    </div>
  );
}
