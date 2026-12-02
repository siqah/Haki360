from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.modules.users.models import Role, Unit, User

DEMO_PASSWORD = "Demo1234!"

ROLES = ("admin", "supervisor", "investigator", "intake_officer", "complainant")

UNITS = (
    ("HQ", "Nairobi Headquarters"),
    ("MSA", "Mombasa Regional Office"),
)

USERS = (
    ("ada.admin@haki360.co.ke", "Ada Admin", "admin", "HQ"),
    ("sam.supervisor@haki360.co.ke", "Sam Supervisor", "supervisor", "HQ"),
    ("ivy.investigator@haki360.co.ke", "Ivy Investigator", "investigator", "HQ"),
    ("noah.investigator@haki360.co.ke", "Noah Investigator", "investigator", "HQ"),
    ("ina.intake@haki360.co.ke", "Ina Intake", "intake_officer", "HQ"),
    ("cathy.complainant@haki360.co.ke", "Cathy Complainant", "complainant", None),
)


def seed_users(db: Session) -> dict[str, User]:
    roles = {name: Role(name=name) for name in ROLES}
    db.add_all(roles.values())
    units = {code: Unit(code=code, name=label) for code, label in UNITS}
    db.add_all(units.values())
    db.flush()
    password = hash_password(DEMO_PASSWORD)
    created: dict[str, User] = {}
    for email, full_name, role_name, unit_code in USERS:
        user = User(
            email=email,
            full_name=full_name,
            hashed_password=password,
            role_id=roles[role_name].id,
            unit_id=units[unit_code].id if unit_code else None,
        )
        db.add(user)
        created[email] = user
    db.flush()
    return created
