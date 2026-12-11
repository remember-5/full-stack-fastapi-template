# FastAPI 项目前端

[English](./README.md) | **简体中文**

前端使用 Vite、React、TypeScript、TanStack Router、TanStack Query、Tailwind CSS、shadcn/ui、Radix UI 和 Playwright。

## 环境要求

- 推荐使用 [Bun](https://bun.sh/)。
- 运行 OpenAPI 客户端生成器等需要 Node.js 的工具时，使用 [Node.js](https://nodejs.org/) 22.18 或更高版本。仓库脚本使用 Bun。

## 快速开始

在仓库根目录执行以下命令。

```bash
make install
make client
make dev-frontend
```

然后在浏览器打开 `http://localhost:5173/`。

开发服务器在宿主机上运行，支持快速热重载，适合日常开发。修改前端代码后无需重新构建 Docker 镜像。

## 根目录工作区命令

在仓库根目录运行以下命令时，Bun 会将开发、代码检查和浏览器测试命令转发给 `frontend` 工作区。

```bash
bun run dev
bun run lint
bun run test
bun run test:ui
```

也可以在 `frontend/` 下直接运行 `frontend/package.json` 中定义的脚本，包括以下命令。

```bash
bun run build
bun run typecheck
bun run preview
bun run generate-client
```

## 前端技术栈

- React 和 TypeScript 用于编写界面。
- Vite 用于本地开发和生产构建。
- Tailwind CSS 用于编写样式。
- shadcn/ui 和 Radix UI 提供 UI 基础组件。
- TanStack Router 提供文件路由。
- TanStack Query 用于管理服务端状态和 API 请求。
- Playwright 用于端到端测试。
- Biome 用于检查和格式化前端代码。
- `@hey-api/openapi-ts` 用于生成 API 客户端。

## 代码结构

- `frontend/src` 存放前端源代码。
- `frontend/public` 存放静态资源。
- `frontend/src/client` 存放生成的 OpenAPI 客户端。
- `frontend/src/components` 存放可复用的 UI 组件。
- `frontend/src/hooks` 存放自定义 Hook。
- `frontend/src/routes` 存放路由模块和页面。
- `frontend/tests` 存放 Playwright 端到端测试。

## 数据表格

可复用的表格控件位于 `src/components/controls/data-table/`。`DataTable` 接收一个 TanStack Table 实例，工具栏由 `DataTableToolbar`、`DataTableSearch` 和 `DataTableViewOptions` 组合而成。业务列、筛选条件、API 调用和 URL 状态保留在对应的业务模块中。可参考 `src/features/users/` 下的用户管理页面。

用户表格支持按用户名或邮箱搜索，按角色、状态或创建日期筛选，单列排序、分页（每页 10、20、50 或 100 条），以及控制列的显示与隐藏。可以通过列标题菜单排序或隐藏该列，再通过 **显示列** 重新显示该列或恢复所有默认列。每行的操作始终可用。列的显示状态仅在当前页面打开期间保留，重新打开页面后会重置。

搜索、筛选、排序和分页状态通过经过校验的 URL 参数保存，刷新页面或使用浏览器历史记录时可以恢复。输入搜索内容时会替换当前历史记录，API 请求使用 300 ms 防抖。其他表格操作会新增历史记录。修改筛选条件、排序或每页条数时会返回第一页。删除当前页的最后一条记录后，会跳转到仍有数据的最后一页。

用户 API 在分页**之前**进行筛选和排序，并返回符合筛选条件的记录总数。用户名和邮箱搜索采用不区分大小写的字面子串匹配。默认按创建时间从新到旧排序，创建时间相同时以用户 ID 确保顺序稳定，名称为空值的记录排在最后。日期预设按本地日历日计算，可选今天、近 7 天或近 30 天，后两项都包含今天。客户端向 API 发送带时区的起止时间，包含起点，排除终点。API 变更后，运行 `make client` 重新生成客户端。

在仓库根目录运行表格和用户管理的回归测试。

```bash
make test-frontend ARGS="admin.spec.ts user-table.spec.ts"
```

## 生成 API 客户端

`frontend/openapi.json` 和 `frontend/src/client/` 是由 Git 忽略的生成产物。首次检出并安装依赖后，以及拉取更新、切换分支或修改 API 契约后，请重新生成这些文件。

### 从本地后端生成

在仓库根目录运行生成命令。

```bash
make client
```

在根目录运行 `make check-openapi`，可以比较后端 OpenAPI schema 与本地快照，保留现有文件。运行 `make typecheck` 检查前端与生成的 SDK 的类型是否匹配，或运行 `make check` 重新生成客户端并执行仓库的综合检查。

### 从正在运行的 API 生成

如果 API 已经在运行，下载其 OpenAPI schema，例如 `http://localhost:8000/api/v1/openapi.json`，并保存为 `frontend/openapi.json`。安装前端依赖后，在 `./frontend/` 下执行以下命令。

```bash
bun run generate-client
```

## 使用远程 API

将 `VITE_API_URL` 设为远程 API 地址。例如，在 `frontend/.env` 中添加以下配置。

```env
VITE_API_URL=https://api.my-domain.example.com
```

启动前端后，它会使用该地址作为 API 的基础 URL。

## 使用 Playwright 运行端到端测试

在仓库根目录生成 SDK 并启动开发服务。开发数据库需要初始化时，运行 `make init-db`。密码找回测试需要启动 Mailpit，并检查[本地邮件配置](../README.zh-CN.md#使用-mailpit-测试本地邮件)。首次运行测试前，以及每次升级 Playwright 后，都要安装对应版本的 Chromium。

```bash
make install
make client
make infra
make init-db
docker compose up -d --wait mailpit
(cd frontend && bunx playwright install chromium)
make dev-backend
```

在另一个终端运行 Playwright。

```bash
make test-frontend
make test-frontend ARGS="admin.spec.ts user-table.spec.ts"
make test-ui
```

Playwright 会启动或复用 Vite。浏览器测试通过 `VITE_API_URL` 指定的后端向开发数据库写入数据。测试期间保持该后端运行，密码找回测试还需要 Mailpit。

HTML 报告保存在 `playwright-report/`。JUnit XML、失败截图和追踪记录保存在 `test-results/`。在 `frontend/` 下运行 `bunx playwright show-report` 可以查看 HTML 报告。

如需使用 Docker 运行测试，在仓库根目录执行以下命令，使用开发环境的 Compose 服务。

```bash
make client
docker compose up -d --build --wait backend mailpit
docker compose run --rm --build playwright
docker compose run --rm playwright bunx playwright test reset-password.spec.ts
```

测试容器会启动 Vite，并通过 `http://backend:8000` 和 `http://mailpit:8025` 访问 Compose 中的后端和 Mailpit。Docker 测试使用已配置的开发数据库。报告保存在 `frontend/` 下的 `playwright-report/` 和 `test-results/`。

## 移除前端

如果项目只提供 API，可以按以下步骤移除前端。

- 删除 `./frontend` 目录。
- 从 `compose.yml` 中移除 `frontend` 服务。
- 从 `compose.override.yml` 中移除 `frontend` 和 `playwright` 服务。

同时更新根目录的 Bun 工作区配置、锁文件、Makefile 目标和文档，清理其中对前端的引用。修改 `FRONTEND_HOST` 和邮件链接前，请先检查这些配置。当前的密码重置邮件包含指向前端的链接。
