# 教师端举一反三错题本智能分析系统 (Vercel & Cloudflare Pages 双平台部署版)

该系统基于 **Vite + React + TypeScript + Express** 构建，具备多学科高精度 OCR 题干识别与“举一反三”（错题类似题目智能变式生成，精准附带易错点剖析）核心功能。
后台无缝对接了**火山方舟 / 豆包的大模型 OpenAI 兼容接口**，并全面重构升级为**双平台（Vercel 及 Cloudflare Pages Functions）全自动环境感知部署版本**。

---

## 🚀 双平台部署与配置指南

系统核心逻辑已解耦至 `api/_shared.ts`，前端一律调用 `/api/ocr` 以及 `/api/generate` 请求接口。运行环境会根据平台（Vercel 的 `process.env` 与 Cloudflare 的 `context.env`）自动加载对应的环境变量。

### 1. 部署到 Vercel (Serverless Functions)

Vercel 部署环境将自动匹配项目根目录下的 `/api` 目录。

#### 环境变量配置 (Vercel Dashboard)
请前往项目的 **Project Settings -> Environment Variables**，添加以下三个变量：

| 变量名 | 样例值 | 说明 |
| :--- | :--- | :--- |
| `AIAPIKEY` | `your_volcengine_ark_api_key` | 火山方舟（豆包）API 密钥 |
| `AIBASEURL` | `https://ark.cn-beijing.volces.com/api/v3` | 火山方舟 API 终结点基准 URL |
| `AIMODEL` | `ep-XXXXXXXX-XXXX` | 模型推理接入点 ID 或具体模型名 |

*注意：Vercel API 默认直接以 Serverless 运行，无需额外配置。*

---

### 2. 部署到 Cloudflare Pages (Pages Functions)

Cloudflare Pages 在构建时会自动检测根目录下的 `/functions` 目录，将其编译为 Edge network / Cloudflare Workers 代码。

#### 部署步骤
1. 将本项目连接并导入至 **Cloudflare Pages** 面板。
2. 设置构建命令与输出路径：
   - **Framework preset (框架预设)**: `Vite` (或 None)
   - **Build command (构建命令)**: `npm run build`
   - **Build output directory (构建输出目录)**: `dist`
3. 点击保存并部署。

#### 环境变量配置 (Cloudflare Dashboard)
1. 部署完成后，在 Pages 首页点击 **Settings (设置) -> Functions (变量与设定)**。
2. 下拉至 **Environment variables (环境变量)** 板块。
3. 在 **Production (生产环境)** 以及 **Preview (预览环境)** 中，添加以下对应的环境变量：
   - `AIAPIKEY` = `你的火山方舟API Key`
   - `AIBASEURL` = `https://ark.cn-beijing.volces.com/api/v3`
   - `AIMODEL` = `你的推理接入点ID`
4. 为使变量生效，请对项目进行一次**重新部署 (Redeploy)**。

---

## 🛠️ 本地开发调试

在本地开发时，开发服务器会自动读取 `.env` 中的变量，并通过本地 Express 路由服务器代理大模型交互请求。

1. **安装依赖**：
   ```bash
   npm install
   ```

2. **配置环境变量**：
   复制并重命名 `.env.example` 为 `.env`：
   ```bash
   cp .env.example .env
   ```
   并填入你的火山方舟 `AIAPIKEY`、`AIBASEURL` 及 `AIMODEL`。

3. **启动开发服务器**：
   ```bash
   npm run dev
   ```
   启动后，浏览器访问 `http://localhost:3000` 即可开始本地体验！

---

## 📦 项目代码架构简析

```text
├── api/
│   ├── _shared.ts       # 核心业务服务（包含 OCR 请求、大模型解析逻辑及示例默认题目等）
│   ├── ocr.ts           # Vercel 平台的 OCR 处理入口 (读取 process.env)
│   ├── generate.ts      # Vercel 平台的 举一反三生成入口 (读取 process.env)
│   └── samples.ts       # Vercel 平台的 示例接口入口
├── functions/
│   └── api/
│       ├── ocr.ts       # Cloudflare 平台的 OCR 处理入口 (从 context.env 中读取配置)
│       ├── generate.ts  # Cloudflare 平台的 举一反三生成入口 (从 context.env 中读取配置)
│       └── samples.ts   # Cloudflare 平台的 示例接口入口
├── src/                 # 前端应用源代码（React SPA）
├── server.ts            # 本地调试用 Express 代理服务器
└── package.json         # 项目依赖管理
```
