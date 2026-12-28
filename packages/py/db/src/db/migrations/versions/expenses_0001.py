from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "expenses_0001"
down_revision: str | Sequence[str] | None = None
branch_labels: str | Sequence[str] | None = ("expenses",)
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "expenses",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("amount_cents", sa.Integer(), nullable=False),
        sa.Column("spent_on", sa.Date(), nullable=False),
        sa.Column("category", sa.String(length=40), nullable=False),
        sa.Column("label", sa.String(length=120), nullable=False),
        sa.CheckConstraint(
            "amount_cents > 0", name="ck_expenses_amount_cents_positive"
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_expenses_spent_on", "expenses", ["spent_on"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_expenses_spent_on", table_name="expenses")
    op.drop_table("expenses")
