from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class LoginRequest(BaseModel):
    username: str = Field(min_length=2, max_length=50)
    password: str = Field(min_length=6, max_length=50)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    username: str
    name: str
    role: str


class LoginResponse(BaseModel):
    token: str
    user: UserOut


class ProjectBase(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    owner: str = Field(min_length=2, max_length=50)
    stage: str = Field(min_length=2, max_length=30)
    summary: str = Field(min_length=4, max_length=1000)


class ProjectCreate(ProjectBase):
    pass


class ProjectOut(ProjectBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime


class ModelAssetBase(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    model_type: str = Field(min_length=2, max_length=30)
    version: str = Field(min_length=1, max_length=30)
    tag: str = Field(min_length=1, max_length=30)
    project_id: int


class ModelAssetCreate(ModelAssetBase):
    pass


class ModelAssetOut(ModelAssetBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime


class RequirementBase(BaseModel):
    title: str = Field(min_length=4, max_length=200)
    status: str = Field(min_length=2, max_length=30)
    priority: str = Field(min_length=1, max_length=30)
    coverage: int = Field(ge=0, le=100)
    project_id: int


class RequirementCreate(RequirementBase):
    pass


class RequirementOut(RequirementBase):
    model_config = ConfigDict(from_attributes=True)

    id: int


class TaskBase(BaseModel):
    title: str = Field(min_length=4, max_length=200)
    status: str = Field(min_length=2, max_length=30)
    owner: str = Field(min_length=2, max_length=50)
    due_date: str = Field(min_length=8, max_length=30)
    project_id: int


class TaskCreate(TaskBase):
    pass


class TaskUpdate(BaseModel):
    status: str = Field(min_length=2, max_length=30)


class TaskOut(TaskBase):
    model_config = ConfigDict(from_attributes=True)

    id: int


class CommentBase(BaseModel):
    author: str = Field(min_length=2, max_length=50)
    content: str = Field(min_length=2, max_length=1000)


class CommentCreate(CommentBase):
    pass


class CommentOut(CommentBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime


class OverviewOut(BaseModel):
    project_count: int
    model_count: int
    requirement_count: int
    task_count: int
    coverage_rate: int
    overdue_count: int