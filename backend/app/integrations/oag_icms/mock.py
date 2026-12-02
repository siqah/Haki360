from app.db.base import new_id


class MockOagIcms:
    def push_case(self, reference: str, payload: dict) -> dict:
        return {"reference": reference, "icms_id": f"mock-icms-{new_id()}", "payload": payload}
