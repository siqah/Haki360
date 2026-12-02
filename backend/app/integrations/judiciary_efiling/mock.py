from app.db.base import new_id


class MockJudiciaryEFiling:
    def file_bundle(self, reference: str, payload: dict) -> dict:
        return {"reference": reference, "filing_id": f"mock-efile-{new_id()}", "accepted": payload}
