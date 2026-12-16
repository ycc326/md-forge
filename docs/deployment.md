---
title: 构建与部署
description: 将生成的文档站部署到静态托管服务，或集成到持续集成。
---

## 命令行

```sh
md-forge build docs --output public --title "产品手册"
md-forge serve docs --output preview --port 8080
```

在本仓库中直接使用 `node src/cli.js` 替代 `md-forge`，例如：

```sh
node src/cli.js build docs -o public --title "产品手册"
```

为避免覆盖已有内容，每次构建要求输出目录不存在。请在确认目录内容后自行清理旧构建，或使用新的输出路径。

## 编程接口

```js
import { buildSite } from 'md-forge';

const result = await buildSite({
  input: 'docs',
  output: 'public',
  title: '产品手册',
  description: '安装、使用与常见问题',
});

console.log(result.pages);
```

## 静态托管

把输出目录中的全部文件上传到静态托管即可。入口是 `index.html`，同时生成 `404.html` 和 `search-index.json`。多页应用不使用 History API，因此不需要额外的路由重写规则。

部署到子目录时，页面导航和静态资源使用相对路径。请直接引用 Markdown 文件之间的相对链接，生成器会更新 `.md` 后缀。

## GitHub Actions 示例

下面的任务在每次推送时验证解析器并检查示例站可以构建。输出目录使用独立路径，与开发服务器解耦。

```yaml
- uses: actions/checkout@v4
- uses: actions/setup-node@v4
  with:
    node-version: 22
- run: npm test
- run: node src/cli.js build docs --output site
```

## 当前边界

MD Forge 有意保持小巧：目前支持常见块级与行内 Markdown，不包含嵌套列表、脚注、数学公式、原始 HTML、短代码插件或全文搜索界面。`search-index.json` 为后续搜索界面提供数据。未闭合代码块会保留到文件末尾，非法 front matter 会报告行号。
