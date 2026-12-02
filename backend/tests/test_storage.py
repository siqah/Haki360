import io

import pytest

from app.core.exceptions import DomainError
from app.modules.evidence.storage import LocalStorage, MinioStorage, safe_key


class FakeResponse:
    def __init__(self, data: bytes):
        self._buffer = io.BytesIO(data)
        self.closed = False
        self.released = False

    def read(self) -> bytes:
        return self._buffer.read()

    def close(self) -> None:
        self.closed = True

    def release_conn(self) -> None:
        self.released = True


class FakeMinio:
    def __init__(self):
        self.buckets: set[str] = set()
        self.objects: dict[tuple[str, str], bytes] = {}

    def bucket_exists(self, bucket: str) -> bool:
        return bucket in self.buckets

    def make_bucket(self, bucket: str) -> None:
        self.buckets.add(bucket)

    def put_object(self, bucket: str, key: str, data, length: int) -> None:
        self.objects[(bucket, key)] = data.read(length)

    def get_object(self, bucket: str, key: str) -> FakeResponse:
        return FakeResponse(self.objects[(bucket, key)])


def test_local_storage_round_trip(tmp_path):
    storage = LocalStorage(root=str(tmp_path))
    storage.save("case/evidence.txt", b"hello")
    assert storage.read("case/evidence.txt") == b"hello"


@pytest.mark.parametrize("key", ["", "/absolute", "../escape", "case/../escape", "bad\\key"])
def test_storage_rejects_unsafe_keys(key):
    with pytest.raises(DomainError):
        safe_key(key)


def test_minio_storage_creates_bucket_and_round_trips():
    client = FakeMinio()
    storage = MinioStorage(client=client, bucket="haki-evidence")

    assert "haki-evidence" in client.buckets
    storage.save("case/evidence.txt", b"evidence")
    assert storage.read("case/evidence.txt") == b"evidence"


def test_minio_storage_reuses_existing_bucket():
    client = FakeMinio()
    client.make_bucket("existing")
    MinioStorage(client=client, bucket="existing")
    assert client.buckets == {"existing"}
