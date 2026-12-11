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
 * Duet's menus: frosted glass over the video. Everything you can press is a piece of whiter glass
 * (segments, steppers, pills); teal marks the original line, red the translation, amber means "on".
 */
:host { all: initial; }
.layer { position: absolute; inset: 0; pointer-events: none; overflow: hidden; z-index: 50;
  --ink: #1f2831; --soft: #3a444f; --faint: #5b6570; --hair: rgba(31,40,49,.12);
  --o: #16656a; --t: #ad4230; --on: #eea43a;
  --glass: rgba(255,255,255,.8); --glass-hi: rgba(255,255,255,.95);
  --lift: 0 1px 1.5px rgba(31,40,49,.16), 0 2px 8px -2px rgba(31,40,49,.14);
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

/* ---------- the toolbar: one small glass tab on the subtitles' top left ---------- */
.bar { position: absolute; left: -2px; bottom: calc(100% + 7px); display: flex; align-items: center; gap: 2px; padding: 3px;
  border-radius: 999px; box-shadow: inset 0 0 0 1px rgba(255,255,255,.55), 0 0 0 1px rgba(31,40,49,.14), 0 6px 18px -4px rgba(0,0,0,.45);
  opacity: 0; transform: translateY(3px); transition: opacity .18s ease, transform .18s ease; pointer-events: none; }
.bar::after { content: ""; position: absolute; left: 0; right: 0; top: 100%; height: 8px; }   /* keeps the hover alive across the gap */
.box:hover .bar, .box.open .bar { opacity: 1; transform: none; pointer-events: auto; }
.tb { position: relative; display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 26px;
  border-radius: 999px; color: var(--ink); transition: background .12s ease, box-shadow .12s ease; }
.tb:hover { background: rgba(255,255,255,.5); }
.tb.on { background: var(--glass-hi); box-shadow: var(--lift); }
.handle { width: 20px; cursor: grab; color: var(--faint); }
.handle:hover { background: none; color: var(--ink); }
.handle:active { cursor: grabbing; }
.bar .rule { width: 1px; height: 14px; margin: 0 2px; background: rgba(31,40,49,.18); }
.nav { display: contents; }
.tip { position: absolute; bottom: calc(100% + 9px); left: 50%; transform: translateX(-50%); white-space: nowrap; padding: 4px 8px;
  border-radius: 6px; background: rgba(31,40,49,.92); color: #fff; font-size: 11.5px; line-height: 1.2;
  pointer-events: none; opacity: 0; transition: opacity .12s ease; }
.tb:hover .tip { opacity: 1; transition-delay: .35s; }
.box.open .tip { display: none; }

/* ---------- panels ---------- */
.panel { position: absolute; pointer-events: auto; box-sizing: border-box; width: 256px; max-height: calc(100% - 16px); overflow: auto;
  padding: 12px 16px 14px; border-radius: 14px; color: var(--ink); color-scheme: light;
  box-shadow: inset 0 1px 0 rgba(255,255,255,.7), inset 0 0 0 1px rgba(255,255,255,.4), 0 0 0 1px rgba(31,40,49,.14), 0 22px 44px -12px rgba(0,0,0,.55), 0 3px 8px rgba(0,0,0,.18);
  scrollbar-width: thin; scrollbar-color: rgba(31,40,49,.3) transparent; }
.panel.wide { width: min(500px, calc(100% - 16px)); }
.ttl { margin: 0 0 8px; font: italic 400 18px/1.15 var(--serif); letter-spacing: .005em; color: var(--ink); }
.cols { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 0 18px; }
.cols > .col + .col { padding-left: 18px; border-left: 1px solid rgba(255,255,255,.5); box-shadow: -1px 0 0 rgba(31,40,49,.08); }
.cols > .col:first-child { display: flex; flex-direction: column; min-height: 0; }
.cols > .col:first-child .langs { flex: 1 1 0; min-height: 96px; max-height: none; }
.label { font-size: 13px; color: var(--ink); }
.row { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 36px; }
.hint { margin: -3px 0 0; padding-bottom: 9px; font-size: 11.5px; line-height: 1.4; color: var(--soft); }
.opt .label { flex: 1; line-height: 1.25; }
.opt .row { min-height: 34px; }
.hint.via { color: var(--t); font-weight: 500; }

/* a well: a lighter tray that groups rows, with hairlines between them */
.well { margin-top: 8px; padding: 0 12px; border-radius: 11px; background: rgba(255,255,255,.4); box-shadow: inset 0 0 0 1px rgba(255,255,255,.55); }
.well > * + * { border-top: 1px solid var(--hair); }

/* footer strip shared by both panels */
.tail { display: flex; align-items: center; justify-content: space-between; gap: 14px; margin: 12px -16px -14px; padding: 10px 16px;
  border-top: 1px solid rgba(255,255,255,.5); background: rgba(255,255,255,.25); }

/* segmented control: a sunken track with a raised glass thumb */
.seg { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 2px; padding: 3px; border-radius: 11px;
  background: rgba(31,40,49,.08); box-shadow: inset 0 1px 2px rgba(31,40,49,.1); }
.seg button { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; min-width: 0; padding: 7px 3px 5px;
  border-radius: 8px; color: var(--soft); font-size: 11.5px; line-height: 1.15; text-align: center; transition: background .12s ease; }
.seg button:not(.on):hover { background: rgba(255,255,255,.38); color: var(--ink); }
.seg button.on { background: var(--glass-hi); color: var(--ink); font-weight: 600; box-shadow: var(--lift); }
.seg button:not(.on) .glyph { opacity: .5; }
.glyph .o { fill: var(--o); }
.glyph .t { fill: var(--t); }
.glyph .off { fill: rgba(31,40,49,.14); }
.seg.voices { margin-bottom: 8px; }
.seg.voices button { flex-direction: row; gap: 7px; padding: 6px 4px; font-size: 13px; }
.dot { width: 7px; height: 7px; border-radius: 50%; flex: none; }
[data-voice="orig"] .dot { background: var(--o); }
[data-voice="trans"] .dot { background: var(--t); }

/* switch: grey groove when off, amber when on, a white knob that slides */
.switch { position: relative; width: 36px; height: 21px; flex: none; border-radius: 999px; background: rgba(31,40,49,.2);
  box-shadow: inset 0 1px 2px rgba(31,40,49,.18); transition: background .18s ease; }
.switch::after { content: ""; position: absolute; top: 2px; left: 2px; width: 17px; height: 17px; border-radius: 50%; background: #fff;
  box-shadow: 0 1px 3px rgba(31,40,49,.35), 0 0 0 .5px rgba(31,40,49,.12); transition: transform .18s cubic-bezier(.3,.7,.4,1); }
.switch.on { background: var(--on); box-shadow: inset 0 1px 2px rgba(120,70,0,.25); }
.switch.on::after { transform: translateX(15px); }

/* buttons */
.btn { display: inline-flex; align-items: center; justify-content: center; gap: 7px; flex: none; height: 32px; padding: 0 14px 0 12px; border-radius: 9px;
  background: var(--glass); color: var(--ink); font-weight: 600; box-shadow: var(--lift), inset 0 0 0 1px rgba(255,255,255,.6); }
.btn:hover { background: #fff; }
.btn:active { transform: translateY(.5px); box-shadow: 0 1px 1px rgba(31,40,49,.18); }
.ghost { height: 28px; padding: 0 10px; border-radius: 8px; color: var(--soft); font-size: 12px; }
.ghost:hover { background: rgba(255,255,255,.55); color: var(--ink); }
.keys { display: flex; justify-content: flex-end; flex-wrap: nowrap; gap: 10px; font-size: 11.5px; color: var(--soft); white-space: nowrap; }
.keys span { display: inline-flex; align-items: center; gap: 5px; }
kbd, .cap { display: inline-flex; align-items: center; justify-content: center; box-sizing: border-box; min-width: 20px; height: 20px; padding: 0 5px;
  border-radius: 5px; background: var(--glass-hi); color: var(--ink); font: 600 11px/1 var(--sans);
  box-shadow: 0 1.5px 0 rgba(31,40,49,.28), inset 0 0 0 1px rgba(31,40,49,.1); }

/* search and the language list */
.find { position: relative; }
.find svg { position: absolute; left: 9px; top: 50%; transform: translateY(-50%); color: var(--faint); pointer-events: none; }
.search { box-sizing: border-box; width: 100%; height: 30px; padding: 0 10px 0 29px; border: 0; border-radius: 9px;
  background: rgba(255,255,255,.5); box-shadow: inset 0 0 0 1px rgba(255,255,255,.55), inset 0 1px 2px rgba(31,40,49,.08);
  color: var(--ink); font: inherit; outline: none; }
.search::placeholder { color: var(--faint); }
.search:focus { background: rgba(255,255,255,.88); box-shadow: 0 0 0 2px rgba(22,101,106,.35); }
.langs { margin: 6px -4px 0; padding: 0 2px; max-height: 176px; overflow: auto; scrollbar-width: thin; scrollbar-color: rgba(31,40,49,.3) transparent; }
.lang { position: relative; display: block; width: 100%; margin: 1px 0; padding: 6px 10px 6px 26px; border-radius: 8px; text-align: left; color: var(--ink); }
.lang:hover { background: rgba(255,255,255,.42); }
.lang.cur { background: var(--glass-hi); color: var(--t); font-weight: 600; box-shadow: var(--lift); }
.lang.cur::before { content: ""; position: absolute; left: 10px; top: 50%; width: 8px; height: 6px; margin-top: -3px; border-radius: 50%;
  background: var(--t); transform: rotate(-22deg); }   /* a note head marks the language being sung */
.empty { padding: 6px 8px; color: var(--soft); }

/* style panel */
.panel[data-kind="style"] .cols { margin-top: 10px; gap: 0 12px; }
.panel[data-kind="style"] .cols > .col + .col { padding-left: 0; border-left: 0; box-shadow: none; }
.panel[data-kind="style"] .well { margin-top: 0; height: 100%; box-sizing: border-box; }
.panel[data-kind="style"] .seg.voices { max-width: 260px; }
.pick { display: flex; flex-direction: column; gap: 8px; padding: 9px 0 11px; }
.pick .swatches { justify-content: flex-start; gap: 5px; }
.specimen { display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 60px; padding: 7px 10px; border-radius: 11px; overflow: hidden;
  background: radial-gradient(120% 160% at 25% 0%, rgba(70,84,98,.92), rgba(16,21,27,.94) 70%);
  box-shadow: inset 0 0 0 1px rgba(255,255,255,.1), 0 1px 2px rgba(0,0,0,.2); }
.specimen span { max-width: 100%; padding: .04em .38em .08em; border-radius: 4px; line-height: 1.3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; transition: opacity .15s ease; }
.specimen .dim { opacity: .32; }
.stepper { display: inline-flex; align-items: center; height: 28px; border-radius: 9px; background: var(--glass); box-shadow: var(--lift), inset 0 0 0 1px rgba(255,255,255,.6); }
.stepper button { width: 28px; height: 28px; border-radius: 9px; color: var(--ink); font-size: 16px; line-height: 1; }
.stepper button:hover { background: rgba(31,40,49,.06); }
.stepper button:active { background: rgba(31,40,49,.12); }
.stepper output { min-width: 30px; height: 16px; padding: 0 2px; border-left: 1px solid var(--hair); border-right: 1px solid var(--hair);
  text-align: center; font: 600 12.5px/16px var(--sans); font-variant-numeric: tabular-nums; color: var(--ink); }
.swatches { display: flex; flex-wrap: nowrap; align-items: center; gap: 6px; justify-content: flex-end; }
.sw { width: 18px; height: 18px; flex: none; border-radius: 50%; background: var(--c); box-shadow: inset 0 0 0 1px rgba(31,40,49,.22), 0 1px 1.5px rgba(31,40,49,.15);
  transition: transform .1s ease; }
.sw:hover { transform: scale(1.12); }
.sw.on { box-shadow: inset 0 0 0 1px rgba(31,40,49,.22), 0 0 0 2px #fff, 0 0 0 3.5px var(--ink); }
.bgc { position: relative; width: 27px; height: 20px; flex: none; border-radius: 6px; overflow: hidden;
  background: linear-gradient(140deg, #8a9aa8, #3b4651); box-shadow: inset 0 0 0 1px rgba(31,40,49,.2), 0 1px 1.5px rgba(31,40,49,.15); transition: transform .1s ease; }
.bgc span { position: absolute; left: 4px; right: 4px; top: 4px; bottom: 4px; border-radius: 2px; color: #fff; font: 700 8.5px/12px var(--sans); text-align: center; }
.bgc:hover { transform: scale(1.08); }
.bgc.on { box-shadow: inset 0 0 0 1px rgba(31,40,49,.2), 0 0 0 2px #fff, 0 0 0 3.5px var(--ink); }
select.font { max-width: 118px; height: 28px; padding: 0 28px 0 11px; border: 0; border-radius: 9px; appearance: none;
  background: var(--glass) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='M3 4.5l3 3 3-3' fill='none' stroke='%231f2831' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") right 9px center / 11px no-repeat;
  box-shadow: var(--lift), inset 0 0 0 1px rgba(255,255,255,.6); color: var(--ink); font: 500 12.5px var(--sans); cursor: pointer; }
select.font:hover { background-color: #fff; }
.gapctl { display: flex; align-items: center; gap: 10px; }
.well > .custom { border-top: 0; padding: 0 0 10px; }
.search.fontname { padding-left: 11px; }
.fontnote { margin: 6px 0 0; padding: 0; }
.fontnote.found { color: var(--o); }
.fontnote.miss { color: var(--t); }

/* ---------- how-to sheet ---------- */
.sheet { width: 344px; padding: 0; display: flex; flex-direction: column; overflow: hidden; }
.sheet .head { position: relative; min-height: 58px; display: flex; align-items: flex-start; justify-content: space-between; padding: 16px 14px 0 18px; }
.sheet .head .ttl { margin: 0; font-size: 23px; }
.sheet .head .ttl::after { content: ""; display: block; width: 30px; height: 3px; margin-top: 8px; border-top: 1px solid var(--ink); border-bottom: 1px solid var(--ink); opacity: .35; }
.sheet .head::before { content: ""; position: absolute; right: 44px; top: 4px; width: 96px; height: 64px; background: var(--duet-birds, none) right top / contain no-repeat;
  opacity: .8; pointer-events: none; }
.x { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; margin-top: -4px; border-radius: 50%; color: var(--soft); }
.x:hover { color: var(--ink); background: rgba(255,255,255,.6); }
.sheet .body { overflow: auto; padding: 4px 18px 18px; font-size: 12.5px; line-height: 1.6; color: #2c3640;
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
.flash { position: absolute; left: 50%; top: 8%; transform: translate(-50%, 4px); display: flex; align-items: center; gap: 8px; padding: 6px 14px 6px 7px;
  border-radius: 999px; color: var(--ink); font: italic 400 17px/1 var(--serif); white-space: nowrap;
  box-shadow: inset 0 0 0 1px rgba(255,255,255,.55), 0 0 0 1px rgba(31,40,49,.14), 0 8px 22px -6px rgba(0,0,0,.5); opacity: 0; transition: opacity .18s ease, transform .18s ease; pointer-events: none; }
.flash.show { opacity: 1; transform: translate(-50%, 0); }
.flash .cap { min-width: 24px; height: 24px; font-size: 12.5px; font-style: normal; }

/* the serif is Latin italic only: Chinese, Japanese and Korean titles stay upright in the sans */
:lang(zh) .ttl, :lang(ja) .ttl, :lang(ko) .ttl, :lang(zh) .sheet .body h5, :lang(ja) .sheet .body h5, :lang(ko) .sheet .body h5,
:lang(zh) .flash, :lang(ja) .flash, :lang(ko) .flash { font-family: var(--sans); font-style: normal; font-weight: 600; letter-spacing: .02em; }
:lang(zh) .ttl, :lang(ja) .ttl, :lang(ko) .ttl { font-size: 15px; }
:lang(zh) .sheet .head .ttl, :lang(ja) .sheet .head .ttl, :lang(ko) .sheet .head .ttl { font-size: 19px; }
:lang(zh) .flash, :lang(ja) .flash, :lang(ko) .flash { font-size: 14px; }
:lang(zh) .sheet .body h5, :lang(ja) .sheet .body h5, :lang(ko) .sheet .body h5 { font-size: 13.5px; }

@media (prefers-reduced-motion: reduce) { .bar, .tb, .flash, .switch, .switch::after, .box.settled, .sw, .bgc, .seg button { transition: none !important; } }
`;

  // Hides YouTube's own captions while ours are showing.
  NS.pageCss = `#movie_player.dual-subs-on .ytp-caption-window-container, #movie_player.dual-subs-on .caption-window { display: none !important; }`;
})();
