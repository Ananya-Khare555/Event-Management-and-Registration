export function computeRegistrationStatus(event, categories = [], now = new Date()) {
  const categoryStats = categories.map((cat) => {
    const registeredCount = cat._count?.registrations ?? cat.registeredCount ?? 0;
    const rawRemaining = Math.max(0, cat.quantity - registeredCount);
    return {
      id: cat.id,
      name: cat.name,
      description: cat.description || null,
      quantity: cat.quantity,
      order: cat.order ?? 0,
      registeredCount,
      rawRemaining,
    };
  });

  const totalRegistered = categoryStats.reduce(
    (sum, c) => sum + c.registeredCount,
    0
  );
  const sumCategoryQuantities = categoryStats.reduce(
    (sum, c) => sum + c.quantity,
    0
  );
  const sumCategoryRemaining = categoryStats.reduce(
    (sum, c) => sum + c.rawRemaining,
    0
  );

  const hasMaxLimit =
    typeof event.maxRegistrations === "number" && event.maxRegistrations > 0;
  const eventCapRemaining = hasMaxLimit
    ? Math.max(0, event.maxRegistrations - totalRegistered)
    : sumCategoryRemaining;

  const effectiveTotalCapacity = hasMaxLimit
    ? Math.min(event.maxRegistrations, sumCategoryQuantities)
    : sumCategoryQuantities;

  const totalRemainingSeats = Math.min(sumCategoryRemaining, eventCapRemaining);

  const enrichedCategories = categoryStats.map((cat) => ({
    ...cat,
    remainingSeats: Math.min(cat.rawRemaining, eventCapRemaining),
  }));

  const regStart = event.registrationStart
    ? new Date(event.registrationStart)
    : null;
  const regEnd = event.registrationEnd ? new Date(event.registrationEnd) : null;

  const notStarted = Boolean(regStart && now < regStart);
  const ended = Boolean(regEnd && now > regEnd);
  const soldOut = categories.length === 0 || totalRemainingSeats <= 0;

  let isOpen = false;
  let closedReason = null;

  if (event.status === "CANCELLED") {
    closedReason = "This event has been cancelled.";
  } else if (event.status === "CLOSED") {
    closedReason = "Registrations have been closed by the organizer.";
  } else if (event.status !== "PUBLISHED") {
    closedReason = "This event is not published yet.";
  } else if (notStarted) {
    closedReason = `Registration opens on ${regStart.toLocaleString()}.`;
  } else if (ended) {
    closedReason = "Registration deadline has passed.";
  } else if (soldOut) {
    closedReason = "All seats are sold out.";
  } else {
    isOpen = true;
  }

  return {
    isOpen,
    closedReason,
    notStarted,
    ended,
    soldOut,
    totalRegistered,
    sumCategoryQuantities,
    effectiveTotalCapacity,
    totalRemainingSeats,
    categories: enrichedCategories,
  };
}
