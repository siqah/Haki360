from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(".env", "../.env"),
        extra="ignore",
    )

    app_name: str = "HAKI 360"
    environment: str = "development"
    database_url: str = "postgresql+psycopg://haki:haki@localhost:5432/haki360"
    secret_key: str = "dev-only-change-me"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60
    refresh_token_expire_days: int = 7
    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    integration_mode: str = "mock"
    ai_mode: str = "mock"  # mock | local | remote
    ai_extraction_enabled: bool = True
    model_service_url: str = "http://localhost:8090"
    model_timeout_seconds: int = 15
    model_api_key: str = ""

    # Hugging Face ACC triage model (gradio_client)
    triage_model_enabled: bool = True
    triage_model_space: str = "peterkariuk1/haki360-acc-triage"
    triage_model_api_name: str = "/triage_stream"
    storage_backend: str = "local"
    storage_local_path: str = "./data/evidence"
    max_upload_bytes: int = 10 * 1024 * 1024
    minio_endpoint: str = "localhost:9000"
    minio_access_key: str = "haki"
    minio_secret_key: str = "haki-secret"
    minio_bucket: str = "haki-evidence"
    minio_secure: bool = False

    pulse_inactivity_days: int = 21
    pulse_inactivity_weight: int = 30
    pulse_unassigned_weight: int = 20
    pulse_overdue_task_weight: int = 25
    pulse_missing_consent_weight: int = 15

    extraction_max_chars: int = 20_000

    @field_validator("integration_mode", "storage_backend", "ai_mode", mode="before")
    @classmethod
    def _lower(cls, value: str) -> str:
        return str(value).strip().lower()

    @property
    def cors_origin_list(self) -> list[str]:
        return [item.strip() for item in self.cors_origins.split(",") if item.strip()]


settings = Settings()
