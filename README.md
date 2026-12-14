# 智能任务管理系统（Task Manager）

Node.js（Express）+ React（Vite）+ Supabase（PostgreSQL）全栈示例项目，部署在 Vercel。

![界面预览](docs/preview.png)

## 功能

- 输入框 + 优先级下拉（高 / 中 / 低）添加任务
- 任务按创建时间倒序显示，最新在最上面
- 每条任务显示标题、优先级标签、完成状态、创建时间
- 「完成 / 未完成」切换按钮、删除按钮（删除前二次确认）
- 顶部按优先级筛选：全部 / 高 / 中 / 低
- 已完成任务加删除线、颜色变淡
- 顶部统计：总数、已完成数、高优先级待办数
- 数据存在 Supabase 云端，关掉浏览器再打开数据还在

## 目录结构

```
task-manager/
├── api/index.js          # 后端 API（Express，Vercel 直接作为 Serverless Function）
├── lib/supabase.js       # Supabase 客户端（读取环境变量）
├── server.js             # 本地后端入口（node server.js，端口 3001）
├── index.html            # 前端入口
├── vite.config.mjs       # 开发时 /api 代理到 localhost:3001
├── src/
│   ├── App.jsx           # 全部界面与交互逻辑
│   ├── main.jsx
│   └── styles.css
├── supabase/schema.sql   # 建表 + RLS 策略 + anon 授权（一键执行）
├── vercel.json           # Vercel 构建与路由配置
├── .env.example          # 环境变量模板
└── .gitignore
```

## 接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/tasks?priority=高` | 任务列表（倒序，可按优先级筛选） |
| POST | `/api/tasks` | 新建任务，body：`{ "title": "...", "priority": "高" }` |
| PATCH | `/api/tasks/:id` | 设置完成状态，body：`{ "completed": true }` |
| POST | `/api/tasks/:id/toggle` | 切换完成状态 |
| DELETE | `/api/tasks/:id` | 删除任务 |
| GET | `/api/health` | 健康检查（返回 Supabase 是否已配置） |

## 本地运行

```bash
# 1. 安装依赖
npm install

# 2. 配置环境变量
cp .env.example .env    # 然后填入自己的 SUPABASE_URL / SUPABASE_ANON_KEY

# 3. 初始化数据库：把 supabase/schema.sql 全文粘到 Supabase SQL Editor 执行

# 4. 同时启动前端（5173）与后端（3001）
npm run dev
```

## 数据库表结构

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | bigint 自增主键 | 任务唯一编号 |
| title | text，非空 | 任务标题 |
| priority | text，仅「高 / 中 / 低」，默认「中」 | 优先级 |
| completed | boolean，默认 false | 是否完成 |
| created_at | timestamptz，默认 now() | 创建时间（用于倒序） |

## 部署到 Vercel

1. GitHub 新建仓库 `task-manager`（Public，不要勾选 README），把本目录代码 push 上去
2. Vercel → Add New → Project → Import 该仓库
3. 环境变量按下面填（变量名固定，不要改）：

| Name | Value |
| --- | --- |
| `SUPABASE_URL` | `https://你的项目ID.supabase.co` |
| `SUPABASE_ANON_KEY` | `sb_publishable_你的key` |

4. Deploy，1～3 分钟后拿到 `https://xxx.vercel.app`
5. 绑定域名：Vercel → Settings → Domains → 添加 `拼音+序号.rangzijigenghao.online`，按提示在 DNS 服务商添加 CNAME 与 TXT 记录

## 常见问题

- **`new row violates row-level security policy`**：RLS 策略没开全，重跑 `supabase/schema.sql` 第 3～4 段。
- **`relation "tasks" does not exist`**：表没建成功，重跑建表语句，或在 Table Editor 里确认。
- **网页能开但列表一直 500**：检查 Vercel 环境变量名是否拼对，改完必须 Redeploy。
- **`.env` 不能提交到 GitHub**：已在 `.gitignore` 里排除；万一泄露，立刻去 Supabase 轮换 key。

## 部署记录

- 首次部署：Vercel 项目 task-manager，环境变量 SUPABASE_URL / SUPABASE_ANON_KEY 已配置
