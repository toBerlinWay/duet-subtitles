/*
 * Styles for everything the extension draws on the page. They live inside a shadow root,
 * so YouTube's CSS cannot change them and they cannot change YouTube.
 */
(() => {
  'use strict';
  const NS = (globalThis.__dualSubs = globalThis.__dualSubs || {});

  NS.css = `
:host { all: initial; }
.layer { position: absolute; inset: 0; pointer-events: none; overflow: hidden; z-index: 50;
  font: 12px/1.35 Roboto, "Segoe UI", "Microsoft YaHei", "PingFang SC", Arial, sans-serif; color: #e5e7eb; }
.layer[hidden], [hidden] { display: none !important; }
button { font: inherit; color: inherit; background: none; border: 0; padding: 0; margin: 0; cursor: pointer; }
svg { display: block; }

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

/* ---------- toolbar on top of the subtitles ---------- */
.bar { position: absolute; left: -4px; bottom: 100%; padding-bottom: 6px; display: flex; align-items: center; gap: 6px;
  opacity: 0; transition: opacity .2s ease; pointer-events: none; }
.box:hover .bar, .box.open .bar { opacity: 1; pointer-events: auto; }
.chip { display: inline-flex; align-items: center; justify-content: center; height: 24px; min-width: 24px; padding: 0 5px;
  border-radius: 6px; background: rgba(20,20,20,.86); border: 1px solid rgba(255,255,255,.14); color: #d1d5db;
  box-shadow: 0 1px 4px rgba(0,0,0,.35); }
.chip:hover { color: #fff; background: rgba(40,40,40,.92); }
.handle { cursor: grab; }
.handle:active { cursor: grabbing; }
.nav { display: inline-flex; align-items: center; gap: 2px; height: 26px; padding: 0 3px; border-radius: 999px;
  background: rgba(20,20,20,.86); border: 1px solid rgba(255,255,255,.14); box-shadow: 0 1px 4px rgba(0,0,0,.35); }
.nav button { position: relative; display: inline-flex; align-items: center; justify-content: center; width: 26px; height: 22px;
  border-radius: 999px; color: #d1d5db; }
.nav button:hover, .nav button.on { color: #fff; background: rgba(255,255,255,.12); }
.tip { position: absolute; bottom: calc(100% + 6px); left: 50%; transform: translateX(-50%); white-space: nowrap; padding: 3px 6px;
  border-radius: 4px; background: rgba(20,20,20,.92); border: 1px solid rgba(255,255,255,.14); font-size: 11px; color: #e5e7eb;
  pointer-events: none; opacity: 0; transition: opacity .15s ease .35s; }
.nav button:hover .tip, .chip:hover .tip { opacity: 1; }
.chip { position: relative; }

/* ---------- panels ---------- */
.panel { position: absolute; pointer-events: auto; box-sizing: border-box; width: 232px; max-height: calc(100% - 16px); overflow: auto;
  padding: 8px; border-radius: 8px; background: rgba(20,20,20,.86); border: 1px solid rgba(255,255,255,.14);
  box-shadow: 0 4px 18px rgba(0,0,0,.45); color-scheme: dark; scrollbar-width: thin; scrollbar-color: rgba(255,255,255,.25) transparent; }
.panel.wide { width: min(400px, calc(100% - 16px)); }
.cols { display: flex; flex-wrap: wrap; gap: 12px; }
.col { flex: 1 1 170px; min-width: 0; }
.panel h4 { margin: 2px 2px 6px; font-size: 11px; font-weight: 500; color: #9ca3af; letter-spacing: .02em; }
.panel .sep { height: 1px; margin: 8px 0; background: rgba(255,255,255,.1); }
.search { box-sizing: border-box; width: 100%; height: 26px; padding: 0 8px; border-radius: 6px; border: 1px solid rgba(255,255,255,.14);
  background: rgba(255,255,255,.06); color: #f3f4f6; font: inherit; outline: none; }
.search:focus { border-color: rgba(255,255,255,.35); }
.langs { margin-top: 6px; max-height: 150px; overflow: auto; scrollbar-width: thin; scrollbar-color: rgba(255,255,255,.25) transparent; }
.lang { display: flex; align-items: center; justify-content: space-between; width: 100%; padding: 5px 6px; border-radius: 5px; text-align: left; }
.lang:hover { background: rgba(255,255,255,.08); }
.lang.cur { background: rgba(255,255,255,.12); color: #fff; }
.empty { padding: 6px; color: #9ca3af; }
.seg { display: flex; padding: 2px; border-radius: 7px; background: rgba(255,255,255,.06); }
.seg button { flex: 1; min-height: 24px; padding: 2px 3px; border-radius: 5px; color: #d1d5db; line-height: 1.15; }
.seg button.on { background: rgba(255,255,255,.16); color: #fff; }
.row { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 28px; }
.row .label { color: #d1d5db; }
.hint { margin: 2px 0 0; font-size: 11px; color: #9ca3af; }
.switch { position: relative; width: 30px; height: 17px; flex: none; border-radius: 999px; background: rgba(255,255,255,.2); transition: background .15s ease; }
.switch::after { content: ""; position: absolute; top: 2px; left: 2px; width: 13px; height: 13px; border-radius: 50%; background: #fff; transition: transform .15s ease; }
.switch.on { background: #f8c048; }
.switch.on::after { transform: translateX(13px); }
.btn { display: flex; align-items: center; justify-content: center; gap: 6px; width: 100%; height: 28px; border-radius: 6px;
  background: rgba(255,255,255,.08); color: #f3f4f6; }
.btn:hover { background: rgba(255,255,255,.14); }
.keys { margin-top: 8px; text-align: center; font-size: 11px; color: #9ca3af; }
.stepper { display: inline-flex; align-items: center; gap: 2px; }
.stepper button { width: 24px; height: 22px; border-radius: 5px; background: rgba(255,255,255,.08); color: #f3f4f6; font-size: 14px; line-height: 1; }
.stepper button:hover { background: rgba(255,255,255,.16); }
.stepper span { min-width: 28px; text-align: center; color: #f3f4f6; }
.panel[data-kind="style"] { width: 272px; }
.swatches { display: flex; flex-wrap: wrap; gap: 5px; justify-content: flex-end; max-width: 176px; }
.sw { width: 16px; height: 16px; border-radius: 50%; box-shadow: inset 0 0 0 1px rgba(255,255,255,.3); }
.sw.on { box-shadow: 0 0 0 2px #141414, 0 0 0 3.5px #f8c048; }
.sw.clear { background: conic-gradient(#777 25%, #bbb 0 50%, #777 0 75%, #bbb 0) 0 0 / 8px 8px; }
select.font { max-width: 140px; height: 24px; border-radius: 5px; border: 1px solid rgba(255,255,255,.14); background: #1f1f1f; color: #f3f4f6; font: inherit; }
.tabs { display: flex; gap: 2px; margin-bottom: 6px; padding: 2px; border-radius: 7px; background: rgba(255,255,255,.06); }
.tabs button { flex: 1; height: 24px; border-radius: 5px; color: #d1d5db; }
.tabs button.on { background: rgba(255,255,255,.16); color: #fff; }
.link { color: #9ca3af; font-size: 11px; text-decoration: underline; }

/* ---------- how-to page ---------- */
.sheet { width: 320px; padding: 0; display: flex; flex-direction: column; overflow: hidden; }
.sheet .head { display: flex; align-items: center; justify-content: space-between; padding: 8px 8px 8px 12px; border-bottom: 1px solid rgba(255,255,255,.1); }
.sheet .head b { font-size: 13px; font-weight: 600; color: #f3f4f6; }
.sheet .body { overflow: auto; padding: 4px 12px 12px; font-size: 13px; line-height: 1.6; color: #d1d5db; scrollbar-width: thin; scrollbar-color: rgba(255,255,255,.25) transparent; }
.sheet .body h5 { margin: 12px 0 4px; font-size: 13px; font-weight: 600; color: #f9fafb; }
.sheet .body p { margin: 4px 0; }
.sheet .body ul { margin: 4px 0; padding-left: 18px; }
.sheet .body li { margin: 2px 0; }

/* ---------- snap guides and key flash ---------- */
.guide { position: absolute; display: none; background: rgba(255,255,255,.85); box-shadow: 0 0 1px rgba(0,0,0,.8); pointer-events: none; }
.guide.v { top: 0; bottom: 0; width: 1px; }
.guide.h { left: 0; right: 0; height: 1px; }
.flash { position: absolute; left: 50%; top: 8%; transform: translateX(-50%); display: flex; align-items: center; gap: 6px; padding: 8px 14px;
  border-radius: 10px; background: rgba(18,18,18,.88); color: #fff; font-size: 14px; font-weight: 500; white-space: nowrap;
  box-shadow: 0 2px 12px rgba(0,0,0,.4); opacity: 0; transition: opacity .2s ease; pointer-events: none; }
.flash.show { opacity: 1; }
.cap { display: inline-block; min-width: 1.5em; padding: 1px 5px; border: 1px solid rgba(255,255,255,.6); border-radius: 5px; text-align: center; font-weight: 700; }
`;

  // Hides YouTube's own captions while ours are showing.
  NS.pageCss = `#movie_player.dual-subs-on .ytp-caption-window-container, #movie_player.dual-subs-on .caption-window { display: none !important; }`;
})();
