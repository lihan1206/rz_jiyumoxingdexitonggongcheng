import {
  Alert,
  App as AntApp,
  Avatar,
  Button,
  Card,
  Col,
  ConfigProvider,
  Drawer,
  Form,
  Input,
  Layout,
  List,
  Progress,
  Row,
  Select,
  Skeleton,
  Space,
  Statistic,
  Table,
  Tag,
  Typography
} from "antd";
import {
  CheckCircleOutlined,
  ClusterOutlined,
  DeleteOutlined,
  FlagOutlined,
  FolderOpenOutlined,
  LockOutlined,
  LogoutOutlined,
  MessageOutlined,
  PlusOutlined,
  RadarChartOutlined,
  UserOutlined
} from "@ant-design/icons";
import { useEffect, useState } from "react";
import { z } from "zod";
import axios from "axios";

const { Header, Content, Sider } = Layout;
const { Title, Paragraph, Text } = Typography;
const STORAGE_KEY = "mbse-login-user";

const api = axios.create({
  baseURL: "/api",
  timeout: 10000
});

const loginSchema = z.object({
  username: z.string().min(2, "请输入账号"),
  password: z.string().min(6, "密码至少 6 位")
});

const projectSchema = z.object({
  name: z.string().min(2, "项目名称至少 2 个字"),
  owner: z.string().min(2, "负责人至少 2 个字"),
  stage: z.string().min(2, "请选择项目阶段"),
  summary: z.string().min(4, "请补充项目简介")
});

const modelSchema = z.object({
  name: z.string().min(2, "模型名称至少 2 个字"),
  model_type: z.string().min(2, "请输入模型类型"),
  version: z.string().min(1, "请输入版本号"),
  tag: z.string().min(1, "请输入标签"),
  project_id: z.number({ message: "请选择所属项目" })
});

const requirementSchema = z.object({
  title: z.string().min(4, "需求标题至少 4 个字"),
  status: z.string().min(2, "请选择状态"),
  priority: z.string().min(1, "请选择优先级"),
  coverage: z.number().min(0).max(100),
  project_id: z.number({ message: "请选择所属项目" })
});

const taskSchema = z.object({
  title: z.string().min(4, "任务标题至少 4 个字"),
  status: z.string().min(2, "请选择状态"),
  owner: z.string().min(2, "负责人至少 2 个字"),
  due_date: z.string().min(8, "请选择截止日期"),
  project_id: z.number({ message: "请选择所属项目" })
});

const commentSchema = z.object({
  author: z.string().min(2, "请输入姓名"),
  content: z.string().min(2, "请输入讨论内容")
});

const initialForms = {
  project: { name: "", owner: "", stage: "", summary: "" },
  model: { name: "", model_type: "SysML", version: "", tag: "", project_id: undefined },
  requirement: { title: "", status: "待处理", priority: "中", coverage: 70, project_id: undefined },
  task: { title: "", status: "待开始", owner: "", due_date: "", project_id: undefined },
  comment: { author: "", content: "" }
};

function ErrorBoundary({ children }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const onError = () => setFailed(true);
    window.addEventListener("error", onError);
    return () => window.removeEventListener("error", onError);
  }, []);

  if (failed) {
    return <Alert type="error" showIcon message="页面出现异常" description="请刷新页面后重试，或检查后端服务是否正常。" />;
  }

  return children;
}

function DeleteConfirmDrawer({ open, title, description, onClose, onConfirm, loading }) {
  return (
    <Drawer open={open} onClose={onClose} width={420} title="删除确认" extra={<Tag color="red">危险操作</Tag>}>
      <Space direction="vertical" size={20} style={{ width: "100%" }}>
        <Alert type="warning" showIcon message={title} description={description} />
        <Card className="danger-card">
          <Paragraph style={{ marginBottom: 0 }}>
            删除后将立即提交到数据库，关联记录也会一并移除。为了避免误删，请再次确认是否继续。
          </Paragraph>
        </Card>
        <Space>
          <Button onClick={onClose}>取消</Button>
          <Button danger type="primary" loading={loading} onClick={onConfirm}>确认删除</Button>
        </Space>
      </Space>
    </Drawer>
  );
}

