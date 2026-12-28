import { CATEGORY_COLORS, CATEGORY_LABELS, formatCurrency, formatExpenseDate } from "@/expenses";
import type { Expense } from "@/expenses";

interface ExpenseListProps {
  readonly expenses: readonly Expense[];
  readonly onEdit: (expense: Expense) => void;
  readonly onDelete: (id: string) => void;
  readonly deletingId?: string | null;
}

export const ExpenseList = ({
  expenses,
  onEdit,
  onDelete,
  deletingId = null,
}: ExpenseListProps) => {
  if (expenses.length === 0) {
    return (
      <div className="rounded-3xl bg-white px-6 py-12 text-center">
        <p className="text-sm font-medium text-[#1D1D1F]">Aucune dépense pour le moment</p>
        <p className="mt-2 text-sm text-[#86868B]">
          Ajoute ta première dépense pour voir les graphiques.
        </p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-[#E8E8ED] rounded-3xl bg-white px-6">
      {expenses.map((expense) => (
        <li key={expense.id} className="flex items-center gap-4 py-4">
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: CATEGORY_COLORS[expense.category] }}
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-[#1D1D1F]">{expense.label}</p>
            <p className="mt-1 text-xs text-[#86868B]">
              {CATEGORY_LABELS[expense.category]} · {formatExpenseDate(expense.spent_on)}
            </p>
          </div>
          <p className="text-sm font-semibold text-[#1D1D1F]">
            {formatCurrency(expense.amount_cents)}
          </p>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onEdit(expense)}
              aria-label={`Modifier ${expense.label}`}
              className="rounded-full p-2 text-[#86868B] transition hover:bg-[#F5F5F7] hover:text-[#0071E3]"
            >
              <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden="true">
                <path
                  d="M13.5 3.5l3 3L7 16H4v-3l9.5-9.5z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => onDelete(expense.id)}
              disabled={deletingId === expense.id}
              aria-label={`Supprimer ${expense.label}`}
              className="rounded-full p-2 text-[#86868B] transition hover:bg-[#F5F5F7] hover:text-[#FF3B30] disabled:opacity-40"
            >
              <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden="true">
                <path
                  d="M4 6h12M8 6V4h4v2m-6 0l1 10h6l1-10"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
};
