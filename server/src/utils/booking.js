// Pure helpers for booking rules (unit-tested without a database).
const MIN_MINUTES = 15;
const MAX_MINUTES = 240;

function durationMinutes(start, end) {
  return (end.getTime() - start.getTime()) / 60000;
}

/** Validates the requested slot. Returns an error message or null. */
function validateSlot(start, end, now = new Date()) {
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 'Invalid date/time';
  if (end <= start) return 'End time must be after start time';
  if (start < now) return 'Start time must be in the future';
  const mins = durationMinutes(start, end);
  if (mins < MIN_MINUTES) return `Minimum booking is ${MIN_MINUTES} minutes`;
  if (mins > MAX_MINUTES) return `Maximum booking is ${MAX_MINUTES / 60} hours`;
  return null;
}

/** Two slots overlap when each starts before the other ends (back-to-back is allowed). */
function overlaps(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && aEnd > bStart;
}

/** Energy deliverable in the slot, assuming ~90% charging efficiency, and its cost. */
function estimate(powerKw, pricePerKwh, start, end) {
  const hours = durationMinutes(start, end) / 60;
  const kwh = Math.round(powerKw * hours * 0.9 * 100) / 100;
  const cost = Math.round(kwh * pricePerKwh * 100) / 100;
  return { kwh, cost };
}

module.exports = { validateSlot, overlaps, estimate, MIN_MINUTES, MAX_MINUTES };
