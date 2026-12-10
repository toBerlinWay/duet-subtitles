<a href="https://toberlinway.github.io/duet-subtitles/"><img src=".github/readme/banner-en.webp" alt="Duet: dual subtitles for YouTube, lined up sentence by sentence"></a>

<p align="center">
  <a href="https://toberlinway.github.io/duet-subtitles/"><b>Project page</b></a>
  &emsp;
  <a href="#install"><b>Install</b></a>
  &emsp;
  <a href="README.zh-CN.md"><b>简体中文</b></a>
</p>

Duet is a Chrome extension that shows YouTube's captions and a translation together: the original on top,
your language below. It cuts both lines where each sentence ends, so the line underneath is always the
translation of the line above.

## Why

YouTube starts a new caption whenever the line fills up, which is often halfway through a sentence.
The translation is made from those pieces, so it arrives in pieces too, and sometimes wrong.

<img src=".github/readme/compare-en.webp" alt="The same sentence cut by YouTube into two half-sentences with a wrong translation, and cut by Duet into one whole sentence with the right translation">

Duet re-cuts the captions into whole sentences and keeps the translation on the same sentence. It has no
rules for particular languages, so it works the same for Chinese, Japanese, Thai, German or Arabic. When
YouTube's machine translation puts a word at the end of the wrong line, Duet moves it back.

## What it does

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/assets/shots/en/2.webp" alt="The translation menu above the subtitles">
      <p><b>Any language YouTube translates into.</b> Pick it in the menu above the subtitles. Show both lines, just the translation, or just the original.</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/assets/shots/en/3.webp" alt="The style panel with font, size and colour settings">
      <p><b>Fonts, sizes and colours.</b> Style each line separately. Drag the subtitles anywhere on the video; they snap to the centre and the bottom.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/assets/shots/en/4.webp" alt="The replay hint shown after pressing S">
      <p><b>Made for listening practice.</b> <kbd>A</kbd> goes back a sentence, <kbd>S</kbd> plays it again, <kbd>D</kbd> moves on. Point at the subtitles and they stay put while you read.</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/assets/shots/en/5.webp" alt="A video next to the exported .srt file with both languages">
      <p><b>Both languages in one .srt file.</b> Save the whole video's subtitles for any video player or flashcard app.</p>
    </td>
  </tr>
</table>

## Nine languages

<p align="center"><img src=".github/readme/shelf.webp" width="760" alt="Nine CD cases on a shelf, one Duet album per interface language: English, 简体中文, 繁體中文, 日本語, 한국어, Deutsch, Français, Español, Português"></p>

The menus, the help and the project page are all in English, 简体中文, 繁體中文, 日本語, 한국어, Deutsch,
Français, Español and Português. Duet picks the one your Chrome uses.

## Install

1. Add Duet from the **[Chrome Web Store](https://chromewebstore.google.com/detail/duet-sentence-aligned-dua/mdobpjnhipalmgegmcgbphfedmbmdejf)**.
2. Open a YouTube video and turn on **CC**. Point at the subtitles to open the menu.

To run the code in this repository instead, [download it](https://github.com/toBerlinWay/duet-subtitles/archive/refs/heads/main.zip)
and unzip it, open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and choose the
`extension` folder.

## Privacy

No account, no server of its own, no analytics. Captions and translations come from YouTube. When YouTube
refuses to translate (it limits how often one internet address may ask), Duet sends that video's caption text to
Google Translate instead, and nothing else; you can turn this backup off in the menu. Your settings are kept in
Chrome, and translations you have loaded are remembered in your browser for 7 days so they are not asked for twice. Details: [privacy policy](https://toberlinway.github.io/duet-subtitles/privacy.html).

<details>
<summary><b>How the sentence alignment works</b></summary>

<br>

`extension/src/split.js` takes YouTube's caption data for the original and the translation and:

1. turns both into timed words (auto captions carry a time for every word; translations are spread over their line),
2. finds sentence and clause boundaries with the browser's `Intl.Segmenter`,
3. uses the side with punctuation to decide where sentences end (auto captions in Japanese or German often have none,
   and then the translation decides),
4. maps the other side onto it by time, using pauses and words that appear identically in both (numbers, names) as landmarks,
5. splits a sentence that is too wide for one line only where both sides have a matching break, measured with the real font.

Whenever it is unsure it falls back to YouTube's own lines.

</details>

<details>
<summary><b>Development</b></summary>

<br>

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
work/readme/        sources for the images in this README
```

Tests run in an isolated, headless Chrome with its own temporary profile:

```bash
node work/tests/e2e.js            # 37 checks on a real YouTube page
node work/tests/split-repair.js   # fixes for YouTube's machine translation (no browser needed)
```

They need caption samples in `work/fixtures/`, which are not in the repository (they are other people's captions).
`node work/tests/fetch-langs.js <videoId> 90 <lang>...` saves some, slowly, so YouTube's rate limit is not triggered.
If YouTube asks the test browser to sign in to prove it is not a bot, set `DUALSUB_PROXY` (for example
`socks5://127.0.0.1:1080`) to send it through another connection.

</details>

<br>

<p align="center"><img src="docs/assets/art/lyre.webp" width="160" alt=""></p>

<p align="center"><sub><a href="LICENSE">MIT License</a>. YouTube is a trademark of Google LLC; Duet is not affiliated with or endorsed by Google.<br>
Screenshots show the trailer for <i>Spider-Man: Across the Spider-Verse</i> with YouTube's own captions and translations.</sub></p>
