/**
 * 自动抓取指定 GitHub 用户下所有开启了 GitHub Pages 的公开仓库，
 * 结合 data/overrides.json 生成 src/data/sites.json 供 Astro 构建时使用。
 *
 * 环境变量：
 *   GH_OWNER     - GitHub 用户名（默认读取 data/overrides.json 中的 owner）
 *   GITHUB_TOKEN - 可选；GitHub Actions 中自动传入，避免 API 限流
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const overridesPath = path.join(rootDir, 'data', 'overrides.json');
const outputPath = path.join(rootDir, 'src', 'data', 'sites.json');

const args = new Set(process.argv.slice(2));
const allowFallback = args.has('--fallback');

async function readJson(filePath, defaultValue = {}) {
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    if (err.code === 'ENOENT') return defaultValue;
    throw err;
  }
}

function parseNextLink(linkHeader) {
  if (!linkHeader) return null;
  const parts = linkHeader.split(',');
  for (const part of parts) {
    const match = part.match(/<([^>]+)>;\s*rel="next"/);
    if (match) return match[1];
  }
  return null;
}

async function fetchAllRepos(owner, token) {
  const repos = [];
  let url = `https://api.github.com/users/${encodeURIComponent(owner)}/repos?per_page=100&type=owner&sort=pushed`;
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': `${owner}-pages-hub`,
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  while (url) {
    const res = await fetch(url, { headers });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`GitHub API 请求失败 (${res.status} ${res.statusText}): ${body.slice(0, 300)}`);
    }
    const page = await res.json();
    if (Array.isArray(page)) {
      repos.push(...page);
    }
    url = parseNextLink(res.headers.get('link'));
  }

  return repos;
}

function normalizeUrl(raw, fallback) {
  const candidate = (raw || '').trim();
  if (!candidate) return fallback;
  if (/^https?:\/\//i.test(candidate)) return candidate;
  return `https://${candidate}`;
}

function buildSiteList(repos, owner, overrides) {
  const repoOverrides = overrides.repos || {};
  const excludeArchived = overrides.excludeArchived ?? true;
  const excludeForks = overrides.excludeForks ?? false;
  const selfRepoName = `${owner}.github.io`.toLowerCase();

  const items = [];

  for (const repo of repos) {
    const name = repo.name || '';
    if (!repo.has_pages) continue;
    if (name.toLowerCase() === selfRepoName) continue;
    if (excludeArchived && repo.archived) continue;
    if (excludeForks && repo.fork) continue;

    const custom = repoOverrides[name] || {};
    if (custom.hidden) continue;

    const defaultPageUrl = `https://${owner}.github.io/${name}/`;
    const url = normalizeUrl(custom.url || repo.homepage, defaultPageUrl);
    const topics = Array.isArray(repo.topics) ? repo.topics : [];
    const tags = Array.isArray(custom.tags) ? custom.tags : topics;

    items.push({
      id: name,
      name,
      title: custom.title || name,
      description: custom.description ?? repo.description ?? '暂无简介，可在仓库 About 中补充 Description。',
      url,
      repoUrl: repo.html_url || `https://github.com/${owner}/${name}`,
      tags: [...new Set(tags.map((t) => String(t).trim()).filter(Boolean))],
      pinned: Boolean(custom.pinned),
      order: typeof custom.order === 'number' ? custom.order : 9999,
      updatedAt: repo.pushed_at || repo.updated_at || null,
      language: repo.language || null,
      stars: typeof repo.stargazers_count === 'number' ? repo.stargazers_count : 0,
      forkedFrom: custom.forkedFrom || null,
      forkedFromLabel: custom.forkedFromLabel || null,
      source: 'github',
    });
  }

  // 允许在 overrides.json 中额外手动添加非 GitHub 自动发现的网页
  const extraSites = Array.isArray(overrides.extraSites) ? overrides.extraSites : [];
  for (const extra of extraSites) {
    if (!extra || !extra.url || extra.hidden) continue;
    items.push({
      id: extra.id || extra.title || extra.url,
      name: extra.name || extra.id || extra.title || 'custom',
      title: extra.title || extra.name || extra.url,
      description: extra.description || '',
      url: normalizeUrl(extra.url, extra.url),
      repoUrl: extra.repoUrl || null,
      tags: Array.isArray(extra.tags) ? [...new Set(extra.tags.map((t) => String(t).trim()).filter(Boolean))] : [],
      pinned: Boolean(extra.pinned),
      order: typeof extra.order === 'number' ? extra.order : 9999,
      updatedAt: extra.updatedAt || null,
      language: extra.language || null,
      stars: typeof extra.stars === 'number' ? extra.stars : 0,
      forkedFrom: extra.forkedFrom || null,
      forkedFromLabel: extra.forkedFromLabel || null,
      source: 'manual',
    });
  }

  items.sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    if (a.order !== b.order) return a.order - b.order;
    const ta = a.updatedAt ? Date.parse(a.updatedAt) : 0;
    const tb = b.updatedAt ? Date.parse(b.updatedAt) : 0;
    if (ta !== tb) return tb - ta;
    return a.title.localeCompare(b.title, 'zh-CN');
  });

  return items;
}

async function main() {
  const overrides = await readJson(overridesPath, {});
  const owner = process.env.GH_OWNER || overrides.owner || 'buwenzheng';
  const token = process.env.GITHUB_TOKEN || '';

  try {
    const repos = await fetchAllRepos(owner, token);
    const sites = buildSiteList(repos, owner, overrides);
    const payload = {
      owner,
      generatedAt: new Date().toISOString(),
      total: sites.length,
      sites,
    };

    await fs.mkdir(path.dirname(outputPath), { recursive: true });
    await fs.writeFile(outputPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf-8');
    console.log(`[fetch-pages] 成功抓取 ${repos.length} 个仓库，生成 ${sites.length} 个 Pages 站点 -> src/data/sites.json`);
  } catch (err) {
    if (allowFallback) {
      const existing = await readJson(outputPath, null);
      if (existing) {
        console.warn(`[fetch-pages] 抓取失败，沿用现有 src/data/sites.json: ${err.message}`);
        return;
      }
    }
    console.error(`[fetch-pages] 错误: ${err.message}`);
    process.exitCode = 1;
  }
}

main();
