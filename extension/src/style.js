/*
 * Styles for everything the extension draws on the page. They live inside a shadow root,
 * so YouTube's CSS cannot change them and they cannot change YouTube. The engraved birds and the
 * serif (--duet-birds, "Duet Serif") are declared on the page by bridge.js, which knows the extension's URL.
 */
(() => {
  'use strict';
  const NS = (globalThis.__dualSubs = globalThis.__dualSubs || {});

  NS.css = `
/*
 * Duet's menus wear the popup's clothes: frosted score paper over the video, ink for text,
 * teal for the original voice, red for the translation, amber for "on".
 */
:host { all: initial; }
.layer { position: absolute; inset: 0; pointer-events: none; overflow: hidden; z-index: 50;
  --paper: #f1f0f7; --ink: #1f2831; --soft: #3a444f; --faint: #5b6570; --hair: rgba(31,40,49,.24); --wash: rgba(31,40,49,.065);
  --o: #16656a; --t: #ad4230; --lit: #f9c87b;
  --serif: "Duet Serif", "Old Standard TT", "Times New Roman", serif;
  --sans: Roboto, "Segoe UI", "Microsoft YaHei", "PingFang SC", "Hiragino Sans", "Malgun Gothic", Arial, sans-serif;
  font: 12.5px/1.4 var(--sans); color: var(--ink); }
.layer[hidden], [hidden] { display: none !important; }
button { font: inherit; color: inherit; background: none; border: 0; padding: 0; margin: 0; cursor: pointer; }
svg { display: block; }
:focus { outline: none; }
:focus-visible { outline: 2px solid var(--o); outline-offset: 2px; }
/* frosted glass: the video shows through, blurred and brightened enough that the ink stays readable */
.bar, .panel, .flash { background: linear-gradient(160deg, rgba(255,255,255,.62), rgba(238,237,247,.5));
  -webkit-backdrop-filter: blur(24px) saturate(1.7) brightness(1.18); backdrop-filter: blur(24px) saturate(1.7) brightness(1.18); }

/* ---------- subtitles ---------- */
.box { position: absolute; pointer-events: auto; display: flex; flex-direction: column; align-items: center; }
.box.moving { transition: none !important; }
.box.settled { transition: bottom .2s ease; }
.line { display: flex; justify-content: center; max-width: 100%; }
.txt { display: inline-block; box-sizing: border-box; max-width: min(var(--maxw, 600px), 34em); padding: .06em .38em .1em;
  border-radius: 4px; line-height: 1.3; text-align: center; text-wrap: balance; white-space: normal; overflow-wrap: anywhere;
  user-select: text; cursor: text; }
.txt.note { opacity: .75; font-style: italic; }
.line[hidden] { display: none; }

/* ---------- the toolbar: a small paper tab on the subtitles' top left ---------- */
.bar { position: absolute; left: -2px; bottom: calc(100% + 7px); display: flex; align-items: center; gap: 1px; padding: 2px 3px;
  border-radius: 999px; box-shadow: inset 0 0 0 1px rgba(255,255,255,.55), 0 0 0 1px rgba(31,40,49,.16), 0 6px 18px -4px rgba(0,0,0,.45);
  opacity: 0; transform: translateY(3px); transition: opacity .18s ease, transform .18s ease; pointer-events: none; }
.bar::after { content: ""; position: absolute; left: 0; right: 0; top: 100%; height: 8px; }   /* keeps the hover alive across the gap */
.box:hover .bar, .box.open .bar { opacity: 1; transform: none; pointer-events: auto; }
.tb { position: relative; display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 24px;
  border-radius: 999px; color: var(--ink); transition: background .12s ease, color .12s ease; }
.tb:hover { color: var(--ink); background: var(--wash); }
.tb.on { color: var(--paper); background: var(--ink); }
.handle { width: 20px; cursor: grab; color: var(--soft); }
.handle:active { cursor: grabbing; }
.bar .rule { width: 1px; height: 14px; margin: 0 3px; background: var(--hair); }
.nav { display: contents; }
.tip { position: absolute; bottom: calc(100% + 8px); left: 50%; transform: translateX(-50%); white-space: nowrap; padding: 4px 8px;
  border-radius: 4px; background: var(--ink); color: var(--paper); font-size: 11.5px; line-height: 1.2;
  pointer-events: none; opacity: 0; transition: opacity .12s ease; }
.tb:hover .tip { opacity: 1; transition-delay: .35s; }
.box.open .tip { display: none; }

/* ---------- panels: sheets of score paper ---------- */
.panel { position: absolute; pointer-events: auto; box-sizing: border-box; width: 256px; max-height: calc(100% - 16px); overflow: auto;
  padding: 14px 16px 14px; border-radius: 6px; color: var(--ink); color-scheme: light;
  box-shadow: inset 0 1px 0 rgba(255,255,255,.7), inset 0 0 0 1px rgba(255,255,255,.4), 0 0 0 1px rgba(31,40,49,.16), 0 22px 44px -12px rgba(0,0,0,.55), 0 3px 8px rgba(0,0,0,.2);
  scrollbar-width: thin; scrollbar-color: rgba(31,40,49,.3) transparent; }
.panel.wide { width: min(468px, calc(100% - 16px)); }
.ttl { margin: 0 0 6px; font: italic 400 18px/1.15 var(--serif); letter-spacing: .005em; color: var(--ink); }
.cols { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 0 18px; }
.cols > .col + .col { padding-left: 18px; border-left: 1px solid var(--hair); }
.cols > .col:first-child { display: flex; flex-direction: column; min-height: 0; }
.cols > .col:first-child .langs { flex: 1 1 0; min-height: 96px; max-height: none; }
.tail { display: flex; align-items: center; justify-content: space-between; gap: 14px; margin: 12px -16px -14px; padding: 10px 16px 12px;
  border-top: 1px solid var(--hair); background: rgba(255,255,255,.28); }
.tail .btn { width: auto; padding: 0 14px; flex: none; }
.tail .keys { margin: 0; flex-wrap: nowrap; gap: 10px; white-space: nowrap; }
.sep { height: 1px; margin: 8px 0; background: var(--hair); }
.row { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 30px; }
.row .label { color: var(--ink); }
.hint { margin: 0 0 2px; font-size: 11.5px; line-height: 1.4; color: var(--soft); }
.hint.via { color: var(--t); }

/* search and the language list */
.find { position: relative; }
.find svg { position: absolute; left: 1px; top: 50%; transform: translateY(-50%); color: var(--faint); pointer-events: none; }
.search { box-sizing: border-box; width: 100%; height: 30px; padding: 0 4px 0 22px; border: 0; border-bottom: 1px solid var(--hair);
  border-radius: 0; background: transparent; color: var(--ink); font: inherit; outline: none; }
.search::placeholder { color: var(--faint); }
.search:focus { border-bottom-color: var(--ink); }
.langs { margin: 6px -6px 0; max-height: 176px; overflow: auto; scrollbar-width: thin; scrollbar-color: rgba(31,40,49,.3) transparent; }
.lang { position: relative; display: block; width: 100%; padding: 5px 8px 5px 24px; border-radius: 4px; text-align: left; color: var(--ink); }
.lang:hover { background: var(--wash); }
.lang.cur { color: var(--t); font-weight: 600; }
.lang.cur::before { content: ""; position: absolute; left: 9px; top: 50%; width: 8px; height: 6px; margin-top: -3px; border-radius: 50%;
  background: var(--t); transform: rotate(-22deg); }   /* a note head marks the language being sung */
.empty { padding: 6px 8px; color: var(--soft); }

/* what to show: three small pictures of the two lines */
.seg { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px; }
.seg button { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 7px 2px 5px; border-radius: 5px;
  box-shadow: inset 0 0 0 1px var(--hair); color: var(--soft); font-size: 11.5px; line-height: 1.15; text-align: center; }
.seg button:hover { color: var(--ink); background: rgba(255,255,255,.4); }
.seg button.on { color: var(--ink); font-weight: 600; background: rgba(255,255,255,.72); box-shadow: inset 0 0 0 1.5px var(--ink); }
.glyph .o { fill: var(--o); }
.glyph .t { fill: var(--t); }
.glyph .off { fill: none; stroke: var(--faint); stroke-width: 1; stroke-dasharray: 2 2; }

/* switch: off is a soft groove, on is ink with an amber light */
.switch { position: relative; width: 32px; height: 18px; flex: none; border-radius: 999px; background: rgba(31,40,49,.16); transition: background .15s ease; }
.switch::after { content: ""; position: absolute; top: 2px; left: 2px; width: 14px; height: 14px; border-radius: 50%; background: #fff;
  box-shadow: 0 1px 2px rgba(0,0,0,.25); transition: transform .15s ease, background .15s ease; }
.switch.on { background: var(--ink); }
.switch.on::after { transform: translateX(14px); background: var(--lit); }

.btn { display: flex; align-items: center; justify-content: center; gap: 7px; width: 100%; height: 32px; border-radius: 4px;
  background: var(--ink); color: var(--paper); font-weight: 600; }
.btn:hover { background: #2d3a46; }
.keys { display: flex; justify-content: center; flex-wrap: wrap; gap: 4px 12px; margin-top: 10px; font-size: 11.5px; color: var(--soft); }
.keys span { display: inline-flex; align-items: center; gap: 5px; }
kbd, .cap { display: inline-flex; align-items: center; justify-content: center; box-sizing: border-box; min-width: 19px; height: 19px; padding: 0 4px;
  border: 1px solid rgba(31,40,49,.38); border-bottom-width: 2px; border-radius: 4px; background: rgba(255,255,255,.65);
  color: var(--ink); font: 600 11px/1 var(--sans); }

/* style panel */
.panel[data-kind="style"] { width: 292px; }
.voices { display: flex; gap: 16px; margin: -4px 0 10px; border-bottom: 1px solid var(--hair); }
.voices button { position: relative; display: inline-flex; align-items: center; gap: 7px; padding: 4px 0 8px; color: var(--soft);
  font: italic 400 17px/1.1 var(--serif); }
.voices button::before { content: ""; width: 7px; height: 5px; border-radius: 50%; background: currentColor; transform: rotate(-22deg); opacity: .5; }
.voices button[data-voice="orig"].on { color: var(--o); }
.voices button[data-voice="trans"].on { color: var(--t); }
.voices button.on::before { opacity: 1; }
.voices button.on::after { content: ""; position: absolute; left: 0; right: 0; bottom: -1px; height: 2px; background: currentColor; }
.voices button:hover { color: var(--ink); }
.specimen { display: flex; align-items: center; justify-content: center; height: 46px; margin-bottom: 6px; padding: 0 8px; border-radius: 4px; overflow: hidden;
  background: radial-gradient(120% 140% at 30% 20%, #3a4652, #161c22 70%); box-shadow: inset 0 0 0 1px rgba(0,0,0,.3); }
.specimen span { max-width: 100%; padding: .06em .38em .1em; border-radius: 4px; line-height: 1.3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.stepper { display: inline-flex; align-items: center; gap: 4px; }
.stepper button { width: 24px; height: 24px; border-radius: 50%; box-shadow: inset 0 0 0 1px var(--hair); color: var(--ink); font-size: 15px; line-height: 1; }
.stepper button:hover { background: rgba(255,255,255,.7); box-shadow: inset 0 0 0 1px rgba(31,40,49,.4); }
.stepper span { min-width: 30px; text-align: center; font: italic 400 18px/1 var(--serif); color: var(--ink); }
.swatches { display: flex; flex-wrap: wrap; gap: 6px; justify-content: flex-end; max-width: 186px; }
.sw { width: 18px; height: 18px; border-radius: 50%; box-shadow: inset 0 0 0 1px rgba(31,40,49,.28); }
.sw:hover { transform: scale(1.1); }
.sw.on { box-shadow: inset 0 0 0 1px rgba(31,40,49,.28), 0 0 0 2px var(--paper), 0 0 0 3.5px var(--ink); }
.sw.clear { background: conic-gradient(#c9ccd3 25%, #fff 0 50%, #c9ccd3 0 75%, #fff 0) 0 0 / 8px 8px; }
select.font { max-width: 156px; height: 28px; padding: 0 20px 0 2px; border: 0; border-bottom: 1px solid var(--hair); border-radius: 0; appearance: none;
  background: transparent url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='M3 4.5l3 3 3-3' fill='none' stroke='%231f2831' stroke-width='1.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") right 2px center / 12px no-repeat;
  color: var(--ink); font: inherit; cursor: pointer; }
select.font:hover, select.font:focus { border-bottom-color: var(--ink); }
.foot { display: flex; justify-content: flex-end; margin-top: 4px; }
.link { color: var(--soft); font-size: 11.5px; text-decoration: underline; text-underline-offset: 2px; text-decoration-color: var(--hair); }
.link:hover { color: var(--ink); text-decoration-color: currentColor; }

/* ---------- how-to sheet ---------- */
.sheet { width: 344px; padding: 0; display: flex; flex-direction: column; overflow: hidden; }
.sheet .head { display: flex; align-items: flex-start; justify-content: space-between; padding: 16px 14px 0 18px; }
.sheet .head { position: relative; min-height: 58px; }
.sheet .head .ttl { margin: 0; font-size: 23px; }
.sheet .head .ttl::after { content: ""; display: block; width: 30px; height: 3px; margin-top: 8px; border-top: 1px solid var(--ink); border-bottom: 1px solid var(--ink); opacity: .35; }
.sheet .head::before { content: ""; position: absolute; right: 44px; top: 4px; width: 96px; height: 64px; background: var(--duet-birds, none) right top / contain no-repeat;
  opacity: .8; pointer-events: none; }
.x { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; margin-top: -4px; border-radius: 50%; color: var(--soft); }
.x:hover { color: var(--ink); background: var(--wash); }
.sheet .body { overflow: auto; padding: 4px 18px 18px; font-size: 12.5px; line-height: 1.6; color: #36414c;
  scrollbar-width: thin; scrollbar-color: rgba(31,40,49,.3) transparent; }
.sheet .body h5 { margin: 14px 0 3px; font: italic 400 16px/1.25 var(--serif); color: var(--ink); }
.sheet .body p { margin: 3px 0; }
.sheet .body ul { margin: 4px 0; padding: 0; list-style: none; }
.sheet .body li { position: relative; margin: 3px 0; padding-left: 14px; }
.sheet .body li::before { content: ""; position: absolute; left: 1px; top: .68em; width: 6px; height: 4px; border-radius: 50%; background: var(--faint); transform: rotate(-22deg); }
.sheet .body li.key { display: flex; align-items: center; gap: 8px; padding-left: 0; }
.sheet .body li.key::before { display: none; }

/* ---------- snap guides and the A / S / D flash ---------- */
.guide { position: absolute; display: none; background: rgba(249,200,123,.95); box-shadow: 0 0 2px rgba(0,0,0,.7); pointer-events: none; }
.guide.v { top: 0; bottom: 0; width: 1px; }
.guide.h { left: 0; right: 0; height: 1px; }
.flash { position: absolute; left: 50%; top: 8%; transform: translate(-50%, 4px); display: flex; align-items: center; gap: 8px; padding: 7px 14px 7px 8px;
  border-radius: 999px; color: var(--ink); font: italic 400 17px/1 var(--serif); white-space: nowrap;
  box-shadow: inset 0 0 0 1px rgba(255,255,255,.55), 0 0 0 1px rgba(31,40,49,.16), 0 8px 22px -6px rgba(0,0,0,.5); opacity: 0; transition: opacity .18s ease, transform .18s ease; pointer-events: none; }
.flash.show { opacity: 1; transform: translate(-50%, 0); }
.flash .cap { min-width: 24px; height: 24px; font-size: 12.5px; font-style: normal; }

/* the serif is Latin italic only: Chinese, Japanese and Korean titles stay upright in the sans */
:lang(zh) .ttl, :lang(ja) .ttl, :lang(ko) .ttl, :lang(zh) .voices button, :lang(ja) .voices button, :lang(ko) .voices button,
:lang(zh) .sheet .body h5, :lang(ja) .sheet .body h5, :lang(ko) .sheet .body h5, :lang(zh) .flash, :lang(ja) .flash, :lang(ko) .flash {
  font-family: var(--sans); font-style: normal; font-weight: 600; letter-spacing: .02em; }
:lang(zh) .ttl, :lang(ja) .ttl, :lang(ko) .ttl { font-size: 16px; }
:lang(zh) .sheet .head .ttl, :lang(ja) .sheet .head .ttl, :lang(ko) .sheet .head .ttl { font-size: 19px; }
:lang(zh) .voices button, :lang(ja) .voices button, :lang(ko) .voices button, :lang(zh) .flash, :lang(ja) .flash, :lang(ko) .flash { font-size: 14px; }
:lang(zh) .sheet .body h5, :lang(ja) .sheet .body h5, :lang(ko) .sheet .body h5 { font-size: 13.5px; }
@media (prefers-reduced-motion: reduce) { .bar, .tb, .flash, .switch, .switch::after, .box.settled { transition: none !important; } }
`;

  // Hides YouTube's own captions while ours are showing.
  NS.pageCss = `#movie_player.dual-subs-on .ytp-caption-window-container, #movie_player.dual-subs-on .caption-window { display: none !important; }`;
})();
