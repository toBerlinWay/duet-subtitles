/*
 * Every piece of text shown on the page, in one place so it is easy to translate.
 * The language follows the browser (navigator.language); anything missing falls back to English.
 * To add a language: copy the `en` blocks (S and HELP), translate the values, and add it to pick().
 */
(() => {
  'use strict';
  const NS = (globalThis.__dualSubs = globalThis.__dualSubs || {});

  const S = {
    en: {
      style: 'Style', translation: 'Translation', help: 'How to use', drag: 'Drag to move', menu: 'Menu',
      translateTo: 'Translate to', search: 'Search', mode: 'Show',
      modeBoth: 'Both', modeTrans: 'Translation', modeOrig: 'Original',
      smart: 'Sentence by sentence', smartHint: 'Re-cut auto captions into whole sentences',
      exportSrt: 'Export .srt', keys: 'A previous · S replay · D next',
      noLanguages: 'This video has no translations', original: 'Original', translated: 'Translation',
      font: 'Font', size: 'Size', color: 'Colour', background: 'Background', outline: 'Outline', gap: 'Line gap', reset: 'Reset',
      defaultFont: 'Default', prev: 'Previous', replay: 'Replay', next: 'Next',
      limited: 'YouTube is not giving translations right now. Duet will try again shortly.',
      backup: 'Backup translation', backupHint: 'When YouTube won\'t translate, use Google Translate. The subtitle text is sent to Google.', viaGoogle: 'Translated by Google',
      failed: 'Could not load the translation.',
    },
    'zh-Hans': {
      style: '样式', translation: '翻译', help: '使用说明', drag: '拖动', menu: '菜单',
      translateTo: '翻译成', search: '搜索', mode: '显示',
      modeBoth: '双语', modeTrans: '只看翻译', modeOrig: '只看原文',
      smart: '一句对一句', smartHint: '把自动字幕重新切成完整的句子',
      exportSrt: '导出 .srt', keys: 'A 上一句 · S 重播 · D 下一句',
      noLanguages: '这个影片没有翻译', original: '原文', translated: '翻译',
      font: '字体', size: '大小', color: '颜色', background: '背景', outline: '描边', gap: '行距', reset: '重置',
      defaultFont: '默认', prev: '上一句', replay: '重播这一句', next: '下一句',
      limited: 'YouTube 暂时未提供翻译。Duet 稍后会重试。',
      backup: '备用翻译', backupHint: 'YouTube 无法翻译时使用 Google 翻译。字幕文本会发送给 Google。', viaGoogle: '由 Google 翻译',
      failed: '翻译加载失败。',
    },
    'zh-Hant': {
      style: '樣式', translation: '翻譯', help: '使用說明', drag: '拖動', menu: '選單',
      translateTo: '翻譯成', search: '搜尋', mode: '顯示',
      modeBoth: '雙語', modeTrans: '只看翻譯', modeOrig: '只看原文',
      smart: '一句對一句', smartHint: '把自動字幕重新切成完整的句子',
      exportSrt: '匯出 .srt', keys: 'A 上一句 · S 重播 · D 下一句',
      noLanguages: '這部影片沒有翻譯', original: '原文', translated: '翻譯',
      font: '字體', size: '大小', color: '顏色', background: '背景', outline: '描邊', gap: '行距', reset: '重設',
      defaultFont: '預設', prev: '上一句', replay: '重播這一句', next: '下一句',
      limited: 'YouTube 目前未提供翻譯。Duet 稍後會重試。',
      backup: '備用翻譯', backupHint: 'YouTube 無法翻譯時，改用 Google 翻譯。字幕文字會傳送至 Google。', viaGoogle: '由 Google 翻譯',
      failed: '翻譯載入失敗。',
    },
    ja: {
      style: 'スタイル', translation: '翻訳', help: '使い方', drag: 'ドラッグで移動', menu: 'メニュー',
      translateTo: '翻訳先', search: '検索', mode: '表示',
      modeBoth: '両方', modeTrans: '翻訳のみ', modeOrig: '原文のみ',
      smart: '一文ずつ', smartHint: '自動字幕を完全な文に切り直します',
      exportSrt: '.srt を書き出す', keys: 'A 前の文 · S もう一度 · D 次の文',
      noLanguages: 'この動画には翻訳がありません', original: '原文', translated: '翻訳',
      font: 'フォント', size: 'サイズ', color: '文字色', background: '背景', outline: '縁取り', gap: '行間', reset: 'リセット',
      defaultFont: '標準', prev: '前の文', replay: 'もう一度', next: '次の文',
      limited: '現在 YouTube から翻訳を取得できません。Duet がまもなく再試行します。',
      backup: '予備の翻訳', backupHint: 'YouTube で翻訳できないときは Google 翻訳を使います。字幕テキストは Google に送信されます。', viaGoogle: 'Google による翻訳',
      failed: '翻訳を読み込めませんでした。',
    },
    ko: {
      style: '스타일', translation: '번역', help: '사용 방법', drag: '드래그해서 이동', menu: '메뉴',
      translateTo: '번역 언어', search: '검색', mode: '표시',
      modeBoth: '둘 다', modeTrans: '번역만', modeOrig: '원문만',
      smart: '문장 단위', smartHint: '자동 자막을 완전한 문장으로 다시 나눕니다',
      exportSrt: '.srt 내보내기', keys: 'A 이전 · S 다시 듣기 · D 다음',
      noLanguages: '이 동영상에는 번역이 없습니다', original: '원문', translated: '번역',
      font: '글꼴', size: '크기', color: '글자색', background: '배경', outline: '테두리', gap: '줄 간격', reset: '초기화',
      defaultFont: '기본', prev: '이전 문장', replay: '다시 듣기', next: '다음 문장',
      limited: '지금 YouTube에서 번역을 제공하지 않습니다. Duet이 잠시 후 다시 시도합니다.',
      backup: '대체 번역', backupHint: 'YouTube에서 번역되지 않을 때 Google 번역을 사용합니다. 자막 텍스트가 Google로 전송됩니다.', viaGoogle: 'Google에서 번역함',
      failed: '번역을 불러오지 못했습니다.',
    },
    de: {
      style: 'Stil', translation: 'Übersetzung', help: 'Anleitung', drag: 'Zum Verschieben ziehen', menu: 'Menü',
      translateTo: 'Übersetzen in', search: 'Suchen', mode: 'Anzeigen',
      modeBoth: 'Beide', modeTrans: 'Übersetzung', modeOrig: 'Original',
      smart: 'Satz für Satz', smartHint: 'Automatische Untertitel in ganze Sätze neu schneiden',
      exportSrt: '.srt exportieren', keys: 'A zurück · S wiederholen · D weiter',
      noLanguages: 'Für dieses Video gibt es keine Übersetzungen', original: 'Original', translated: 'Übersetzung',
      font: 'Schrift', size: 'Größe', color: 'Farbe', background: 'Hintergrund', outline: 'Kontur', gap: 'Zeilenabstand', reset: 'Zurücksetzen',
      defaultFont: 'Standard', prev: 'Vorheriger Satz', replay: 'Wiederholen', next: 'Nächster Satz',
      limited: 'YouTube liefert derzeit keine Übersetzungen. Duet versucht es gleich erneut.',
      backup: 'Ersatzübersetzung', backupHint: 'Wenn YouTube nicht übersetzt, wird Google Übersetzer verwendet. Der Untertiteltext wird an Google gesendet.', viaGoogle: 'Übersetzt von Google',
      failed: 'Die Übersetzung konnte nicht geladen werden.',
    },
    fr: {
      style: 'Style', translation: 'Traduction', help: 'Mode d’emploi', drag: 'Glisser pour déplacer', menu: 'Menu',
      translateTo: 'Traduire en', search: 'Rechercher', mode: 'Afficher',
      modeBoth: 'Les deux', modeTrans: 'Traduction', modeOrig: 'Original',
      smart: 'Phrase par phrase', smartHint: 'Redécoupe les sous-titres automatiques en phrases complètes',
      exportSrt: 'Exporter en .srt', keys: 'A précédente · S réécouter · D suivante',
      noLanguages: 'Aucune traduction pour cette vidéo', original: 'Original', translated: 'Traduction',
      font: 'Police', size: 'Taille', color: 'Couleur', background: 'Fond', outline: 'Contour', gap: 'Interligne', reset: 'Réinitialiser',
      defaultFont: 'Par défaut', prev: 'Phrase précédente', replay: 'Réécouter', next: 'Phrase suivante',
      limited: 'YouTube ne fournit pas de traductions pour le moment. Duet va bientôt réessayer.',
      backup: 'Traduction de secours', backupHint: 'Utilise Google Traduction si YouTube ne traduit pas. Le texte des sous-titres est envoyé à Google.', viaGoogle: 'Traduit par Google',
      failed: 'Impossible de charger la traduction.',
    },
    es: {
      style: 'Estilo', translation: 'Traducción', help: 'Cómo usar', drag: 'Arrastra para mover', menu: 'Menú',
      translateTo: 'Traducir a', search: 'Buscar', mode: 'Mostrar',
      modeBoth: 'Ambos', modeTrans: 'Traducción', modeOrig: 'Original',
      smart: 'Frase por frase', smartHint: 'Vuelve a cortar los subtítulos automáticos en frases completas',
      exportSrt: 'Exportar .srt', keys: 'A anterior · S repetir · D siguiente',
      noLanguages: 'Este vídeo no tiene traducciones', original: 'Original', translated: 'Traducción',
      font: 'Fuente', size: 'Tamaño', color: 'Color', background: 'Fondo', outline: 'Contorno', gap: 'Interlineado', reset: 'Restablecer',
      defaultFont: 'Predeterminada', prev: 'Frase anterior', replay: 'Repetir', next: 'Frase siguiente',
      limited: 'YouTube no ofrece traducciones en este momento. Duet volverá a intentarlo pronto.',
      backup: 'Traducción de respaldo', backupHint: 'Usa el Traductor de Google cuando YouTube no traduce. El texto de los subtítulos se envía a Google.', viaGoogle: 'Traducido por Google',
      failed: 'No se pudo cargar la traducción.',
    },
    pt: {
      style: 'Estilo', translation: 'Tradução', help: 'Como usar', drag: 'Arraste para mover', menu: 'Menu',
      translateTo: 'Traduzir para', search: 'Pesquisar', mode: 'Mostrar',
      modeBoth: 'Ambos', modeTrans: 'Tradução', modeOrig: 'Original',
      smart: 'Frase por frase', smartHint: 'Recorta as legendas automáticas em frases completas',
      exportSrt: 'Exportar .srt', keys: 'A anterior · S repetir · D próxima',
      noLanguages: 'Este vídeo não tem traduções', original: 'Original', translated: 'Tradução',
      font: 'Fonte', size: 'Tamanho', color: 'Cor', background: 'Fundo', outline: 'Contorno', gap: 'Espaçamento', reset: 'Redefinir',
      defaultFont: 'Padrão', prev: 'Frase anterior', replay: 'Repetir', next: 'Próxima frase',
      limited: 'O YouTube não está fornecendo traduções no momento. O Duet tentará novamente em breve.',
      backup: 'Tradução alternativa', backupHint: 'Usa o Google Tradutor quando o YouTube não traduzir. O texto das legendas é enviado para o Google.', viaGoogle: 'Traduzido pelo Google',
      failed: 'Não foi possível carregar a tradução.',
    },
  };

  // How-to page (the speech-bubble button). Each section: a heading, paragraphs, and an optional list.
  const HELP = {
    en: [
      { h: 'Getting started', p: ['Open a video and turn on CC. The original language shows on top and your language below.'] },
      { h: 'Shortcuts', li: ['A: previous sentence', 'S: replay this sentence', 'D: next sentence'], p: ['They work while CC is on, and never while you type in the search box or a comment.'] },
      { h: 'The menu', p: ['Hover the subtitles and a small toolbar appears at their top left, with a drag handle and three icons:'], li: ['Translate: language, what to show, export .srt', 'Palette: font, size, colour, background', 'Speech bubble: this page'] },
      { h: 'Sentence by sentence', p: ['Auto captions are re-cut into whole sentences and the translation follows the same sentence. A sentence too long for one line is split only where both languages can be split at the same place; otherwise it wraps to two lines. Turn it off in the Translate menu to see YouTube’s own lines.'] },
      { h: 'Moving the subtitles', p: ['Drag the handle at their top left. They snap to the centre and to the bottom, with a thin guide line. Hold Alt to move freely.'] },
      { h: 'Reading a line', p: ['Point at the subtitles and they stop changing, so you can read or select the text.'] },
      { h: '“YouTube is not giving translations”', p: ['YouTube limits how often translations can be loaded. When YouTube refuses, Duet uses Google Translate instead (“Backup translation” in the Translate menu, on by default).', 'Turn it off to wait for YouTube, which recovers on its own. Videos you already watched are not affected: translations are remembered for 7 days.'] },
    ],
    'zh-Hans': [
      { h: '开始使用', p: ['打开影片，再打开 CC。上面是原文，下面是你的语言。'] },
      { h: '快捷键', li: ['A：上一句', 'S：重播这一句', 'D：下一句'], p: ['CC 打开时才有用；在搜索框、评论框打字时不会触发。'] },
      { h: '菜单在哪', p: ['鼠标移到字幕上，左上角会出现一条小工具栏，有拖动手柄和三个图标：'], li: ['翻译：翻译语言、显示什么、导出 .srt', '调色盘：字体、大小、颜色、背景', '对话框：这份说明'] },
      { h: '一句对一句', p: ['自动字幕会重新切成完整的句子，翻译对着同一句话。一句话太长、一行放不下时，只有两种语言能在同一个地方切开才会切，不然就排成两行。想看 YouTube 原本的切法，在翻译菜单里关掉。'] },
      { h: '移动字幕', p: ['按住字幕左上角的把手拖动。靠近画面正中和底部会自动吸过去，并出现一条细线。按住 Alt 拖就不吸附。'] },
      { h: '看清一句', p: ['鼠标停在字幕上，字幕就不会换，可以慢慢看，也可以选取文字。'] },
      { h: '「YouTube 暂时不给翻译」', p: ['YouTube 会限制翻译的加载次数。当 YouTube 不给翻译时，Duet 会改用 Google 翻译（翻译菜单里的「备用翻译」开关，默认开启）。', '关掉后会等待 YouTube，过一阵子会自己恢复。看过的影片不受影响，翻译会记住 7 天。'] },
    ],
    'zh-Hant': [
      { h: '開始使用', p: ['打開影片，再打開 CC。上面是原文，下面是你的語言。'] },
      { h: '快捷鍵', li: ['A：上一句', 'S：重播這一句', 'D：下一句'], p: ['CC 打開時才有用；在搜尋框、留言框打字時不會觸發。'] },
      { h: '選單在哪', p: ['滑鼠移到字幕上，左上角會出現小工具列，有拖曳手把和三個圖示：'], li: ['翻譯：翻譯語言、顯示什麼、匯出 .srt', '調色盤：字體、大小、顏色、背景', '對話框：這份說明'] },
      { h: '一句對一句', p: ['自動字幕會重新切成完整的句子，翻譯對著同一句話。一句話太長、一行放不下時，只有兩種語言能在同一個地方切開才會切，不然就排成兩行。想看 YouTube 原本的切法，在翻譯選單裡關掉。'] },
      { h: '移動字幕', p: ['按住字幕左上角的把手拖動。靠近畫面正中和底部會自動吸過去，並出現一條細線。按住 Alt 拖就不吸附。'] },
      { h: '看清一句', p: ['滑鼠停在字幕上，字幕就不會換，可以慢慢看，也可以選取文字。'] },
      { h: '「YouTube 暫時不給翻譯」', p: ['YouTube 會限制翻譯的載入次數。當 YouTube 不給翻譯時，Duet 會改用 Google 翻譯（翻譯選單裡的「備用翻譯」開關，預設開啟）。', '關掉後會等待 YouTube，過一陣子會自己恢復。看過的影片不受影響，翻譯會記住 7 天。'] },
    ],
    ja: [
      { h: 'はじめに', p: ['動画を開いて CC をオンにします。上が原文、下があなたの言語です。'] },
      { h: 'ショートカット', li: ['A：前の文', 'S：この文をもう一度', 'D：次の文'], p: ['CC がオンのときだけ使えます。検索欄やコメント欄で入力中は反応しません。'] },
      { h: 'メニュー', p: ['字幕にマウスを乗せると、左上に小さなツールバーが出ます。ドラッグハンドルと 3 つのアイコンが並んでいます：'], li: ['翻訳：言語、表示内容、.srt 書き出し', 'パレット：フォント、サイズ、色、背景', '吹き出し：このページ'] },
      { h: '一文ずつ', p: ['自動字幕を完全な文に切り直し、翻訳も同じ文に合わせます。1 行に収まらない長い文は、両方の言語で同じ位置に区切りがあるときだけ分け、そうでなければ 2 行に折り返します。YouTube 本来の区切りで見たいときは、翻訳メニューでオフにしてください。'] },
      { h: '字幕を動かす', p: ['左上のハンドルをドラッグします。中央や下端に近づくと、細いガイド線が出て吸着します。Alt を押しながらなら自由に動かせます。'] },
      { h: 'じっくり読む', p: ['字幕にマウスを乗せている間は切り替わらないので、ゆっくり読んだり文字を選択したりできます。'] },
      { h: '「YouTube が今は翻訳を返していません」', p: ['YouTube は翻訳の読み込み回数を制限しています。YouTube が返さないときは、Duet が代わりに Google 翻訳を使います（翻訳メニューの「予備の翻訳」スイッチ、初期設定はオン）。', 'オフにすると YouTube を待ちますが、しばらくすると自然に戻ります。一度見た動画は影響を受けません（翻訳は 7 日間保存されます）。'] },
    ],
    ko: [
      { h: '시작하기', p: ['동영상을 열고 CC를 켜세요. 위는 원문, 아래는 내 언어입니다.'] },
      { h: '단축키', li: ['A: 이전 문장', 'S: 이 문장 다시 듣기', 'D: 다음 문장'], p: ['CC가 켜져 있을 때만 작동하며, 검색창이나 댓글 창에 입력하는 중에는 작동하지 않습니다.'] },
      { h: '메뉴', p: ['자막 위에 마우스를 올리면 왼쪽 위에 작은 도구 모음이 나타납니다. 드래그 손잡이와 아이콘 세 개가 있습니다:'], li: ['번역: 언어, 표시 방식, .srt 내보내기', '팔레트: 글꼴, 크기, 색, 배경', '말풍선: 이 페이지'] },
      { h: '문장 단위', p: ['자동 자막을 완전한 문장으로 다시 나누고, 번역도 같은 문장에 맞춥니다. 한 줄에 들어가지 않는 긴 문장은 두 언어 모두 같은 위치에서 나눌 수 있을 때만 나누고, 아니면 두 줄로 표시합니다. YouTube 원래 방식으로 보려면 번역 메뉴에서 끄세요.'] },
      { h: '자막 옮기기', p: ['왼쪽 위의 손잡이를 드래그하세요. 가운데나 아래쪽에 가까워지면 가는 안내선과 함께 붙습니다. Alt를 누른 채 드래그하면 자유롭게 움직입니다.'] },
      { h: '천천히 읽기', p: ['자막 위에 마우스를 올려 두면 자막이 바뀌지 않아 천천히 읽거나 글자를 선택할 수 있습니다.'] },
      { h: '"YouTube가 지금은 번역을 제공하지 않습니다"', p: ['YouTube는 번역을 불러오는 횟수를 제한합니다. YouTube가 제공하지 않으면 Duet이 대신 Google 번역을 사용합니다(번역 메뉴의 "대체 번역" 스위치, 기본으로 켜짐).', '끄면 YouTube를 기다리며, 잠시 후 저절로 풀립니다. 이미 본 동영상은 영향이 없습니다. 번역은 7일 동안 저장됩니다.'] },
    ],
    de: [
      { h: 'Los geht’s', p: ['Video öffnen und CC einschalten. Oben steht das Original, unten deine Sprache.'] },
      { h: 'Tastenkürzel', li: ['A: vorheriger Satz', 'S: diesen Satz wiederholen', 'D: nächster Satz'], p: ['Sie funktionieren nur bei eingeschaltetem CC und nie, während du im Suchfeld oder in einem Kommentar tippst.'] },
      { h: 'Das Menü', p: ['Fahre mit der Maus über die Untertitel, dann erscheint oben links eine kleine Leiste mit Ziehgriff und drei Symbolen:'], li: ['Übersetzen: Sprache, Anzeige, .srt-Export', 'Palette: Schrift, Größe, Farbe, Hintergrund', 'Sprechblase: diese Seite'] },
      { h: 'Satz für Satz', p: ['Automatische Untertitel werden in ganze Sätze neu geschnitten, und die Übersetzung folgt demselben Satz. Ein Satz, der nicht in eine Zeile passt, wird nur dort geteilt, wo beide Sprachen an derselben Stelle getrennt werden können; sonst bricht er auf zwei Zeilen um. Im Übersetzen-Menü lässt sich das ausschalten, dann siehst du YouTubes eigene Zeilen.'] },
      { h: 'Untertitel verschieben', p: ['Ziehe am Griff oben links. Nahe der Mitte und dem unteren Rand rasten sie mit einer dünnen Hilfslinie ein. Mit gedrückter Alt-Taste lassen sie sich frei bewegen.'] },
      { h: 'In Ruhe lesen', p: ['Solange die Maus auf den Untertiteln liegt, wechseln sie nicht. So kannst du in Ruhe lesen oder Text markieren.'] },
      { h: '„YouTube liefert gerade keine Übersetzungen“', p: ['YouTube begrenzt, wie oft Übersetzungen geladen werden können. Wenn YouTube keine liefert, nutzt Duet stattdessen Google Übersetzer (Schalter „Ersatzübersetzung“ im Übersetzen-Menü, standardmäßig an).', 'Schaltest du ihn aus, wartet Duet auf YouTube – das gibt sich von selbst. Bereits gesehene Videos sind nicht betroffen: Übersetzungen werden 7 Tage gespeichert.'] },
    ],
    fr: [
      { h: 'Pour commencer', p: ['Ouvrez une vidéo et activez CC. La langue d’origine s’affiche en haut, la vôtre en dessous.'] },
      { h: 'Raccourcis', li: ['A : phrase précédente', 'S : réécouter cette phrase', 'D : phrase suivante'], p: ['Ils fonctionnent quand CC est activé, jamais pendant que vous tapez dans la recherche ou un commentaire.'] },
      { h: 'Le menu', p: ['Survolez les sous-titres : une petite barre apparaît en haut à gauche, avec une poignée de déplacement et trois icônes :'], li: ['Traduire : langue, affichage, export .srt', 'Palette : police, taille, couleur, fond', 'Bulle : cette page'] },
      { h: 'Phrase par phrase', p: ['Les sous-titres automatiques sont redécoupés en phrases complètes, et la traduction suit la même phrase. Une phrase trop longue pour une ligne n’est coupée que là où les deux langues peuvent l’être au même endroit ; sinon elle passe sur deux lignes. Désactivez-le dans le menu Traduire pour retrouver les lignes de YouTube.'] },
      { h: 'Déplacer les sous-titres', p: ['Faites glisser la poignée en haut à gauche. Ils s’aimantent au centre et en bas, avec une fine ligne de repère. Maintenez Alt pour les déplacer librement.'] },
      { h: 'Lire tranquillement', p: ['Tant que la souris est sur les sous-titres, ils ne changent pas : vous pouvez lire ou sélectionner le texte.'] },
      { h: '« YouTube ne fournit pas de traductions »', p: ['YouTube limite le nombre de traductions chargées. Quand YouTube refuse, Duet passe à Google Traduction (option « Traduction de secours » dans le menu Traduire, activée par défaut).', 'Si vous la désactivez, Duet attend YouTube (cela revient tout seul). Les vidéos déjà regardées ne sont pas concernées : les traductions sont gardées 7 jours.'] },
    ],
    es: [
      { h: 'Primeros pasos', p: ['Abre un vídeo y activa CC. Arriba aparece el idioma original y abajo el tuyo.'] },
      { h: 'Atajos', li: ['A: frase anterior', 'S: repetir esta frase', 'D: frase siguiente'], p: ['Funcionan con CC activado y nunca mientras escribes en la búsqueda o en un comentario.'] },
      { h: 'El menú', p: ['Pasa el ratón por los subtítulos y aparecerá una pequeña barra arriba a la izquierda, con un tirador para arrastrar y tres iconos:'], li: ['Traducir: idioma, qué mostrar, exportar .srt', 'Paleta: fuente, tamaño, color, fondo', 'Bocadillo: esta página'] },
      { h: 'Frase por frase', p: ['Los subtítulos automáticos se vuelven a cortar en frases completas y la traducción sigue la misma frase. Una frase demasiado larga para una línea solo se divide donde ambos idiomas pueden dividirse en el mismo punto; si no, ocupa dos líneas. Desactívalo en el menú Traducir para ver las líneas originales de YouTube.'] },
      { h: 'Mover los subtítulos', p: ['Arrastra el asa de arriba a la izquierda. Se ajustan al centro y a la parte inferior con una fina línea guía. Mantén Alt para moverlos libremente.'] },
      { h: 'Leer con calma', p: ['Mientras el ratón esté sobre los subtítulos, no cambian: puedes leer con calma o seleccionar el texto.'] },
      { h: '«YouTube no está dando traducciones»', p: ['YouTube limita cuántas traducciones se pueden cargar. Cuando YouTube no las da, Duet usa el Traductor de Google (opción «Traducción de respaldo» en el menú Traducir, activada por defecto).', 'Si la desactivas, Duet espera a YouTube, que se recupera solo. Los vídeos que ya viste no se ven afectados: las traducciones se guardan 7 días.'] },
    ],
    pt: [
      { h: 'Primeiros passos', p: ['Abra um vídeo e ative o CC. Em cima aparece o idioma original e embaixo o seu.'] },
      { h: 'Atalhos', li: ['A: frase anterior', 'S: repetir esta frase', 'D: próxima frase'], p: ['Funcionam com o CC ativado e nunca enquanto você digita na busca ou em um comentário.'] },
      { h: 'O menu', p: ['Passe o mouse sobre as legendas e uma pequena barra aparece no canto superior esquerdo, com uma alça para arrastar e três ícones:'], li: ['Traduzir: idioma, o que mostrar, exportar .srt', 'Paleta: fonte, tamanho, cor, fundo', 'Balão: esta página'] },
      { h: 'Frase por frase', p: ['As legendas automáticas são recortadas em frases completas e a tradução acompanha a mesma frase. Uma frase longa demais para uma linha só é dividida onde os dois idiomas podem ser divididos no mesmo ponto; caso contrário, ocupa duas linhas. Desative no menu Traduzir para ver as linhas originais do YouTube.'] },
      { h: 'Mover as legendas', p: ['Arraste a alça no canto superior esquerdo. Elas se encaixam no centro e na parte de baixo, com uma linha-guia fina. Segure Alt para mover livremente.'] },
      { h: 'Ler com calma', p: ['Enquanto o mouse estiver sobre as legendas, elas não mudam: dá para ler com calma ou selecionar o texto.'] },
      { h: '“O YouTube não está liberando traduções”', p: ['O YouTube limita quantas traduções podem ser carregadas. Quando o YouTube recusa, o Duet usa o Google Tradutor (a opção “Tradução alternativa” no menu Traduzir, ligada por padrão).', 'Se você desligar, o Duet espera o YouTube, que volta ao normal sozinho. Vídeos que você já viu não são afetados: as traduções ficam guardadas por 7 dias.'] },
    ],
  };

  const pick = () => {
    const lang = (typeof navigator !== 'undefined' && navigator.language) || 'en';
    if (/^zh-(TW|HK|MO|Hant)/i.test(lang)) return 'zh-Hant';
    if (/^zh/i.test(lang)) return 'zh-Hans';
    const base = lang.split('-')[0].toLowerCase();
    return S[base] ? base : 'en';
  };
  const ui = pick();
  const t = (key) => (S[ui] && S[ui][key]) || S.en[key] || key;

  NS.i18n = { t, help: () => HELP[ui] || HELP.en, ui, all: S, allHelp: HELP };
})();
