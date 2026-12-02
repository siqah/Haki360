class MockECitizen:
    def lookup_person(self, national_id: str) -> dict:
        return {"national_id": national_id, "verified": False, "source": "mock"}
