export const EVENT_STATUS_STYLES = {
  DRAFT: {
    label: "Draft",
    classes: "bg-slate-100 text-slate-700 ring-slate-200",
  },
  PUBLISHED: {
    label: "Published",
    classes: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  },
  CLOSED: {
    label: "Closed",
    classes: "bg-amber-50 text-amber-700 ring-amber-200",
  },
  CANCELLED: {
    label: "Cancelled",
    classes: "bg-red-50 text-red-700 ring-red-200",
  },
};

export function formatEventDate(value) {
  if (!value) return "TBD";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "TBD";
  return date.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatDateTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
