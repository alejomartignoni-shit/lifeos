"""
Scoring engine: converts raw habit answers into domain scores (0-100) and XP.
"""
from typing import Any


DOMAIN_WEIGHTS = {
    "salud": 0.25,
    "foco": 0.25,
    "dinero": 0.25,
    "contenido": 0.25,
}

# Each question contributes 1 point. Score = points / max_points * 100
DOMAIN_QUESTIONS = {
    "salud": {
        "ejercicio": {"type": "bool", "max": 1},
        "sueno_horas": {"type": "range", "min": 0, "good_min": 7, "good_max": 9, "max": 1},
        "agua": {"type": "bool", "max": 1},
        "comida_limpia": {"type": "bool", "max": 1},
    },
    "foco": {
        "deep_work_horas": {"type": "range", "min": 0, "good_min": 4, "good_max": 12, "max": 1},
        "sin_redes": {"type": "bool", "max": 1},
    },
    "dinero": {
        "gasto_registrado": {"type": "bool", "max": 1},
        "dentro_budget": {"type": "bool", "max": 1},
    },
    "contenido": {
        "post_publicado": {"type": "bool", "max": 1},
        "dms_enviados": {"type": "range", "min": 0, "good_min": 5, "good_max": 100, "max": 1},
        "outreach_completado": {"type": "bool", "max": 1},
    },
}

XP_PER_POINT = 10


def _score_question(key: str, value: Any, spec: dict) -> float:
    if value is None:
        return 0.0
    qtype = spec["type"]
    if qtype == "bool":
        return 1.0 if value else 0.0
    if qtype == "range":
        try:
            v = float(value)
        except (TypeError, ValueError):
            return 0.0
        if v >= spec["good_min"]:
            return min(1.0, v / spec["good_max"])
        return max(0.0, v / spec["good_min"]) * 0.5
    return 0.0


def calculate_domain_score(domain: str, answers: dict) -> dict:
    questions = DOMAIN_QUESTIONS.get(domain, {})
    if not questions:
        return {"score": 0.0, "xp": 0, "points": 0, "max_points": 0}

    points = 0.0
    max_points = len(questions)

    for key, spec in questions.items():
        val = answers.get(key)
        points += _score_question(key, val, spec)

    score = round((points / max_points) * 100, 1) if max_points > 0 else 0.0
    xp = int(points * XP_PER_POINT)
    return {"score": score, "xp": xp, "points": round(points, 2), "max_points": max_points}


def calculate_composite_score(domain_scores: dict) -> float:
    """domain_scores: {salud: score, foco: score, dinero: score, contenido: score}"""
    total = sum(
        domain_scores.get(d, 0) * w
        for d, w in DOMAIN_WEIGHTS.items()
    )
    return round(total, 1)
