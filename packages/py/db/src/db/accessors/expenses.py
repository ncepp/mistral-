from datetime import date
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select

from db.models.expense import Expense


async def list_expenses(session: AsyncSession) -> list[Expense]:
    result = await session.execute(
        select(Expense).order_by(Expense.spent_on.desc(), Expense.id.desc())
    )
    return list(result.scalars().all())


async def get_expense(session: AsyncSession, expense_id: UUID) -> Expense | None:
    return await session.get(Expense, expense_id)


async def create_expense(session: AsyncSession, expense: Expense) -> Expense:
    session.add(expense)
    await session.commit()
    await session.refresh(expense)
    return expense


async def update_expense(
    session: AsyncSession,
    expense: Expense,
    *,
    amount_cents: int,
    spent_on: date,
    category: str,
    label: str,
) -> Expense:
    expense.amount_cents = amount_cents
    expense.spent_on = spent_on
    expense.category = category
    expense.label = label
    session.add(expense)
    await session.commit()
    await session.refresh(expense)
    return expense


async def delete_expense(session: AsyncSession, expense: Expense) -> None:
    await session.delete(expense)
    await session.commit()
