from datetime import date
from uuid import UUID, uuid4

from sqlmodel import Field, SQLModel


class Expense(SQLModel, table=True):
    __tablename__ = "expenses"

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    amount_cents: int = Field(gt=0)
    spent_on: date = Field(index=True)
    category: str = Field(max_length=40)
    label: str = Field(max_length=120)
