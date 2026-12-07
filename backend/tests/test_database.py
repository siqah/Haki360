from app.core import database


def test_file_backed_sqlite_gives_requests_separate_connections(tmp_path, monkeypatch):
    db_path = (tmp_path / "casework.db").as_posix()
    monkeypatch.setattr(database.settings, "database_url", f"sqlite:///{db_path}")
    monkeypatch.setattr(database, "_engine", None)
    engine = database.get_engine()
    try:
        with engine.connect() as first, engine.connect() as second:
            assert first.connection.driver_connection is not second.connection.driver_connection
    finally:
        engine.dispose()
