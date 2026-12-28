from datetime import date
from unittest.mock import AsyncMock, Mock
from uuid import uuid4

import pytest
from db.accessors.expenses import create_expense, delete_expense, update_expense
from db.models.expense import Expense


def make_expense() -> Expense:
    return Expense(
        id=uuid4(),
        amount_cents=1299,
        spent_on=date(2026, 1, 15),
        category="alimentation",
        label="Courses",
    )


def session_mock() -> Mock:
    session = Mock()
    session.commit = AsyncMock()
    session.refresh = AsyncMock()
    session.delete = AsyncMock()
    return session


@pytest.mark.asyncio
async def test_create_expense_commits_and_refreshes() -> None:
    session = session_mock()
    expense = make_expense()

    result = await create_expense(session, expense)

    session.add.assert_called_once_with(expense)
    session.commit.assert_awaited_once()
    session.refresh.assert_awaited_once_with(expense)
    assert result is expense


@pytest.mark.asyncio
async def test_update_expense_applies_every_field() -> None:
    session = session_mock()
    expense = make_expense()

    result = await update_expense(
        session,
        expense,
        amount_cents=2400,
        spent_on=date(2026, 2, 1),
        category="transport",
        label="Train",
    )

    assert result.amount_cents == 2400
    assert result.spent_on == date(2026, 2, 1)
    assert result.category == "transport"
    assert result.label == "Train"
    session.commit.assert_awaited_once()
    session.refresh.assert_awaited_once_with(expense)


@pytest.mark.asyncio
async def test_delete_expense_commits() -> None:
    session = session_mock()
    expense = make_expense()

    await delete_expense(session, expense)

    session.delete.assert_awaited_once_with(expense)
    session.commit.assert_awaited_once()
