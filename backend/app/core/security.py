from datetime import datetime, timedelta
from typing import Any
from jose import jwt
from passlib.context import CryptContext

from app.config import get_settings

settings = get_settings()
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
ALGORITHM = "HS256"

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)

def create_access_token(subject: str | Any) -> str:
    expire = datetime.utcnow() + timedelta(minutes=60 * 24 * 7) # 7 days
    to_encode = {"exp": expire, "sub": str(subject)}
    return jwt.encode(to_encode, settings.app_secret_key, algorithm=ALGORITHM)