# FastAPI 项目后端

[English](./README.md) | **简体中文**

本目录包含 FastAPI 后端应用、Alembic 数据库迁移、后端测试和后端开发辅助脚本。

本文介绍后端开发流程和常用约定。后端架构规则以 [AGENTS.md](./AGENTS.md) 为准。

## 环境要求

- Python 3.14 或更高版本。本地开发使用的版本由 `.python-version` 固定为 3.14.7，与 Docker 镜像一致。
- [Docker](https://www.docker.com/)
- 用于管理 Python 依赖和环境的 [uv](https://docs.astral.sh/uv/)

## Docker Compose

在仓库根目录启动本地开发环境。

```console
$ docker compose watch
```

进入正在运行的后端容器。

```console
$ docker compose exec backend bash
```

容器的工作目录是 `/app/backend`，应用代码位于 `/app/backend/app`。构建镜像时会复制应用代码，之后宿主机上的改动由 Compose Watch 同步到容器的 `/app/backend`。

## 日常开发

在 `./backend/` 下安装依赖。

```console
$ uv sync
```

激活虚拟环境。

```console
$ source ../.venv/bin/activate
```

将编辑器的 Python 解释器设置为仓库根目录下的 `.venv/bin/python`。

后端代码按业务域组织在 `./backend/app/modules/` 下。

- SQLAlchemy ORM 模型位于 `./backend/app/modules/{domain}/models.py`。
- Pydantic 请求与响应模型位于 `./backend/app/modules/{domain}/schemas.py`。
- 业务逻辑和数据库访问位于 `./backend/app/modules/{domain}/service.py`。
- 路由依赖位于 `./backend/app/modules/{domain}/dependencies.py`。
- API 端点位于 `./backend/app/modules/{domain}/router.py`。
- 共享基础设施位于 `./backend/app/core/`。
- API 路由在 `./backend/app/api/` 中统一注册。

## 后端架构

后端 Python 包名为 `app`。应用按业务域组织，优先使用异步 I/O，基于 FastAPI、Pydantic v2、SQLAlchemy 2.0 异步 API 和 Alembic。

应用的主要目录结构如下。

```text
backend/app/
├── main.py
├── api/
│   └── main.py
├── commands/
│   ├── export_openapi.py
│   ├── initial_data.py
│   └── wait_for_db.py
├── core/
│   ├── config.py
│   ├── database.py
│   ├── email.py
│   ├── exceptions.py
│   ├── models.py
│   ├── pagination.py
│   └── security.py
└── modules/
    ├── auth/
    ├── users/
    └── system/
```

- 将业务模块放在 `backend/app/modules` 下。
- 将跨业务域的基础设施放在 `backend/app/core` 下。
- 保持 `auth` 和 `users` 的职责独立。
- 分别定义 SQLAlchemy ORM 模型和 Pydantic 模型。
- 将共享 ORM mixin 放在 `backend/app/core/models.py`。
- 将业务表模型放在 `backend/app/modules/{domain}/models.py`。
- 持久化代码使用 SQLAlchemy 2.0 异步 API。
- 如果能够获取操作人 ID，调用写入服务时显式传入该 ID，用于填充用户审计字段。
- 新增后端逻辑时遵循当前的模块划分。SQLModel、集中式 `crud.py` 和 `app/api/routes` 属于旧版架构。

## API 约定

- 使用 `/api/v1` 作为带版本号的 API 前缀。
- 新端点优先遵循 RESTful 命名惯例。
- 尽可能保持认证端点兼容。
- 显式声明 `response_model`。
- 显式设置创建、更新和删除操作成功时的 HTTP 状态码。
- 业务错误用 `code` 提供稳定的错误码，用 `detail` 提供面向用户的中文提示。客户端应根据 `code` 判断错误类型，不要匹配提示文案。
- 请求校验错误沿用 FastAPI 和 Pydantic 默认的 422 响应。

业务错误响应示例

```json
{
  "detail": "用户不存在",
  "code": "USER_NOT_FOUND"
}
```

## 数据库约定

后端使用 SQLAlchemy 2.0 异步 ORM 和 Alembic 管理数据库迁移。

- 表名使用复数形式的 `snake_case`，例如 `users` 和 `password_reset_tokens`。
- 列名使用 `snake_case`。
- 日期时间列以 `_at` 结尾。
- 日期列以 `_date` 结尾。
- 表示同一关联关系的外键列使用统一的命名。
- 为索引和约束显式配置 SQLAlchemy 元数据命名约定。
- Alembic 自动生成迁移时使用共享的 SQLAlchemy 元数据。
- 连接、聚合、筛选和排序优先在 SQL 中完成。

后端改用异步架构时重新生成了 Alembic 初始基线。后续数据库结构变更应通过增量迁移完成。

## 数据库迁移

Alembic 使用 `./backend/app/core/database.py` 中的 SQLAlchemy 元数据。

修改模型后，确保 `.env` 中配置的 PostgreSQL 实例正在运行，然后在宿主机的仓库根目录生成迁移版本。

```bash
make migration MSG="Add column last_name to User model"
```

检查 `backend/app/alembic/versions/` 下生成的迁移文件，然后在本地后端环境中应用迁移。

```bash
make migrate
```

也可以通过 `make migrate-docker` 在正在运行的后端容器中应用迁移。先等待 Compose Watch 同步迁移文件，或重新构建镜像并创建容器。Watch 只将文件从宿主机同步到容器。在容器内生成的迁移文件需要手动复制回工作区。

使用 Alembic 变更数据库结构，并提交生成的迁移文件。`metadata.create_all()` 无法替代应用的迁移流程。

## 后端测试

安装依赖并启动 PostgreSQL 后，在宿主机的仓库根目录运行后端测试。

```bash
make test-backend
# 遇到第一个失败时停止
make test-backend ARGS="-x"
```

同一次 pytest 会话中，使用 `db` fixture 的测试共享一个临时 `app_test_<UUID>` 数据库。该 fixture 使用配置的 PostgreSQL 实例，应用 Alembic 迁移，并在每个测试结束后回滚写入。单元测试无需 PostgreSQL。迁移测试使用独立的空数据库，依次运行 `alembic upgrade head` 和 `alembic check`。

测试 fixture 会检查用于写入初始数据和执行各项测试的连接所指向的数据库名称。运行迁移前，测试辅助代码会通过单独的连接检查临时数据库的名称，并将同一个连接 URL 交给 Alembic。并行运行的测试各自使用独立的数据库。清理时，辅助代码会新建维护连接，删除本次运行创建的临时数据库。如果测试进程被强制终止，先确认对应的临时数据库已无人使用，再手动删除。

后端测试使用以下工具和机制。

- `pytest-asyncio`
- `httpx.AsyncClient`
- `ASGITransport`
- SQLAlchemy 异步会话 fixture
- 使用真实数据库或隔离 schema 的集成测试
- 用于覆盖认证和外部服务依赖的 FastAPI `dependency_overrides`

后端镜像缺少 `backend/tests` 和部分测试所需的根目录配置文件。即使 PostgreSQL 在 Docker 中运行，也请在宿主机执行测试命令。通过 `ARGS` 提供的额外参数会传给 pytest。

覆盖率报告位于 `backend/htmlcov/index.html`，可在浏览器中打开查看。

## Docker Compose 本地覆盖配置

开发期间，可在 `compose.override.yml` 中调整仅用于本地开发的 Docker Compose 配置。

运行 `docker compose watch` 时，宿主机上的后端代码改动会同步到容器内的 `/app/backend`。仅运行 `docker compose up` 时，同步功能处于关闭状态。修改 `backend/pyproject.toml` 会触发镜像重新构建。

本地覆盖配置将启动命令设为 `fastapi run --reload`。它启动一个服务进程，并在代码变更时重新加载。如果语法错误导致进程退出，修复后重新启动开发环境。

```console
$ docker compose watch
```

配置还提供了一段已注释的 `command` 覆盖项，用于让后端容器在应用停止时保持运行。启用后，可以进入容器，手动启动支持自动重载的服务。

```console
$ fastapi run --reload app/main.py
```

## VS Code

仓库提供了用于调试后端的 VS Code 启动配置。请选择仓库根目录下的 `.venv/bin/python` 解释器。如需在 VS Code 中发现测试，请在 Python 测试配置中选择 pytest，并将测试目录设为 `backend/tests`。

## 邮件模板

邮件模板位于 `./backend/app/email-templates/`。

- `src` 存放 MJML 源文件。
- `build` 存放应用使用的最终 HTML 模板。

在 VS Code 安装 [MJML 扩展](https://github.com/mjmlio/vscode-mjml)。在 `src` 中创建或编辑 `.mjml` 文件后，从命令面板运行 `MJML: Export to HTML`，将生成的 `.html` 文件保存到 `build`。

## AI 协作与开发规则

后端架构规则以 [AGENTS.md](./AGENTS.md) 为准。日常开发请遵循以下约定。

- 在 `backend/app/modules` 下新增业务模块。
- 将认证令牌相关逻辑放在 `backend/app/modules/auth`。
- 将用户数据持久化和用户管理逻辑放在 `backend/app/modules/users`。
- 使用 SQLAlchemy ORM 定义新表模型。
- 分别定义 ORM 模型和 Pydantic 模型。
- 在 `async def` 中使用异步数据库接口。
- 使用 PyJWT 处理 JWT。
- 使用 Ruff 检查和格式化 Python 代码。
