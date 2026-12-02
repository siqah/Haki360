import io
from pathlib import Path

from app.core.config import settings
from app.core.exceptions import DomainError


def safe_key(key: str) -> str:
    if not key or key.startswith("/") or "\\" in key:
        raise DomainError("Invalid storage key")
    parts = key.split("/")
    if any(part in {"", ".", ".."} for part in parts):
        raise DomainError("Invalid storage key")
    return key


class Storage:
    def save(self, key: str, data: bytes) -> None:
        raise NotImplementedError

    def read(self, key: str) -> bytes:
        raise NotImplementedError


class LocalStorage(Storage):
    def __init__(self, root: str | None = None):
        self.root = Path(root or settings.storage_local_path)
        self.root.mkdir(parents=True, exist_ok=True)

    def save(self, key: str, data: bytes) -> None:
        path = self._path(key)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)

    def read(self, key: str) -> bytes:
        return self._path(key).read_bytes()

    def _path(self, key: str) -> Path:
        return self.root / safe_key(key)


class MinioStorage(Storage):
    """S3-compatible object storage. The bucket is created on first use."""

    def __init__(self, client=None, bucket: str | None = None, *, create_bucket: bool = True):
        self.bucket = bucket or settings.minio_bucket
        if client is None:
            try:
                from minio import Minio
            except ImportError as exc:  # pragma: no cover - dependency is declared
                raise DomainError(
                    "MinIO storage requires the 'minio' package. Install backend dependencies."
                ) from exc
            client = Minio(
                settings.minio_endpoint,
                access_key=settings.minio_access_key,
                secret_key=settings.minio_secret_key,
                secure=settings.minio_secure,
            )
        self.client = client
        if create_bucket:
            try:
                if not self.client.bucket_exists(self.bucket):
                    self.client.make_bucket(self.bucket)
            except Exception as exc:
                raise DomainError(f"Could not connect to MinIO: {exc}") from exc

    def save(self, key: str, data: bytes) -> None:
        key = safe_key(key)
        try:
            self.client.put_object(
                self.bucket,
                key,
                io.BytesIO(data),
                length=len(data),
            )
        except Exception as exc:
            raise DomainError(f"Could not store evidence in MinIO: {exc}") from exc

    def read(self, key: str) -> bytes:
        key = safe_key(key)
        response = None
        try:
            response = self.client.get_object(self.bucket, key)
            return response.read()
        except Exception as exc:
            raise DomainError(f"Could not read evidence from MinIO: {exc}") from exc
        finally:
            if response is not None:
                response.close()
                response.release_conn()


def get_storage() -> Storage:
    if settings.storage_backend == "minio":
        return MinioStorage()
    return LocalStorage()
