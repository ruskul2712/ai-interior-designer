from fastapi import APIRouter

from app.api.v1.endpoints import auth, billing, chat, generations, projects, users

api_router = APIRouter()

api_router.include_router(auth.router)
api_router.include_router(users.router)
api_router.include_router(projects.router)
api_router.include_router(generations.router)
api_router.include_router(chat.router)
api_router.include_router(billing.router)
