---
title: 你好，欢迎来到我的个人主站
description: 记录这个「自动汇总 GitHub Pages 网页 + 博客」站点的搭建方式与日常维护方法。
pubDate: 2026-12-24
tags:
  - 建站
  - GitHub Pages
  - Astro
---

这个主站采用 **Astro + GitHub Actions 自动发现** 的方式搭建：既可以集中浏览我在 GitHub Pages 上发布的所有网页项目，也可以用 Markdown 写文章与随笔。

## 网页汇总如何自动更新？

仓库里的 `scripts/fetch-pages.mjs` 会调用 GitHub API 抓取 `buwenzheng` 名下所有开启了 **GitHub Pages**（`has_pages: true`）且未归档的公开仓库，并生成 `src/data/sites.json`。

GitHub Actions 会在以下情况自动运行并重新部署：

- 每次推送到 `main` 分支
- 每天定时刷新（北京时间 10:00）
- 在 Actions 页面手动点击 `Run workflow`

## 如何让卡片展示中文标题和标签？

默认情况下，卡片标题取仓库名、简介取仓库的 Description、标签取仓库的 Topics。如果你想给某个项目自定义中文名、置顶或隐藏，只需编辑 `data/overrides.json`：

```json
{
  "repos": {
    "huangyang-invest-reader": {
      "title": "黄阳投资课 · 阅读器",
      "description": "166 期股票投资视频字幕整理与润色，包含术语表、规则速查与完整规则手册。",
      "tags": ["投资", "阅读器", "电子书"],
      "pinned": true,
      "order": 1
    }
  }
}
```

## 如何写新文章？

直接在 `src/content/blog/` 目录下新建 `.md` 文件，开头写好 `title`、`description`、`pubDate` 和 `tags`，推送到 `main` 分支即可自动发布。
