# 拾图 · 图片画廊

选取或拖入图片后，可在「本机图片」浏览、搜索、下载和移除。图片存储在当前浏览器的 IndexedDB 内。访客也能访问「公开画廊」，它展示仓库维护者发布的图片。

## GitHub Pages

1. 将本项目提交到有管理权限的 GitHub 仓库的 `main` 分支。
2. 在仓库的 **Settings → Pages → Build and deployment → Source** 中选 **GitHub Actions**。
3. 在 **Actions → Deploy gallery to GitHub Pages → Run workflow** 启动首次部署。运行成功后，打开部署记录里的网址。后续推送到 `main` 会自动部署。
4. 发布图片时，把 JPG、PNG、WebP、GIF 或 AVIF 文件上传到 `site/gallery/` 并提交到 `main`。部署会自动生成公开画廊目录，文件名会作为图片标题。第一张公开图片发布后，示例图会自动隐藏。

## 本地预览

运行 `node build.mjs`，然后从 `dist/` 启动静态 HTTP 服务器。本机上传、预览和下载使用浏览器功能，构建过程无需安装项目依赖。

示例图片来自 [Unsplash](https://unsplash.com/license)。
