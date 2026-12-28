import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { FormEvent } from "react";

import type { ExpenseInput } from "@/api/generated/types.gen";
import { addExpense, editExpense, parseAmountToCents, todayInputValue } from "@/expenses";
import type { Category, Expense } from "@/expenses";
import { CATEGORIES, CATEGORY_LABELS } from "@/expenses";

interface ExpenseFormProps {
  readonly expense?: Expense;
  readonly onSaved: () => void;
  readonly onCancel: () => void;
}

const fieldClass =
  "mt-2 w-full rounded-2xl border border-[#E8E8ED] bg-[#F5F5F7] px-4 py-3 text-sm text-[#1D1D1F] outline-none transition focus:border-[#0071E3] focus:bg-white";
const labelClass = "text-sm font-medium text-[#1D1D1F]";

export const ExpenseForm = ({ expense, onSaved, onCancel }: ExpenseFormProps) => {
  const queryClient = useQueryClient();
  const [label, setLabel] = useState(expense?.label ?? "");
  const [amount, setAmount] = useState(
    expense === undefined ? "" : (expense.amount_cents / 100).toFixed(2).replace(".", ","),
  );
  const [spentOn, setSpentOn] = useState(expense?.spent_on ?? todayInputValue());
  const [category, setCategory] = useState<Category>(expense?.category ?? "alimentation");
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (input: ExpenseInput) =>
      expense === undefined ? addExpense(input) : editExpense(expense.id, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["expenses"] });
      onSaved();
    },
    onError: (caught: Error) => setError(caught.message),
  });

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const amountCents = parseAmountToCents(amount);
    if (amountCents === null || amountCents <= 0 || amountCents > 100_000_000) {
      setError("Saisis un montant valide, par exemple 12,50.");
      return;
    }
    if (label.trim() === "") {
      setError("Ajoute un libellé pour cette dépense.");
      return;
    }
    setError(null);
    mutation.mutate({
      amount_cents: amountCents,
      spent_on: spentOn,
      category,
      label: label.trim(),
    });
  };

  return (
    <form
      id="expense-form"
      onSubmit={onSubmit}
      className="rounded-3xl bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={labelClass}>
          Libellé
          <input
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            placeholder="Courses, loyer, train…"
            className={fieldClass}
            required
          />
        </label>
        <label className={labelClass}>
          Montant
          <input
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            placeholder="0,00"
            inputMode="decimal"
            className={fieldClass}
            required
          />
        </label>
        <label className={labelClass}>
          Date
          <input
            type="date"
            value={spentOn}
            onChange={(event) => setSpentOn(event.target.value)}
            className={fieldClass}
            required
          />
        </label>
        <label className={labelClass}>
          Catégorie
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value as Category)}
            className={fieldClass}
          >
            {CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {CATEGORY_LABELS[item]}
              </option>
            ))}
          </select>
        </label>
      </div>
      {error !== null && (
        <p role="alert" className="mt-4 text-sm text-[#FF3B30]">
          {error}
        </p>
      )}
      <div className="mt-6 flex justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-full px-5 py-2.5 text-sm font-medium text-[#86868B] transition hover:text-[#1D1D1F]"
        >
          Annuler
        </button>
        <button
          type="submit"
          disabled={mutation.isPending}
          className="rounded-full bg-[#0071E3] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#0062C4] disabled:opacity-50"
        >
          {mutation.isPending
            ? "Enregistrement…"
            : expense === undefined
              ? "Ajouter la dépense"
              : "Enregistrer"}
        </button>
      </div>
    </form>
  );
};
