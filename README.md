# Clair

Application web de suivi de dépenses, inspirée d’Apple : interface minimaliste, graphiques soignés et palette 60/10/30.

## Fonctionnalités

- Saisie manuelle des dépenses en euros : libellé, montant, date et catégorie.
- Modification et suppression des dépenses.
- Total du mois, variation par rapport au mois précédent et historique sur six mois.
- Répartition des dépenses du mois par catégorie.
- Interface responsive en français.

## Stack

- Mistral App avec TanStack Start, FastAPI et Postgres.
- Montants stockés en centimes pour éviter les erreurs d’arrondi.

## Lancer localement

```bash
mistral login
bun run install-all
mistral dev --no-open
```

Docker doit être disponible pour Postgres. Le gateway local affiche l’URL de l’application.

## Vérifications

```bash
bun run check
bunx nx run web:test
bunx tsc --noEmit -p apps/web/tsconfig.json
```

Les tests des dépenses et de la migration peuvent être lancés avec :

```bash
bash tools/uv.sh run --all-packages --with pytest --with pytest-asyncio pytest -q --asyncio-mode=auto apps/api/tests/test_expenses.py apps/api/tests/test_router_discovery.py packages/py/db/tests/test_expense_accessors.py packages/py/db/tests/test_migration_set.py
```

## Déploiement

Cette version est livrée en code et en pull request, sans déploiement Studio. Le plan Free ne permet pas de déployer une app Mistral ; un déploiement ultérieur nécessite le pay-as-you-go ou Enterprise.
