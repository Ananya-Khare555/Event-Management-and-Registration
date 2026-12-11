import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  Eye,
  EyeOff,
  GripVertical,
  ImagePlus,
  Layers,
  Loader2,
  Maximize2,
  Monitor,
  Palette,
  Plus,
  Save,
  Smartphone,
  Trash2,
  Type,
  X,
} from "lucide-react";
import LandingPageRenderer from "../components/LandingPageRenderer";
import SectionEditor from "../components/SectionEditor";
import { apiRequest } from "../lib/api";
import {
  COLOR_PRESETS,
  FONT_OPTIONS,
  SECTION_TYPE_META,
  TEMPLATE_OPTIONS,
  createSectionByType,
} from "../lib/landingDefaults";
import { resolveMediaUrl } from "../lib/media";

export default function LandingPageBuilderPage() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [draft, setDraft] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [editorTab, setEditorTab] = useState("content"); // content | sections | style
  const [mobilePane, setMobilePane] = useState("editor"); // editor | preview
  const [previewDevice, setPreviewDevice] = useState("desktop"); // desktop | mobile
  const [expandedSectionId, setExpandedSectionId] = useState("sec-about");
  const [draggedIndex, setDraggedIndex] = useState(null);
  const [fullPreview, setFullPreview] = useState(false);

  const [newHighlight, setNewHighlight] = useState("");
  const [addSectionType, setAddSectionType] = useState("about");
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [saveError, setSaveError] = useState("");
  const [dirty, setDirty] = useState(false);

  const loadBuilder = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiRequest(`/events/${id}/landing-page`);
      setEvent(data.event);
      setDraft(data.landingPage);
      if (data.landingPage?.sections?.[0]?.id) {
        setExpandedSectionId(data.landingPage.sections[0].id);
      }
      setDirty(false);
    } catch (err) {
      setError(err.message || "Could not load landing page builder");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadBuilder();
  }, [loadBuilder]);

  function updateDraft(patch) {
    setDraft((prev) => ({ ...prev, ...patch }));
    setDirty(true);
    setSaveMessage("");
    setSaveError("");
  }

  function updateTheme(patch) {
    setDraft((prev) => ({
      ...prev,
      themeConfig: { ...(prev.themeConfig || {}), ...patch },
    }));
    setDirty(true);
    setSaveMessage("");
  }

  async function uploadImage(file) {
    const fd = new FormData();
    fd.append("image", file);
    const res = await apiRequest(`/events/${id}/landing-page/upload`, {
      method: "POST",
      body: fd,
    });
    return res.url;
  }

  async function handleBannerUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingBanner(true);
    setSaveError("");
    try {
      const url = await uploadImage(file);
      updateDraft({ bannerUrl: url });
    } catch (err) {
      setSaveError(err.message || "Banner upload failed");
    } finally {
      setUploadingBanner(false);
    }
  }

  function addHighlight() {
    const text = newHighlight.trim();
    if (!text) return;
    updateDraft({ highlights: [...(draft.highlights || []), text] });
    setNewHighlight("");
  }

  function removeHighlight(index) {
    const next = [...(draft.highlights || [])];
    next.splice(index, 1);
    updateDraft({ highlights: next });
  }

  function updateSection(index, updatedSection) {
    const next = [...(draft.sections || [])];
    next[index] = updatedSection;
    updateDraft({ sections: next });
  }

  function moveSection(index, direction) {
    const next = [...(draft.sections || [])];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    updateDraft({
      sections: next.map((sec, i) => ({ ...sec, order: i })),
    });
  }

  function handleDropSection(targetIndex) {
    if (draggedIndex === null || draggedIndex === targetIndex) {
      setDraggedIndex(null);
      return;
    }
    const next = [...(draft.sections || [])];
    const [moved] = next.splice(draggedIndex, 1);
    next.splice(targetIndex, 0, moved);
    setDraggedIndex(null);
    updateDraft({
      sections: next.map((sec, i) => ({ ...sec, order: i })),
    });
  }

  function removeSection(index) {
    const next = [...(draft.sections || [])];
    next.splice(index, 1);
    updateDraft({
      sections: next.map((sec, i) => ({ ...sec, order: i })),
    });
  }

  function handleAddSection() {
    const created = createSectionByType(addSectionType, event);
    const next = [...(draft.sections || []), { ...created, order: (draft.sections || []).length }];
    updateDraft({ sections: next });
    setExpandedSectionId(created.id);
  }

  async function handleSave() {
    setSaving(true);
    setSaveMessage("");
    setSaveError("");
    try {
      const data = await apiRequest(`/events/${id}/landing-page`, {
        method: "PUT",
        body: JSON.stringify({
          templateId: draft.templateId,
          headline: draft.headline,
          subheadline: draft.subheadline,
          description: draft.description,
          highlights: draft.highlights,
          bannerUrl: draft.bannerUrl,
          themeConfig: draft.themeConfig,
          sections: draft.sections,
        }),
      });
      setDraft(data.landingPage);
      setDirty(false);
      setSaveMessage("Landing page saved!");
    } catch (err) {
      setSaveError(err.message || "Failed to save landing page");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 gap-2">
        <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
        <span className="text-sm font-medium">Loading Landing Page Builder...</span>
      </div>
    );
  }

  if (error || !draft || !event) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md w-full rounded-2xl border border-red-200 bg-white p-6 text-center space-y-3">
          <AlertCircle className="h-8 w-8 text-red-600 mx-auto" />
          <p className="text-sm font-semibold text-slate-900">
            {error || "Unable to load landing page"}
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

  const bannerPreview = resolveMediaUrl(draft.bannerUrl || event.bannerUrl);

  return (
    <div className="min-h-screen flex flex-col bg-slate-100">
      {/* Top Bar */}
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
              Landing Page Builder — {event.title}
            </h1>
            <p className="text-[11px] text-slate-500">
              {dirty ? "Unsaved changes" : "All changes saved"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Mobile Pane Switcher */}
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
              Edit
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
            onClick={() => setFullPreview(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            <Maximize2 className="h-4 w-4" />
            <span className="hidden sm:inline">Preview Page</span>
          </button>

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
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </header>

      {/* Builder Status Toast */}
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

      {/* Main Split Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* Left Editor Sidebar */}
        <aside
          className={`w-full lg:w-[440px] xl:w-[470px] shrink-0 border-r border-slate-200 bg-white flex flex-col ${
            mobilePane === "preview" ? "hidden lg:flex" : "flex"
          }`}
        >
          {/* Editor Tabs */}
          <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50/70 p-1.5 gap-1">
            {[
              { id: "content", label: "Hero & Copy", icon: Type },
              { id: "sections", label: "Sections", icon: Layers },
              { id: "style", label: "Appearance", icon: Palette },
            ].map(({ id: tabId, label, icon: Icon }) => (
              <button
                key={tabId}
                type="button"
                onClick={() => setEditorTab(tabId)}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                  editorTab === tabId
                    ? "bg-white text-indigo-700 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {/* Tab 1: Hero & Content */}
            {editorTab === "content" && (
              <>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                    Custom Hero Banner
                  </label>
                  {bannerPreview && (
                    <div className="relative mb-2 overflow-hidden rounded-xl border border-slate-200">
                      <img
                        src={bannerPreview}
                        alt="Hero banner"
                        className="h-28 w-full object-cover"
                      />
                      {draft.bannerUrl && (
                        <button
                          type="button"
                          onClick={() => updateDraft({ bannerUrl: null })}
                          className="absolute right-2 top-2 rounded-lg bg-white/95 p-1.5 text-red-600 shadow"
                          aria-label="Remove custom banner"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700 hover:border-indigo-400 hover:bg-indigo-50/40">
                    {uploadingBanner ? (
                      <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
                    ) : (
                      <ImagePlus className="h-4 w-4 text-indigo-600" />
                    )}
                    {uploadingBanner ? "Uploading..." : "Upload Custom Banner"}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleBannerUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Page Headline *
                  </label>
                  <input
                    type="text"
                    value={draft.headline || ""}
                    onChange={(e) => updateDraft({ headline: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Subheadline
                  </label>
                  <input
                    type="text"
                    value={draft.subheadline || ""}
                    onChange={(e) =>
                      updateDraft({ subheadline: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Overview Description
                  </label>
                  <textarea
                    rows={4}
                    value={draft.description || ""}
                    onChange={(e) =>
                      updateDraft({ description: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-2">
                    Event Highlights
                  </label>
                  <div className="space-y-2 mb-2.5">
                    {(draft.highlights || []).map((item, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={item}
                          onChange={(e) => {
                            const next = [...draft.highlights];
                            next[idx] = e.target.value;
                            updateDraft({ highlights: next });
                          }}
                          className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => removeHighlight(idx)}
                          className="p-1.5 text-slate-400 hover:text-red-600"
                          aria-label="Remove highlight"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newHighlight}
                      onChange={(e) => setNewHighlight(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addHighlight();
                        }
                      }}
                      placeholder="Add highlight bullet..."
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={addHighlight}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* Tab 2: Sections Manager */}
            {editorTab === "sections" && (
              <div className="space-y-4">
                <p className="text-xs text-slate-500">
                  Drag or use arrows to reorder sections. Click any section to
                  edit its content.
                </p>

                <div className="space-y-2.5">
                  {(draft.sections || []).map((sec, idx) => {
                    const isExpanded = expandedSectionId === sec.id;
                    return (
                      <div
                        key={sec.id}
                        draggable
                        onDragStart={() => setDraggedIndex(idx)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => handleDropSection(idx)}
                        className={`rounded-xl border p-3 transition ${
                          isExpanded
                            ? "border-indigo-300 bg-white shadow-sm"
                            : "border-slate-200 bg-slate-50/70"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedSectionId(isExpanded ? null : sec.id)
                            }
                            className="flex flex-1 items-center gap-2 text-left min-w-0"
                          >
                            <GripVertical className="h-4 w-4 text-slate-400 shrink-0 cursor-grab" />
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-slate-900">
                                {sec.title}
                              </p>
                              <p className="text-[11px] uppercase text-slate-400">
                                {sec.type}
                              </p>
                            </div>
                          </button>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                updateSection(idx, {
                                  ...sec,
                                  enabled: sec.enabled === false,
                                })
                              }
                              title={
                                sec.enabled === false
                                  ? "Show section"
                                  : "Hide section"
                              }
                              className={`rounded p-1 ${
                                sec.enabled === false
                                  ? "text-slate-400 hover:bg-slate-200"
                                  : "text-indigo-600 hover:bg-indigo-50"
                              }`}
                            >
                              {sec.enabled === false ? (
                                <EyeOff className="h-3.5 w-3.5" />
                              ) : (
                                <Eye className="h-3.5 w-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => moveSection(idx, -1)}
                              disabled={idx === 0}
                              className="rounded p-1 text-slate-500 hover:bg-slate-200 disabled:opacity-30"
                              aria-label="Move up"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveSection(idx, 1)}
                              disabled={idx === draft.sections.length - 1}
                              className="rounded p-1 text-slate-500 hover:bg-slate-200 disabled:opacity-30"
                              aria-label="Move down"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeSection(idx)}
                              className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                              aria-label="Remove section"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        {isExpanded && (
                          <SectionEditor
                            section={sec}
                            onChange={(updated) => updateSection(idx, updated)}
                            onUploadImage={uploadImage}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Add Section */}
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3 flex items-center gap-2">
                  <select
                    value={addSectionType}
                    onChange={(e) => setAddSectionType(e.target.value)}
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  >
                    {SECTION_TYPE_META.map((item) => (
                      <option key={item.type} value={item.type}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleAddSection}
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Section
                  </button>
                </div>
              </div>
            )}

            {/* Tab 3: Appearance & Layout */}
            {editorTab === "style" && (
              <div className="space-y-5">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                    Page Layout Template
                  </label>
                  <div className="grid gap-2.5">
                    {TEMPLATE_OPTIONS.map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => updateDraft({ templateId: tpl.id })}
                        className={`rounded-xl border p-3 text-left transition ${
                          draft.templateId === tpl.id
                            ? "border-indigo-600 bg-indigo-50/70"
                            : "border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        <p className="text-sm font-bold text-slate-900">
                          {tpl.name}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-600">
                          {tpl.description}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                    Color Presets
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {COLOR_PRESETS.map((preset) => (
                      <button
                        key={preset.name}
                        type="button"
                        onClick={() =>
                          updateTheme({
                            primaryColor: preset.primary,
                            accentColor: preset.accent,
                            backgroundColor: preset.background,
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full"
                          style={{ backgroundColor: preset.primary }}
                        />
                        {preset.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Primary
                    </label>
                    <input
                      type="color"
                      value={draft.themeConfig?.primaryColor || "#4f46e5"}
                      onChange={(e) =>
                        updateTheme({ primaryColor: e.target.value })
                      }
                      className="h-10 w-full cursor-pointer rounded-lg border border-slate-300"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Accent
                    </label>
                    <input
                      type="color"
                      value={draft.themeConfig?.accentColor || "#0ea5e9"}
                      onChange={(e) =>
                        updateTheme({ accentColor: e.target.value })
                      }
                      className="h-10 w-full cursor-pointer rounded-lg border border-slate-300"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Background
                    </label>
                    <input
                      type="color"
                      value={draft.themeConfig?.backgroundColor || "#f8fafc"}
                      onChange={(e) =>
                        updateTheme({ backgroundColor: e.target.value })
                      }
                      className="h-10 w-full cursor-pointer rounded-lg border border-slate-300"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                    Font Style
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {FONT_OPTIONS.map((font) => (
                      <button
                        key={font.id}
                        type="button"
                        onClick={() => updateTheme({ fontFamily: font.id })}
                        className={`rounded-xl border px-3 py-2 text-xs font-semibold ${font.className} ${
                          (draft.themeConfig?.fontFamily || "sans") === font.id
                            ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                            : "border-slate-200 text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {font.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                    Card Appearance
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: "shadow", label: "Soft Shadow" },
                      { id: "bordered", label: "Crisp Border" },
                    ].map((styleOpt) => (
                      <button
                        key={styleOpt.id}
                        type="button"
                        onClick={() => updateTheme({ cardStyle: styleOpt.id })}
                        className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
                          (draft.themeConfig?.cardStyle || "shadow") ===
                          styleOpt.id
                            ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                            : "border-slate-200 text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {styleOpt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Right Live Preview Canvas */}
        <section
          className={`flex-1 overflow-y-auto bg-slate-100/80 p-4 sm:p-6 ${
            mobilePane === "editor" ? "hidden lg:block" : "block"
          }`}
        >
          <div
            className={`mx-auto overflow-hidden rounded-2xl border border-slate-300/90 bg-white shadow-elevated transition-all duration-300 ${
              previewDevice === "mobile" ? "max-w-[390px]" : "max-w-5xl"
            }`}
          >
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-500">
              <div className="flex items-center gap-2">
                <div className="hidden sm:flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                </div>
                <span className="truncate max-w-[180px] sm:max-w-none font-medium text-slate-600">
                  /event/{event.slug}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className="hidden lg:inline-flex rounded-lg bg-slate-200/70 p-0.5">
                  <button
                    type="button"
                    onClick={() => setPreviewDevice("desktop")}
                    className={`rounded-md p-1 transition ${
                      previewDevice === "desktop"
                        ? "bg-white text-slate-900 shadow-sm"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                    title="Desktop width"
                  >
                    <Monitor className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewDevice("mobile")}
                    className={`rounded-md p-1 transition ${
                      previewDevice === "mobile"
                        ? "bg-white text-slate-900 shadow-sm"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                    title="Mobile width"
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                  </button>
                </div>
                <span className="rounded-full bg-white border border-slate-200 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                  {draft.templateId === "minimal"
                    ? "Minimal Editorial"
                    : "Modern Hero"}
                </span>
              </div>
            </div>
            <LandingPageRenderer event={event} landingPage={draft} />
          </div>
        </section>
      </div>

      {/* Fullscreen Preview Modal */}
      {fullPreview && (
        <div className="fixed inset-0 z-50 flex flex-col bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-4 py-3 text-white">
            <span className="text-xs sm:text-sm font-semibold">
              Full Page Preview (Before Publishing) — /event/{event.slug}
            </span>
            <button
              type="button"
              onClick={() => setFullPreview(false)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-white/20"
            >
              <X className="h-4 w-4" />
              Close Preview
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">
            <LandingPageRenderer event={event} landingPage={draft} />
          </div>
        </div>
      )}
    </div>
  );
}
