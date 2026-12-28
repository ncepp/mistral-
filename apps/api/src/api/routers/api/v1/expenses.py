from collections.abc import AsyncGenerator
from datetime import date
from typing import Annotated, Literal
from uuid import UUID

from db import get_session_maker
from db.accessors.expenses import create_expense as create_expense_record
from db.accessors.expenses import delete_expense as delete_expense_record
from db.accessors.expenses import get_expense as get_expense_record
from db.accessors.expenses import list_expenses as list_expense_records
from db.accessors.expenses import update_expense as update_expense_record
from db.models.expense import Expense
from fastapi import APIRouter, Depends, HTTPException, Path, Response, status
from pydantic import BaseModel, ConfigDict, Field, field_validator
from sqlalchemy.ext.asyncio import AsyncSession

router = APIRouter()

Category = Literal[
    "alimentation", "logement", "transport", "loisirs", "sante", "autres"
]


class ExpenseInput(BaseModel):
    amount_cents: int = Field(gt=0, le=100_000_000)
    spent_on: date
    category: Category
    label: str = Field(max_length=120)

    @field_validator("label")
    @classmethod
    def clean_label(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Le libellé est requis.")
        return cleaned


class ExpenseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    amount_cents: int
    spent_on: date
    category: Category
    label: str


async def db_session() -> AsyncGenerator[AsyncSession, None]:
    async with get_session_maker()() as session:
        yield session


SessionDep = Annotated[AsyncSession, Depends(db_session)]


def present(expense: Expense) -> ExpenseResponse:
    return ExpenseResponse.model_validate(expense)


@router.get("", operation_id="list_expenses", response_model=list[ExpenseResponse])
async def list_expenses(session: SessionDep) -> list[ExpenseResponse]:
    return [present(expense) for expense in await list_expense_records(session)]


@router.post(
    "",
    operation_id="create_expense",
    status_code=status.HTTP_201_CREATED,
    response_model=ExpenseResponse,
)
async def create_expense(payload: ExpenseInput, session: SessionDep) -> ExpenseResponse:
    expense = Expense(
        amount_cents=payload.amount_cents,
        spent_on=payload.spent_on,
        category=payload.category,
        label=payload.label,
    )
    return present(await create_expense_record(session, expense))


@router.put(
    "/{expense_id}", operation_id="update_expense", response_model=ExpenseResponse
)
async def update_expense(
    expense_id: Annotated[UUID, Path()],
    payload: ExpenseInput,
    session: SessionDep,
) -> ExpenseResponse:
    expense = await get_expense_record(session, expense_id)
    if expense is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Dépense introuvable."
        )
    updated = await update_expense_record(
        session,
        expense,
        amount_cents=payload.amount_cents,
        spent_on=payload.spent_on,
        category=payload.category,
        label=payload.label,
    )
    return present(updated)


@router.delete(
    "/{expense_id}",
    operation_id="delete_expense",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_expense(
    expense_id: Annotated[UUID, Path()], session: SessionDep
) -> Response:
    expense = await get_expense_record(session, expense_id)
    if expense is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Dépense introuvable."
        )
    await delete_expense_record(session, expense)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
