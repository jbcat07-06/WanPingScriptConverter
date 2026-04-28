# 宛平小镇脚本转换器

一个面向“宛平小镇”互动脚本生产流程的 Nani 脚本转换工具。项目用于把原始 Word/文本剧本、项目知识库和角色设定资料整理成可用于 Naninovel/Nani 风格的脚本代码，并通过 Gemini 辅助完成剧本标准化、角色识别、选角映射和最终代码生成。

## 项目简介

本工具服务于批量剧本转换场景：先导入项目知识库、示例 Nani 脚本、角色资料和待转换剧本，再由 AI 根据既有风格规则与角色库进行分析，最终生成更接近项目规范的 `.nani` 脚本内容。

项目当前是一个前端为主的 Vite + React 应用，并包含 Vercel Serverless API 用于代理 Gemini 调用。数据可保存在浏览器本地，也可连接 Supabase 进行持久化。

## 核心功能

- 项目知识库管理：导入 `.nani`、`.txt`、`.docx` 等参考资料，并标记为风格参考或角色参考。
- 目标剧本导入：支持导入待转换剧本，保留文本内容和预览数据。
- 角色库分析：从角色参考资料中提取角色 ID、身份、类型、性格特征和详细描述。
- 剧本结构标准化：清理原始剧本中的元数据，将对话、旁白和科普要点整理成稳定结构。
- 智能选角映射：识别剧本中的真实角色，并映射到既有演员/角色 ID。
- Nani 代码生成：根据风格样例、角色映射和标准化剧本生成最终 `.nani` 内容。
- 结果复制与下载：生成结果可复制，也可下载为 `.nani` 文件。
- 运行日志：保留每次 AI 调用的任务、输入、输出和错误状态，便于排查生成质量。
- 本地与云端存储：默认使用 `localStorage`，配置 Supabase 后可同步知识库、剧本和预览。

## 技术栈

- React 18
- TypeScript
- Vite
- Tailwind CSS
- lucide-react
- Gemini API
- Supabase
- Vercel Serverless Functions

## 快速开始

安装依赖：

```bash
npm install
```

复制环境变量模板：

```bash
cp .env.example .env
```

填写 `.env`：

```env
VITE_GOOGLE_API_KEY=
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
GEMINI_API_KEY=
```

本地开发：

```bash
npm run dev
```

生产构建：

```bash
npm run build
```

本地预览构建结果：

```bash
npm run preview
```

## 环境变量说明

- `VITE_GOOGLE_API_KEY`：前端可读取的 Gemini API Key。适合本地调试。
- `GEMINI_API_KEY`：服务端 Gemini API Key。部署到 Vercel 时建议使用该变量。
- `VITE_SUPABASE_URL`：Supabase 项目地址。
- `VITE_SUPABASE_ANON_KEY`：Supabase 匿名访问 Key。

注意：真实 `.env` 已被 `.gitignore` 排除，不应提交到 GitHub。

## Supabase 数据表

项目提供了初始化 SQL：

```text
supabase/migrations/init.sql
```

包含以下表：

- `knowledge_files`：知识库文件。
- `target_scripts`：待转换剧本。
- `script_previews`：剧本 HTML 预览内容。

如果不配置 Supabase，应用仍可使用浏览器本地存储运行。

## 目录结构

```text
.
├── api/
│   └── gemini.ts                 # Vercel Gemini 代理接口
├── src/
│   ├── App.tsx                   # 主应用界面与业务流程
│   ├── index.css                 # 全局样式
│   └── main.tsx                  # React 入口
├── supabase/
│   └── migrations/init.sql       # Supabase 初始化表结构
├── 项目知识库/                   # 项目参考资料与样例脚本
├── 1213剧本修改版3.0/            # 剧本素材与转换参考
├── .env.example                  # 环境变量模板
├── package.json
└── vite.config.ts
```

## 推荐使用流程

1. 启动项目并配置 Gemini Key。
2. 在项目知识库中导入 Nani 示例、角色设定、项目规则等资料。
3. 将文件标记为 `Style` 或 `Char`。
4. 导入需要转换的目标剧本。
5. 运行角色库分析，确认角色信息完整。
6. 执行剧本结构标准化。
7. 运行智能角色分配，检查映射关系。
8. 生成 Nani 脚本，复制或下载结果。

## 部署说明

项目包含 `vercel.json` 和 `api/gemini.ts`，可直接部署到 Vercel。部署后请在 Vercel 项目设置中配置 `GEMINI_API_KEY`，如需云端存储，再补充 Supabase 相关环境变量。

## 安全说明

- 不要提交 `.env` 或任何真实 API Key。
- Git 仓库已忽略 `node_modules`、`dist`、`.vercel`、`.tools` 等本机或构建产物。
- 如果曾经公开过 API Key，建议立即在对应平台轮换密钥。

## 当前状态

项目已完成首版代码发布，核心转换流程、示例数据、知识库素材、Supabase 初始化脚本和 Vercel API 代理均已包含在仓库中。
