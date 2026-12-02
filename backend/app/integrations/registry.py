from app.core.config import settings
from app.core.exceptions import DomainError
from app.integrations.ecitizen.mock import MockECitizen
from app.integrations.judiciary_efiling.mock import MockJudiciaryEFiling
from app.integrations.oag_icms.mock import MockOagIcms
from app.integrations.sms_email.mock import MockSmsEmail


def _require_mock() -> None:
    if settings.integration_mode != "mock":
        raise DomainError("Live integrations are not configured. Set INTEGRATION_MODE=mock.")


def get_sms_email() -> MockSmsEmail:
    _require_mock()
    return MockSmsEmail()


def get_ecitizen() -> MockECitizen:
    _require_mock()
    return MockECitizen()


def get_judiciary_efiling() -> MockJudiciaryEFiling:
    _require_mock()
    return MockJudiciaryEFiling()


def get_oag_icms() -> MockOagIcms:
    _require_mock()
    return MockOagIcms()
