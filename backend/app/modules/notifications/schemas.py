from pydantic import BaseModel, Field


class NotificationCreate(BaseModel):
    template: str
    channel: str = Field(pattern="^(email|sms)$")
    recipient: str
    context: dict = {}


class NotificationRead(BaseModel):
    id: str
    case_id: str | None
    template: str
    channel: str
    recipient: str
    body: str
    status: str
    provider_id: str
