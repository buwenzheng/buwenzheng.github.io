# buwenzheng.github.io

个人主站：**GitHub Pages 网页自动汇总导航 + Astro 博客**。

在线地址：`https://buwenzheng.github.io/`

## 功能亮点

- **自动发现 Pages 网页**：通过 `scripts/fetch-pages.mjs` 调用 GitHub API，自动汇总名下所有开启了 GitHub Pages 的公开仓库。
- **支持自定义覆盖**：在 `data/overrides.json` 中为任意仓库自定义中文标题、简介、分类标签、置顶、排序或隐藏，也可通过 `extraSites` 添加外部网页。
- **搜索与标签筛选**：首页支持关键词实时搜索与分类标签过滤。
- **Markdown 博客**：在 `src/content/blog/` 添加 `.md` 文件即可发布文章随笔。
- **自动部署与定时刷新**：`.github/workflows/deploy.yml` 会在推送 `main`、每日定时（北京时间 10:00）或手动触发时重新抓取数据并部署。

## 目录结构

```text
.
├── .github/workflows/deploy.yml   # 自动抓取 + 构建 + 部署到 GitHub Pages
├── data/overrides.json            # 自定义标题/简介/标签/置顶/额外站点
├── scripts/fetch-pages.mjs        # GitHub Pages 仓库抓取脚本
├── src/
│   ├── content/blog/              # 博客 Markdown 文章
│   ├── content.config.ts          # Astro Content Collections 配置
│   ├── data/sites.json            # 抓取生成的站点数据（构建输入）
│   ├── layouts/BaseLayout.astro   # 全站布局
│   ├── pages/
│   │   ├── index.astro            # 首页（网页导航 + 最新文章）
│   │   └── blog/                  # 博客列表与文章详情页
│   └── styles/global.css          # 全站样式（支持亮/暗色自动切换）
└── astro.config.mjs
```

## 本地开发

```bash
# 拉取最新 GitHub Pages 列表（离线时可加 --fallback 沿用现有数据）
npm run fetch

# 启动本地预览服务
npm run dev

# 构建生产静态文件
npm run build
```

> 若本地 npm 默认指向内网源且无法拉取 `astro`，安装依赖时可使用：  
> `npm install --registry=https://registry.npmjs.org`

## 首次发布到 GitHub Pages

1. 在 GitHub 新建**公开**仓库，仓库名必须为：`buwenzheng.github.io`
2. 推送本项目到 `main` 分支：
   ```bash
   git init -b main
   git add .
   git commit -m "init: astro hub with auto pages discovery"
   git remote add origin https://github.com/buwenzheng/buwenzheng.github.io.git
   git push -u origin main
   ```
3. 打开仓库的 **Settings → Pages**，在 **Build and deployment → Source** 中选择 **`GitHub Actions`**。
4. 前往 **Actions** 标签页等待部署完成，即可访问 `https://buwenzheng.github.io/`。

## 后续日常维护

- **新增网页项目**：给新仓库开启 GitHub Pages，并填好仓库的 `Description` 和 `Topics`，等待每日自动刷新或手动触发一次 Action 即可出现在首页。
- **美化某个项目卡片**：编辑 `data/overrides.json` 的 `repos` 字段。
- **发布新文章**：在 `src/content/blog/` 新增 `.md` 文件并推送。
