from pydantic import BaseModel, Field
from typing import Optional
from datetime import date


class HabitDomain(BaseModel):
    # salud
    ejercicio: Optional[bool] = None
    sueno_horas: Optional[float] = None
    agua: Optional[bool] = None
    comida_limpia: Optional[bool] = None
    # foco
    deep_work_horas: Optional[float] = None
    sin_redes: Optional[bool] = None
    # dinero
    gasto_registrado: Optional[bool] = None
    dentro_budget: Optional[bool] = None
    # contenido
    post_publicado: Optional[bool] = None
    dms_enviados: Optional[int] = None
    outreach_completado: Optional[bool] = None


class CheckinCreate(BaseModel):
    date: str = Field(..., description="YYYY-MM-DD")
    salud: dict = Field(default_factory=dict)
    foco: dict = Field(default_factory=dict)
    dinero: dict = Field(default_factory=dict)
    contenido: dict = Field(default_factory=dict)


class CheckinUpdate(BaseModel):
    salud: Optional[dict] = None
    foco: Optional[dict] = None
    dinero: Optional[dict] = None
    contenido: Optional[dict] = None


class FinanceEntry(BaseModel):
    month: str = Field(..., description="YYYY-MM")
    type: str = Field(..., description="ingreso|gasto|bot_pnl")
    amount: float
    category: str = ""
    description: str = ""


class FinanceGoalCreate(BaseModel):
    name: str
    target_amount: float
    current_amount: float = 0
    deadline: Optional[str] = None


class FinanceGoalUpdate(BaseModel):
    current_amount: Optional[float] = None
    target_amount: Optional[float] = None
    deadline: Optional[str] = None


class TaskCreate(BaseModel):
    title: str
    due_date: Optional[str] = None
    project_id: Optional[int] = None


class TaskUpdate(BaseModel):
    title: Optional[str] = None
    completed: Optional[bool] = None
    due_date: Optional[str] = None
    project_id: Optional[int] = None


class ProjectCreate(BaseModel):
    name: str
    current_milestone: str = ""
    progress_pct: float = 0


class ProjectUpdate(BaseModel):
    current_milestone: Optional[str] = None
    progress_pct: Optional[float] = None


class PushSubscription(BaseModel):
    endpoint: str
    keys: dict = Field(..., description="{p256dh, auth}")
