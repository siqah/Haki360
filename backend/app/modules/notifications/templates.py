TEMPLATES = {
    "case_received": "HAKI 360 received your complaint. Your reference is {reference}.",
    "case_update": "There is an update on {reference}: {milestone}.",
}


def render(template: str, context: dict) -> str:
    pattern = TEMPLATES.get(template, template)
    return pattern.format(**context)