function LoginScreen({ onLogin }) {
  const { message, notification } = AntApp.useApp();
  const [form, setForm] = useState({ username: "admin", password: "123456" });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    const result = loginSchema.safeParse(form);
    if (!result.success) {
      message.warning(result.error.issues[0].message);
      return;
    }
    setSubmitting(true);
    try {
      const response = await api.post("/auth/login", result.data);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(response.data));
      message.success("登录成功");
      onLogin(response.data);
    } catch (error) {
      notification.error({
        message: "登录失败",
        description: error?.response?.data?.detail || "请检查账号和密码后重试。"
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-shell">
      <div className="login-backdrop" />
      <Card className="login-card">
        <Space direction="vertical" size={20} style={{ width: "100%" }}>
          <div>
            <Tag color="blue">MBSE 协同入口</Tag>
            <Title level={2} style={{ marginTop: 12, marginBottom: 8 }}>欢迎登录系统工程协同平台</Title>
            <Paragraph type="secondary" style={{ marginBottom: 0 }}>
              登录后即可进入项目空间、模型管理、需求追踪和任务工作台。
            </Paragraph>
          </div>
          <Alert type="info" showIcon message="测试账号：admin / 123456" />
          <Form layout="vertical">
            <Form.Item label="登录账号">
              <Input prefix={<UserOutlined />} value={form.username} onChange={(e) => setForm((prev) => ({ ...prev, username: e.target.value }))} />
            </Form.Item>
            <Form.Item label="登录密码">
              <Input.Password prefix={<LockOutlined />} value={form.password} onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))} onPressEnter={handleSubmit} />
            </Form.Item>
            <Button type="primary" block size="large" loading={submitting} onClick={handleSubmit}>进入平台</Button>
          </Form>
        </Space>
      </Card>
    </div>
  );
}

