from fastapi import APIRouter, HTTPException
from backend.database import get_db
from backend.models import TaskCreate, TaskUpdate, ProjectCreate, ProjectUpdate

router = APIRouter(prefix="/api", tags=["tasks"])


@router.get("/projects")
def get_projects():
    conn = get_db()
    try:
        rows = conn.execute("SELECT * FROM projects ORDER BY name").fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


@router.post("/projects", status_code=201)
def create_project(body: ProjectCreate):
    conn = get_db()
    try:
        cur = conn.execute(
            "INSERT INTO projects (name, current_milestone, progress_pct) VALUES (?, ?, ?)",
            (body.name, body.current_milestone, body.progress_pct)
        )
        conn.commit()
        return {"id": cur.lastrowid, **body.model_dump()}
    finally:
        conn.close()


@router.patch("/projects/{project_id}")
def update_project(project_id: int, body: ProjectUpdate):
    conn = get_db()
    try:
        row = conn.execute("SELECT * FROM projects WHERE id=?", (project_id,)).fetchone()
        if not row:
            raise HTTPException(404, "Proyecto no encontrado")
        updates = body.model_dump(exclude_none=True)
        if not updates:
            return dict(row)
        sets = ", ".join(f"{k}=?" for k in updates)
        sets += ", updated_at=datetime('now')"
        conn.execute(f"UPDATE projects SET {sets} WHERE id=?", (*updates.values(), project_id))
        conn.commit()
        return dict(conn.execute("SELECT * FROM projects WHERE id=?", (project_id,)).fetchone())
    finally:
        conn.close()


@router.get("/tasks")
def get_tasks(completed: bool = False, project_id: int = None):
    conn = get_db()
    try:
        query = "SELECT * FROM tasks WHERE completed=?"
        params = [1 if completed else 0]
        if project_id is not None:
            query += " AND project_id=?"
            params.append(project_id)
        query += " ORDER BY due_date ASC, created_at ASC"
        rows = conn.execute(query, params).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


@router.post("/tasks", status_code=201)
def create_task(body: TaskCreate):
    conn = get_db()
    try:
        cur = conn.execute(
            "INSERT INTO tasks (title, due_date, project_id) VALUES (?, ?, ?)",
            (body.title, body.due_date, body.project_id)
        )
        conn.commit()
        return {"id": cur.lastrowid, **body.model_dump(), "completed": False}
    finally:
        conn.close()


@router.patch("/tasks/{task_id}")
def update_task(task_id: int, body: TaskUpdate):
    conn = get_db()
    try:
        row = conn.execute("SELECT * FROM tasks WHERE id=?", (task_id,)).fetchone()
        if not row:
            raise HTTPException(404, "Tarea no encontrada")
        updates = body.model_dump(exclude_none=True)
        if "completed" in updates:
            updates["completed"] = 1 if updates["completed"] else 0
        if not updates:
            return dict(row)
        sets = ", ".join(f"{k}=?" for k in updates)
        sets += ", updated_at=datetime('now')"
        conn.execute(f"UPDATE tasks SET {sets} WHERE id=?", (*updates.values(), task_id))
        conn.commit()
        return dict(conn.execute("SELECT * FROM tasks WHERE id=?", (task_id,)).fetchone())
    finally:
        conn.close()


@router.delete("/tasks/{task_id}", status_code=204)
def delete_task(task_id: int):
    conn = get_db()
    try:
        conn.execute("DELETE FROM tasks WHERE id=?", (task_id,))
        conn.commit()
    finally:
        conn.close()
