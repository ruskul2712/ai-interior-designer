# Import all models here so Alembic autogenerate can detect them
from app.db.base_class import Base
from app.models.user import User  # noqa: F401
from app.models.subscription import Subscription  # noqa: F401
from app.models.usage import UsageLimit  # noqa: F401
from app.models.project import Project, ProjectImage  # noqa: F401
from app.models.generation import Generation, GenerationResult  # noqa: F401
from app.models.chat import ChatSession, ChatMessage  # noqa: F401

__all__ = ["Base"]
