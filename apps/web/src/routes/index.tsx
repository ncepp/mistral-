import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { useAppName } from "@/app-name";
import { CategoryChart } from "@/components/CategoryChart";
import { ExpenseForm } from "@/components/ExpenseForm";
import { ExpenseList } from "@/components/ExpenseList";
import { TrendChart } from "@/components/TrendChart";
import { buildDashboard, expensesQuery, formatCurrency, removeExpense } from "@/expenses";
import type { Expense } from "@/expenses";
import { useRootScreens } from "@/root-screens";

const STARTER_PATHS = {
  // i18n-exempt: a path
  file: "apps/web/src/routes/index.tsx",
  // i18n-exempt: a path
  directory: "apps/web/src/routes/",
};

const Dashboard = () => {
  const queryClient = useQueryClient();
  const { data, isLoading, isError, error, refetch } = useQuery(expensesQuery);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const dashboard = buildDashboard(data ?? []);

  const deleteMutation = useMutation({
    mutationFn: removeExpense,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["expenses"] });
    },
  });

  const closeForm = () => {
    setShowForm(false);
    setEditing(null);
  };

  const edit = (expense: Expense) => {
    setEditing(expense);
    setShowForm(true);
  };

  const remove = (id: string) => {
    if (window.confirm("Supprimer cette dépense ?")) {
      deleteMutation.mutate(id);
    }
  };

  const changeLabel =
    dashboard.changeCents > 0
      ? `+${formatCurrency(dashboard.changeCents)}`
      : formatCurrency(dashboard.changeCents);

  return (
    <main className="min-h-full bg-[#F5F5F7] text-[#1D1D1F]">
      <div className="mx-auto max-w-6xl px-6 py-10 sm:px-8">
        <header className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold tracking-tight text-[#0071E3]">clair</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Mes dépenses</h1>
            <p className="mt-2 text-sm text-[#86868B]">Un aperçu simple de tes dépenses.</p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (showForm) {
                closeForm();
              } else {
                setEditing(null);
                setShowForm(true);
              }
            }}
            className="self-start rounded-full bg-[#0071E3] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#0062C4] sm:self-auto"
          >
            {showForm ? "Fermer le formulaire" : "Nouvelle dépense"}
          </button>
        </header>

        {showForm && (
          <section className="mt-8">
            <ExpenseForm
              key={editing?.id ?? "new"}
              expense={editing ?? undefined}
              onSaved={closeForm}
              onCancel={closeForm}
            />
          </section>
        )}

        {isLoading ? (
          <p className="mt-10 text-sm text-[#86868B]">Chargement…</p>
        ) : isError ? (
          <div className="mt-10 rounded-3xl bg-white p-6">
            <p role="alert" className="text-sm text-[#FF3B30]">
              {error instanceof Error ? error.message : "Impossible de charger les dépenses."}
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              className="mt-4 rounded-full bg-[#0071E3] px-5 py-2.5 text-sm font-medium text-white"
            >
              Réessayer
            </button>
          </div>
        ) : (
          <>
            <section className="mt-8 grid gap-4 sm:grid-cols-3">
              <article className="rounded-3xl bg-white p-6">
                <p className="text-sm text-[#86868B]">Total du mois</p>
                <p className="mt-3 text-2xl font-semibold tracking-tight">
                  {formatCurrency(dashboard.currentMonthCents)}
                </p>
                <p className="mt-2 text-xs text-[#86868B]">
                  {dashboard.currentMonthCount} dépense
                  {dashboard.currentMonthCount > 1 ? "s" : ""}
                </p>
              </article>
              <article className="rounded-3xl bg-white p-6">
                <p className="text-sm text-[#86868B]">Variation</p>
                <p className="mt-3 text-2xl font-semibold tracking-tight">{changeLabel}</p>
                <p className="mt-2 text-xs text-[#86868B]">par rapport au mois dernier</p>
              </article>
              <article className="rounded-3xl bg-white p-6">
                <p className="text-sm text-[#86868B]">Mois dernier</p>
                <p className="mt-3 text-2xl font-semibold tracking-tight">
                  {formatCurrency(dashboard.previousMonthCents)}
                </p>
                <p className="mt-2 text-xs text-[#86868B]">total du mois précédent</p>
              </article>
            </section>

            <section className="mt-6 grid gap-6 lg:grid-cols-[1.35fr_1fr]">
              <article className="rounded-3xl bg-white p-6">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-base font-semibold">Évolution</h2>
                  <span className="text-xs text-[#86868B]">6 mois</span>
                </div>
                <TrendChart data={dashboard.monthly} />
              </article>
              <article className="rounded-3xl bg-white p-6">
                <h2 className="text-base font-semibold">Par catégorie</h2>
                <p className="mt-1 text-xs text-[#86868B]">Ce mois-ci</p>
                <div className="mt-4">
                  <CategoryChart
                    categories={dashboard.categories}
                    totalCents={dashboard.currentMonthCents}
                  />
                </div>
              </article>
            </section>

            <section className="mt-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-semibold">Dépenses récentes</h2>
                <span className="text-xs text-[#86868B]">{dashboard.recent.length} affichées</span>
              </div>
              {deleteMutation.isError && (
                <p role="alert" className="mb-4 text-sm text-[#FF3B30]">
                  {deleteMutation.error instanceof Error
                    ? deleteMutation.error.message
                    : "Impossible de supprimer la dépense."}
                </p>
              )}
              <ExpenseList
                expenses={dashboard.recent}
                onEdit={edit}
                onDelete={remove}
                deletingId={deleteMutation.isPending ? (deleteMutation.variables ?? null) : null}
              />
            </section>
          </>
        )}
      </div>
    </main>
  );
};

const Home = () => {
  const appName = useAppName();
  const { screens, texts } = useRootScreens();
  const Starter = screens.Starter;

  if (Starter !== undefined) {
    return <Starter texts={texts} appName={appName} paths={STARTER_PATHS} />;
  }

  return <Dashboard />;
};

export const Route = createFileRoute("/")({
  staticData: { landing: true },
  component: Home,
});
