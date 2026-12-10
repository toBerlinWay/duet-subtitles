<a href="https://toberlinway.github.io/duet-subtitles/?lang=zh-CN"><img src=".github/readme/banner-zh.webp" alt="Duet：YouTube 双语字幕，逐句对齐"></a>

<p align="center">
  <a href="https://toberlinway.github.io/duet-subtitles/?lang=zh-CN"><b>项目主页</b></a>
  &emsp;
  <a href="#安装"><b>安装</b></a>
  &emsp;
  <a href="README.md"><b>English</b></a>
</p>

Duet 是一个 Chrome 扩展，把 YouTube 的字幕和翻译同时显示出来：上面是原文，下面是你的语言。两行都在句子结束的地方断开，所以下面那行永远是上面那行的翻译。

## 为什么做这个

YouTube 的自动字幕是一行满了就换，常常断在句子中间。翻译是照着这些片段做的，所以也只剩半句，有时还会翻错。

<img src=".github/readme/compare-zh.webp" alt="同一句话：YouTube 切成两个半句，翻译出错；Duet 保持整句，翻译正确">

Duet 把字幕重新切成完整的句子，翻译对着同一句话。它不靠某种语言专用的规则，中文、日文、泰文、德文、阿拉伯文都一样能用。YouTube 机器翻译把词放到上一行末尾时，Duet 会把它挪回该在的那一行。

## 能做什么

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/assets/shots/zh_CN/2.webp" alt="字幕上方的翻译语言菜单">
      <p><b>YouTube 能翻的语言都能选。</b>在字幕上方的菜单里选语言，可以看双语、只看翻译或只看原文。</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/assets/shots/zh_CN/3.webp" alt="字体、大小和颜色的设置面板">
      <p><b>字体、大小和颜色。</b>上下两行可以分别设置。字幕能拖到画面任何位置，靠近正中和底部会自动吸附。</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/assets/shots/zh_CN/4.webp" alt="按 S 重播这一句时的提示">
      <p><b>练听力用的快捷键。</b><kbd>A</kbd> 回到上一句，<kbd>S</kbd> 把这句再放一遍，<kbd>D</kbd> 跳到下一句。鼠标停在字幕上，字幕就不换，方便你看完。</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/assets/shots/zh_CN/5.webp" alt="视频旁边是导出的双语 .srt 文件">
      <p><b>双语字幕存成一个 .srt 文件。</b>一键导出整个视频的双语字幕，任何播放器或背单词软件都能打开。</p>
    </td>
  </tr>
</table>

## 九种语言

<p align="center"><img src=".github/readme/shelf.webp" width="760" alt="架子上九个 CD 盒，每种界面语言一张 Duet 专辑：English、简体中文、繁體中文、日本語、한국어、Deutsch、Français、Español、Português"></p>

菜单、使用说明和项目主页都有 English、简体中文、繁體中文、日本語、한국어、Deutsch、Français、Español、Português 九种语言，Duet 会跟着你的 Chrome 语言自动切换。

## 安装

1. 从 **[Chrome 应用商店](https://chromewebstore.google.com/detail/duet-sentence-aligned-dua/mdobpjnhipalmgegmcgbphfedmbmdejf)** 添加 Duet。
2. 打开一个 YouTube 视频，打开 **CC** 字幕。鼠标移到字幕上就会出现菜单。

想直接运行仓库里的代码：[下载这个仓库](https://github.com/toBerlinWay/duet-subtitles/archive/refs/heads/main.zip)并解压，打开 `chrome://extensions`，打开右上角的「开发者模式」，点「加载已解压的扩展程序」，选 `extension` 文件夹。

## 隐私

不用注册，没有自己的服务器，也没有任何统计。字幕和翻译来自 YouTube。YouTube 拒绝翻译时（它会限制同一个网络地址的请求次数），Duet 会改把这个视频的字幕文字发给 Google 翻译，别的什么都不发；这个备用翻译可以在菜单里关掉。设置保存在 Chrome 里；看过的翻译在你的浏览器里保留 7 天，同一个视频不用再要一次。详见[隐私政策](https://toberlinway.github.io/duet-subtitles/privacy.html)。

<details>
<summary><b>逐句对齐是怎么做的</b></summary>

<br>

`extension/src/split.js` 拿到 YouTube 原文和翻译的字幕数据后：

1. 把两边都变成带时间的词（自动字幕每个词都有时间；翻译按整行时间平均分配），
2. 用浏览器自带的 `Intl.Segmenter` 找出句子和分句的边界，
3. 由有标点的一边决定句子在哪里结束（日文、德文的自动字幕常常没有标点，这时由翻译决定），
4. 按时间把另一边对上去，用停顿和两边完全相同的词（数字、人名）当路标，
5. 一句话太宽放不下一行时，只在两边都能断开的地方切，宽度用真实字体量。

拿不准的时候，就退回 YouTube 原本的分行。

</details>

<details>
<summary><b>开发</b></summary>

<br>

```
extension/          扩展本体（「加载已解压的扩展程序」选这里）
  src/split.js      逐句对齐（不碰页面，也能在 Node 里跑）
  src/cache.js      翻译缓存（IndexedDB，7 天）
  src/page.js       抓字幕、画字幕和菜单
  src/strings.js    所有界面文字，9 种语言
  src/bridge.js     设置存储（chrome.storage.sync）
store/              商店文案和图片
docs/               项目主页（GitHub Pages）和隐私政策
work/tests/         测试和工具（Node 20+、Chrome）
work/readme/        这份 README 里图片的源文件
```

测试会另外开一个独立的无头 Chrome（临时配置文件，不登录、不同步）：

```bash
node work/tests/e2e.js            # 在真实的 YouTube 页面上检查 37 项
node work/tests/split-repair.js   # 修正 YouTube 机器翻译放错行的词（不用开浏览器）
```

测试要用 `work/fixtures/` 里的字幕样本，仓库里没有（那是别人视频的字幕）。`node work/tests/fetch-langs.js <视频ID> 90 <语言>...` 可以慢慢存一些，不会触发 YouTube 限流。如果 YouTube 要求测试浏览器登录证明不是机器人，设置 `DUALSUB_PROXY`（比如 `socks5://127.0.0.1:1080`）让它走另一条线路。

</details>

<br>

<p align="center"><img src="docs/assets/art/lyre.webp" width="160" alt=""></p>

<p align="center"><sub><a href="LICENSE">MIT 许可证</a>。YouTube 是 Google LLC 的商标；Duet 与 Google 无关，也未获其认可。<br>
截图用的是《蜘蛛侠：纵横宇宙》预告片，字幕和翻译都是 YouTube 自己的。</sub></p>
