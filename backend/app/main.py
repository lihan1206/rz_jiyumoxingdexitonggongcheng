import logging
import time
from datetime import date

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, inspect, select, text
from sqlalchemy.exc import IntegrityError, OperationalError
from sqlalchemy.orm import Session

from .database import Base, SessionLocal, engine, get_db
from .models import Comment, ModelAsset, Project, Requirement, Task, User
from .schemas import (
    CommentCreate,
    CommentOut,
    LoginRequest,
    LoginResponse,
    ModelAssetCreate,
    ModelAssetOut,
    OverviewOut,
    ProjectCreate,
    ProjectOut,
    RequirementCreate,
    RequirementOut,
    TaskCreate,
    TaskOut,
    TaskUpdate,
    UserOut,
)
from .seed import seed_database


logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s - %(message)s",
)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="基于模型的系统工程建设协同平台",
    version="1.1.0",
    docs_url="/docs",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def wait_for_database(max_attempts: int = 20, delay: int = 3) -> None:
    for attempt in range(1, max_attempts + 1):
        try:
            with engine.connect() as connection:
                connection.execute(select(1))
            logger.info("数据库连接成功")
            return
        except OperationalError:
            logger.warning("数据库尚未就绪，正在进行第 %s 次重试", attempt)
            time.sleep(delay)
    raise RuntimeError("数据库长时间未就绪，服务启动失败。")


def ensure_schema() -> None:
    inspector = inspect(engine)
    if not inspector.has_table("users"):
        return
    columns = {column["name"] for column in inspector.get_columns("users")}
    if "password" not in columns:
        with engine.begin() as connection:
            connection.execute(text("ALTER TABLE users ADD COLUMN password VARCHAR(255) NOT NULL DEFAULT '123456'"))
            connection.execute(text("UPDATE users SET password = '123456' WHERE password IS NULL OR password = ''"))
        logger.info("已自动修补 users 表密码字段")


@app.on_event("startup")
def startup_event() -> None:
    wait_for_database()
    Base.metadata.create_all(bind=engine)
    ensure_schema()
    with SessionLocal() as db:
        seed_database(db)
    logger.info("后端服务启动完成")


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/api/auth/login", response_model=LoginResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> LoginResponse:
    user = db.scalar(select(User).where(User.username == payload.username))
    if not user or user.password != payload.password:
        raise HTTPException(status_code=401, detail="账号或密码错误。")
    return LoginResponse(token=f"token-{user.username}", user=UserOut.model_validate(user))


@app.get("/api/users", response_model=list[UserOut])
def list_users(db: Session = Depends(get_db)) -> list[User]:
    return db.scalars(select(User).order_by(User.id.desc())).all()


@app.get("/api/overview", response_model=OverviewOut)
def get_overview(db: Session = Depends(get_db)) -> OverviewOut:
    project_count = db.scalar(select(func.count(Project.id))) or 0
    model_count = db.scalar(select(func.count(ModelAsset.id))) or 0
    requirement_count = db.scalar(select(func.count(Requirement.id))) or 0
    task_count = db.scalar(select(func.count(Task.id))) or 0
    coverage_rate = db.scalar(select(func.avg(Requirement.coverage))) or 0
    overdue_count = db.scalar(
        select(func.count(Task.id)).where(
            Task.status != "已完成", Task.due_date < date.today().isoformat()
        )
    ) or 0
    return OverviewOut(
        project_count=project_count,
        model_count=model_count,
        requirement_count=requirement_count,
        task_count=task_count,
        coverage_rate=int(coverage_rate),
        overdue_count=overdue_count,
    )


@app.get("/api/projects", response_model=list[ProjectOut])
def list_projects(db: Session = Depends(get_db)) -> list[Project]:
    return db.scalars(select(Project).order_by(Project.created_at.desc())).all()


@app.post("/api/projects", response_model=ProjectOut, status_code=201)
def create_project(payload: ProjectCreate, db: Session = Depends(get_db)) -> Project:
    project = Project(**payload.model_dump())
    db.add(project)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=400, detail="项目名称已存在，请调整后重试。") from exc
    db.refresh(project)
    return project


