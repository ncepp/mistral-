import { formatCurrency } from "@/expenses";
import type { CategoryTotal } from "@/expenses";

interface CategoryChartProps {
  readonly categories: readonly CategoryTotal[];
  readonly totalCents: number;
}

export const CategoryChart = ({ categories, totalCents }: CategoryChartProps) => {
  if (categories.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center text-sm text-[#86868B]">
        Aucune dépense ce mois-ci.
      </div>
    );
  }

  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  const segments = categories.map((category) => {
    const length = (category.totalCents / totalCents) * circumference;
    const segment = { ...category, length, offset };
    offset += length;
    return segment;
  });

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row">
      <svg
        viewBox="0 0 200 200"
        className="h-48 w-48 shrink-0"
        role="img"
        aria-label="Répartition des dépenses par catégorie"
      >
        <circle cx="100" cy="100" r={radius} fill="none" stroke="#F5F5F7" strokeWidth="24" />
        {segments.map((segment) => (
          <circle
            key={segment.category}
            cx="100"
            cy="100"
            r={radius}
            fill="none"
            stroke={segment.color}
            strokeWidth="24"
            strokeDasharray={`${Math.max(0, segment.length - 3)} ${circumference}`}
            strokeDashoffset={-segment.offset}
            transform="rotate(-90 100 100)"
          >
            <title>{`${segment.label} : ${formatCurrency(segment.totalCents)}`}</title>
          </circle>
        ))}
        <text x="100" y="94" textAnchor="middle" fontSize="12" fill="#86868B">
          Total
        </text>
        <text x="100" y="118" textAnchor="middle" fontSize="16" fontWeight="600" fill="#1D1D1F">
          {formatCurrency(totalCents)}
        </text>
      </svg>
      <div className="w-full space-y-3">
        {categories.map((category) => (
          <div key={category.category} className="flex items-center justify-between gap-4 text-sm">
            <div className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: category.color }}
              />
              <span>{category.label}</span>
            </div>
            <span className="text-[#86868B]">
              {formatCurrency(category.totalCents)} · {category.percentage} %
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
