import logging

from sqlalchemy import select
from sqlalchemy.orm import Session

from .models import Comment, ModelAsset, Project, Requirement, Task, User


logger = logging.getLogger(__name__)


def seed_database(db: Session) -> None:
    has_users = db.scalar(select(User.id).limit(1))
    if has_users:
        admin = db.scalar(select(User).where(User.username == "admin"))
        if admin and not admin.password:
            admin.password = "123456"
            db.commit()
        return

    users = [
        User(username="admin", password="123456", name="系统管理员", role="Admin"),
        User(username="liuyuan", password="123456", name="刘源", role="系统工程师"),
        User(username="zhaomin", password="123456", name="赵敏", role="架构师"),
    ]
    db.add_all(users)

    projects = [
        Project(
            name="空天系统协同一期",
            owner="刘源",
            stage="方案设计",
            summary="围绕需求、模型、任务与评审流转建立统一协同空间。",
        ),
        Project(
            name="智能制造产线重构",
            owner="赵敏",
            stage="集成验证",
            summary="聚焦模型一致性校验、需求追踪和跨专业任务协作。",
        ),
    ]
    db.add_all(projects)
    db.flush()

    db.add_all(
        [
            ModelAsset(
                name="系统上下文模型",
                model_type="SysML",
                version="v2.3",
                tag="核心架构",
                project_id=projects[0].id,
            ),
            ModelAsset(
                name="任务链路活动图",
                model_type="UML",
                version="v1.8",
                tag="流程协同",
                project_id=projects[1].id,
            ),
        ]
    )

    db.add_all(
        [
            Requirement(
                title="关键子系统需具备双向需求追溯能力",
                status="已实现",
                priority="高",
                coverage=92,
                project_id=projects[0].id,
            ),
            Requirement(
                title="模型评审过程应支持多人在线批注",
                status="待处理",
                priority="中",
                coverage=56,
                project_id=projects[0].id,
            ),
            Requirement(
                title="仿真结果需支持图表化导出",
                status="已验证",
                priority="高",
                coverage=88,
                project_id=projects[1].id,
            ),
        ]
    )

    db.add_all(
        [
            Task(
                title="整理需求到模型的映射关系",
                status="进行中",
                owner="刘源",
                due_date="2026-03-15",
                project_id=projects[0].id,
            ),
            Task(
                title="完成模型评审记录归档",
                status="待开始",
                owner="赵敏",
                due_date="2026-03-18",
                project_id=projects[1].id,
            ),
        ]
    )

    db.add_all(
        [
            Comment(author="系统管理员", content="今日版本已同步到协同空间，请各角色开始评审。"),
            Comment(author="赵敏", content="建议优先补齐高优先级需求的覆盖率分析。"),
        ]
    )

    db.commit()
    logger.info("初始化演示数据完成")