# 前端开发

[English](README.md) | **简体中文**

## 本地开发

工作区脚本使用 Bun，OpenAPI 生成器需要 Node.js 22.18 或更高版本。除非另有说明，命令都在**仓库根目录**运行。先根据 `.env.example` 配置根目录 `.env`，按[本机开发说明](../README.zh-CN.md#在本机运行前后端)启动 API 和 PostgreSQL。已有开发 API 时，执行：

```bash
make install
make client
make dev-frontend
```

访问 `http://localhost:5173/`。如果 Compose 前端占用了该端口，先停止对应容器。默认 API 为 `http://localhost:8000`，可用 `VITE_API_URL=https://api.example.com make dev-frontend` 临时切换。不要将密钥写入 `VITE_*` 变量。

## 从哪里开始修改

| 任务 | 入口 |
| --- | --- |
| 新增页面 | [文件路由](src/routes)负责访问控制和 URL 状态，页面放在[业务模块](src/features)中。 |
| 修改登录或退出流程 | [会话控制器](src/features/auth/auth-controller.ts)、[当前用户](src/features/auth/current-user.ts)、[登录回跳](src/features/auth/login-redirect.ts) |
| 修改账号设置 | [设置弹窗](src/features/settings/account-settings-dialog.tsx)、[用户表单校验](src/features/users/user-form-schema.ts) |
| 新增表格筛选条件 | [URL 与 API 参数](src/features/users/user-table-state.ts)、[筛选控件](src/features/users/user-table-filters.tsx)、[查询配置](src/features/users/user-queries.ts) |
| 修改共享界面 | [导航与布局](src/components/app-shell)、[通用控件](src/components/controls)、[主题](src/index.css) |

[用户管理页](src/features/users/users-page.tsx)会立即更新搜索 URL，请求防抖 300 毫秒。刷新或前进后退时，筛选、排序和分页状态可以恢复，列可见性只保留在当前页面。日期按本地日历日计算，包含起点、不含终点。服务端先筛选和排序，再分页并返回筛选后的总数。

缓存、表单和可访问性约束见[前端开发规范](AGENTS.md)。

## 生成文件与检查

- 安装依赖、拉取更新、切换分支或改动 API 后运行 `make client`。该命令不依赖运行中的服务器，会重新生成 `frontend/openapi.json` 和 `frontend/src/client/`。`make check-openapi` 只比较快照，不写文件。
- 修改 `src/routes/` 中的源文件，不要编辑 `src/routeTree.gen.ts`。Vite、类型检查和构建都会生成路由树。以上生成产物均不提交。

| 命令 | 范围 |
| --- | --- |
| `bun run lint` | 用 Biome 检查前端，警告也会导致检查失败。 |
| `(cd frontend && bun run format)` | 格式化前端并应用 Biome 安全修复。 |
| `make typecheck` | 检查应用、测试、脚本及工具配置，不打包。 |
| `make build-frontend` | 执行相同的类型检查，再由 Vite 构建到 `frontend/dist/`。 |

## 浏览器测试

**请使用开发数据库。** Playwright 使用 `FIRST_SUPERUSER` 和 `FIRST_SUPERUSER_PASSWORD` 登录，并通过配置的 API 写入数据。密码找回测试还需要 [Mailpit](../README.zh-CN.md#使用-mailpit-测试本地邮件)。

### 本机

运行 `make install` 和 `make client` 后，按需启动下列服务。首次使用及升级 Playwright 后需要安装匹配的 Chromium。

```bash
make infra
make init-db
docker compose up -d --wait mailpit
(cd frontend && bunx playwright install chromium)
make dev-backend
```

在另一个终端按需选择命令：

```bash
make test-frontend
make test-frontend ARGS="admin.spec.ts user-table.spec.ts"
make test-ui
```

Playwright 默认启动或复用本机 Vite。测试已运行的前端时，指定 `PLAYWRIGHT_BASE_URL`，并让 `VITE_API_URL` 指向该前端使用的同一个 API。参见[测试环境配置](tests/config.ts)与 [Playwright 配置](playwright.config.ts)。

### Docker

使用 Compose 开发服务代替本机后端。构建测试镜像前先在本机生成 SDK。Playwright 属于 `test` profile，普通的 `docker compose up` 不会启动它。

```bash
make client
docker compose up -d --build --wait backend mailpit
docker compose run --rm --build playwright
```

测试容器启动 Vite，访问 `http://backend:8000` 和 `http://mailpit:8025`。已有镜像时，可用 `docker compose run --rm playwright bun run test reset-password.spec.ts` 运行单个文件。

两种方式都默认将 HTML 报告写入 `frontend/playwright-report/`，将 JUnit XML、失败截图和追踪记录写入 `frontend/test-results/`。运行 `(cd frontend && bunx playwright show-report)` 查看报告。