@app.delete("/api/projects/{project_id}", status_code=204)
def delete_project(project_id: int, db: Session = Depends(get_db)) -> None:
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="未找到对应项目。")
    db.delete(project)
    db.commit()


@app.get("/api/models", response_model=list[ModelAssetOut])
def list_models(db: Session = Depends(get_db)) -> list[ModelAsset]:
    return db.scalars(select(ModelAsset).order_by(ModelAsset.created_at.desc())).all()


@app.post("/api/models", response_model=ModelAssetOut, status_code=201)
def create_model(payload: ModelAssetCreate, db: Session = Depends(get_db)) -> ModelAsset:
    if not db.get(Project, payload.project_id):
        raise HTTPException(status_code=400, detail="所属项目不存在。")
    model = ModelAsset(**payload.model_dump())
    db.add(model)
    db.commit()
    db.refresh(model)
    return model


@app.delete("/api/models/{model_id}", status_code=204)
def delete_model(model_id: int, db: Session = Depends(get_db)) -> None:
    model = db.get(ModelAsset, model_id)
    if not model:
        raise HTTPException(status_code=404, detail="未找到对应模型。")
    db.delete(model)
    db.commit()


@app.get("/api/requirements", response_model=list[RequirementOut])
def list_requirements(db: Session = Depends(get_db)) -> list[Requirement]:
    return db.scalars(select(Requirement).order_by(Requirement.id.desc())).all()


@app.post("/api/requirements", response_model=RequirementOut, status_code=201)
def create_requirement(payload: RequirementCreate, db: Session = Depends(get_db)) -> Requirement:
    if not db.get(Project, payload.project_id):
        raise HTTPException(status_code=400, detail="所属项目不存在。")
    requirement = Requirement(**payload.model_dump())
    db.add(requirement)
    db.commit()
    db.refresh(requirement)
    return requirement


@app.delete("/api/requirements/{requirement_id}", status_code=204)
def delete_requirement(requirement_id: int, db: Session = Depends(get_db)) -> None:
    requirement = db.get(Requirement, requirement_id)
    if not requirement:
        raise HTTPException(status_code=404, detail="未找到对应需求。")
    db.delete(requirement)
    db.commit()


@app.get("/api/tasks", response_model=list[TaskOut])
def list_tasks(db: Session = Depends(get_db)) -> list[Task]:
    return db.scalars(select(Task).order_by(Task.id.desc())).all()


@app.post("/api/tasks", response_model=TaskOut, status_code=201)
def create_task(payload: TaskCreate, db: Session = Depends(get_db)) -> Task:
    if not db.get(Project, payload.project_id):
        raise HTTPException(status_code=400, detail="所属项目不存在。")
    task = Task(**payload.model_dump())
    db.add(task)
    db.commit()
    db.refresh(task)
    return task


@app.patch("/api/tasks/{task_id}", response_model=TaskOut)
def update_task_status(task_id: int, payload: TaskUpdate, db: Session = Depends(get_db)) -> Task:
    task = db.get(Task, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="未找到对应任务。")
    task.status = payload.status
    db.commit()
    db.refresh(task)
    return task


@app.delete("/api/tasks/{task_id}", status_code=204)
def delete_task(task_id: int, db: Session = Depends(get_db)) -> None:
    task = db.get(Task, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="未找到对应任务。")
    db.delete(task)
    db.commit()


@app.get("/api/comments", response_model=list[CommentOut])
def list_comments(db: Session = Depends(get_db)) -> list[Comment]:
    return db.scalars(select(Comment).order_by(Comment.created_at.desc())).all()


@app.post("/api/comments", response_model=CommentOut, status_code=201)
def create_comment(payload: CommentCreate, db: Session = Depends(get_db)) -> Comment:
    comment = Comment(**payload.model_dump())
    db.add(comment)
    db.commit()
    db.refresh(comment)
    return comment