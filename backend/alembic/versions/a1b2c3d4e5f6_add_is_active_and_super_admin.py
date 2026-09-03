"""Add is_active to facilities and SUPER_ADMIN role

Revision ID: a1b2c3d4e5f6
Revises: e9a776731037
Create Date: 2026-08-31

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a1b2c3d4e5f6'
down_revision: Union[str, Sequence[str], None] = '7bfcaf109ef2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Add is_active column to healthcare_facilities and SUPER_ADMIN to role enum."""
    # Add is_active column with default True
    op.add_column('healthcare_facilities', sa.Column('is_active', sa.Boolean(), nullable=True, server_default=sa.text('true')))

    # Add SUPER_ADMIN to the role enum
    # For PostgreSQL, we need to alter the enum type
    op.execute("ALTER TYPE role ADD VALUE IF NOT EXISTS 'SUPER_ADMIN'")


def downgrade() -> None:
    """Remove is_active column. Note: enum values cannot be removed in PostgreSQL."""
    op.drop_column('healthcare_facilities', 'is_active')
    # Note: PostgreSQL does not support removing values from an enum type
