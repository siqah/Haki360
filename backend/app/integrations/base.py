from typing import Protocol


class SmsEmailGateway(Protocol):
    def send(self, recipient: str, body: str, *, channel: str) -> str:
        """Return the provider message id."""


class ECitizenGateway(Protocol):
    def lookup_person(self, national_id: str) -> dict:
        ...


class JudiciaryEFilingGateway(Protocol):
    def file_bundle(self, reference: str, payload: dict) -> dict:
        ...


class OagIcmsGateway(Protocol):
    def push_case(self, reference: str, payload: dict) -> dict:
        ...
