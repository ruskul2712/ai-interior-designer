from __future__ import annotations

import io
import mimetypes
import uuid
from pathlib import Path

import boto3
from botocore.config import Config
from botocore.exceptions import ClientError
from PIL import Image

from app.core.config import settings

ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_FILE_SIZE = 20 * 1024 * 1024  # 20 MB
MAX_DIMENSION = 4096


class StorageService:
    def __init__(self) -> None:
        kwargs: dict = {
            "aws_access_key_id": settings.S3_ACCESS_KEY,
            "aws_secret_access_key": settings.S3_SECRET_KEY,
            "region_name": settings.S3_REGION,
            "config": Config(signature_version="s3v4"),
        }
        if settings.S3_ENDPOINT_URL:
            kwargs["endpoint_url"] = settings.S3_ENDPOINT_URL

        self._client = boto3.client("s3", **kwargs)
        self._bucket = settings.S3_BUCKET_NAME

    def ensure_bucket(self) -> None:
        try:
            self._client.head_bucket(Bucket=self._bucket)
        except ClientError:
            self._client.create_bucket(Bucket=self._bucket)
            self._client.put_bucket_policy(
                Bucket=self._bucket,
                Policy=f'{{"Version":"2012-10-17","Statement":[{{"Effect":"Allow","Principal":"*","Action":"s3:GetObject","Resource":"arn:aws:s3:::{self._bucket}/*"}}]}}',
            )

    def upload_image(
        self,
        file_bytes: bytes,
        content_type: str,
        folder: str = "uploads",
        original_filename: str | None = None,
    ) -> tuple[str, str, int, int]:
        """Upload image and return (storage_key, public_url, width, height)."""
        if len(file_bytes) > MAX_FILE_SIZE:
            raise ValueError(f"File too large. Maximum size is {MAX_FILE_SIZE // 1024 // 1024}MB")

        if content_type not in ALLOWED_CONTENT_TYPES:
            raise ValueError(f"Unsupported file type: {content_type}")

        processed, width, height = self._process_image(file_bytes, content_type)

        ext = self._get_extension(content_type)
        storage_key = f"{folder}/{uuid.uuid4()}{ext}"

        self._client.put_object(
            Bucket=self._bucket,
            Key=storage_key,
            Body=processed,
            ContentType=content_type,
            Metadata={"original-filename": original_filename or "upload"},
        )

        url = self._build_url(storage_key)
        return storage_key, url, width, height

    def delete(self, storage_key: str) -> None:
        try:
            self._client.delete_object(Bucket=self._bucket, Key=storage_key)
        except ClientError:
            pass

    def get_presigned_url(self, storage_key: str, expires_in: int = 3600) -> str:
        return self._client.generate_presigned_url(
            "get_object",
            Params={"Bucket": self._bucket, "Key": storage_key},
            ExpiresIn=expires_in,
        )

    def _process_image(
        self, file_bytes: bytes, content_type: str
    ) -> tuple[bytes, int, int]:
        img = Image.open(io.BytesIO(file_bytes))
        img = img.convert("RGB")

        if img.width > MAX_DIMENSION or img.height > MAX_DIMENSION:
            img.thumbnail((MAX_DIMENSION, MAX_DIMENSION), Image.LANCZOS)

        width, height = img.size

        output = io.BytesIO()
        fmt = "JPEG" if content_type == "image/jpeg" else "PNG"
        img.save(output, format=fmt, quality=85, optimize=True)
        return output.getvalue(), width, height

    def _build_url(self, storage_key: str) -> str:
        if settings.S3_PUBLIC_URL:
            return f"{settings.S3_PUBLIC_URL}/{self._bucket}/{storage_key}"
        return f"https://{self._bucket}.s3.{settings.S3_REGION}.amazonaws.com/{storage_key}"

    @staticmethod
    def _get_extension(content_type: str) -> str:
        ext = mimetypes.guess_extension(content_type)
        overrides = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}
        return overrides.get(content_type, ext or ".bin")
