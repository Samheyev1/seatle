export function layoutSeats(total) {
  const rows = total <= 40 ? 4 : total <= 120 ? 6 : total <= 300 ? 9 : 12;
  const counts = [];
  const weight = (row) => row + 2;
  const weightSum = Array.from({ length: rows }, (_, row) => weight(row)).reduce((sum, item) => sum + item, 0);
  for (let row = 0; row < rows; row++) {
    counts.push(Math.max(1, Math.floor((total * weight(row)) / weightSum)));
  }
  let used = counts.reduce((sum, count) => sum + count, 0);
  let guard = 0;
  while (used < total) {
    counts[guard % rows] += 1;
    used += 1;
    guard += 1;
  }
  while (used > total && guard < total * 4) {
    const index = counts.findIndex((count) => count > 1);
    if (index < 0) break;
    counts[index] -= 1;
    used -= 1;
    guard += 1;
  }
  const points = [];
  for (let row = 0; row < rows; row++) {
    const seats = counts[row];
    const radius = 14 + (row * 30) / Math.max(1, rows - 1);
    for (let seat = 0; seat < seats; seat++) {
      const t = seats === 1 ? 0.5 : seat / (seats - 1);
      const angle = Math.PI * (0.98 - t * 0.96);
      points.push({
        x: +(50 + Math.cos(angle) * radius).toFixed(3),
        y: +(55 - Math.sin(angle) * radius * 0.84).toFixed(3),
      });
    }
  }
  return points.slice(0, total);
}

export function paintSeats(units, seatsById, total) {
  const ordered = [...units].sort((a, b) => b.votes - a.votes || a.name.localeCompare(b.name, "en"));
  const colors = [];
  for (const unit of ordered) {
    const count = Math.max(0, seatsById[unit.id] || 0);
    for (let i = 0; i < count && colors.length < total; i++) colors.push(unit.color);
  }
  while (colors.length < total) colors.push("#3c5260");
  return colors;
}

export function compositionLabel(title, units, seatsById) {
  const parts = units
    .map((unit) => ({ name: unit.name, seats: seatsById[unit.id] || 0 }))
    .filter((part) => part.seats > 0)
    .sort((a, b) => b.seats - a.seats || a.name.localeCompare(b.name, "en"));
  const placed = parts.reduce((sum, part) => sum + part.seats, 0);
  const head = parts
    .slice(0, 6)
    .map((part) => `${part.name} ${part.seats}`)
    .join(", ");
  const more = parts.length > 6 ? `, and ${parts.length - 6} more` : "";
  return `${title}. ${placed} seats shown. ${head}${more}.`;
}
