from app.db.base import new_id


class MockSmsEmail:
    def send(self, recipient: str, body: str, *, channel: str) -> str:
        return f"mock-{channel}-{new_id()}"
