import { useMemo } from "react";
import { compositionLabel, layoutSeats, paintSeats } from "../lib/layout.mjs";

type Unit = {
  id: string;
  name: string;
  votes: number;
  color: string;
};

export function Parliament({
  units,
  seatsById,
  total,
  title,
}: {
  units: Unit[];
  seatsById: Record<string, number>;
  total: number;
  title: string;
}) {
  const points = useMemo(() => layoutSeats(total), [total]);
  const colors = paintSeats(units, seatsById, total);
  const radius = total > 400 ? 0.62 : total > 150 ? 1.05 : 1.85;
  return (
    <svg className="parliament" viewBox="0 0 100 62" role="img" aria-label={compositionLabel(title, units, seatsById)}>
      <path d="M8 56c8-18 22-28 42-28s34 10 42 28" fill="none" stroke="rgba(243,236,223,0.16)" strokeWidth="0.6" />
      {points.map((point, index) => (
        <circle
          key={index}
          cx={point.x}
          cy={point.y}
          r={radius}
          fill={colors[index] || "#314049"}
          style={{ transitionDelay: `${Math.min(index, 48) * 6}ms` }}
        />
      ))}
    </svg>
  );
}
