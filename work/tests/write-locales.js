// Writes extension/_locales/<lang>/messages.json for every language below (name, description, popup text).
// Edit the table and run: node write-locales.js
'use strict';
const fs = require('fs');
const path = require('path');
const L = {
  en: ['Duet: Sentence-Aligned Dual Subtitles for YouTube', 'Dual subtitles for YouTube: original and translation cut sentence by sentence to always match.',
    'Show dual subtitles', 'Open a YouTube video and turn on CC. Hover the subtitles for the menu.', 'A previous · S replay · D next', 'Source code'],
  zh_CN: ['Duet 双语字幕：YouTube 逐句对齐双字幕', 'YouTube 双语字幕：原文与翻译按完整句子重新切分对齐，上下两行永远对得上。',
    '显示双语字幕', '打开 YouTube 影片，再打开 CC。鼠标移到字幕上就会出现菜单。', 'A 上一句 · S 重播 · D 下一句', '源代码'],
  zh_TW: ['Duet 雙語字幕：YouTube 逐句對齊雙字幕', 'YouTube 雙語字幕：原文與翻譯按完整句子重新切分對齊，上下兩行永遠對得上。',
    '顯示雙語字幕', '打開 YouTube 影片，再打開 CC。滑鼠移到字幕上就會出現選單。', 'A 上一句 · S 重播 · D 下一句', '原始碼'],
  ja: ['Duet：YouTube の二言語字幕（一文ずつ対訳）', 'YouTube を二言語字幕で。原文と翻訳を一文ずつ切り分けるので、上下の行がいつもぴったり対応します。',
    '二言語字幕を表示', 'YouTube の動画を開いて CC をオンにします。字幕にマウスを乗せるとメニューが出ます。', 'A 前の文 · S もう一度 · D 次の文', 'ソースコード'],
  ko: ['Duet: 문장 단위로 맞춘 YouTube 이중 자막', 'YouTube 이중 자막: 원문과 번역을 문장 단위로 나눠, 위아래 두 줄이 항상 맞아떨어집니다.',
    '이중 자막 표시', 'YouTube 동영상을 열고 CC를 켜세요. 자막 위에 마우스를 올리면 메뉴가 나타납니다.', 'A 이전 · S 다시 듣기 · D 다음', '소스 코드'],
  de: ['Duet: Satzgenaue Doppel-Untertitel für YouTube', 'Doppel-Untertitel für YouTube: Original und Übersetzung Satz für Satz geschnitten, damit beide Zeilen passen.',
    'Doppel-Untertitel anzeigen', 'Öffne ein YouTube-Video und schalte CC ein. Fahre über die Untertitel, um das Menü zu sehen.', 'A zurück · S wiederholen · D weiter', 'Quellcode'],
  fr: ['Duet : sous-titres bilingues alignés phrase par phrase pour YouTube', 'Sous-titres bilingues pour YouTube : original et traduction découpés phrase par phrase, toujours alignés.',
    'Afficher les sous-titres bilingues', 'Ouvrez une vidéo YouTube et activez CC. Survolez les sous-titres pour voir le menu.', 'A précédente · S réécouter · D suivante', 'Code source'],
  es: ['Duet: subtítulos dobles alineados por frase para YouTube', 'Subtítulos dobles para YouTube: original y traducción cortados frase por frase para que siempre coincidan.',
    'Mostrar subtítulos dobles', 'Abre un vídeo de YouTube y activa CC. Pasa el ratón por los subtítulos para ver el menú.', 'A anterior · S repetir · D siguiente', 'Código fuente'],
  pt_BR: ['Duet: legendas duplas alinhadas por frase para o YouTube', 'Legendas duplas para o YouTube: original e tradução cortados frase por frase para sempre coincidirem.',
    'Mostrar legendas duplas', 'Abra um vídeo do YouTube e ative o CC. Passe o mouse sobre as legendas para ver o menu.', 'A anterior · S repetir · D próxima', 'Código-fonte'],
};
const keys = ['extName', 'extDescription', 'popupOn', 'popupHow', 'popupKeys', 'popupSource'];
// Popup text added in 1.0.1 (drafted by agy). popupHow and popupKeys above are no longer shown.
const POPUP = {
  "en": {
    "tagline": "YouTube subtitles in two languages, lined up sentence by sentence",
    "step1": "Open a YouTube video",
    "step2": "Turn on CC",
    "step3": "Point at the subtitles to open the menu",
    "prev": "Previous",
    "replay": "Replay",
    "next": "Next",
    "page": "Project page",
    "reload": "This tab was opened before Duet was installed. Reload it to start.",
    "reloadBtn": "Reload tab"
  },
  "zh_CN": {
    "tagline": "YouTube 双语字幕，逐句对齐",
    "step1": "打开 YouTube 视频",
    "step2": "打开 CC 字幕",
    "step3": "鼠标移到字幕上打开菜单",
    "prev": "上一句",
    "replay": "重播",
    "next": "下一句",
    "page": "项目主页",
    "reload": "此标签页在安装 Duet 前已打开，请刷新后开始使用。",
    "reloadBtn": "刷新标签页"
  },
  "zh_TW": {
    "tagline": "YouTube 雙語字幕，逐句對齊",
    "step1": "開啟 YouTube 影片",
    "step2": "開啟 CC 字幕",
    "step3": "將滑鼠移到字幕上開啟選單",
    "prev": "上一句",
    "replay": "重播",
    "next": "下一句",
    "page": "專案頁面",
    "reload": "此分頁在安裝 Duet 前就已開啟，請重新整理以開始使用。",
    "reloadBtn": "重新整理分頁"
  },
  "ja": {
    "tagline": "YouTube の二言語字幕を1文ずつ表示",
    "step1": "YouTube 動画を開く",
    "step2": "字幕（CC）をオンにする",
    "step3": "字幕にカーソルを合わせてメニューを開く",
    "prev": "前の文",
    "replay": "もう一度",
    "next": "次の文",
    "page": "プロジェクトページ",
    "reload": "このタブは Duet のインストール前に開かれました。開始するには再読み込みしてください。",
    "reloadBtn": "タブを再読み込み"
  },
  "ko": {
    "tagline": "한 문장씩 보는 YouTube 이중 자막",
    "step1": "YouTube 동영상 열기",
    "step2": "자막(CC) 켜기",
    "step3": "자막에 마우스를 올려 메뉴 열기",
    "prev": "이전",
    "replay": "다시 재생",
    "next": "다음",
    "page": "프로젝트 페이지",
    "reload": "이 탭은 Duet을 설치하기 전에 열렸습니다. 시작하려면 새로고침하세요.",
    "reloadBtn": "탭 새로고침"
  },
  "de": {
    "tagline": "Zweisprachige YouTube-Untertitel, Satz für Satz",
    "step1": "YouTube-Video öffnen",
    "step2": "Untertitel (CC) einschalten",
    "step3": "Auf Untertitel zeigen, um das Menü zu öffnen",
    "prev": "Zurück",
    "replay": "Wiederholen",
    "next": "Weiter",
    "page": "Projektseite",
    "reload": "Dieser Tab wurde vor der Installation von Duet geöffnet. Lade ihn neu, um zu starten.",
    "reloadBtn": "Tab neu laden"
  },
  "fr": {
    "tagline": "Sous-titres YouTube bilingues, phrase par phrase",
    "step1": "Ouvrir une vidéo YouTube",
    "step2": "Activer les sous-titres (CC)",
    "step3": "Pointer les sous-titres pour ouvrir le menu",
    "prev": "Précédent",
    "replay": "Rejouer",
    "next": "Suivant",
    "page": "Page du projet",
    "reload": "Cet onglet était ouvert avant l'installation de Duet. Rechargez-le pour commencer.",
    "reloadBtn": "Recharger l'onglet"
  },
  "es": {
    "tagline": "Subtítulos dobles para YouTube, frase a frase",
    "step1": "Abre un video de YouTube",
    "step2": "Activa los subtítulos (CC)",
    "step3": "Apunta a los subtítulos para abrir el menú",
    "prev": "Anterior",
    "replay": "Repetir",
    "next": "Siguiente",
    "page": "Página del proyecto",
    "reload": "Esta pestaña se abrió antes de instalar Duet. Recárgala para empezar.",
    "reloadBtn": "Recargar pestaña"
  },
  "pt_BR": {
    "tagline": "Legendas duplas no YouTube, frase por frase",
    "step1": "Abra um vídeo no YouTube",
    "step2": "Ative as legendas (CC)",
    "step3": "Aponte para as legendas para abrir o menu",
    "prev": "Anterior",
    "replay": "Repetir",
    "next": "Próxima",
    "page": "Página do projeto",
    "reload": "Esta aba foi aberta antes de instalar o Duet. Recarregue para começar.",
    "reloadBtn": "Recarregar aba"
  }
};
const POPUP_KEYS = { tagline: 'popupTagline', step1: 'popupStep1', step2: 'popupStep2', step3: 'popupStep3', prev: 'popupPrev', replay: 'popupReplay', next: 'popupNext', page: 'popupPage', reload: 'popupReload', reloadBtn: 'popupReloadBtn' };
const root = path.join(__dirname, '..', '..', 'extension', '_locales');
for (const [lang, vals] of Object.entries(L)) {
  const obj = {};
  keys.forEach((k, i) => { if (k !== 'popupHow' && k !== 'popupKeys') obj[k] = { message: vals[i] }; });
  for (const [k, id] of Object.entries(POPUP_KEYS)) obj[id] = { message: POPUP[lang][k] };
  const name = vals[0];
  const desc = vals[1];
  if ([...name].length > 75) throw new Error(lang + ' name too long: ' + [...name].length);
  if ([...desc].length > 132) throw new Error(lang + ' description too long: ' + [...desc].length);
  fs.mkdirSync(path.join(root, lang), { recursive: true });
  fs.writeFileSync(path.join(root, lang, 'messages.json'), JSON.stringify(obj, null, 2) + '\n');
  console.log(lang.padEnd(6), 'name', String([...name].length).padStart(2), '| description', String([...desc].length).padStart(3));
}
