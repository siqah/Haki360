from app.core.config import settings
from app.core.database import SessionLocal, get_engine
from app.db.base import Base, import_models
from app.db.seed.demo_script import reset


def main() -> None:
    import_models()
    if settings.database_url.startswith("sqlite"):
        Base.metadata.create_all(get_engine())
    session = SessionLocal(bind=get_engine())
    try:
        reset(session)
    finally:
        session.close()
    print("Demo data is ready. Password for every seeded user: Demo1234!")


if __name__ == "__main__":
    main()