function AppShell({ currentUser, onLogout }) {
  const { message, notification } = AntApp.useApp();
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState(null);
  const [projects, setProjects] = useState([]);
  const [models, setModels] = useState([]);
  const [requirements, setRequirements] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [comments, setComments] = useState([]);
  const [drawer, setDrawer] = useState({ type: "", open: false });
  const [forms, setForms] = useState(initialForms);
  const [deleting, setDeleting] = useState({ open: false, resource: "", id: null, label: "" });
  const [submitting, setSubmitting] = useState(false);

  const notifyError = (error, fallback) => {
    const detail = error?.response?.data?.detail || fallback;
    notification.error({ message: "操作未完成", description: detail });
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [overviewRes, projectRes, modelRes, requirementRes, taskRes, commentRes] = await Promise.all([
        api.get("/overview"),
        api.get("/projects"),
        api.get("/models"),
        api.get("/requirements"),
        api.get("/tasks"),
        api.get("/comments")
      ]);
      setOverview(overviewRes.data);
      setProjects(projectRes.data);
      setModels(modelRes.data);
      setRequirements(requirementRes.data);
      setTasks(taskRes.data);
      setComments(commentRes.data);
    } catch (error) {
      notifyError(error, "加载平台数据失败");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const projectOptions = projects.map((item) => ({ value: item.id, label: item.name }));
  const openDrawer = (type) => setDrawer({ type, open: true });
  const closeDrawer = () => {
    setDrawer({ type: "", open: false });
    setForms(initialForms);
  };

  const handleFormChange = (type, field, value) => {
    setForms((prev) => ({ ...prev, [type]: { ...prev[type], [field]: value } }));
  };

  const resourceConfig = {
    project: { path: "/projects", schema: projectSchema, success: "项目已创建" },
    model: { path: "/models", schema: modelSchema, success: "模型已入库" },
    requirement: { path: "/requirements", schema: requirementSchema, success: "需求已保存" },
    task: { path: "/tasks", schema: taskSchema, success: "任务已创建" },
    comment: { path: "/comments", schema: commentSchema, success: "讨论已发布" }
  };

  const submitDrawer = async () => {
    const config = resourceConfig[drawer.type];
    if (!config) {
      return;
    }
    const result = config.schema.safeParse(forms[drawer.type]);
    if (!result.success) {
      message.warning(result.error.issues[0].message);
      return;
    }
    setSubmitting(true);
    try {
      await api.post(config.path, result.data);
      message.success(config.success);
      closeDrawer();
      await loadAll();
    } catch (error) {
      notifyError(error, "提交失败");
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDelete = (resource, id, label) => setDeleting({ open: true, resource, id, label });

  const executeDelete = async () => {
    setSubmitting(true);
    try {
      await api.delete(`/${deleting.resource}/${deleting.id}`);
      message.success("删除成功");
      setDeleting({ open: false, resource: "", id: null, label: "" });
      await loadAll();
    } catch (error) {
      notifyError(error, "删除失败");
    } finally {
      setSubmitting(false);
    }
  };

  const updateTaskStatus = async (id, status) => {
    try {
      await api.patch(`/tasks/${id}`, { status });
      message.success("任务状态已更新");
      await loadAll();
    } catch (error) {
      notifyError(error, "状态更新失败");
    }
  };

  const renderDrawer = () => {
    if (!drawer.open) {
      return null;
    }
    const titleMap = {
      project: "新建项目空间",
      model: "录入模型资产",
      requirement: "新增需求条目",
      task: "创建协同任务",
      comment: "发布工作区讨论"
    };
    const type = drawer.type;
    return (
      <Drawer open={drawer.open} onClose={closeDrawer} width={460} title={titleMap[type]} extra={<Button type="primary" loading={submitting} onClick={submitDrawer}>立即保存</Button>}>
        <Form layout="vertical">
          {type === "project" && <><Form.Item label="项目名称"><Input value={forms.project.name} onChange={(e) => handleFormChange("project", "name", e.target.value)} /></Form.Item><Form.Item label="负责人"><Input value={forms.project.owner} onChange={(e) => handleFormChange("project", "owner", e.target.value)} /></Form.Item><Form.Item label="阶段"><Select value={forms.project.stage} onChange={(v) => handleFormChange("project", "stage", v)} options={["方案设计", "详细设计", "集成验证", "持续运维"].map((v) => ({ value: v, label: v }))} /></Form.Item><Form.Item label="项目简介"><Input.TextArea rows={4} value={forms.project.summary} onChange={(e) => handleFormChange("project", "summary", e.target.value)} /></Form.Item></>}
          {type === "model" && <><Form.Item label="模型名称"><Input value={forms.model.name} onChange={(e) => handleFormChange("model", "name", e.target.value)} /></Form.Item><Form.Item label="模型类型"><Select value={forms.model.model_type} onChange={(v) => handleFormChange("model", "model_type", v)} options={["SysML", "UML", "BPMN"].map((v) => ({ value: v, label: v }))} /></Form.Item><Form.Item label="版本号"><Input value={forms.model.version} onChange={(e) => handleFormChange("model", "version", e.target.value)} /></Form.Item><Form.Item label="标签"><Input value={forms.model.tag} onChange={(e) => handleFormChange("model", "tag", e.target.value)} /></Form.Item><Form.Item label="所属项目"><Select value={forms.model.project_id} onChange={(v) => handleFormChange("model", "project_id", v)} options={projectOptions} /></Form.Item></>}
          {type === "requirement" && <><Form.Item label="需求标题"><Input.TextArea rows={3} value={forms.requirement.title} onChange={(e) => handleFormChange("requirement", "title", e.target.value)} /></Form.Item><Form.Item label="状态"><Select value={forms.requirement.status} onChange={(v) => handleFormChange("requirement", "status", v)} options={["待处理", "已实现", "已验证"].map((v) => ({ value: v, label: v }))} /></Form.Item><Form.Item label="优先级"><Select value={forms.requirement.priority} onChange={(v) => handleFormChange("requirement", "priority", v)} options={["高", "中", "低"].map((v) => ({ value: v, label: v }))} /></Form.Item><Form.Item label="覆盖率"><Input type="number" value={forms.requirement.coverage} onChange={(e) => handleFormChange("requirement", "coverage", Number(e.target.value))} /></Form.Item><Form.Item label="所属项目"><Select value={forms.requirement.project_id} onChange={(v) => handleFormChange("requirement", "project_id", v)} options={projectOptions} /></Form.Item></>}
          {type === "task" && <><Form.Item label="任务标题"><Input value={forms.task.title} onChange={(e) => handleFormChange("task", "title", e.target.value)} /></Form.Item><Form.Item label="负责人"><Input value={forms.task.owner} onChange={(e) => handleFormChange("task", "owner", e.target.value)} /></Form.Item><Form.Item label="状态"><Select value={forms.task.status} onChange={(v) => handleFormChange("task", "status", v)} options={["待开始", "进行中", "已完成"].map((v) => ({ value: v, label: v }))} /></Form.Item><Form.Item label="截止日期"><Input type="date" value={forms.task.due_date} onChange={(e) => handleFormChange("task", "due_date", e.target.value)} /></Form.Item><Form.Item label="所属项目"><Select value={forms.task.project_id} onChange={(v) => handleFormChange("task", "project_id", v)} options={projectOptions} /></Form.Item></>}
          {type === "comment" && <><Form.Item label="发言人"><Input value={forms.comment.author} onChange={(e) => handleFormChange("comment", "author", e.target.value)} /></Form.Item><Form.Item label="讨论内容"><Input.TextArea rows={5} value={forms.comment.content} onChange={(e) => handleFormChange("comment", "content", e.target.value)} /></Form.Item></>}
        </Form>
      </Drawer>
    );
  };

  const projectColumns = [{ title: "项目名称", dataIndex: "name" }, { title: "负责人", dataIndex: "owner" }, { title: "阶段", dataIndex: "stage", render: (value) => <Tag color="blue">{value}</Tag> }, { title: "项目简介", dataIndex: "summary" }, { title: "操作", render: (_, record) => <Button danger type="text" icon={<DeleteOutlined />} onClick={() => confirmDelete("projects", record.id, record.name)}>删除</Button> }];
  const modelColumns = [{ title: "模型名称", dataIndex: "name" }, { title: "类型", dataIndex: "model_type", render: (value) => <Tag color="purple">{value}</Tag> }, { title: "版本", dataIndex: "version" }, { title: "标签", dataIndex: "tag" }, { title: "操作", render: (_, record) => <Button danger type="text" icon={<DeleteOutlined />} onClick={() => confirmDelete("models", record.id, record.name)}>删除</Button> }];
  const requirementColumns = [{ title: "需求标题", dataIndex: "title" }, { title: "状态", dataIndex: "status", render: (value) => <Tag color={value === "已验证" ? "green" : value === "已实现" ? "gold" : "default"}>{value}</Tag> }, { title: "优先级", dataIndex: "priority", render: (value) => <Tag color={value === "高" ? "red" : value === "中" ? "orange" : "blue"}>{value}</Tag> }, { title: "覆盖率", dataIndex: "coverage", render: (value) => <Progress percent={value} size="small" /> }, { title: "操作", render: (_, record) => <Button danger type="text" icon={<DeleteOutlined />} onClick={() => confirmDelete("requirements", record.id, record.title)}>删除</Button> }];
  const taskColumns = [{ title: "任务标题", dataIndex: "title" }, { title: "负责人", dataIndex: "owner" }, { title: "状态", dataIndex: "status", render: (value, record) => <Select value={value} style={{ width: 120 }} onChange={(next) => updateTaskStatus(record.id, next)} options={["待开始", "进行中", "已完成"].map((item) => ({ value: item, label: item }))} /> }, { title: "截止日期", dataIndex: "due_date" }, { title: "操作", render: (_, record) => <Button danger type="text" icon={<DeleteOutlined />} onClick={() => confirmDelete("tasks", record.id, record.title)}>删除</Button> }];

  return (
    <Layout className="app-layout">
      <Sider breakpoint="lg" collapsedWidth="0" width={250} className="app-sider">
        <div className="brand-block"><div className="brand-mark">MBSE</div><div><div className="brand-title">系统工程协同平台</div><Text className="brand-subtitle">模型、需求、任务一体化协作</Text></div></div>
        <List dataSource={[{ icon: <RadarChartOutlined />, label: "多视图仪表盘" }, { icon: <FolderOpenOutlined />, label: "项目与工作区" }, { icon: <ClusterOutlined />, label: "模型管理" }, { icon: <FlagOutlined />, label: "需求追踪" }, { icon: <CheckCircleOutlined />, label: "任务协同" }]} renderItem={(item) => <List.Item className="nav-item"><Space>{item.icon}<span>{item.label}</span></Space></List.Item>} />
      </Sider>
      <Layout>
        <Header className="app-header">
          <div><Title level={3} style={{ margin: 0 }}>基于模型的系统工程建设协同平台</Title><Text type="secondary">聚焦模型资产、需求追溯、协同评审与任务闭环管理</Text></div>
          <Space wrap size={16}>
            <Space><Avatar icon={<UserOutlined />} /><div><div className="user-name">{currentUser?.name}</div><Text type="secondary">{currentUser?.role}</Text></div></Space>
            <Button icon={<MessageOutlined />} onClick={() => openDrawer("comment")}>发布讨论</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={() => openDrawer("project")}>新建项目</Button>
            <Button icon={<LogoutOutlined />} onClick={onLogout}>退出登录</Button>
          </Space>
        </Header>
        <Content className="app-content">
          {loading ? <Skeleton active paragraph={{ rows: 12 }} /> : <Space direction="vertical" size={20} style={{ width: "100%" }}>
            <Row gutter={[16, 16]}>
              <Col xs={24} md={12} xl={4}><Card className="stat-card"><Statistic title="项目空间" value={overview?.project_count || 0} prefix={<FolderOpenOutlined />} /></Card></Col>
              <Col xs={24} md={12} xl={4}><Card className="stat-card"><Statistic title="模型资产" value={overview?.model_count || 0} prefix={<ClusterOutlined />} /></Card></Col>
              <Col xs={24} md={12} xl={4}><Card className="stat-card"><Statistic title="需求条目" value={overview?.requirement_count || 0} prefix={<FlagOutlined />} /></Card></Col>
              <Col xs={24} md={12} xl={4}><Card className="stat-card"><Statistic title="协同任务" value={overview?.task_count || 0} prefix={<CheckCircleOutlined />} /></Card></Col>
              <Col xs={24} md={12} xl={4}><Card className="stat-card"><Statistic title="平均覆盖率" value={overview?.coverage_rate || 0} suffix="%" /></Card></Col>
              <Col xs={24} md={12} xl={4}><Card className="stat-card"><Statistic title="逾期任务" value={overview?.overdue_count || 0} /></Card></Col>
            </Row>
            <Row gutter={[16, 16]}>
              <Col xs={24} xl={16}><Card title="项目协同空间" extra={<Button type="link" onClick={() => openDrawer("project")}>新增项目</Button>}><Table rowKey="id" columns={projectColumns} dataSource={projects} pagination={false} scroll={{ x: 820 }} /></Card></Col>
              <Col xs={24} xl={8}><Card title="工作区讨论"><List dataSource={comments} renderItem={(item) => <List.Item><List.Item.Meta title={<Space><Tag color="geekblue">{item.author}</Tag><Text type="secondary">{new Date(item.created_at).toLocaleString("zh-CN")}</Text></Space>} description={item.content} /></List.Item>} /></Card></Col>
            </Row>
            <Row gutter={[16, 16]}>
              <Col xs={24} xl={12}><Card title="模型管理" extra={<Button type="link" onClick={() => openDrawer("model")}>录入模型</Button>}><Table rowKey="id" columns={modelColumns} dataSource={models} pagination={false} scroll={{ x: 640 }} /></Card></Col>
              <Col xs={24} xl={12}><Card title="需求追踪" extra={<Button type="link" onClick={() => openDrawer("requirement")}>新增需求</Button>}><Table rowKey="id" columns={requirementColumns} dataSource={requirements} pagination={false} scroll={{ x: 680 }} /></Card></Col>
            </Row>
            <Card title="任务与工作流管理" extra={<Button type="link" onClick={() => openDrawer("task")}>创建任务</Button>}><Table rowKey="id" columns={taskColumns} dataSource={tasks} pagination={false} scroll={{ x: 680 }} /></Card>
          </Space>}
        </Content>
      </Layout>
      {renderDrawer()}
      <DeleteConfirmDrawer open={deleting.open} title={`确定删除「${deleting.label}」吗？`} description="这不是浏览器原生确认框，而是平台级删除面板，用于提醒你本次删除会直接影响真实数据。" onClose={() => setDeleting({ open: false, resource: "", id: null, label: "" })} onConfirm={executeDelete} loading={submitting} />
    </Layout>
  );
}

export default function App() {
  const [session, setSession] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_KEY);
    setSession(null);
  };

  return (
    <ConfigProvider theme={{ token: { colorPrimary: "#1768ac", colorBgLayout: "#eef4fb", borderRadius: 18, fontFamily: "'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif" } }}>
      <AntApp>
        <ErrorBoundary>
          {session ? <AppShell currentUser={session.user} onLogout={handleLogout} /> : <LoginScreen onLogin={setSession} />}
        </ErrorBoundary>
      </AntApp>
    </ConfigProvider>
  );
}