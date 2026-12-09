<p align="center"><img src="extension/icons/128.png" width="96" height="96" alt=""></p>

<h1 align="center">Duet</h1>
<p align="center"><b>YouTube 逐句对齐双语字幕</b><br>
上面是原文，下面是你的语言，按句子切分，上下两行永远对得上。</p>

<p align="center"><a href="README.md">English</a> · 简体中文</p>

---

## 为什么做这个

YouTube 的自动字幕是一行满了就切，常常切在句子中间，翻译也跟着只剩半句。Duet 把字幕重新切成完整的句子，翻译对着同一句话。

## 功能

- **双语同时显示**：YouTube 能翻的语言都能选；双语、只看翻译、只看原文随时切换。
- **一句对一句**：一句话一行放得下就一行；放不下时，只有两种语言能在同一个地方切开才会切，不然就排成两行。规则不分语言，中文、日文、泰文、德文、阿拉伯文都一样。YouTube 机器翻译把词放到上一行时（比如「好的。所以」/「、我们走吧」），会挪回该在的那一行。
- **适合学语言**：<kbd>A</kbd> 上一句 · <kbd>S</kbd> 重播 · <kbd>D</kbd> 下一句。鼠标停在字幕上，字幕就不会换。
- **导出**：双语存成 `.srt` 文件。
- **样式随你改**：字体、大小、颜色、背景、描边、行距。字幕可以拖到任何位置，靠近正中和底部会自动对齐。
- **轻巧、不收集资料**：不用注册、没有服务器、没有统计。字幕和翻译都来自 YouTube 本身。看过的翻译在浏览器里记 7 天，很少会被 YouTube 限流。

界面有 English、简体中文、繁體中文、日本語、한국어、Deutsch、Français、Español、Português。

## 安装

- **Chrome 应用商店**：即将上架。
- **从源代码装**：下载这个仓库，打开 `chrome://extensions`，打开「开发人员模式」，点「载入未封装项目」，选 `extension` 文件夹。

然后打开 YouTube 影片，打开 **CC**。鼠标移到字幕上就会出现菜单。

## 开发

```
extension/          外挂本体（载入未封装项目选这里）
  src/split.js      逐句对齐（不碰页面，也能在 Node 里跑）
  src/cache.js      翻译缓存（IndexedDB，7 天）
  src/page.js       抓字幕、画字幕和菜单
  src/strings.js    所有界面文字，9 种语言
  src/bridge.js     设置存储（chrome.storage.sync）
store/              商店文案和图片
docs/               项目页面（GitHub Pages）和隐私政策
work/tests/         测试和工具（Node 20+、Chrome）
```

测试会另外开一个独立的无头 Chrome（临时配置文件，不登录、不同步）：

```bash
node work/tests/e2e.js            # 在真的 YouTube 页面上检查 37 项
node work/tests/split-repair.js   # 修正 YouTube 机器翻译放错行的词（不用开浏览器）
```

测试要用 `work/fixtures/` 里的字幕样本，仓库里没有（那是别人影片的字幕）。`node work/tests/fetch-langs.js <影片ID> 90 <语言>...` 可以慢慢存一些，不会触发 YouTube 限流。

## 隐私

Duet 不收集、不保存、不传送任何个人资料。见 [docs/privacy.md](docs/privacy.md)。

## 授权

[MIT](LICENSE)。YouTube 是 Google LLC 的商标；Duet 与 Google 无关，也未获其背书。
