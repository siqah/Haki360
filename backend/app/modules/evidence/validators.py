import hashlib
from dataclasses import dataclass
from pathlib import Path

from app.core.config import settings
from app.core.exceptions import DomainError

ALLOWED_EXTENSIONS = {".pdf", ".png", ".jpg", ".jpeg", ".txt", ".docx"}
EICAR_MARKER = "EICAR-STANDARD-ANTIVIRUS-TEST-FILE"


@dataclass
class ScanResult:
    clean: bool
    engine: str


def malware_scan_hook(content: bytes) -> ScanResult:
    """Replace this hook with a real scanner. The mock rejects the EICAR test string."""
    engine = "mock-scanner-0.1"
    if EICAR_MARKER.encode() in content:
        return ScanResult(clean=False, engine=engine)
    return ScanResult(clean=True, engine=engine)


def sha256_hex(content: bytes) -> str:
    return hashlib.sha256(content).hexdigest()


def validate_upload(filename: str, content: bytes) -> ScanResult:
    extension = Path(filename).suffix.lower()
    if extension not in ALLOWED_EXTENSIONS:
        raise DomainError(f"File type '{extension or 'unknown'}' is not allowed")
    if len(content) == 0:
        raise DomainError("Empty files are not accepted")
    if len(content) > settings.max_upload_bytes:
        raise DomainError("File exceeds the size limit")
    scan = malware_scan_hook(content)
    if not scan.clean:
        raise DomainError("File failed the malware scan")
    return scan
