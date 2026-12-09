<p align="center"><img src="extension/icons/128.png" width="96" height="96" alt=""></p>

<h1 align="center">Duet</h1>
<p align="center"><b>Sentence-aligned dual subtitles for YouTube</b><br>
The original on top, your language below, cut sentence by sentence so both lines always match.</p>

<p align="center">English · <a href="README.zh-CN.md">简体中文</a></p>

---

## Why

YouTube's auto-generated captions are cut wherever the line gets full, usually in the middle of a sentence.
Translate those pieces and the translation comes out as half sentences too. Duet re-cuts the captions into
whole sentences and keeps the translation on the same sentence.

## Features

- **Two languages at once**: any translation language YouTube offers. Show both, the translation only, or the original only.
- **Sentence by sentence**: a sentence that fits on one line stays on one line. A longer one is split only where both
  languages can be split at the same place; otherwise it wraps to two lines. No language-specific rules: it works the
  same for Chinese, Japanese, Thai, German, Arabic... When YouTube's machine translation puts a word at the end of the
  previous line ("Sí. Como" / "sabes, llevo años…"), Duet moves it back where it belongs.
- **Made for learning**: <kbd>A</kbd> previous sentence · <kbd>S</kbd> replay · <kbd>D</kbd> next sentence.
  Point at the subtitles and they stop changing while you read.
- **Export**: save both languages as an `.srt` file.
- **Your style**: font, size, colour, background, outline, line gap. Drag the subtitles anywhere; they snap to the centre and bottom.
- **Light and private**: no account, no server, no analytics. Captions and translations come from YouTube itself.
  Translations you have loaded are remembered for 7 days in your browser, so YouTube's rate limit is rarely hit.

The interface is available in English, 简体中文, 繁體中文, 日本語, 한국어, Deutsch, Français, Español and Português.

## Install

- **Chrome Web Store**: coming soon.
- **From source**: download this repository, open `chrome://extensions`, turn on *Developer mode*,
  click *Load unpacked* and choose the `extension` folder.

Then open a YouTube video and turn on **CC**. Hover the subtitles for the menu.

## How the sentence alignment works

`extension/src/split.js` takes YouTube's caption data for the original and the translation and:

1. turns both into timed words (auto captions carry a time for every word; translations are spread over their line),
2. finds sentence and clause boundaries with the browser's `Intl.Segmenter`,
3. uses the side with punctuation to decide where sentences end (auto captions in Japanese or German often have none,
   and then the translation decides),
4. maps the other side onto it by time, using pauses and words that appear identically in both (numbers, names) as landmarks,
5. splits a sentence that is too wide for one line only where both sides have a matching break, measured with the real font.

Whenever it is unsure it falls back to YouTube's own lines.

## Development

```
extension/          the extension (load this folder unpacked)
  src/split.js      sentence alignment (no DOM; also runs in Node)
  src/cache.js      translation cache (IndexedDB, 7 days)
  src/page.js       captures captions, draws the subtitles and the menu
  src/strings.js    all interface text, 9 languages
  src/bridge.js     settings storage (chrome.storage.sync)
store/              Chrome Web Store copy and images
docs/               the project page (GitHub Pages) and privacy policy
work/tests/         tests and tools (Node 20+, Chrome)
```

Tests run in an isolated, headless Chrome with its own temporary profile:

```bash
node work/tests/e2e.js            # 37 checks on a real YouTube page
node work/tests/split-repair.js   # fixes for YouTube's machine translation (no browser needed)
```

They need caption samples in `work/fixtures/`, which are not in the repository (they are other people's captions).
`node work/tests/fetch-langs.js <videoId> 90 <lang>...` saves some, slowly, so YouTube's rate limit is not triggered.

## Privacy

Duet does not collect, store or send any personal data. See [docs/privacy.md](docs/privacy.md).

## License

[MIT](LICENSE). YouTube is a trademark of Google LLC; Duet is not affiliated with or endorsed by Google.
