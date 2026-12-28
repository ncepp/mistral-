from datetime import date
from uuid import UUID, uuid4

import pytest
from api.routers.api import v1
from api.routers.api.v1 import expenses as expenses_module
from conftest import build_app
from db.models.expense import Expense
from fastapi.testclient import TestClient
from sqlalchemy.ext.asyncio import AsyncSession


@pytest.fixture
def client() -> TestClient:
    app = build_app()
    app.dependency_overrides[v1.require_caller] = lambda: "test-user"
    return TestClient(app)


def make_expense(
    *,
    amount_cents: int = 1299,
    spent_on: date = date(2026, 1, 15),
    category: str = "alimentation",
    label: str = "Courses",
) -> Expense:
    return Expense(
        id=uuid4(),
        amount_cents=amount_cents,
        spent_on=spent_on,
        category=category,
        label=label,
    )


def payload(**overrides: object) -> dict[str, object]:
    values: dict[str, object] = {
        "amount_cents": 1299,
        "spent_on": "2026-01-15",
        "category": "alimentation",
        "label": "Courses",
    }
    values.update(overrides)
    return values


def test_expenses_require_a_caller() -> None:
    response = TestClient(build_app()).get("/api/expenses")

    assert response.status_code == 401


def test_list_expenses(client: TestClient, monkeypatch: pytest.MonkeyPatch) -> None:
    expense = make_expense()

    async def fake_list(_session: AsyncSession) -> list[Expense]:
        return [expense]

    monkeypatch.setattr(expenses_module, "list_expense_records", fake_list)

    response = client.get("/api/expenses")

    assert response.status_code == 200
    assert response.json() == [
        {
            "id": str(expense.id),
            "amount_cents": 1299,
            "spent_on": "2026-01-15",
            "category": "alimentation",
            "label": "Courses",
        }
    ]


def test_create_expense_strips_the_label(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    captured: list[Expense] = []

    async def fake_create(_session: AsyncSession, expense: Expense) -> Expense:
        captured.append(expense)
        return expense

    monkeypatch.setattr(expenses_module, "create_expense_record", fake_create)

    response = client.post("/api/expenses", json=payload(label="  Courses  "))

    assert response.status_code == 201
    assert response.json()["label"] == "Courses"
    assert captured[0].amount_cents == 1299


@pytest.mark.parametrize(
    "changes",
    [
        {"amount_cents": 0},
        {"amount_cents": -50},
        {"label": "   "},
        {"category": "inconnue"},
    ],
)
def test_create_expense_rejects_invalid_input(
    client: TestClient, monkeypatch: pytest.MonkeyPatch, changes: dict[str, object]
) -> None:
    async def fake_create(_session: AsyncSession, expense: Expense) -> Expense:
        raise AssertionError(f"should not create {expense}")

    monkeypatch.setattr(expenses_module, "create_expense_record", fake_create)

    response = client.post("/api/expenses", json=payload(**changes))

    assert response.status_code == 422


def test_update_expense(client: TestClient, monkeypatch: pytest.MonkeyPatch) -> None:
    expense = make_expense()

    async def fake_get(_session: AsyncSession, expense_id: UUID) -> Expense | None:
        assert expense_id == expense.id
        return expense

    async def fake_update(
        _session: AsyncSession,
        current: Expense,
        *,
        amount_cents: int,
        spent_on: date,
        category: str,
        label: str,
    ) -> Expense:
        assert current is expense
        return Expense(
            id=current.id,
            amount_cents=amount_cents,
            spent_on=spent_on,
            category=category,
            label=label,
        )

    monkeypatch.setattr(expenses_module, "get_expense_record", fake_get)
    monkeypatch.setattr(expenses_module, "update_expense_record", fake_update)

    response = client.put(
        f"/api/expenses/{expense.id}",
        json=payload(amount_cents=2400, category="transport", label="Train"),
    )

    assert response.status_code == 200
    assert response.json()["amount_cents"] == 2400
    assert response.json()["category"] == "transport"
    assert response.json()["label"] == "Train"


def test_update_expense_returns_404_when_missing(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    async def fake_get(_session: AsyncSession, _expense_id: UUID) -> Expense | None:
        return None

    monkeypatch.setattr(expenses_module, "get_expense_record", fake_get)

    response = client.put(f"/api/expenses/{uuid4()}", json=payload())

    assert response.status_code == 404


def test_delete_expense(client: TestClient, monkeypatch: pytest.MonkeyPatch) -> None:
    expense = make_expense()
    deleted: list[Expense] = []

    async def fake_get(_session: AsyncSession, _expense_id: UUID) -> Expense | None:
        return expense

    async def fake_delete(_session: AsyncSession, current: Expense) -> None:
        deleted.append(current)

    monkeypatch.setattr(expenses_module, "get_expense_record", fake_get)
    monkeypatch.setattr(expenses_module, "delete_expense_record", fake_delete)

    response = client.delete(f"/api/expenses/{expense.id}")

    assert response.status_code == 204
    assert deleted == [expense]


def test_delete_expense_returns_404_when_missing(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    async def fake_get(_session: AsyncSession, _expense_id: UUID) -> Expense | None:
        return None

    monkeypatch.setattr(expenses_module, "get_expense_record", fake_get)

    response = client.delete(f"/api/expenses/{uuid4()}")

    assert response.status_code == 404
