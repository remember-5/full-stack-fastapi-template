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

## 后端架构

[app/api/main.py](app/api/main.py) 统一注册各业务域的 FastAPI 路由。共享基础设施放在 `app/core`，独立命令放在 `app/commands`。

按业务需要添加文件。[system](app/modules/system) 只用路由和响应模型就能提供健康检查和 ping 接口。[users](app/modules/users) 还需要权限检查、业务规则和持久化。以 `PATCH /api/v1/users/{user_id}` 为例：

1. FastAPI 使用 Pydantic 模型校验请求。依赖函数先验证调用者身份和管理员权限，再加载目标用户。
2. 路由把更新内容和操作人 ID 传给用户服务。服务检查业务规则，再由仓储通过 SQLAlchemy 异步 ORM 将变更写入当前事务。
3. [SessionDep](app/core/database.py) 在发送响应前提交事务，失败时回滚。独立命令和测试夹具各自管理事务。

登录时，`auth.service` 通过 `users.service` 读取账户，不修改用户记录。重置密码时，由 `users.service` 写入新密码的哈希。用户服务不反向调用认证服务。HTTP 层的用户接口可以复用认证模块的[当前用户依赖](app/modules/auth/dependencies.py)。

## API 约定

API 默认前缀为 `/api/v1`。客户端应根据业务错误中稳定的 `code` 判断错误类型，不要匹配 `detail` 中的中文提示。请求校验错误沿用 FastAPI 默认的 422 响应。

业务错误响应示例

```json
{
  "detail": "用户不存在",
  "code": "USER_NOT_FOUND"
}
```

## 数据库迁移

Alembic 会自动加载各业务域的 `app/modules/<domain>/models.py`，再将 `app/core/database.py` 中共享的 `Base.metadata` 与数据库对比。新增业务域无需先注册路由，也无需在 `app/alembic/env.py` 中手动导入模型。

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

安装依赖后，在宿主机的仓库根目录运行测试。

```bash
# 全量测试需要 PostgreSQL；添加 ARGS="-x" 可在首次失败时停止
make test-backend
```

同一次 pytest 会话中，使用 `db` fixture 的测试共享一个已应用迁移的临时 `app_test_<UUID>` 数据库，每个测试结束后回滚写入。并发注册测试使用独立的临时数据库，让各请求的事务可以真正提交。迁移测试从空数据库开始，依次运行 `alembic upgrade head` 和 `alembic check`。

测试 fixture 会检查用于写入初始数据和执行各项测试的连接所指向的数据库名称。运行迁移前，测试辅助代码会通过单独的连接检查临时数据库的名称，并将同一个连接 URL 交给 Alembic。并行运行的测试各自使用独立的数据库。清理时，辅助代码会新建维护连接，删除本次运行创建的临时数据库。如果测试进程被强制终止，先确认对应的临时数据库已无人使用，再手动删除。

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
