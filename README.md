# MD Forge

一个零第三方依赖的 Markdown 静态文档站生成器。输入普通 Markdown 文件夹，输出带导航、页内目录、代码复制和暗色模式的 HTML 网站。

![MD Forge 生成的示例文档站](docs/preview.png)

## 快速开始

需要 Node.js 20 或更新版本。

```sh
npm run build
npm run dev
```

打开 <http://127.0.0.1:4174>，查看本仓库自带的示例文档。输出目录默认为 `site/`；`serve` 使用独立的 `preview/`，不会覆盖 `build` 生成的站点。

作为命令行工具使用：

```sh
node src/cli.js build docs --output public --title "产品手册"
node src/cli.js serve docs --output preview --port 4174
node src/cli.js --help
```

安装到项目后，也可以使用 `md-forge build` 与 `md-forge serve`。`serve` 只监听 `127.0.0.1`，每次运行构建一次；编辑源文件后重新运行命令即可。

## 支持的 Markdown

- 文件顶部简单 `key: value` front matter（标题、描述）。
- 1–6 级标题、中文与英文锚点、重复标题去重。
- 段落、粗体、斜体、删除线、行内代码、硬换行。
- 有序与无序列表、引用、水平线。
- 带语言标记的代码块、复制按钮。
- 表格及左 / 中 / 右对齐，行内代码中的竖线不分列。
- 图片、外部链接和 `.md` 页面间相对链接转换。
- 原始 HTML 按文本转义，危险 URL 协议替换为 `#`。

输出包括所有 HTML 页面、原始静态资源、`assets/`、`search-index.json` 和 `404.html`。搜索索引已生成，但当前版本不包含搜索交互界面。详细说明见[写作指南](docs/guide.md)与[部署文档](docs/deployment.md)。

## API

`buildSite({ input, output, title, description, lang })` 返回输出目录和页面清单。`markdownToHtml` 可从 `src/markdown.js` 导入，返回 `{ html, headings }`。

```js
import { buildSite } from './src/index.js';
import { markdownToHtml } from './src/markdown.js';
```

构建器拒绝写入已有输出目录，也拒绝输入、输出目录相互包含。这是有意的防覆盖策略：确认旧输出内容后由调用者选择新目录或清理旧目录，程序不会递归删除任何文件。

## 开发

```sh
npm test
npm run check
```

无安装步骤，无网络请求，无代码高亮运行时。`src/markdown.js` 负责解析，`src/index.js` 负责站点生成，`src/cli.js` 提供命令行和本地预览。测试覆盖 Markdown 渲染、HTML 转义、链接处理、目录嵌套、防覆盖和 CLI。

## License

[MIT](LICENSE)
