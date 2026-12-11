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
/* above the player's own top and bottom bars (58, 59), so a menu that opens high is never covered by them;
   below YouTube's own menus and pop-ups (1000+) */
.layer { position: absolute; inset: 0; pointer-events: none; overflow: hidden; z-index: 60;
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
.panel.wide { width: min(560px, calc(100% - 16px)); }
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

/* ---------- style panel: a proof of both lines, then the type and the dress of the line being set ----------
   The line being set lends the panel its colour: teal for the original, red for the translation. */
.panel[data-kind="style"] { --acc: var(--o); --acc-lit: #6fc1bd; }
.panel[data-kind="style"][data-voice="trans"] { --acc: var(--t); --acc-lit: #ec8a72; }
.panel[data-kind="style"] { padding: 10px 12px 12px; }
.panel[data-kind="style"] .cols { grid-template-columns: minmax(140px, .74fr) minmax(0, 1fr); gap: 0 10px; margin-top: 8px; }
.panel[data-kind="style"] .cols > .col + .col { padding-left: 0; border-left: 0; box-shadow: none; }
.panel[data-kind="style"] .well { margin-top: 0; }
.panel[data-kind="style"] .switch.on { background: var(--acc); box-shadow: inset 0 1px 2px rgba(0,0,0,.2); }

/* the proof: a strip of dark "video" with both lines as they look now; click a line to set it.
   The line being set is lit and marked in the margin, like a proof; the other one steps back. */
.stage { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; column-gap: 14px; padding: 5px 0; border-radius: 12px; overflow: hidden;
  background: radial-gradient(140% 180% at 50% 0%, rgba(44,54,66,.86), rgba(12,16,21,.9) 72%);
  box-shadow: inset 0 0 0 1px rgba(255,255,255,.09), inset 0 1px 0 rgba(255,255,255,.07), 0 1px 2px rgba(0,0,0,.2); }
.vrow { position: relative; grid-column: 1 / 3; display: grid; grid-template-columns: subgrid; align-items: center; min-height: 29px;
  padding: 0 14px 0 16px; text-align: left; transition: background .15s ease; }
.vrow .tag { justify-self: start; font: 500 11.5px/1 var(--sans); letter-spacing: .02em; color: rgba(255,255,255,.4); transition: color .15s ease; }
.vrow.on { background: linear-gradient(90deg, rgba(255,255,255,.1), rgba(255,255,255,.03) 55%, rgba(255,255,255,0)); }
.vrow.on::before { content: ""; position: absolute; left: 0; top: 5px; bottom: 5px; width: 3px; border-radius: 0 3px 3px 0; background: var(--acc-lit); }
.vrow.on .tag { color: #fff; font-weight: 600; }
.vrow:not(.on):hover .tag { color: rgba(255,255,255,.75); }
.vrow .sample { justify-self: center; max-width: 100%; padding: .04em .38em .08em; border-radius: 4px; line-height: 1.3;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis; transition: opacity .15s ease; }
.vrow:not(.on) .sample { opacity: .34; }
.vrow:not(.on):hover .sample { opacity: .7; }
.vrow:focus-visible { outline: none; box-shadow: inset 0 0 0 2px var(--acc-lit); }
.stage .reset { grid-column: 3; align-self: center; margin-right: 10px; height: 22px; padding: 0 8px; border-radius: 6px;
  font: 500 11.5px/1 var(--sans); color: rgba(255,255,255,.5); }
.stage .reset:hover { color: #fff; background: rgba(255,255,255,.1); }

/* fonts: each name set in its own face */
.well.fonts { display: flex; flex-direction: column; height: 100%; box-sizing: border-box; padding: 5px 5px; }
.faces { position: relative; flex: 1 1 0; min-height: 110px; padding: 0;
  overflow: hidden auto; scrollbar-width: thin; scrollbar-color: rgba(31,40,49,.3) transparent; }
.face { position: relative; display: block; box-sizing: border-box; width: 100%; margin: 1px 0; padding: 4px 10px 5px 27px; border-radius: 8px;
  font-size: 15px; line-height: 1.3; text-align: left; color: var(--ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.face:hover { background: rgba(255,255,255,.42); }
.face.cur { background: var(--glass-hi); color: var(--acc); box-shadow: var(--lift); }
.face.cur::before { content: ""; position: absolute; left: 10px; top: 50%; width: 8px; height: 6px; margin-top: -3px; border-radius: 50%;
  background: var(--acc); transform: rotate(-22deg); }
.face.more { margin-top: 6px; font-size: 13px; color: var(--soft); overflow: visible; }
.face.more::after { content: ""; position: absolute; left: 10px; right: 10px; top: -4px; border-top: 1px solid var(--hair); }
.face.more.cur { color: var(--acc); font-size: 15px; }
.face.editing { padding-top: 0; padding-bottom: 0; cursor: text; }
.face.editing:focus-within { box-shadow: var(--lift), 0 0 0 2px color-mix(in srgb, var(--acc) 38%, transparent); }
.fontname { display: block; box-sizing: border-box; width: 100%; height: 30px; padding: 0; border: 0; background: none; outline: none;
  font: 15px var(--sans); color: var(--acc); }
.fontname::placeholder { color: var(--faint); font: 12.5px var(--sans); }
.fontnote { margin: 4px 0 2px; padding: 0 10px 0 27px; font-size: 11.5px; line-height: 1.35; color: var(--soft); }
.fontnote.found { color: var(--o); }
.fontnote.miss { color: var(--t); }

/* the inspector: one row per setting, label | control | value, the columns lined up across rows */
.well.insp { display: grid; grid-template-columns: max-content minmax(0, 1fr) 34px; column-gap: 12px; }
.irow { grid-column: 1 / -1; display: grid; grid-template-columns: subgrid; align-items: center; min-height: 35px; }
.irow.wide > :nth-child(2) { grid-column: 2 / -1; }
.irow .val { text-align: right; }
.val { font: 600 12.5px/1 var(--sans); font-variant-numeric: tabular-nums; color: var(--ink); }
.track { display: flex; align-items: center; gap: 8px; min-width: 0; }
.track .a { flex: none; color: var(--faint); font: 500 10.5px/1 var(--sans); }
.track .a.l { font-size: 16px; }
.end { display: flex; justify-content: flex-end; }
.irow.shared { --acc: var(--soft); }

/* text colours: ink dots, ringed in the voice colour when picked */
.swatches { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px; }
.sw { width: 19px; height: 19px; flex: none; border-radius: 50%; background: var(--c); box-shadow: inset 0 0 0 1px rgba(31,40,49,.22), 0 1px 1.5px rgba(31,40,49,.15);
  transition: transform .1s ease; }
.sw:hover { transform: scale(1.12); }
.sw.on { box-shadow: inset 0 0 0 1px rgba(31,40,49,.22), 0 0 0 2px #fff, 0 0 0 3.5px var(--acc, var(--ink)); }

/* sliders: a thin groove filled in the voice colour, and a white knob like the switches' */
.slide { -webkit-appearance: none; appearance: none; display: block; flex: 1 1 auto; min-width: 0; width: 100%; height: 20px; margin: 0;
  background: none; cursor: pointer; }
.slide::-webkit-slider-runnable-track { height: 4px; border-radius: 999px;
  background: linear-gradient(90deg, var(--acc) var(--p, 50%), rgba(31,40,49,.16) var(--p, 50%)); box-shadow: inset 0 1px 1px rgba(31,40,49,.1); }
.slide::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 18px; height: 18px; margin-top: -7px; border-radius: 50%;
  background: #fff; box-shadow: 0 1px 3px rgba(31,40,49,.38), 0 0 0 .5px rgba(31,40,49,.14); transition: transform .12s ease; }
.slide:hover::-webkit-slider-thumb { transform: scale(1.08); }
.slide:active::-webkit-slider-thumb { transform: scale(1.14); }
.slide:focus-visible { outline: none; }
.slide:focus-visible::-webkit-slider-thumb { box-shadow: 0 0 0 3px color-mix(in srgb, var(--acc) 35%, transparent), 0 1px 3px rgba(31,40,49,.38); }
/* the background: a ramp from nothing (the checks) to solid; the knob shows the shade picked */
.slide.ramp { height: 22px; }
.slide.ramp::-webkit-slider-runnable-track { height: 12px; border-radius: 999px;
  background: linear-gradient(90deg, rgba(8,8,8,0), rgb(8,8,8)), repeating-conic-gradient(#c6ccd2 0 25%, #f4f5f7 0 50%) 0 0 / 8px 8px;
  box-shadow: inset 0 0 0 1px rgba(31,40,49,.16), inset 0 1px 2px rgba(31,40,49,.12); }
.slide.ramp::-webkit-slider-thumb { width: 20px; height: 20px; margin-top: -4px;
  background: radial-gradient(circle, var(--thumb, transparent) 0 5.5px, transparent 6px), repeating-conic-gradient(#d6dade 0 25%, #fff 0 50%) 50% 50% / 6px 6px;
  box-shadow: 0 0 0 2.5px #fff, 0 1px 4px 2px rgba(31,40,49,.3); }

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

@media (prefers-reduced-motion: reduce) { .bar, .tb, .flash, .switch, .switch::after, .box.settled, .sw, .seg button, .vrow, .vrow .tag, .vrow .sample, .slide::-webkit-slider-thumb { transition: none !important; } }
`;

  // Hides YouTube's own captions while ours are showing.
  NS.pageCss = `#movie_player.dual-subs-on .ytp-caption-window-container, #movie_player.dual-subs-on .caption-window { display: none !important; }`;
})();
