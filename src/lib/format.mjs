export function formatNumber(value) {
  return new Intl.NumberFormat("en-GB").format(value);
}

export function formatShare(votes, total) {
  if (!total || votes <= 0) return "0%";
  const share = (votes / total) * 100;
  if (share < 0.05) return "<0.1%";
  return `${share.toFixed(1)}%`;
}

export function formatSigned(value) {
  if (value > 0) return `+${value}`;
  return String(value);
}

export function starsText(stars) {
  return `${"★".repeat(stars)}${"☆".repeat(5 - stars)}`;
}
