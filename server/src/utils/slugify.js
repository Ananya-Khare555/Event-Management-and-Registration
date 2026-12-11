export function toSlug(text) {
  if (typeof text !== "string") return "event";
  const cleaned = text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  return cleaned || "event";
}

export async function generateUniqueSlug(prisma, baseInput, excludeEventId = null) {
  const baseSlug = toSlug(baseInput);
  let candidate = baseSlug;
  let counter = 2;

  while (true) {
    const existing = await prisma.event.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });

    if (!existing || existing.id === excludeEventId) {
      return candidate;
    }

    candidate = `${baseSlug}-${counter}`;
    counter += 1;
  }
}
