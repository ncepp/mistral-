import { formatCurrency } from "@/expenses";
import type { MonthTotal } from "@/expenses";

interface TrendChartProps {
  readonly data: readonly MonthTotal[];
}

export const TrendChart = ({ data }: TrendChartProps) => {
  const width = 640;
  const height = 220;
  const paddingX = 32;
  const paddingTop = 24;
  const paddingBottom = 42;
  const baseline = height - paddingBottom;
  const usableHeight = baseline - paddingTop;
  const maximum = Math.max(1, ...data.map((item) => item.totalCents));
  const points = data.map((item, index) => ({
    ...item,
    x: paddingX + (index * (width - paddingX * 2)) / Math.max(data.length - 1, 1),
    y: baseline - (item.totalCents / maximum) * usableHeight,
  }));
  const linePath = points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
    .join(" ");
  const first = points[0];
  const last = points[points.length - 1];
  const areaPath =
    first === undefined || last === undefined
      ? ""
      : `${linePath} L ${last.x} ${baseline} L ${first.x} ${baseline} Z`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-auto w-full"
      role="img"
      aria-label="Évolution des dépenses sur six mois"
    >
      {[0.25, 0.5, 0.75, 1].map((ratio) => (
        <line
          key={ratio}
          x1={paddingX}
          x2={width - paddingX}
          y1={baseline - ratio * usableHeight}
          y2={baseline - ratio * usableHeight}
          stroke="#E8E8ED"
          strokeWidth="1"
        />
      ))}
      {areaPath !== "" && <path d={areaPath} fill="#0071E3" fillOpacity="0.10" />}
      {linePath !== "" && (
        <path
          d={linePath}
          fill="none"
          stroke="#0071E3"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {points.map((point) => (
        <g key={point.key}>
          <circle cx={point.x} cy={point.y} r="5" fill="#0071E3">
            <title>{`${point.label} : ${formatCurrency(point.totalCents)}`}</title>
          </circle>
          <text x={point.x} y={height - 14} textAnchor="middle" fontSize="12" fill="#86868B">
            {point.label}
          </text>
        </g>
      ))}
    </svg>
  );
};
