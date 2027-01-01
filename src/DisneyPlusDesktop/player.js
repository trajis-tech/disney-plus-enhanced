// Disney+ Desktop — features injected into the Disney+ page (main world, top frame only).
//
//  • Netflix-style subtitle appearance, applied to Disney+'s own subtitle renderer:
//      <timed-text-override-region> #shadow > … > .hive-subtitle-renderer-cue-positioning-box
//        > .hive-subtitle-renderer-cue-window > span.hive-subtitle-renderer-cue > span.hive-subtitle-renderer-line
//  • One settings menu: Disney+'s own player settings dialog is kept (subtitle / audio language stay native),
//    its caption-style page is rebuilt with Disney+'s own components and our options, and a
//    "widescreen fill" item is added:
//      <main-app-controls-overlay> #shadow > … <settings-modal-control> #shadow > <settings-modal> #shadow
//        > dialog.settingsModal-dialog > <main-settings-view> | <caption-settings-view> | …
//  • Disney+'s own Settings page (/app-settings) gets the app's sections: playback quality with the environment
//    check that decides it, subtitle styling, widescreen fill and the app's update settings.
//  • High quality (1080p / 4K HDR) where the PC really supports it, decided once per video.
//  • Playback speed (Netflix-style): a speed button next to the settings button opens a 5-step speed picker.
//  • Widescreen fill: scales the playing <video> so a 2.39:1 film fills a 21:9 window.
//  • Toasts and app hotkeys. All text follows the Disney+ UI language (English fallback).
//
// The host app persists the settings and injects the saved values in place of the token below.
(() => {
    'use strict'
    if (window.top !== window || window.__dpd) return

    const SAVED = __DPD_SETTINGS__
    const APP_VERSION = __DPD_VERSION__
    // What the host app knows: { autoUpdate, browserRestarts, intelGraphics, screenCard, startCard, stopped4k } (see
    // AppStateJson in MainForm.cs).
    let appState = __DPD_APP__

    // ------------------------------------------------------------------ language
    //
    // Every UI language disneyplus.com offers. Names of Disney+'s own controls (settingsName, styleName) are
    // Disney+'s official wording from its public UI dictionary, so hints match what the player shows.
    // {settings} {style} {wide} {speed} {quality} in any text are filled in with those names (see t()).

    const LATIN_SIZES = { 'size.0': 'XS', 'size.1': 'S', 'size.2': 'M', 'size.3': 'L', 'size.4': 'XL' }

    const I18N = {
        en: {
            ...LATIN_SIZES,
            'font.sans': 'Sans-serif', 'font.light': 'Sans-serif light', 'font.kai': 'Handwriting', 'font.ming': 'Serif', 'font.notoSans': 'Noto Sans', 'font.notoSerif': 'Noto Serif',
            'color.white': 'White', 'color.cream': 'Light yellow', 'color.yellow': 'Yellow', 'color.blue': 'Light blue', 'color.green': 'Light green', 'color.black': 'Black',
            'edge.soft': 'Soft shadow', 'edge.drop': 'Drop shadow', 'edge.outline': 'Outline', 'edge.none': 'None',
            'background.none': 'None', 'background.dim': 'Semi-transparent', 'background.solid': 'Opaque',
            'position.0': 'Low', 'position.1': 'Middle', 'position.2': 'High',
            text: 'Text', background: 'Background', position: 'Position', reset: 'Reset', bgOpacity: 'Background opacity',
            wide: 'Widescreen fill', on: 'On', off: 'Off',
            hqFellBackUhd: 'The graphics card or its driver couldn’t play Disney+’s 4K HDR, so 1080p is used.', hqFellBackFhd: 'This PC can’t play high quality, so Disney+’s default quality is used.',
            wideOn: 'Widescreen fill: on ({scale}×)', wideOnLater: 'Widescreen fill: on (applies when a video plays)',
            wideOnNoZoom: 'Widescreen fill: on (no zoom needed for this window)', wideOff: 'Widescreen fill: off',
            settingsName: 'Settings', styleName: 'Subtitle Styling',
            openHint: 'While a video is playing, open {settings} (⚙) at the bottom right of the player → {style}.',
            speed: 'Playback speed', normal: '(Normal)',
            helpKeys: 'Ctrl+Shift+S  {style}\nCtrl+Shift+W  {wide}\nF11  Full screen    F5  Reload    F1  Help',
            tipNoPlayReady: 'Disney+ goes above its default quality (up to 720p) only with hardware DRM (PlayReady SL3000), which wasn’t detected on this PC. If its graphics support it, close the app completely and open it again.',
            tipNoHdcp: 'The display connection doesn’t report HDCP, so Disney+ plays at its default quality (up to 720p). Remote desktop, capture cards, splitters and some docks cause this: connect the monitor directly to the PC.',
            tipNoHdcp22: '4K HDR needs HDCP 2.2 on the display connection, so 1080p is used. Use a monitor, cable and port that support HDCP 2.2.',
            tipNoHevc: '4K HDR needs hardware HEVC 10-bit decoding, which this PC doesn’t report, so 1080p is used. Update the graphics driver or install “HEVC Video Extensions” from the Microsoft Store.',
            tipHdrOff: 'To see 4K in HDR, turn on HDR in Windows: Settings → System → Display → Use HDR.',
            tipOutput: 'The graphics card failed Disney+’s output protection, so 720p is used.',
            tipUhdCrash: 'Starting 4K HDR made the graphics driver crash or the PC stop responding, so 1080p is used.',
            tipUseIgpu: 'If your CPU has Intel integrated graphics, connect the monitor to the motherboard’s video output.',
            tipIgpuHere: 'This PC also has Intel graphics. To use it, connect the monitor to the motherboard’s video output; on a laptop, set the graphics mode to hybrid.',
        },
        'zh-Hant': {
            'size.0': '超小', 'size.1': '小', 'size.2': '中', 'size.3': '大', 'size.4': '超大',
            'font.sans': '黑體', 'font.light': '細黑體', 'font.kai': '楷體', 'font.ming': '明體', 'font.notoSans': '思源黑體', 'font.notoSerif': '思源宋體',
            'color.white': '白色', 'color.cream': '淺黃', 'color.yellow': '金黃', 'color.blue': '淺藍', 'color.green': '淺綠', 'color.black': '黑色',
            'edge.soft': '柔和陰影', 'edge.drop': '投影', 'edge.outline': '描邊', 'edge.none': '無',
            'background.none': '無', 'background.dim': '半透明', 'background.solid': '不透明',
            'position.0': '低', 'position.1': '中', 'position.2': '高',
            text: '文字', background: '背景', position: '位置', reset: '重置', bgOpacity: '背景不透明度',
            wide: '寬螢幕填滿', on: '開啟', off: '關閉',
            hqFellBackUhd: '顯示卡或驅動程式無法播放 Disney+ 的 4K HDR，已改用 1080p。', hqFellBackFhd: '這台電腦無法播放高畫質，已改用 Disney+ 預設畫質。',
            wideOn: '寬螢幕填滿：開啟（放大 {scale}×）', wideOnLater: '寬螢幕填滿：開啟（播放影片時自動套用）',
            wideOnNoZoom: '寬螢幕填滿：開啟（目前視窗比例不需放大）', wideOff: '寬螢幕填滿：關閉',
            settingsName: '設定', styleName: '字幕樣式',
            openHint: '播放影片時，按播放器右下角的「{settings}（⚙）→ {style}」即可調整字幕。',
            speed: '播放速度', normal: '（正常）',
            helpKeys: 'Ctrl+Shift+S　{style}\nCtrl+Shift+W　{wide}\nF11　全螢幕　　F5　重新整理　　F1　說明',
            tipNoPlayReady: 'Disney+ 要有硬體 DRM（PlayReady SL3000）才會提供高於預設的畫質（預設最高 720p），但目前偵測不到。如果這台電腦的顯示卡有支援，請完全關閉程式後重新開啟。',
            tipNoHdcp: '畫面輸出沒有 HDCP，Disney+ 只會以預設畫質（最高 720p）播放。遠端桌面、擷取卡、切換器和部分擴充座都會造成這個情況，請把螢幕直接接到電腦。',
            tipNoHdcp22: '4K HDR 需要畫面輸出支援 HDCP 2.2，目前改用 1080p。請使用支援 HDCP 2.2 的螢幕、線材和輸出埠。',
            tipNoHevc: '4K HDR 需要硬體 HEVC 10-bit 解碼，這台電腦沒有回報支援，目前改用 1080p。請更新顯示卡驅動程式，或從 Microsoft Store 安裝「HEVC 視訊延伸模組」。',
            tipHdrOff: '要看到 4K 的 HDR 效果，請在 Windows 開啟 HDR：設定 → 系統 → 顯示器 → 使用 HDR。',
            tipOutput: '顯示卡沒有通過 Disney+ 的輸出保護，目前以 720p 播放。',
            tipUhdCrash: '開始播放 4K HDR 時，顯示卡驅動程式當機或電腦停止回應，已改用 1080p。',
            tipUseIgpu: '如果 CPU 有 Intel 內建顯示晶片，請把螢幕改接到主機板的影像輸出。',
            tipIgpuHere: '這台電腦也有 Intel 內建顯示晶片。要改用它，請把螢幕接到主機板的影像輸出；筆電請把顯示卡模式改成混合模式。',
        },
        'zh-Hans': {
            'size.0': '超小', 'size.1': '小', 'size.2': '中', 'size.3': '大', 'size.4': '超大',
            'font.sans': '黑体', 'font.light': '细黑体', 'font.kai': '楷体', 'font.ming': '宋体', 'font.notoSans': '思源黑体', 'font.notoSerif': '思源宋体',
            'color.white': '白色', 'color.cream': '浅黄', 'color.yellow': '金黄', 'color.blue': '浅蓝', 'color.green': '浅绿', 'color.black': '黑色',
            'edge.soft': '柔和阴影', 'edge.drop': '投影', 'edge.outline': '描边', 'edge.none': '无',
            'background.none': '无', 'background.dim': '半透明', 'background.solid': '不透明',
            'position.0': '低', 'position.1': '中', 'position.2': '高',
            text: '文字', background: '背景', position: '位置', reset: '重置', bgOpacity: '背景不透明度',
            wide: '宽屏填充', on: '开启', off: '关闭',
            hqFellBackUhd: '显卡或驱动程序无法播放 Disney+ 的 4K HDR，已改用 1080p。', hqFellBackFhd: '这台电脑无法播放高画质，已改用 Disney+ 默认画质。',
            wideOn: '宽屏填充：开启（放大 {scale}×）', wideOnLater: '宽屏填充：开启（播放视频时自动应用）',
            wideOnNoZoom: '宽屏填充：开启（当前窗口比例无需放大）', wideOff: '宽屏填充：关闭',
            settingsName: '设置', styleName: '字幕样式',
            openHint: '播放视频时，点击播放器右下角的“{settings}（⚙）→ {style}”即可调整字幕。',
            speed: '播放速度', normal: '（正常）',
            helpKeys: 'Ctrl+Shift+S　{style}\nCtrl+Shift+W　{wide}\nF11　全屏　　F5　刷新　　F1　说明',
            tipNoPlayReady: 'Disney+ 需要硬件 DRM（PlayReady SL3000）才会提供高于默认的画质（默认最高 720p），但目前检测不到。如果这台电脑的显卡支持，请完全关闭程序后重新打开。',
            tipNoHdcp: '画面输出没有 HDCP，Disney+ 只会以默认画质（最高 720p）播放。远程桌面、采集卡、切换器和部分扩展坞都会导致这种情况，请把显示器直接连接到电脑。',
            tipNoHdcp22: '4K HDR 需要画面输出支持 HDCP 2.2，目前改用 1080p。请使用支持 HDCP 2.2 的显示器、线材和接口。',
            tipNoHevc: '4K HDR 需要硬件 HEVC 10-bit 解码，这台电脑没有报告支持，目前改用 1080p。请更新显卡驱动程序，或从 Microsoft Store 安装“HEVC 视频扩展”。',
            tipHdrOff: '要看到 4K 的 HDR 效果，请在 Windows 中开启 HDR：设置 → 系统 → 屏幕 → 使用 HDR。',
            tipOutput: '显卡没有通过 Disney+ 的输出保护，目前以 720p 播放。',
            tipUhdCrash: '开始播放 4K HDR 时，显卡驱动程序崩溃或电脑停止响应，已改用 1080p。',
            tipUseIgpu: '如果 CPU 有 Intel 集成显卡，请把显示器改接到主板的视频输出。',
            tipIgpuHere: '这台电脑也有 Intel 集成显卡。要改用它，请把显示器接到主板的视频输出；笔记本电脑请把显卡模式改成混合模式。',
        },
        ja: {
            'size.0': '極小', 'size.1': '小', 'size.2': '中', 'size.3': '大', 'size.4': '特大',
            'font.sans': 'ゴシック', 'font.light': '細ゴシック', 'font.kai': '楷書', 'font.ming': '明朝', 'font.notoSans': '源ノ角ゴシック', 'font.notoSerif': '源ノ明朝',
            'color.white': '白', 'color.cream': '薄い黄色', 'color.yellow': '黄色', 'color.blue': '水色', 'color.green': '薄い緑', 'color.black': '黒',
            'edge.soft': 'ソフトシャドウ', 'edge.drop': 'ドロップシャドウ', 'edge.outline': '縁取り', 'edge.none': 'なし',
            'background.none': 'なし', 'background.dim': '半透明', 'background.solid': '不透明',
            'position.0': '低', 'position.1': '中', 'position.2': '高',
            text: '文字', background: '背景', position: '位置', reset: 'リセット', bgOpacity: '背景の不透明度',
            wide: 'ワイド表示', on: 'オン', off: 'オフ',
            hqFellBackUhd: 'グラフィックス カードまたはドライバーが Disney+ の 4K HDR を再生できなかったため、1080p に切り替えました。', hqFellBackFhd: 'この PC では高画質を再生できないため、Disney+ の標準の画質に切り替えました。',
            wideOn: 'ワイド表示：オン（{scale}× に拡大）', wideOnLater: 'ワイド表示：オン（再生時に適用）',
            wideOnNoZoom: 'ワイド表示：オン（このウィンドウでは拡大不要）', wideOff: 'ワイド表示：オフ',
            settingsName: '設定', styleName: '字幕のスタイル',
            openHint: '再生中にプレーヤー右下の「{settings}（⚙）→ {style}」から調整できます。',
            speed: '再生速度', normal: '（標準）',
            helpKeys: 'Ctrl+Shift+S　{style}\nCtrl+Shift+W　{wide}\nF11　全画面　　F5　再読み込み　　F1　ヘルプ',
            tipNoPlayReady: 'Disney+ で標準（最大 720p）より高い画質を再生するにはハードウェア DRM（PlayReady SL3000）が必要ですが、検出できませんでした。この PC のグラフィックスが対応している場合は、アプリを完全に終了してから開き直してください。',
            tipNoHdcp: '画面出力で HDCP が確認できないため、Disney+ は標準の画質（最大 720p）で再生されます。リモート デスクトップ、キャプチャー カード、分配器、一部のドッキング ステーションが原因になります。モニターを PC に直接接続してください。',
            tipNoHdcp22: '4K HDR には画面出力の HDCP 2.2 が必要なため、1080p で再生しています。HDCP 2.2 対応のモニター、ケーブル、端子を使用してください。',
            tipNoHevc: '4K HDR にはハードウェアによる HEVC 10 ビットのデコードが必要ですが、この PC は対応を報告していないため、1080p で再生しています。グラフィックス ドライバーを更新するか、Microsoft Store から「HEVC ビデオ拡張機能」をインストールしてください。',
            tipHdrOff: '4K を HDR で見るには、Windows の HDR をオンにしてください：設定 → システム → ディスプレイ → HDR を使用する。',
            tipOutput: 'グラフィックス カードが Disney+ の出力保護を通過できなかったため、720p で再生しています。',
            tipUhdCrash: '4K HDR の再生を始めたときにグラフィックス ドライバーがクラッシュしたか、PC が応答しなくなったため、1080p に切り替えました。',
            tipUseIgpu: 'CPU に Intel の内蔵グラフィックスがある場合は、モニターをマザーボードの映像出力に接続してください。',
            tipIgpuHere: 'この PC には Intel の内蔵グラフィックスもあります。使用するには、モニターをマザーボードの映像出力に接続してください。ノート PC では、グラフィックス モードをハイブリッドに切り替えてください。',
        },
        ko: {
            ...LATIN_SIZES,
            'font.sans': '고딕', 'font.light': '가는 고딕', 'font.kai': '손글씨', 'font.ming': '명조', 'font.notoSans': '본고딕', 'font.notoSerif': '본명조',
            'color.white': '흰색', 'color.cream': '연노랑', 'color.yellow': '노랑', 'color.blue': '하늘색', 'color.green': '연두색', 'color.black': '검정',
            'edge.soft': '부드러운 그림자', 'edge.drop': '그림자', 'edge.outline': '윤곽선', 'edge.none': '없음',
            'background.none': '없음', 'background.dim': '반투명', 'background.solid': '불투명',
            'position.0': '낮게', 'position.1': '중간', 'position.2': '높게',
            text: '텍스트', background: '배경', position: '위치', reset: '초기화', bgOpacity: '배경 불투명도',
            wide: '와이드 화면 채우기', on: '켜짐', off: '꺼짐',
            hqFellBackUhd: '그래픽 카드 또는 드라이버가 Disney+의 4K HDR을 재생하지 못해 1080p로 전환했습니다.', hqFellBackFhd: '이 PC에서는 고화질을 재생할 수 없어 Disney+ 기본 화질로 전환했습니다.',
            wideOn: '와이드 화면 채우기: 켜짐 ({scale}×)', wideOnLater: '와이드 화면 채우기: 켜짐 (재생 시 적용)',
            wideOnNoZoom: '와이드 화면 채우기: 켜짐 (현재 창은 확대 불필요)', wideOff: '와이드 화면 채우기: 꺼짐',
            settingsName: '설정', styleName: '자막 스타일',
            openHint: '재생 중 플레이어 오른쪽 아래의 {settings}(⚙) → {style}에서 조정하세요.',
            speed: '재생 속도', normal: '(보통)',
            helpKeys: 'Ctrl+Shift+S  {style}\nCtrl+Shift+W  {wide}\nF11  전체 화면    F5  새로 고침    F1  도움말',
            tipNoPlayReady: 'Disney+는 하드웨어 DRM(PlayReady SL3000)이 있어야 기본 화질(최대 720p)보다 높은 화질을 제공하는데, 이 PC에서 감지되지 않았습니다. 그래픽이 지원하는 경우 앱을 완전히 닫았다가 다시 여세요.',
            tipNoHdcp: '디스플레이 연결에서 HDCP가 확인되지 않아 Disney+가 기본 화질(최대 720p)로 재생됩니다. 원격 데스크톱, 캡처 카드, 분배기, 일부 도킹 스테이션이 원인이 되니 모니터를 PC에 직접 연결하세요.',
            tipNoHdcp22: '4K HDR에는 디스플레이 연결의 HDCP 2.2가 필요해 1080p로 재생합니다. HDCP 2.2를 지원하는 모니터, 케이블, 포트를 사용하세요.',
            tipNoHevc: '4K HDR에는 하드웨어 HEVC 10비트 디코딩이 필요한데 이 PC에서 지원이 확인되지 않아 1080p로 재생합니다. 그래픽 드라이버를 업데이트하거나 Microsoft Store에서 "HEVC 비디오 확장"을 설치하세요.',
            tipHdrOff: '4K를 HDR로 보려면 Windows에서 HDR을 켜세요: 설정 → 시스템 → 디스플레이 → HDR 사용.',
            tipOutput: '그래픽 카드가 Disney+의 출력 보호를 통과하지 못해 720p로 재생합니다.',
            tipUhdCrash: '4K HDR 재생을 시작할 때 그래픽 드라이버가 중단되었거나 PC가 응답하지 않아 1080p로 전환했습니다.',
            tipUseIgpu: 'CPU에 Intel 내장 그래픽이 있다면 모니터를 메인보드의 영상 출력에 연결하세요.',
            tipIgpuHere: '이 PC에는 Intel 내장 그래픽도 있습니다. 사용하려면 모니터를 메인보드의 영상 출력에 연결하세요. 노트북에서는 그래픽 모드를 하이브리드로 바꾸세요.',
        },
        es: {
            ...LATIN_SIZES,
            'font.sans': 'Sans serif', 'font.light': 'Sans serif fina', 'font.kai': 'Manuscrita', 'font.ming': 'Serif', 'font.notoSans': 'Noto Sans', 'font.notoSerif': 'Noto Serif',
            'color.white': 'Blanco', 'color.cream': 'Amarillo claro', 'color.yellow': 'Amarillo', 'color.blue': 'Azul claro', 'color.green': 'Verde claro', 'color.black': 'Negro',
            'edge.soft': 'Sombra suave', 'edge.drop': 'Sombra paralela', 'edge.outline': 'Contorno', 'edge.none': 'Ninguno',
            'background.none': 'Ninguno', 'background.dim': 'Semitransparente', 'background.solid': 'Opaco',
            'position.0': 'Bajo', 'position.1': 'Medio', 'position.2': 'Alto',
            text: 'Texto', background: 'Fondo', position: 'Posición', reset: 'Restablecer', bgOpacity: 'Opacidad del fondo',
            wide: 'Pantalla ancha', on: 'Activado', off: 'Desactivado',
            hqFellBackUhd: 'La tarjeta gráfica o su controlador no pudo reproducir el 4K HDR de Disney+; se usa 1080p.', hqFellBackFhd: 'Este PC no puede reproducir alta calidad; se usa la calidad predeterminada de Disney+.',
            wideOn: 'Pantalla ancha: activada ({scale}×)', wideOnLater: 'Pantalla ancha: activada (se aplica al reproducir)',
            wideOnNoZoom: 'Pantalla ancha: activada (esta ventana no necesita zoom)', wideOff: 'Pantalla ancha: desactivada',
            settingsName: 'Configuración', styleName: 'Estilo de los subtítulos',
            openHint: 'Durante la reproducción, abre {settings} (⚙) abajo a la derecha del reproductor → {style}.',
            speed: 'Velocidad de reproducción', normal: '(Normal)',
            helpKeys: 'Ctrl+Shift+S  {style}\nCtrl+Shift+W  {wide}\nF11  Pantalla completa    F5  Recargar    F1  Ayuda',
            tipNoPlayReady: 'Disney+ solo supera su calidad predeterminada (hasta 720p) con DRM por hardware (PlayReady SL3000), que no se ha detectado en este PC. Si la gráfica lo admite, cierra la aplicación por completo y vuelve a abrirla.',
            tipNoHdcp: 'La conexión de la pantalla no informa HDCP, así que Disney+ se reproduce en su calidad predeterminada (hasta 720p). Lo causan el escritorio remoto, las capturadoras, los divisores y algunos docks: conecta el monitor directamente al PC.',
            tipNoHdcp22: '4K HDR requiere HDCP 2.2 en la conexión de la pantalla, así que se usa 1080p. Usa un monitor, un cable y un puerto compatibles con HDCP 2.2.',
            tipNoHevc: '4K HDR requiere decodificación HEVC de 10 bits por hardware y este PC no la indica, así que se usa 1080p. Actualiza el controlador gráfico o instala «Extensiones de vídeo HEVC» desde Microsoft Store.',
            tipHdrOff: 'Para ver 4K en HDR, activa HDR en Windows: Configuración → Sistema → Pantalla → Usar HDR.',
            tipOutput: 'La tarjeta gráfica no superó la protección de salida de Disney+, así que se reproduce a 720p.',
            tipUhdCrash: 'Al iniciar 4K HDR, el controlador gráfico falló o el PC dejó de responder, así que se reproduce a 1080p.',
            tipUseIgpu: 'Si tu CPU tiene gráficos integrados Intel, conecta el monitor a la salida de vídeo de la placa base.',
            tipIgpuHere: 'Este PC también tiene gráficos Intel. Para usarlos, conecta el monitor a la salida de vídeo de la placa base; en un portátil, pon el modo de gráficos en híbrido.',
        },
        fr: {
            ...LATIN_SIZES,
            'font.sans': 'Sans empattement', 'font.light': 'Sans empattement fin', 'font.kai': 'Manuscrite', 'font.ming': 'Avec empattement', 'font.notoSans': 'Noto Sans', 'font.notoSerif': 'Noto Serif',
            'color.white': 'Blanc', 'color.cream': 'Jaune clair', 'color.yellow': 'Jaune', 'color.blue': 'Bleu clair', 'color.green': 'Vert clair', 'color.black': 'Noir',
            'edge.soft': 'Ombre douce', 'edge.drop': 'Ombre portée', 'edge.outline': 'Contour', 'edge.none': 'Aucun',
            'background.none': 'Aucun', 'background.dim': 'Semi-transparent', 'background.solid': 'Opaque',
            'position.0': 'Bas', 'position.1': 'Moyen', 'position.2': 'Haut',
            text: 'Texte', background: 'Arrière-plan', position: 'Position', reset: 'Réinitialiser', bgOpacity: 'Opacité de l’arrière-plan',
            wide: 'Remplissage grand écran', on: 'Activé', off: 'Désactivé',
            hqFellBackUhd: 'La carte graphique ou son pilote n’a pas pu lire la 4K HDR de Disney+ ; la 1080p est utilisée.', hqFellBackFhd: 'Ce PC ne peut pas lire la haute qualité ; la qualité par défaut de Disney+ est utilisée.',
            wideOn: 'Remplissage grand écran : activé ({scale}×)', wideOnLater: 'Remplissage grand écran : activé (appliqué à la lecture)',
            wideOnNoZoom: 'Remplissage grand écran : activé (aucun zoom nécessaire)', wideOff: 'Remplissage grand écran : désactivé',
            settingsName: 'Paramètres', styleName: 'Style des sous-titres',
            openHint: 'Pendant la lecture, ouvrez {settings} (⚙) en bas à droite du lecteur → {style}.',
            speed: 'Vitesse de lecture', normal: '(Normale)',
            helpKeys: 'Ctrl+Shift+S  {style}\nCtrl+Shift+W  {wide}\nF11  Plein écran    F5  Actualiser    F1  Aide',
            tipNoPlayReady: 'Disney+ ne dépasse sa qualité par défaut (jusqu’à 720p) qu’avec un DRM matériel (PlayReady SL3000), qui n’a pas été détecté sur ce PC. Si la carte graphique le prend en charge, fermez complètement l’application, puis rouvrez-la.',
            tipNoHdcp: 'La connexion de l’écran ne signale pas de HDCP : Disney+ est lu dans sa qualité par défaut (jusqu’à 720p). Le bureau à distance, les cartes d’acquisition, les répartiteurs et certaines stations d’accueil en sont la cause : branchez l’écran directement sur le PC.',
            tipNoHdcp22: 'La 4K HDR exige le HDCP 2.2 sur la connexion de l’écran ; la 1080p est utilisée. Utilisez un écran, un câble et un port compatibles HDCP 2.2.',
            tipNoHevc: 'La 4K HDR exige un décodage HEVC 10 bits matériel que ce PC ne signale pas ; la 1080p est utilisée. Mettez à jour le pilote graphique ou installez « Extensions vidéo HEVC » depuis le Microsoft Store.',
            tipHdrOff: 'Pour voir la 4K en HDR, activez le HDR dans Windows : Paramètres → Système → Écran → Utiliser HDR.',
            tipOutput: 'La carte graphique n’a pas passé la protection de sortie de Disney+ : la lecture se fait en 720p.',
            tipUhdCrash: 'Au démarrage de la 4K HDR, le pilote graphique a planté ou le PC a cessé de répondre : la lecture se fait en 1080p.',
            tipUseIgpu: 'Si votre processeur a une puce graphique Intel intégrée, branchez l’écran sur la sortie vidéo de la carte mère.',
            tipIgpuHere: 'Ce PC a aussi une puce graphique Intel. Pour l’utiliser, branchez l’écran sur la sortie vidéo de la carte mère ; sur un portable, passez le mode graphique en hybride.',
        },
        de: {
            ...LATIN_SIZES,
            'font.sans': 'Serifenlos', 'font.light': 'Serifenlos dünn', 'font.kai': 'Handschrift', 'font.ming': 'Serifen', 'font.notoSans': 'Noto Sans', 'font.notoSerif': 'Noto Serif',
            'color.white': 'Weiß', 'color.cream': 'Hellgelb', 'color.yellow': 'Gelb', 'color.blue': 'Hellblau', 'color.green': 'Hellgrün', 'color.black': 'Schwarz',
            'edge.soft': 'Weicher Schatten', 'edge.drop': 'Schlagschatten', 'edge.outline': 'Kontur', 'edge.none': 'Keiner',
            'background.none': 'Kein', 'background.dim': 'Halbtransparent', 'background.solid': 'Deckend',
            'position.0': 'Tief', 'position.1': 'Mittel', 'position.2': 'Hoch',
            text: 'Text', background: 'Hintergrund', position: 'Position', reset: 'Zurücksetzen', bgOpacity: 'Hintergrund-Deckkraft',
            wide: 'Breitbild füllen', on: 'Ein', off: 'Aus',
            hqFellBackUhd: 'Die Grafikkarte oder ihr Treiber konnte das 4K HDR von Disney+ nicht abspielen; es wird 1080p verwendet.', hqFellBackFhd: 'Dieser PC kann keine hohe Qualität abspielen; es wird die Standardqualität von Disney+ verwendet.',
            wideOn: 'Breitbild füllen: ein ({scale}×)', wideOnLater: 'Breitbild füllen: ein (gilt bei Wiedergabe)',
            wideOnNoZoom: 'Breitbild füllen: ein (für dieses Fenster nicht nötig)', wideOff: 'Breitbild füllen: aus',
            settingsName: 'Einstellungen', styleName: 'Untertitel-Stil',
            openHint: 'Während der Wiedergabe unten rechts im Player {settings} (⚙) → {style} öffnen.',
            speed: 'Wiedergabegeschwindigkeit', normal: '(Normal)',
            helpKeys: 'Ctrl+Shift+S  {style}\nCtrl+Shift+W  {wide}\nF11  Vollbild    F5  Neu laden    F1  Hilfe',
            tipNoPlayReady: 'Disney+ liefert mehr als die Standardqualität (bis 720p) nur mit Hardware-DRM (PlayReady SL3000), das auf diesem PC nicht erkannt wurde. Wenn die Grafik es unterstützt, schließe die App vollständig und öffne sie erneut.',
            tipNoHdcp: 'Die Bildschirmverbindung meldet kein HDCP, daher spielt Disney+ in Standardqualität (bis 720p). Ursache sind Remotedesktop, Capture-Karten, Splitter und manche Docks: Schließe den Monitor direkt an den PC an.',
            tipNoHdcp22: '4K HDR braucht HDCP 2.2 auf der Bildschirmverbindung, daher wird 1080p verwendet. Verwende Monitor, Kabel und Anschluss mit HDCP 2.2.',
            tipNoHevc: '4K HDR braucht HEVC-10-Bit-Hardwaredecodierung, die dieser PC nicht meldet, daher wird 1080p verwendet. Aktualisiere den Grafiktreiber oder installiere „HEVC-Videoerweiterungen“ aus dem Microsoft Store.',
            tipHdrOff: 'Um 4K in HDR zu sehen, aktiviere HDR in Windows: Einstellungen → System → Bildschirm → HDR verwenden.',
            tipOutput: 'Die Grafikkarte hat den Ausgabeschutz von Disney+ nicht bestanden, daher wird 720p abgespielt.',
            tipUhdCrash: 'Beim Start von 4K HDR ist der Grafiktreiber abgestürzt oder der PC hat nicht mehr reagiert, daher wird 1080p abgespielt.',
            tipUseIgpu: 'Hat dein Prozessor eine integrierte Intel-Grafik, schließe den Monitor an den Videoausgang des Mainboards an.',
            tipIgpuHere: 'Dieser PC hat auch eine Intel-Grafik. Um sie zu nutzen, schließe den Monitor an den Videoausgang des Mainboards an; stelle bei einem Laptop den Grafikmodus auf Hybrid.',
        },
        it: {
            ...LATIN_SIZES,
            'font.sans': 'Senza grazie', 'font.light': 'Senza grazie sottile', 'font.kai': 'Corsivo', 'font.ming': 'Con grazie', 'font.notoSans': 'Noto Sans', 'font.notoSerif': 'Noto Serif',
            'color.white': 'Bianco', 'color.cream': 'Giallo chiaro', 'color.yellow': 'Giallo', 'color.blue': 'Azzurro', 'color.green': 'Verde chiaro', 'color.black': 'Nero',
            'edge.soft': 'Ombra morbida', 'edge.drop': 'Ombra proiettata', 'edge.outline': 'Contorno', 'edge.none': 'Nessuno',
            'background.none': 'Nessuno', 'background.dim': 'Semitrasparente', 'background.solid': 'Opaco',
            'position.0': 'Basso', 'position.1': 'Medio', 'position.2': 'Alto',
            text: 'Testo', background: 'Sfondo', position: 'Posizione', reset: 'Reimposta', bgOpacity: 'Opacità dello sfondo',
            wide: 'Riempimento widescreen', on: 'Attivo', off: 'Disattivato',
            hqFellBackUhd: 'La scheda grafica o il suo driver non è riuscito a riprodurre il 4K HDR di Disney+: viene usato il 1080p.', hqFellBackFhd: 'Questo PC non può riprodurre l’alta qualità: viene usata la qualità predefinita di Disney+.',
            wideOn: 'Riempimento widescreen: attivo ({scale}×)', wideOnLater: 'Riempimento widescreen: attivo (si applica durante la riproduzione)',
            wideOnNoZoom: 'Riempimento widescreen: attivo (questa finestra non richiede zoom)', wideOff: 'Riempimento widescreen: disattivato',
            settingsName: 'Impostazioni', styleName: 'Stile sottotitoli',
            openHint: 'Durante la riproduzione, apri {settings} (⚙) in basso a destra nel player → {style}.',
            speed: 'Velocità di riproduzione', normal: '(Normale)',
            helpKeys: 'Ctrl+Shift+S  {style}\nCtrl+Shift+W  {wide}\nF11  Schermo intero    F5  Ricarica    F1  Guida',
            tipNoPlayReady: 'Disney+ supera la qualità predefinita (fino a 720p) solo con il DRM hardware (PlayReady SL3000), che non è stato rilevato su questo PC. Se la grafica lo supporta, chiudi completamente l’app e riaprila.',
            tipNoHdcp: 'La connessione dello schermo non segnala l’HDCP, quindi Disney+ viene riprodotto nella qualità predefinita (fino a 720p). La causa sono desktop remoto, schede di acquisizione, splitter e alcune docking station: collega il monitor direttamente al PC.',
            tipNoHdcp22: 'Il 4K HDR richiede l’HDCP 2.2 sulla connessione dello schermo, quindi viene usato il 1080p. Usa monitor, cavo e porta compatibili con HDCP 2.2.',
            tipNoHevc: 'Il 4K HDR richiede la decodifica hardware HEVC a 10 bit, che questo PC non segnala, quindi viene usato il 1080p. Aggiorna il driver grafico o installa “Estensioni video HEVC” dal Microsoft Store.',
            tipHdrOff: 'Per vedere il 4K in HDR, attiva l’HDR in Windows: Impostazioni → Sistema → Schermo → Usa HDR.',
            tipOutput: 'La scheda grafica non ha superato la protezione dell’uscita di Disney+, quindi la riproduzione è a 720p.',
            tipUhdCrash: 'All’avvio del 4K HDR il driver grafico si è bloccato o il PC ha smesso di rispondere, quindi la riproduzione è a 1080p.',
            tipUseIgpu: 'Se il processore ha la grafica integrata Intel, collega il monitor all’uscita video della scheda madre.',
            tipIgpuHere: 'Questo PC ha anche la grafica Intel. Per usarla, collega il monitor all’uscita video della scheda madre; su un portatile, imposta la modalità grafica ibrida.',
        },
        'pt-BR': {
            ...LATIN_SIZES,
            'font.sans': 'Sem serifa', 'font.light': 'Sem serifa fina', 'font.kai': 'Manuscrita', 'font.ming': 'Com serifa', 'font.notoSans': 'Noto Sans', 'font.notoSerif': 'Noto Serif',
            'color.white': 'Branco', 'color.cream': 'Amarelo-claro', 'color.yellow': 'Amarelo', 'color.blue': 'Azul-claro', 'color.green': 'Verde-claro', 'color.black': 'Preto',
            'edge.soft': 'Sombra suave', 'edge.drop': 'Sombra projetada', 'edge.outline': 'Contorno', 'edge.none': 'Nenhum',
            'background.none': 'Nenhum', 'background.dim': 'Semitransparente', 'background.solid': 'Opaco',
            'position.0': 'Baixo', 'position.1': 'Médio', 'position.2': 'Alto',
            text: 'Texto', background: 'Fundo', position: 'Posição', reset: 'Redefinir', bgOpacity: 'Opacidade do fundo',
            wide: 'Preenchimento widescreen', on: 'Ativado', off: 'Desativado',
            hqFellBackUhd: 'A placa de vídeo ou o driver não conseguiu reproduzir o 4K HDR do Disney+; será usado 1080p.', hqFellBackFhd: 'Este PC não consegue reproduzir alta qualidade; será usada a qualidade padrão do Disney+.',
            wideOn: 'Preenchimento widescreen: ativado ({scale}×)', wideOnLater: 'Preenchimento widescreen: ativado (aplicado ao reproduzir)',
            wideOnNoZoom: 'Preenchimento widescreen: ativado (esta janela não precisa de zoom)', wideOff: 'Preenchimento widescreen: desativado',
            settingsName: 'Configurações', styleName: 'Estilo das legendas',
            openHint: 'Durante a reprodução, abra {settings} (⚙) no canto inferior direito do player → {style}.',
            speed: 'Velocidade de reprodução', normal: '(Normal)',
            helpKeys: 'Ctrl+Shift+S  {style}\nCtrl+Shift+W  {wide}\nF11  Tela cheia    F5  Recarregar    F1  Ajuda',
            tipNoPlayReady: 'O Disney+ só passa da qualidade padrão (até 720p) com DRM por hardware (PlayReady SL3000), que não foi detectado neste PC. Se a placa de vídeo for compatível, feche o aplicativo por completo e abra-o de novo.',
            tipNoHdcp: 'A conexão da tela não informa HDCP, então o Disney+ reproduz na qualidade padrão (até 720p). Isso acontece com área de trabalho remota, placas de captura, divisores e algumas docks: conecte o monitor diretamente ao PC.',
            tipNoHdcp22: '4K HDR exige HDCP 2.2 na conexão da tela, então é usado 1080p. Use monitor, cabo e porta compatíveis com HDCP 2.2.',
            tipNoHevc: '4K HDR exige decodificação HEVC de 10 bits por hardware, que este PC não informa, então é usado 1080p. Atualize o driver de vídeo ou instale "Extensões de Vídeo HEVC" na Microsoft Store.',
            tipHdrOff: 'Para ver 4K em HDR, ative o HDR no Windows: Configurações → Sistema → Tela → Usar HDR.',
            tipOutput: 'A placa de vídeo não passou na proteção de saída do Disney+, então a reprodução é em 720p.',
            tipUhdCrash: 'Ao iniciar o 4K HDR, o driver de vídeo travou ou o PC parou de responder, então a reprodução é em 1080p.',
            tipUseIgpu: 'Se o processador tiver vídeo integrado Intel, conecte o monitor à saída de vídeo da placa-mãe.',
            tipIgpuHere: 'Este PC também tem vídeo integrado Intel. Para usá-lo, conecte o monitor à saída de vídeo da placa-mãe; em um notebook, mude o modo gráfico para híbrido.',
        },
        'pt-PT': {
            ...LATIN_SIZES,
            'font.sans': 'Sem serifa', 'font.light': 'Sem serifa fina', 'font.kai': 'Manuscrita', 'font.ming': 'Com serifa', 'font.notoSans': 'Noto Sans', 'font.notoSerif': 'Noto Serif',
            'color.white': 'Branco', 'color.cream': 'Amarelo-claro', 'color.yellow': 'Amarelo', 'color.blue': 'Azul-claro', 'color.green': 'Verde-claro', 'color.black': 'Preto',
            'edge.soft': 'Sombra suave', 'edge.drop': 'Sombra projetada', 'edge.outline': 'Contorno', 'edge.none': 'Nenhum',
            'background.none': 'Nenhum', 'background.dim': 'Semitransparente', 'background.solid': 'Opaco',
            'position.0': 'Baixo', 'position.1': 'Médio', 'position.2': 'Alto',
            text: 'Texto', background: 'Fundo', position: 'Posição', reset: 'Repor', bgOpacity: 'Opacidade do fundo',
            wide: 'Preenchimento de ecrã panorâmico', on: 'Ativado', off: 'Desativado',
            hqFellBackUhd: 'A placa gráfica ou o seu controlador não conseguiu reproduzir o 4K HDR do Disney+; é utilizado 1080p.', hqFellBackFhd: 'Este PC não consegue reproduzir alta qualidade; é utilizada a qualidade predefinida do Disney+.',
            wideOn: 'Preenchimento de ecrã panorâmico: ativado ({scale}×)', wideOnLater: 'Preenchimento de ecrã panorâmico: ativado (aplicado na reprodução)',
            wideOnNoZoom: 'Preenchimento de ecrã panorâmico: ativado (esta janela não precisa de zoom)', wideOff: 'Preenchimento de ecrã panorâmico: desativado',
            settingsName: 'Definições', styleName: 'Estilo das legendas',
            openHint: 'Durante a reprodução, abra {settings} (⚙) no canto inferior direito do leitor → {style}.',
            speed: 'Velocidade de reprodução', normal: '(Normal)',
            helpKeys: 'Ctrl+Shift+S  {style}\nCtrl+Shift+W  {wide}\nF11  Ecrã inteiro    F5  Recarregar    F1  Ajuda',
            tipNoPlayReady: 'O Disney+ só ultrapassa a qualidade predefinida (até 720p) com DRM por hardware (PlayReady SL3000), que não foi detetado neste PC. Se a placa gráfica o suportar, feche a aplicação por completo e volte a abri-la.',
            tipNoHdcp: 'A ligação do ecrã não indica HDCP, por isso o Disney+ é reproduzido na qualidade predefinida (até 720p). Isto acontece com o ambiente de trabalho remoto, placas de captura, divisores e algumas docks: ligue o monitor diretamente ao PC.',
            tipNoHdcp22: 'O 4K HDR exige HDCP 2.2 na ligação do ecrã, por isso é utilizado 1080p. Utilize um monitor, um cabo e uma porta compatíveis com HDCP 2.2.',
            tipNoHevc: 'O 4K HDR exige descodificação HEVC de 10 bits por hardware, que este PC não indica, por isso é utilizado 1080p. Atualize o controlador gráfico ou instale "Extensões de Vídeo HEVC" a partir da Microsoft Store.',
            tipHdrOff: 'Para ver 4K em HDR, ative o HDR no Windows: Definições → Sistema → Ecrã → Utilizar HDR.',
            tipOutput: 'A placa gráfica não passou na proteção de saída do Disney+, por isso a reprodução é em 720p.',
            tipUhdCrash: 'Ao iniciar o 4K HDR, o controlador gráfico falhou ou o PC deixou de responder, por isso a reprodução é em 1080p.',
            tipUseIgpu: 'Se o processador tiver gráficos integrados Intel, ligue o monitor à saída de vídeo da motherboard.',
            tipIgpuHere: 'Este PC também tem gráficos Intel. Para os utilizar, ligue o monitor à saída de vídeo da motherboard; num portátil, mude o modo gráfico para híbrido.',
        },
        nl: {
            ...LATIN_SIZES,
            'font.sans': 'Schreefloos', 'font.light': 'Schreefloos dun', 'font.kai': 'Handschrift', 'font.ming': 'Schreef', 'font.notoSans': 'Noto Sans', 'font.notoSerif': 'Noto Serif',
            'color.white': 'Wit', 'color.cream': 'Lichtgeel', 'color.yellow': 'Geel', 'color.blue': 'Lichtblauw', 'color.green': 'Lichtgroen', 'color.black': 'Zwart',
            'edge.soft': 'Zachte schaduw', 'edge.drop': 'Slagschaduw', 'edge.outline': 'Omlijning', 'edge.none': 'Geen',
            'background.none': 'Geen', 'background.dim': 'Halfdoorzichtig', 'background.solid': 'Dekkend',
            'position.0': 'Laag', 'position.1': 'Midden', 'position.2': 'Hoog',
            text: 'Tekst', background: 'Achtergrond', position: 'Positie', reset: 'Resetten', bgOpacity: 'Dekking achtergrond',
            wide: 'Breedbeeld vullen', on: 'Aan', off: 'Uit',
            hqFellBackUhd: 'De grafische kaart of het stuurprogramma kon de 4K HDR van Disney+ niet afspelen; 1080p wordt gebruikt.', hqFellBackFhd: 'Deze pc kan geen hoge kwaliteit afspelen; de standaardkwaliteit van Disney+ wordt gebruikt.',
            wideOn: 'Breedbeeld vullen: aan ({scale}×)', wideOnLater: 'Breedbeeld vullen: aan (wordt toegepast bij afspelen)',
            wideOnNoZoom: 'Breedbeeld vullen: aan (dit venster hoeft niet te zoomen)', wideOff: 'Breedbeeld vullen: uit',
            settingsName: 'Instellingen', styleName: 'Styling ondertiteling',
            openHint: 'Open tijdens het afspelen {settings} (⚙) rechtsonder in de speler → {style}.',
            speed: 'Afspeelsnelheid', normal: '(Normaal)',
            helpKeys: 'Ctrl+Shift+S  {style}\nCtrl+Shift+W  {wide}\nF11  Volledig scherm    F5  Opnieuw laden    F1  Help',
            tipNoPlayReady: 'Disney+ gaat alleen boven de standaardkwaliteit (tot 720p) met hardware-DRM (PlayReady SL3000), en dat is op deze pc niet gedetecteerd. Ondersteunt de grafische kaart het wel, sluit de app dan volledig af en open hem opnieuw.',
            tipNoHdcp: 'De beeldschermverbinding meldt geen HDCP, dus Disney+ speelt af in de standaardkwaliteit (tot 720p). Dit komt door extern bureaublad, capturekaarten, splitters en sommige docks: sluit de monitor rechtstreeks op de pc aan.',
            tipNoHdcp22: '4K HDR vereist HDCP 2.2 op de beeldschermverbinding, dus 1080p wordt gebruikt. Gebruik een monitor, kabel en poort met HDCP 2.2.',
            tipNoHevc: '4K HDR vereist hardwarematige HEVC-decodering in 10 bit, die deze pc niet meldt, dus 1080p wordt gebruikt. Werk het grafische stuurprogramma bij of installeer "HEVC-video-uitbreidingen" uit de Microsoft Store.',
            tipHdrOff: 'Zet HDR aan in Windows om 4K in HDR te zien: Instellingen → Systeem → Beeldscherm → HDR gebruiken.',
            tipOutput: 'De grafische kaart kwam niet door de uitvoerbeveiliging van Disney+, dus er wordt in 720p afgespeeld.',
            tipUhdCrash: 'Bij het starten van 4K HDR crashte het grafische stuurprogramma of reageerde de pc niet meer, dus er wordt in 1080p afgespeeld.',
            tipUseIgpu: 'Heeft je processor geïntegreerde Intel-graphics, sluit de monitor dan aan op de video-uitgang van het moederbord.',
            tipIgpuHere: 'Deze pc heeft ook Intel-graphics. Sluit de monitor aan op de video-uitgang van het moederbord om die te gebruiken; zet op een laptop de grafische modus op hybride.',
        },
        pl: {
            ...LATIN_SIZES,
            'font.sans': 'Bezszeryfowa', 'font.light': 'Bezszeryfowa cienka', 'font.kai': 'Odręczna', 'font.ming': 'Szeryfowa', 'font.notoSans': 'Noto Sans', 'font.notoSerif': 'Noto Serif',
            'color.white': 'Biały', 'color.cream': 'Jasnożółty', 'color.yellow': 'Żółty', 'color.blue': 'Jasnoniebieski', 'color.green': 'Jasnozielony', 'color.black': 'Czarny',
            'edge.soft': 'Miękki cień', 'edge.drop': 'Cień rzucany', 'edge.outline': 'Obrys', 'edge.none': 'Brak',
            'background.none': 'Brak', 'background.dim': 'Półprzezroczyste', 'background.solid': 'Nieprzezroczyste',
            'position.0': 'Nisko', 'position.1': 'Środek', 'position.2': 'Wysoko',
            text: 'Tekst', background: 'Tło', position: 'Położenie', reset: 'Resetuj', bgOpacity: 'Krycie tła',
            wide: 'Wypełnienie panoramiczne', on: 'Wł.', off: 'Wył.',
            hqFellBackUhd: 'Karta graficzna lub jej sterownik nie zdołały odtworzyć 4K HDR z Disney+; używana jest rozdzielczość 1080p.', hqFellBackFhd: 'Ten komputer nie może odtwarzać wysokiej jakości; używana jest domyślna jakość Disney+.',
            wideOn: 'Wypełnienie panoramiczne: wł. ({scale}×)', wideOnLater: 'Wypełnienie panoramiczne: wł. (zostanie zastosowane podczas odtwarzania)',
            wideOnNoZoom: 'Wypełnienie panoramiczne: wł. (to okno nie wymaga powiększenia)', wideOff: 'Wypełnienie panoramiczne: wył.',
            settingsName: 'Ustawienia', styleName: 'Styl napisów',
            openHint: 'Podczas odtwarzania otwórz {settings} (⚙) w prawym dolnym rogu odtwarzacza → {style}.',
            speed: 'Szybkość odtwarzania', normal: '(Normalna)',
            helpKeys: 'Ctrl+Shift+S  {style}\nCtrl+Shift+W  {wide}\nF11  Pełny ekran    F5  Odśwież    F1  Pomoc',
            tipNoPlayReady: 'Disney+ przekracza domyślną jakość (do 720p) tylko ze sprzętowym DRM (PlayReady SL3000), którego nie wykryto na tym komputerze. Jeśli karta graficzna go obsługuje, całkowicie zamknij aplikację i otwórz ją ponownie.',
            tipNoHdcp: 'Połączenie z ekranem nie zgłasza HDCP, więc Disney+ odtwarza w domyślnej jakości (do 720p). Powodują to pulpit zdalny, karty przechwytujące, rozgałęźniki i niektóre stacje dokujące: podłącz monitor bezpośrednio do komputera.',
            tipNoHdcp22: '4K HDR wymaga HDCP 2.2 na połączeniu z ekranem, więc używana jest rozdzielczość 1080p. Użyj monitora, kabla i portu obsługujących HDCP 2.2.',
            tipNoHevc: '4K HDR wymaga sprzętowego dekodowania HEVC 10-bit, którego ten komputer nie zgłasza, więc używana jest rozdzielczość 1080p. Zaktualizuj sterownik grafiki lub zainstaluj „Rozszerzenia wideo HEVC” ze sklepu Microsoft Store.',
            tipHdrOff: 'Aby oglądać 4K w HDR, włącz HDR w systemie Windows: Ustawienia → System → Ekran → Użyj HDR.',
            tipOutput: 'Karta graficzna nie przeszła ochrony wyjścia Disney+, więc odtwarzanie odbywa się w 720p.',
            tipUhdCrash: 'Przy uruchamianiu 4K HDR sterownik grafiki uległ awarii lub komputer przestał odpowiadać, więc odtwarzanie odbywa się w 1080p.',
            tipUseIgpu: 'Jeśli procesor ma zintegrowaną grafikę Intel, podłącz monitor do wyjścia wideo płyty głównej.',
            tipIgpuHere: 'Ten komputer ma też grafikę Intel. Aby jej użyć, podłącz monitor do wyjścia wideo płyty głównej; w laptopie ustaw hybrydowy tryb grafiki.',
        },
        tr: {
            ...LATIN_SIZES,
            'font.sans': 'Sans serif', 'font.light': 'İnce sans serif', 'font.kai': 'El yazısı', 'font.ming': 'Serif', 'font.notoSans': 'Noto Sans', 'font.notoSerif': 'Noto Serif',
            'color.white': 'Beyaz', 'color.cream': 'Açık sarı', 'color.yellow': 'Sarı', 'color.blue': 'Açık mavi', 'color.green': 'Açık yeşil', 'color.black': 'Siyah',
            'edge.soft': 'Yumuşak gölge', 'edge.drop': 'Alt gölge', 'edge.outline': 'Kontur', 'edge.none': 'Yok',
            'background.none': 'Yok', 'background.dim': 'Yarı saydam', 'background.solid': 'Opak',
            'position.0': 'Alt', 'position.1': 'Orta', 'position.2': 'Üst',
            text: 'Metin', background: 'Arka plan', position: 'Konum', reset: 'Sıfırla', bgOpacity: 'Arka plan opaklığı',
            wide: 'Geniş ekranı doldur', on: 'Açık', off: 'Kapalı',
            hqFellBackUhd: 'Ekran kartı veya sürücüsü Disney+’ın 4K HDR görüntüsünü oynatamadı; 1080p kullanılıyor.', hqFellBackFhd: 'Bu bilgisayar yüksek kaliteyi oynatamıyor; Disney+’ın varsayılan kalitesi kullanılıyor.',
            wideOn: 'Geniş ekranı doldur: açık ({scale}×)', wideOnLater: 'Geniş ekranı doldur: açık (oynatırken uygulanır)',
            wideOnNoZoom: 'Geniş ekranı doldur: açık (bu pencere için yakınlaştırma gerekmiyor)', wideOff: 'Geniş ekranı doldur: kapalı',
            settingsName: 'Ayarlar', styleName: 'Alt Yazı Stili',
            openHint: 'Oynatma sırasında oynatıcının sağ altındaki {settings} (⚙) → {style} bölümünü açın.',
            speed: 'Oynatma hızı', normal: '(Normal)',
            helpKeys: 'Ctrl+Shift+S  {style}\nCtrl+Shift+W  {wide}\nF11  Tam ekran    F5  Yenile    F1  Yardım',
            tipNoPlayReady: 'Disney+ varsayılan kalitenin (720p’ye kadar) üstüne yalnızca donanım DRM’siyle (PlayReady SL3000) çıkar; bu bilgisayarda donanım DRM’si algılanmadı. Grafik birimi destekliyorsa uygulamayı tamamen kapatıp yeniden açın.',
            tipNoHdcp: 'Ekran bağlantısı HDCP bildirmiyor, bu yüzden Disney+ varsayılan kalitede (720p’ye kadar) oynatılıyor. Uzak masaüstü, yakalama kartları, çoklayıcılar ve bazı yerleştirme istasyonları buna yol açar: monitörü doğrudan bilgisayara bağlayın.',
            tipNoHdcp22: '4K HDR için ekran bağlantısında HDCP 2.2 gerekir, bu yüzden 1080p kullanılıyor. HDCP 2.2 destekli monitör, kablo ve bağlantı noktası kullanın.',
            tipNoHevc: '4K HDR için donanımla HEVC 10 bit kod çözme gerekir ve bu bilgisayar bunu bildirmiyor, bu yüzden 1080p kullanılıyor. Grafik sürücüsünü güncelleyin veya Microsoft Store’dan "HEVC Video Uzantıları"nı yükleyin.',
            tipHdrOff: '4K’yı HDR olarak görmek için Windows’ta HDR’yi açın: Ayarlar → Sistem → Ekran → HDR kullan.',
            tipOutput: 'Ekran kartı Disney+’ın çıkış korumasını geçemedi, bu yüzden 720p oynatılıyor.',
            tipUhdCrash: '4K HDR başlatılırken ekran kartı sürücüsü çöktü veya bilgisayar yanıt vermeyi kesti, bu yüzden 1080p oynatılıyor.',
            tipUseIgpu: 'İşlemcinizde Intel dahili grafik varsa monitörü anakartın görüntü çıkışına bağlayın.',
            tipIgpuHere: 'Bu bilgisayarda Intel grafik de var. Kullanmak için monitörü anakartın görüntü çıkışına bağlayın; dizüstü bilgisayarda grafik modunu hibrit yapın.',
        },
        sv: {
            ...LATIN_SIZES,
            'font.sans': 'Sans serif', 'font.light': 'Tunn sans serif', 'font.kai': 'Handskrift', 'font.ming': 'Serif', 'font.notoSans': 'Noto Sans', 'font.notoSerif': 'Noto Serif',
            'color.white': 'Vit', 'color.cream': 'Ljusgul', 'color.yellow': 'Gul', 'color.blue': 'Ljusblå', 'color.green': 'Ljusgrön', 'color.black': 'Svart',
            'edge.soft': 'Mjuk skugga', 'edge.drop': 'Slagskugga', 'edge.outline': 'Kontur', 'edge.none': 'Ingen',
            'background.none': 'Ingen', 'background.dim': 'Halvgenomskinlig', 'background.solid': 'Täckande',
            'position.0': 'Låg', 'position.1': 'Mitten', 'position.2': 'Hög',
            text: 'Text', background: 'Bakgrund', position: 'Position', reset: 'Återställ', bgOpacity: 'Bakgrundens opacitet',
            wide: 'Fyll bredbild', on: 'På', off: 'Av',
            hqFellBackUhd: 'Grafikkortet eller dess drivrutin kunde inte spela upp Disney+ i 4K HDR, så 1080p används.', hqFellBackFhd: 'Den här datorn kan inte spela upp hög kvalitet, så Disney+ standardkvalitet används.',
            wideOn: 'Fyll bredbild: på ({scale}×)', wideOnLater: 'Fyll bredbild: på (tillämpas vid uppspelning)',
            wideOnNoZoom: 'Fyll bredbild: på (det här fönstret behöver ingen zoom)', wideOff: 'Fyll bredbild: av',
            settingsName: 'Inställningar', styleName: 'Undertexternas utseende',
            openHint: 'Öppna {settings} (⚙) längst ned till höger i spelaren under uppspelning → {style}.',
            speed: 'Uppspelningshastighet', normal: '(Normal)',
            helpKeys: 'Ctrl+Shift+S  {style}\nCtrl+Shift+W  {wide}\nF11  Helskärm    F5  Läs in igen    F1  Hjälp',
            tipNoPlayReady: 'Disney+ ger högre än standardkvalitet (upp till 720p) bara med hårdvaru-DRM (PlayReady SL3000), som inte hittades på den här datorn. Om grafiken har stöd för det stänger du appen helt och öppnar den igen.',
            tipNoHdcp: 'Skärmanslutningen rapporterar ingen HDCP, så Disney+ spelas upp i standardkvalitet (upp till 720p). Fjärrskrivbord, inspelningskort, splitters och vissa dockor orsakar detta: anslut skärmen direkt till datorn.',
            tipNoHdcp22: '4K HDR kräver HDCP 2.2 på skärmanslutningen, så 1080p används. Använd skärm, kabel och port med stöd för HDCP 2.2.',
            tipNoHevc: '4K HDR kräver hårdvaruavkodning av HEVC i 10 bitar, vilket den här datorn inte rapporterar, så 1080p används. Uppdatera grafikdrivrutinen eller installera ”HEVC-videotillägg” från Microsoft Store.',
            tipHdrOff: 'Slå på HDR i Windows för att se 4K i HDR: Inställningar → System → Bildskärm → Använd HDR.',
            tipOutput: 'Grafikkortet klarade inte Disney+ utgångsskydd, så 720p spelas upp.',
            tipUhdCrash: 'När 4K HDR startade kraschade grafikdrivrutinen eller så slutade datorn svara, så 1080p spelas upp.',
            tipUseIgpu: 'Om processorn har integrerad Intel-grafik ansluter du skärmen till moderkortets videoutgång.',
            tipIgpuHere: 'Den här datorn har även Intel-grafik. Anslut skärmen till moderkortets videoutgång för att använda den; på en bärbar dator ställer du in grafikläget på hybrid.',
        },
        da: {
            ...LATIN_SIZES,
            'font.sans': 'Sans serif', 'font.light': 'Tynd sans serif', 'font.kai': 'Håndskrift', 'font.ming': 'Serif', 'font.notoSans': 'Noto Sans', 'font.notoSerif': 'Noto Serif',
            'color.white': 'Hvid', 'color.cream': 'Lysegul', 'color.yellow': 'Gul', 'color.blue': 'Lyseblå', 'color.green': 'Lysegrøn', 'color.black': 'Sort',
            'edge.soft': 'Blød skygge', 'edge.drop': 'Slagskygge', 'edge.outline': 'Kontur', 'edge.none': 'Ingen',
            'background.none': 'Ingen', 'background.dim': 'Halvgennemsigtig', 'background.solid': 'Uigennemsigtig',
            'position.0': 'Lav', 'position.1': 'Midt', 'position.2': 'Høj',
            text: 'Tekst', background: 'Baggrund', position: 'Placering', reset: 'Nulstil', bgOpacity: 'Baggrundens uigennemsigtighed',
            wide: 'Udfyld bredformat', on: 'Til', off: 'Fra',
            hqFellBackUhd: 'Grafikkortet eller dets driver kunne ikke afspille Disney+ i 4K HDR, så 1080p bruges.', hqFellBackFhd: 'Denne pc kan ikke afspille høj kvalitet, så Disney+’ standardkvalitet bruges.',
            wideOn: 'Udfyld bredformat: til ({scale}×)', wideOnLater: 'Udfyld bredformat: til (anvendes ved afspilning)',
            wideOnNoZoom: 'Udfyld bredformat: til (dette vindue skal ikke zoomes)', wideOff: 'Udfyld bredformat: fra',
            settingsName: 'Indstillinger', styleName: 'Underteksters udseende',
            openHint: 'Åbn {settings} (⚙) nederst til højre i afspilleren under afspilning → {style}.',
            speed: 'Afspilningshastighed', normal: '(Normal)',
            helpKeys: 'Ctrl+Shift+S  {style}\nCtrl+Shift+W  {wide}\nF11  Fuld skærm    F5  Genindlæs    F1  Hjælp',
            tipNoPlayReady: 'Disney+ giver kun mere end standardkvaliteten (op til 720p) med hardware-DRM (PlayReady SL3000), som ikke blev fundet på denne pc. Hvis grafikken understøtter det, skal du lukke appen helt og åbne den igen.',
            tipNoHdcp: 'Skærmforbindelsen rapporterer ikke HDCP, så Disney+ afspilles i standardkvalitet (op til 720p). Fjernskrivebord, capturekort, splittere og nogle docks er årsagen: tilslut skærmen direkte til pc’en.',
            tipNoHdcp22: '4K HDR kræver HDCP 2.2 på skærmforbindelsen, så 1080p bruges. Brug en skærm, et kabel og en port, der understøtter HDCP 2.2.',
            tipNoHevc: '4K HDR kræver hardwareafkodning af HEVC i 10 bit, som denne pc ikke rapporterer, så 1080p bruges. Opdater grafikdriveren, eller installer "HEVC-videoudvidelser" fra Microsoft Store.',
            tipHdrOff: 'Slå HDR til i Windows for at se 4K i HDR: Indstillinger → System → Skærm → Brug HDR.',
            tipOutput: 'Grafikkortet bestod ikke Disney+’ outputbeskyttelse, så der afspilles i 720p.',
            tipUhdCrash: 'Da 4K HDR startede, gik grafikdriveren ned, eller pc’en holdt op med at svare, så der afspilles i 1080p.',
            tipUseIgpu: 'Hvis processoren har integreret Intel-grafik, så tilslut skærmen til bundkortets videoudgang.',
            tipIgpuHere: 'Denne pc har også Intel-grafik. Tilslut skærmen til bundkortets videoudgang for at bruge den; på en bærbar skal du sætte grafiktilstanden til hybrid.',
        },
        no: {
            ...LATIN_SIZES,
            'font.sans': 'Sans serif', 'font.light': 'Tynn sans serif', 'font.kai': 'Håndskrift', 'font.ming': 'Serif', 'font.notoSans': 'Noto Sans', 'font.notoSerif': 'Noto Serif',
            'color.white': 'Hvit', 'color.cream': 'Lysegul', 'color.yellow': 'Gul', 'color.blue': 'Lyseblå', 'color.green': 'Lysegrønn', 'color.black': 'Svart',
            'edge.soft': 'Myk skygge', 'edge.drop': 'Slagskygge', 'edge.outline': 'Kontur', 'edge.none': 'Ingen',
            'background.none': 'Ingen', 'background.dim': 'Halvgjennomsiktig', 'background.solid': 'Ugjennomsiktig',
            'position.0': 'Lav', 'position.1': 'Midten', 'position.2': 'Høy',
            text: 'Tekst', background: 'Bakgrunn', position: 'Plassering', reset: 'Tilbakestill', bgOpacity: 'Bakgrunnens dekkevne',
            wide: 'Fyll bredformat', on: 'På', off: 'Av',
            hqFellBackUhd: 'Grafikkortet eller driveren kunne ikke spille av Disney+ i 4K HDR, så 1080p brukes.', hqFellBackFhd: 'Denne PC-en kan ikke spille av høy kvalitet, så standardkvaliteten til Disney+ brukes.',
            wideOn: 'Fyll bredformat: på ({scale}×)', wideOnLater: 'Fyll bredformat: på (brukes ved avspilling)',
            wideOnNoZoom: 'Fyll bredformat: på (dette vinduet trenger ikke zoom)', wideOff: 'Fyll bredformat: av',
            settingsName: 'Innstillinger', styleName: 'Styling av undertekster',
            openHint: 'Åpne {settings} (⚙) nederst til høyre i avspilleren under avspilling → {style}.',
            speed: 'Avspillingshastighet', normal: '(Normal)',
            helpKeys: 'Ctrl+Shift+S  {style}\nCtrl+Shift+W  {wide}\nF11  Fullskjerm    F5  Last inn på nytt    F1  Hjelp',
            tipNoPlayReady: 'Disney+ gir bare høyere enn standardkvalitet (opptil 720p) med maskinvare-DRM (PlayReady SL3000), som ikke ble funnet på denne PC-en. Hvis grafikken støtter det, lukker du appen helt og åpner den igjen.',
            tipNoHdcp: 'Skjermtilkoblingen rapporterer ikke HDCP, så Disney+ spilles av i standardkvalitet (opptil 720p). Eksternt skrivebord, opptakskort, splittere og enkelte dokker forårsaker dette: koble skjermen direkte til PC-en.',
            tipNoHdcp22: '4K HDR krever HDCP 2.2 på skjermtilkoblingen, så 1080p brukes. Bruk skjerm, kabel og port som støtter HDCP 2.2.',
            tipNoHevc: '4K HDR krever maskinvaredekoding av HEVC i 10 bit, som denne PC-en ikke rapporterer, så 1080p brukes. Oppdater grafikkdriveren eller installer «HEVC-videoutvidelser» fra Microsoft Store.',
            tipHdrOff: 'Slå på HDR i Windows for å se 4K i HDR: Innstillinger → System → Skjerm → Bruk HDR.',
            tipOutput: 'Grafikkortet besto ikke utgangsbeskyttelsen til Disney+, så det spilles av i 720p.',
            tipUhdCrash: 'Da 4K HDR startet, krasjet grafikkdriveren eller PC-en sluttet å svare, så det spilles av i 1080p.',
            tipUseIgpu: 'Hvis prosessoren har integrert Intel-grafikk, kobler du skjermen til hovedkortets videoutgang.',
            tipIgpuHere: 'Denne PC-en har også Intel-grafikk. Koble skjermen til hovedkortets videoutgang for å bruke den; på en bærbar PC setter du grafikkmodusen til hybrid.',
        },
        fi: {
            ...LATIN_SIZES,
            'font.sans': 'Sans serif', 'font.light': 'Ohut sans serif', 'font.kai': 'Käsiala', 'font.ming': 'Serif', 'font.notoSans': 'Noto Sans', 'font.notoSerif': 'Noto Serif',
            'color.white': 'Valkoinen', 'color.cream': 'Vaaleankeltainen', 'color.yellow': 'Keltainen', 'color.blue': 'Vaaleansininen', 'color.green': 'Vaaleanvihreä', 'color.black': 'Musta',
            'edge.soft': 'Pehmeä varjo', 'edge.drop': 'Pudotusvarjo', 'edge.outline': 'Ääriviiva', 'edge.none': 'Ei mitään',
            'background.none': 'Ei mitään', 'background.dim': 'Läpikuultava', 'background.solid': 'Peittävä',
            'position.0': 'Alhaalla', 'position.1': 'Keskellä', 'position.2': 'Ylhäällä',
            text: 'Teksti', background: 'Tausta', position: 'Sijainti', reset: 'Palauta', bgOpacity: 'Taustan peittävyys',
            wide: 'Laajakuvan täyttö', on: 'Päällä', off: 'Pois',
            hqFellBackUhd: 'Näytönohjain tai sen ajuri ei pystynyt toistamaan Disney+:n 4K HDR -kuvaa, joten käytetään 1080p:tä.', hqFellBackFhd: 'Tämä tietokone ei pysty toistamaan korkeaa laatua, joten käytetään Disney+:n oletuslaatua.',
            wideOn: 'Laajakuvan täyttö: päällä ({scale}×)', wideOnLater: 'Laajakuvan täyttö: päällä (otetaan käyttöön toiston aikana)',
            wideOnNoZoom: 'Laajakuvan täyttö: päällä (tätä ikkunaa ei tarvitse zoomata)', wideOff: 'Laajakuvan täyttö: pois',
            settingsName: 'Asetukset', styleName: 'Tekstityksen tyyli',
            openHint: 'Avaa toiston aikana soittimen oikeasta alakulmasta {settings} (⚙) → {style}.',
            speed: 'Toistonopeus', normal: '(Normaali)',
            helpKeys: 'Ctrl+Shift+S  {style}\nCtrl+Shift+W  {wide}\nF11  Koko näyttö    F5  Lataa uudelleen    F1  Ohje',
            tipNoPlayReady: 'Disney+ tarjoaa oletuslaatua (enintään 720p) parempaa kuvaa vain laitteistopohjaisella DRM:llä (PlayReady SL3000), jota ei havaittu tässä tietokoneessa. Jos näytönohjain tukee sitä, sulje sovellus kokonaan ja avaa se uudelleen.',
            tipNoHdcp: 'Näyttöliitäntä ei ilmoita HDCP:tä, joten Disney+ toistetaan oletuslaadulla (enintään 720p). Syynä ovat etätyöpöytä, kaappauskortit, jakimet ja jotkin telakat: liitä näyttö suoraan tietokoneeseen.',
            tipNoHdcp22: '4K HDR vaatii näyttöliitännältä HDCP 2.2:n, joten käytetään 1080p:tä. Käytä HDCP 2.2:ta tukevaa näyttöä, kaapelia ja liitäntää.',
            tipNoHevc: '4K HDR vaatii laitteistopohjaisen 10-bittisen HEVC-dekoodauksen, jota tämä tietokone ei ilmoita, joten käytetään 1080p:tä. Päivitä näytönohjaimen ajuri tai asenna Microsoft Storesta ”HEVC-videolaajennukset”.',
            tipHdrOff: 'Jos haluat nähdä 4K:n HDR-muodossa, ota HDR käyttöön Windowsissa: Asetukset → Järjestelmä → Näyttö → Käytä HDR:ää.',
            tipOutput: 'Näytönohjain ei läpäissyt Disney+:n ulostulosuojausta, joten toisto tapahtuu 720p:nä.',
            tipUhdCrash: 'Kun 4K HDR käynnistyi, näytönohjaimen ajuri kaatui tai tietokone lakkasi vastaamasta, joten toisto tapahtuu 1080p:nä.',
            tipUseIgpu: 'Jos suorittimessa on Intelin integroitu näytönohjain, liitä näyttö emolevyn videolähtöön.',
            tipIgpuHere: 'Tässä tietokoneessa on myös Intelin näytönohjain. Ota se käyttöön liittämällä näyttö emolevyn videolähtöön; vaihda kannettavassa grafiikkatilaksi hybridi.',
        },
        cs: {
            ...LATIN_SIZES,
            'font.sans': 'Bezpatkové', 'font.light': 'Tenké bezpatkové', 'font.kai': 'Ručně psané', 'font.ming': 'Patkové', 'font.notoSans': 'Noto Sans', 'font.notoSerif': 'Noto Serif',
            'color.white': 'Bílá', 'color.cream': 'Světle žlutá', 'color.yellow': 'Žlutá', 'color.blue': 'Světle modrá', 'color.green': 'Světle zelená', 'color.black': 'Černá',
            'edge.soft': 'Měkký stín', 'edge.drop': 'Vržený stín', 'edge.outline': 'Obrys', 'edge.none': 'Žádný',
            'background.none': 'Žádné', 'background.dim': 'Poloprůhledné', 'background.solid': 'Neprůhledné',
            'position.0': 'Nízko', 'position.1': 'Uprostřed', 'position.2': 'Vysoko',
            text: 'Text', background: 'Pozadí', position: 'Umístění', reset: 'Resetovat', bgOpacity: 'Neprůhlednost pozadí',
            wide: 'Vyplnit širokoúhlý obraz', on: 'Zapnuto', off: 'Vypnuto',
            hqFellBackUhd: 'Grafická karta nebo její ovladač nedokázaly přehrát 4K HDR z Disney+, proto se používá 1080p.', hqFellBackFhd: 'Tento počítač nedokáže přehrát vysokou kvalitu, proto se používá výchozí kvalita Disney+.',
            wideOn: 'Vyplnit širokoúhlý obraz: zapnuto ({scale}×)', wideOnLater: 'Vyplnit širokoúhlý obraz: zapnuto (použije se při přehrávání)',
            wideOnNoZoom: 'Vyplnit širokoúhlý obraz: zapnuto (toto okno zvětšení nepotřebuje)', wideOff: 'Vyplnit širokoúhlý obraz: vypnuto',
            settingsName: 'Nastavení', styleName: 'Styl titulků',
            openHint: 'Během přehrávání otevřete vpravo dole v přehrávači {settings} (⚙) → {style}.',
            speed: 'Rychlost přehrávání', normal: '(Normální)',
            helpKeys: 'Ctrl+Shift+S  {style}\nCtrl+Shift+W  {wide}\nF11  Celá obrazovka    F5  Načíst znovu    F1  Nápověda',
            tipNoPlayReady: 'Disney+ nabízí vyšší než výchozí kvalitu (až 720p) jen s hardwarovým DRM (PlayReady SL3000), které v tomto počítači nebylo zjištěno. Pokud ho grafika podporuje, aplikaci úplně zavřete a znovu otevřete.',
            tipNoHdcp: 'Připojení displeje nehlásí HDCP, takže Disney+ hraje ve výchozí kvalitě (až 720p). Způsobuje to vzdálená plocha, záznamové karty, rozbočovače a některé dokovací stanice: připojte monitor přímo k počítači.',
            tipNoHdcp22: '4K HDR vyžaduje HDCP 2.2 na připojení displeje, proto se používá 1080p. Použijte monitor, kabel a port s podporou HDCP 2.2.',
            tipNoHevc: '4K HDR vyžaduje hardwarové dekódování HEVC v 10 bitech, které tento počítač nehlásí, proto se používá 1080p. Aktualizujte grafický ovladač nebo nainstalujte „Rozšíření videa HEVC“ z Microsoft Storu.',
            tipHdrOff: 'Chcete-li vidět 4K v HDR, zapněte HDR ve Windows: Nastavení → Systém → Obrazovka → Použít HDR.',
            tipOutput: 'Grafická karta neprošla ochranou výstupu Disney+, proto se přehrává v 720p.',
            tipUhdCrash: 'Při spuštění 4K HDR spadl ovladač grafiky nebo počítač přestal reagovat, proto se přehrává v 1080p.',
            tipUseIgpu: 'Pokud má procesor integrovanou grafiku Intel, připojte monitor k video výstupu základní desky.',
            tipIgpuHere: 'Tento počítač má také grafiku Intel. Chcete-li ji použít, připojte monitor k video výstupu základní desky; u notebooku přepněte grafický režim na hybridní.',
        },
        sk: {
            ...LATIN_SIZES,
            'font.sans': 'Bezpätkové', 'font.light': 'Tenké bezpätkové', 'font.kai': 'Ručne písané', 'font.ming': 'Pätkové', 'font.notoSans': 'Noto Sans', 'font.notoSerif': 'Noto Serif',
            'color.white': 'Biela', 'color.cream': 'Svetložltá', 'color.yellow': 'Žltá', 'color.blue': 'Svetlomodrá', 'color.green': 'Svetlozelená', 'color.black': 'Čierna',
            'edge.soft': 'Mäkký tieň', 'edge.drop': 'Vrhnutý tieň', 'edge.outline': 'Obrys', 'edge.none': 'Žiadny',
            'background.none': 'Žiadne', 'background.dim': 'Polopriehľadné', 'background.solid': 'Nepriehľadné',
            'position.0': 'Nízko', 'position.1': 'V strede', 'position.2': 'Vysoko',
            text: 'Text', background: 'Pozadie', position: 'Umiestnenie', reset: 'Obnoviť', bgOpacity: 'Nepriehľadnosť pozadia',
            wide: 'Vyplniť širokouhlý obraz', on: 'Zapnuté', off: 'Vypnuté',
            hqFellBackUhd: 'Grafická karta alebo jej ovládač nedokázali prehrať 4K HDR z Disney+, preto sa používa 1080p.', hqFellBackFhd: 'Tento počítač nedokáže prehrať vysokú kvalitu, preto sa používa predvolená kvalita Disney+.',
            wideOn: 'Vyplniť širokouhlý obraz: zapnuté ({scale}×)', wideOnLater: 'Vyplniť širokouhlý obraz: zapnuté (použije sa pri prehrávaní)',
            wideOnNoZoom: 'Vyplniť širokouhlý obraz: zapnuté (toto okno nepotrebuje zväčšenie)', wideOff: 'Vyplniť širokouhlý obraz: vypnuté',
            settingsName: 'Nastavenia', styleName: 'Štýl titulkov',
            openHint: 'Počas prehrávania otvorte vpravo dole v prehrávači {settings} (⚙) → {style}.',
            speed: 'Rýchlosť prehrávania', normal: '(Normálna)',
            helpKeys: 'Ctrl+Shift+S  {style}\nCtrl+Shift+W  {wide}\nF11  Celá obrazovka    F5  Znova načítať    F1  Pomocník',
            tipNoPlayReady: 'Disney+ ponúka vyššiu ako predvolenú kvalitu (do 720p) len s hardvérovým DRM (PlayReady SL3000), ktoré v tomto počítači nebolo zistené. Ak ho grafika podporuje, aplikáciu úplne zatvorte a znova otvorte.',
            tipNoHdcp: 'Pripojenie displeja nehlási HDCP, preto Disney+ prehráva v predvolenej kvalite (do 720p). Spôsobuje to vzdialená pracovná plocha, záznamové karty, rozbočovače a niektoré doky: pripojte monitor priamo k počítaču.',
            tipNoHdcp22: '4K HDR vyžaduje HDCP 2.2 na pripojení displeja, preto sa používa 1080p. Použite monitor, kábel a port s podporou HDCP 2.2.',
            tipNoHevc: '4K HDR vyžaduje hardvérové dekódovanie HEVC v 10 bitoch, ktoré tento počítač nehlási, preto sa používa 1080p. Aktualizujte grafický ovládač alebo nainštalujte „Rozšírenia videa HEVC“ z Microsoft Store.',
            tipHdrOff: 'Ak chcete vidieť 4K v HDR, zapnite HDR vo Windowse: Nastavenia → Systém → Obrazovka → Použiť HDR.',
            tipOutput: 'Grafická karta neprešla ochranou výstupu Disney+, preto sa prehráva v 720p.',
            tipUhdCrash: 'Pri spustení 4K HDR spadol ovládač grafiky alebo počítač prestal reagovať, preto sa prehráva v 1080p.',
            tipUseIgpu: 'Ak má procesor integrovanú grafiku Intel, pripojte monitor k video výstupu základnej dosky.',
            tipIgpuHere: 'Tento počítač má aj grafiku Intel. Ak ju chcete použiť, pripojte monitor k video výstupu základnej dosky; na notebooku prepnite grafický režim na hybridný.',
        },
        hu: {
            ...LATIN_SIZES,
            'font.sans': 'Talpatlan', 'font.light': 'Vékony talpatlan', 'font.kai': 'Kézírás', 'font.ming': 'Talpas', 'font.notoSans': 'Noto Sans', 'font.notoSerif': 'Noto Serif',
            'color.white': 'Fehér', 'color.cream': 'Világossárga', 'color.yellow': 'Sárga', 'color.blue': 'Világoskék', 'color.green': 'Világoszöld', 'color.black': 'Fekete',
            'edge.soft': 'Lágy árnyék', 'edge.drop': 'Vetett árnyék', 'edge.outline': 'Körvonal', 'edge.none': 'Nincs',
            'background.none': 'Nincs', 'background.dim': 'Félig átlátszó', 'background.solid': 'Átlátszatlan',
            'position.0': 'Lent', 'position.1': 'Középen', 'position.2': 'Fent',
            text: 'Szöveg', background: 'Háttér', position: 'Elhelyezés', reset: 'Visszaállítás', bgOpacity: 'Háttér átlátszatlansága',
            wide: 'Szélesvásznú kitöltés', on: 'Be', off: 'Ki',
            hqFellBackUhd: 'A grafikus kártya vagy az illesztőprogramja nem tudta lejátszani a Disney+ 4K HDR-t, ezért 1080p-t használ.', hqFellBackFhd: 'Ez a számítógép nem tud magas minőséget lejátszani, ezért a Disney+ alapértelmezett minőségét használja.',
            wideOn: 'Szélesvásznú kitöltés: be ({scale}×)', wideOnLater: 'Szélesvásznú kitöltés: be (lejátszáskor érvényes)',
            wideOnNoZoom: 'Szélesvásznú kitöltés: be (ennél az ablaknál nem kell nagyítás)', wideOff: 'Szélesvásznú kitöltés: ki',
            settingsName: 'Beállítások', styleName: 'Felirat stílusa',
            openHint: 'Lejátszás közben a lejátszó jobb alsó sarkában: {settings} (⚙) → {style}.',
            speed: 'Lejátszási sebesség', normal: '(Normál)',
            helpKeys: 'Ctrl+Shift+S  {style}\nCtrl+Shift+W  {wide}\nF11  Teljes képernyő    F5  Újratöltés    F1  Súgó',
            tipNoPlayReady: 'A Disney+ csak hardveres DRM-mel (PlayReady SL3000) ad az alapértelmezettnél (legfeljebb 720p) jobb minőséget, ez azonban nem észlelhető ezen a számítógépen. Ha a grafikus vezérlő támogatja, zárja be teljesen az alkalmazást, majd nyissa meg újra.',
            tipNoHdcp: 'A kijelzőkapcsolat nem jelez HDCP-t, ezért a Disney+ alapértelmezett minőségben (legfeljebb 720p) játszik le. Ezt a távoli asztal, a rögzítőkártyák, az elosztók és egyes dokkolók okozzák: csatlakoztassa a monitort közvetlenül a számítógéphez.',
            tipNoHdcp22: 'A 4K HDR-hez HDCP 2.2 szükséges a kijelzőkapcsolaton, ezért 1080p-t használ. Használjon HDCP 2.2-t támogató monitort, kábelt és csatlakozót.',
            tipNoHevc: 'A 4K HDR-hez hardveres 10 bites HEVC-dekódolás kell, amelyet ez a számítógép nem jelez, ezért 1080p-t használ. Frissítse a grafikus illesztőprogramot, vagy telepítse a „HEVC-videobővítmények” csomagot a Microsoft Store-ból.',
            tipHdrOff: 'Ha HDR-ben szeretné látni a 4K-t, kapcsolja be a HDR-t a Windowsban: Beállítások → Rendszer → Kijelző → HDR használata.',
            tipOutput: 'A grafikus kártya nem felelt meg a Disney+ kimenetvédelmének, ezért 720p-ben játszik le.',
            tipUhdCrash: 'A 4K HDR indításakor összeomlott a grafikus illesztőprogram, vagy a számítógép nem válaszolt, ezért 1080p-ben játszik le.',
            tipUseIgpu: 'Ha a processzornak van integrált Intel grafikája, csatlakoztassa a monitort az alaplap videokimenetéhez.',
            tipIgpuHere: 'Ebben a számítógépben Intel grafika is van. A használatához csatlakoztassa a monitort az alaplap videokimenetéhez; laptopon állítsa a grafikus módot hibridre.',
        },
        ro: {
            ...LATIN_SIZES,
            'font.sans': 'Fără serife', 'font.light': 'Fără serife subțire', 'font.kai': 'Scris de mână', 'font.ming': 'Cu serife', 'font.notoSans': 'Noto Sans', 'font.notoSerif': 'Noto Serif',
            'color.white': 'Alb', 'color.cream': 'Galben deschis', 'color.yellow': 'Galben', 'color.blue': 'Albastru deschis', 'color.green': 'Verde deschis', 'color.black': 'Negru',
            'edge.soft': 'Umbră fină', 'edge.drop': 'Umbră proiectată', 'edge.outline': 'Contur', 'edge.none': 'Niciunul',
            'background.none': 'Niciunul', 'background.dim': 'Semitransparent', 'background.solid': 'Opac',
            'position.0': 'Jos', 'position.1': 'Mijloc', 'position.2': 'Sus',
            text: 'Text', background: 'Fundal', position: 'Poziție', reset: 'Resetează', bgOpacity: 'Opacitatea fundalului',
            wide: 'Umplere ecran lat', on: 'Pornit', off: 'Oprit',
            hqFellBackUhd: 'Placa grafică sau driverul ei nu a putut reda 4K HDR de la Disney+, așa că se folosește 1080p.', hqFellBackFhd: 'Acest PC nu poate reda la calitate înaltă, așa că se folosește calitatea implicită Disney+.',
            wideOn: 'Umplere ecran lat: pornit ({scale}×)', wideOnLater: 'Umplere ecran lat: pornit (se aplică la redare)',
            wideOnNoZoom: 'Umplere ecran lat: pornit (această fereastră nu necesită mărire)', wideOff: 'Umplere ecran lat: oprit',
            settingsName: 'Setări', styleName: 'Stilul subtitrării',
            openHint: 'În timpul redării, deschide {settings} (⚙) din dreapta jos a playerului → {style}.',
            speed: 'Viteză de redare', normal: '(Normală)',
            helpKeys: 'Ctrl+Shift+S  {style}\nCtrl+Shift+W  {wide}\nF11  Ecran complet    F5  Reîncarcă    F1  Ajutor',
            tipNoPlayReady: 'Disney+ oferă mai mult decât calitatea implicită (până la 720p) doar cu DRM hardware (PlayReady SL3000), care nu a fost detectat pe acest PC. Dacă placa grafică îl acceptă, închide complet aplicația și deschide-o din nou.',
            tipNoHdcp: 'Conexiunea afișajului nu raportează HDCP, așa că Disney+ redă la calitatea implicită (până la 720p). Cauza sunt desktopul la distanță, plăcile de captură, splitterele și unele docuri: conectează monitorul direct la PC.',
            tipNoHdcp22: '4K HDR necesită HDCP 2.2 pe conexiunea afișajului, așa că se folosește 1080p. Folosește un monitor, un cablu și un port compatibile cu HDCP 2.2.',
            tipNoHevc: '4K HDR necesită decodare HEVC pe 10 biți prin hardware, pe care acest PC nu o raportează, așa că se folosește 1080p. Actualizează driverul plăcii grafice sau instalează „Extensii video HEVC” din Microsoft Store.',
            tipHdrOff: 'Pentru a vedea 4K în HDR, activează HDR în Windows: Setări → Sistem → Afișaj → Utilizați HDR.',
            tipOutput: 'Placa grafică nu a trecut de protecția ieșirii Disney+, așa că redarea este la 720p.',
            tipUhdCrash: 'La pornirea 4K HDR, driverul plăcii grafice s-a blocat sau PC-ul nu a mai răspuns, așa că redarea este la 1080p.',
            tipUseIgpu: 'Dacă procesorul are grafică integrată Intel, conectează monitorul la ieșirea video a plăcii de bază.',
            tipIgpuHere: 'Acest PC are și grafică Intel. Ca să o folosești, conectează monitorul la ieșirea video a plăcii de bază; pe un laptop, setează modul grafic pe hibrid.',
        },
        hr: {
            ...LATIN_SIZES,
            'font.sans': 'Bez serifa', 'font.light': 'Tanki bez serifa', 'font.kai': 'Rukopisni', 'font.ming': 'Serifni', 'font.notoSans': 'Noto Sans', 'font.notoSerif': 'Noto Serif',
            'color.white': 'Bijela', 'color.cream': 'Svijetložuta', 'color.yellow': 'Žuta', 'color.blue': 'Svijetloplava', 'color.green': 'Svijetlozelena', 'color.black': 'Crna',
            'edge.soft': 'Meka sjena', 'edge.drop': 'Bačena sjena', 'edge.outline': 'Obrub', 'edge.none': 'Ništa',
            'background.none': 'Ništa', 'background.dim': 'Poluprozirna', 'background.solid': 'Neprozirna',
            'position.0': 'Nisko', 'position.1': 'Sredina', 'position.2': 'Visoko',
            text: 'Tekst', background: 'Pozadina', position: 'Položaj', reset: 'Ponovo postavi', bgOpacity: 'Neprozirnost pozadine',
            wide: 'Ispuna širokog zaslona', on: 'Uključeno', off: 'Isključeno',
            hqFellBackUhd: 'Grafička kartica ili njezin upravljački program nisu mogli reproducirati 4K HDR s Disney+ pa se koristi 1080p.', hqFellBackFhd: 'Ovo računalo ne može reproducirati visoku kvalitetu pa se koristi zadana kvaliteta Disney+.',
            wideOn: 'Ispuna širokog zaslona: uključeno ({scale}×)', wideOnLater: 'Ispuna širokog zaslona: uključeno (primjenjuje se pri reprodukciji)',
            wideOnNoZoom: 'Ispuna širokog zaslona: uključeno (ovaj prozor ne treba povećanje)', wideOff: 'Ispuna širokog zaslona: isključeno',
            settingsName: 'Postavke', styleName: 'Stil titlova',
            openHint: 'Tijekom reprodukcije otvorite {settings} (⚙) dolje desno u playeru → {style}.',
            speed: 'Brzina reprodukcije', normal: '(Normalno)',
            helpKeys: 'Ctrl+Shift+S  {style}\nCtrl+Shift+W  {wide}\nF11  Cijeli zaslon    F5  Ponovno učitaj    F1  Pomoć',
            tipNoPlayReady: 'Disney+ daje kvalitetu iznad zadane (do 720p) samo uz hardverski DRM (PlayReady SL3000), koji na ovom računalu nije otkriven. Ako ga grafika podržava, potpuno zatvorite aplikaciju i ponovno je otvorite.',
            tipNoHdcp: 'Veza sa zaslonom ne prijavljuje HDCP pa Disney+ reproducira u zadanoj kvaliteti (do 720p). Uzrok su udaljena radna površina, kartice za snimanje, razdjelnici i neke priključne stanice: spojite monitor izravno na računalo.',
            tipNoHdcp22: '4K HDR zahtijeva HDCP 2.2 na vezi sa zaslonom pa se koristi 1080p. Koristite monitor, kabel i priključak s podrškom za HDCP 2.2.',
            tipNoHevc: '4K HDR zahtijeva hardversko dekodiranje HEVC-a u 10 bita, koje ovo računalo ne prijavljuje, pa se koristi 1080p. Ažurirajte upravljački program grafike ili instalirajte „HEVC Video Extensions” iz trgovine Microsoft Store.',
            tipHdrOff: 'Da biste gledali 4K u HDR-u, uključite HDR u sustavu Windows: Postavke → Sustav → Zaslon → Koristi HDR.',
            tipOutput: 'Grafička kartica nije prošla zaštitu izlaza Disney+ pa se reproducira u 720p.',
            tipUhdCrash: 'Pri pokretanju 4K HDR-a srušio se upravljački program grafike ili je računalo prestalo reagirati pa se reproducira u 1080p.',
            tipUseIgpu: 'Ako procesor ima integriranu Intel grafiku, spojite monitor na video izlaz matične ploče.',
            tipIgpuHere: 'Ovo računalo ima i Intel grafiku. Da biste je koristili, spojite monitor na video izlaz matične ploče; na prijenosnom računalu postavite grafički način rada na hibridni.',
        },
        el: {
            ...LATIN_SIZES,
            'font.sans': 'Sans serif', 'font.light': 'Λεπτό sans serif', 'font.kai': 'Χειρόγραφη', 'font.ming': 'Serif', 'font.notoSans': 'Noto Sans', 'font.notoSerif': 'Noto Serif',
            'color.white': 'Λευκό', 'color.cream': 'Ανοιχτό κίτρινο', 'color.yellow': 'Κίτρινο', 'color.blue': 'Γαλάζιο', 'color.green': 'Ανοιχτό πράσινο', 'color.black': 'Μαύρο',
            'edge.soft': 'Απαλή σκιά', 'edge.drop': 'Προβαλλόμενη σκιά', 'edge.outline': 'Περίγραμμα', 'edge.none': 'Κανένα',
            'background.none': 'Κανένα', 'background.dim': 'Ημιδιαφανές', 'background.solid': 'Αδιαφανές',
            'position.0': 'Χαμηλά', 'position.1': 'Μέση', 'position.2': 'Ψηλά',
            text: 'Κείμενο', background: 'Φόντο', position: 'Θέση', reset: 'Επαναφορά', bgOpacity: 'Αδιαφάνεια φόντου',
            wide: 'Γέμισμα ευρείας οθόνης', on: 'Ενεργό', off: 'Ανενεργό',
            hqFellBackUhd: 'Η κάρτα γραφικών ή το πρόγραμμα οδήγησής της δεν μπόρεσε να αναπαράγει το 4K HDR του Disney+, οπότε χρησιμοποιείται 1080p.', hqFellBackFhd: 'Αυτός ο υπολογιστής δεν μπορεί να αναπαράγει υψηλή ποιότητα, οπότε χρησιμοποιείται η προεπιλεγμένη ποιότητα του Disney+.',
            wideOn: 'Γέμισμα ευρείας οθόνης: ενεργό ({scale}×)', wideOnLater: 'Γέμισμα ευρείας οθόνης: ενεργό (εφαρμόζεται στην αναπαραγωγή)',
            wideOnNoZoom: 'Γέμισμα ευρείας οθόνης: ενεργό (αυτό το παράθυρο δεν χρειάζεται μεγέθυνση)', wideOff: 'Γέμισμα ευρείας οθόνης: ανενεργό',
            settingsName: 'Ρυθμίσεις', styleName: 'Στιλ υποτίτλων',
            openHint: 'Κατά την αναπαραγωγή, ανοίξτε {settings} (⚙) κάτω δεξιά στο πρόγραμμα αναπαραγωγής → {style}.',
            speed: 'Ταχύτητα αναπαραγωγής', normal: '(Κανονική)',
            helpKeys: 'Ctrl+Shift+S  {style}\nCtrl+Shift+W  {wide}\nF11  Πλήρης οθόνη    F5  Επαναφόρτωση    F1  Βοήθεια',
            tipNoPlayReady: 'Το Disney+ δίνει ποιότητα πάνω από την προεπιλεγμένη (έως 720p) μόνο με DRM υλικού (PlayReady SL3000), το οποίο δεν εντοπίστηκε σε αυτόν τον υπολογιστή. Αν τα γραφικά το υποστηρίζουν, κλείστε εντελώς την εφαρμογή και ανοίξτε την ξανά.',
            tipNoHdcp: 'Η σύνδεση της οθόνης δεν αναφέρει HDCP, οπότε το Disney+ αναπαράγεται στην προεπιλεγμένη ποιότητα (έως 720p). Αυτό προκαλείται από απομακρυσμένη επιφάνεια εργασίας, κάρτες λήψης, διαχωριστές και ορισμένους σταθμούς σύνδεσης: συνδέστε την οθόνη απευθείας στον υπολογιστή.',
            tipNoHdcp22: 'Το 4K HDR απαιτεί HDCP 2.2 στη σύνδεση της οθόνης, οπότε χρησιμοποιείται 1080p. Χρησιμοποιήστε οθόνη, καλώδιο και θύρα με υποστήριξη HDCP 2.2.',
            tipNoHevc: 'Το 4K HDR απαιτεί αποκωδικοποίηση HEVC 10 bit μέσω υλικού, την οποία αυτός ο υπολογιστής δεν αναφέρει, οπότε χρησιμοποιείται 1080p. Ενημερώστε το πρόγραμμα οδήγησης γραφικών ή εγκαταστήστε τις «Επεκτάσεις βίντεο HEVC» από το Microsoft Store.',
            tipHdrOff: 'Για να δείτε 4K σε HDR, ενεργοποιήστε το HDR στα Windows: Ρυθμίσεις → Σύστημα → Οθόνη → Χρήση HDR.',
            tipOutput: 'Η κάρτα γραφικών δεν πέρασε την προστασία εξόδου του Disney+, οπότε η αναπαραγωγή γίνεται σε 720p.',
            tipUhdCrash: 'Κατά την έναρξη του 4K HDR κατέρρευσε το πρόγραμμα οδήγησης γραφικών ή ο υπολογιστής σταμάτησε να αποκρίνεται, οπότε η αναπαραγωγή γίνεται σε 1080p.',
            tipUseIgpu: 'Αν ο επεξεργαστής έχει ενσωματωμένα γραφικά Intel, συνδέστε την οθόνη στην έξοδο βίντεο της μητρικής κάρτας.',
            tipIgpuHere: 'Αυτός ο υπολογιστής έχει και γραφικά Intel. Για να τα χρησιμοποιήσετε, συνδέστε την οθόνη στην έξοδο βίντεο της μητρικής κάρτας· σε φορητό υπολογιστή, ορίστε τη λειτουργία γραφικών σε υβριδική.',
        },
        th: {
            ...LATIN_SIZES,
            'font.sans': 'Sans-serif', 'font.light': 'Sans-serif แบบบาง', 'font.kai': 'ลายมือ', 'font.ming': 'Serif', 'font.notoSans': 'Noto Sans', 'font.notoSerif': 'Noto Serif',
            'color.white': 'ขาว', 'color.cream': 'เหลืองอ่อน', 'color.yellow': 'เหลือง', 'color.blue': 'ฟ้าอ่อน', 'color.green': 'เขียวอ่อน', 'color.black': 'ดำ',
            'edge.soft': 'เงาแบบนุ่ม', 'edge.drop': 'เงาทอด', 'edge.outline': 'เส้นขอบ', 'edge.none': 'ไม่มี',
            'background.none': 'ไม่มี', 'background.dim': 'โปร่งแสง', 'background.solid': 'ทึบ',
            'position.0': 'ต่ำ', 'position.1': 'กลาง', 'position.2': 'สูง',
            text: 'ข้อความ', background: 'พื้นหลัง', position: 'ตำแหน่ง', reset: 'รีเซ็ต', bgOpacity: 'ความทึบของพื้นหลัง',
            wide: 'เติมเต็มจอกว้าง', on: 'เปิด', off: 'ปิด',
            hqFellBackUhd: 'การ์ดจอหรือไดรเวอร์เล่น 4K HDR ของ Disney+ ไม่ได้ จึงใช้ 1080p แทน', hqFellBackFhd: 'พีซีเครื่องนี้เล่นคุณภาพสูงไม่ได้ จึงใช้คุณภาพเริ่มต้นของ Disney+ แทน',
            wideOn: 'เติมเต็มจอกว้าง: เปิด ({scale}×)', wideOnLater: 'เติมเต็มจอกว้าง: เปิด (มีผลเมื่อเล่นวิดีโอ)',
            wideOnNoZoom: 'เติมเต็มจอกว้าง: เปิด (หน้าต่างนี้ไม่ต้องขยาย)', wideOff: 'เติมเต็มจอกว้าง: ปิด',
            settingsName: 'การตั้งค่า', styleName: 'การปรับแต่งคำบรรยาย',
            openHint: 'ระหว่างเล่นวิดีโอ ให้เปิด {settings} (⚙) ที่มุมขวาล่างของเครื่องเล่น → {style}',
            speed: 'ความเร็วในการเล่น', normal: '(ปกติ)',
            helpKeys: 'Ctrl+Shift+S  {style}\nCtrl+Shift+W  {wide}\nF11  เต็มจอ    F5  โหลดใหม่    F1  วิธีใช้',
            tipNoPlayReady: 'Disney+ จะให้คุณภาพสูงกว่าค่าเริ่มต้น (สูงสุด 720p) เฉพาะเมื่อมี DRM แบบฮาร์ดแวร์ (PlayReady SL3000) ซึ่งตรวจไม่พบในพีซีเครื่องนี้ หากกราฟิกรองรับ ให้ปิดแอปให้สนิทแล้วเปิดใหม่',
            tipNoHdcp: 'การเชื่อมต่อจอภาพไม่รายงาน HDCP Disney+ จึงเล่นที่คุณภาพเริ่มต้น (สูงสุด 720p) สาเหตุมาจากรีโมตเดสก์ท็อป การ์ดจับภาพ ตัวแยกสัญญาณ และด็อกบางรุ่น โปรดต่อจอภาพเข้ากับพีซีโดยตรง',
            tipNoHdcp22: '4K HDR ต้องใช้ HDCP 2.2 ในการเชื่อมต่อจอภาพ จึงใช้ 1080p แทน โปรดใช้จอภาพ สาย และพอร์ตที่รองรับ HDCP 2.2',
            tipNoHevc: '4K HDR ต้องถอดรหัส HEVC 10 บิตด้วยฮาร์ดแวร์ ซึ่งพีซีเครื่องนี้ไม่ได้รายงานว่ารองรับ จึงใช้ 1080p แทน โปรดอัปเดตไดรเวอร์กราฟิก หรือติดตั้ง "HEVC Video Extensions" จาก Microsoft Store',
            tipHdrOff: 'หากต้องการดู 4K แบบ HDR ให้เปิด HDR ใน Windows: การตั้งค่า → ระบบ → จอแสดงผล → ใช้ HDR',
            tipOutput: 'การ์ดจอไม่ผ่านการป้องกันสัญญาณขาออกของ Disney+ จึงเล่นที่ 720p',
            tipUhdCrash: 'ไดรเวอร์การ์ดจอขัดข้องหรือพีซีไม่ตอบสนองตอนเริ่มเล่น 4K HDR จึงเล่นที่ 1080p',
            tipUseIgpu: 'หาก CPU มีกราฟิก Intel ในตัว ให้ต่อจอภาพเข้ากับช่องสัญญาณภาพของเมนบอร์ด',
            tipIgpuHere: 'พีซีเครื่องนี้มีกราฟิก Intel ด้วย หากต้องการใช้ ให้ต่อจอภาพเข้ากับช่องสัญญาณภาพของเมนบอร์ด ส่วนแล็ปท็อปให้ตั้งโหมดกราฟิกเป็นไฮบริด',
        },
        id: {
            ...LATIN_SIZES,
            'font.sans': 'Sans-serif', 'font.light': 'Sans-serif tipis', 'font.kai': 'Tulisan tangan', 'font.ming': 'Serif', 'font.notoSans': 'Noto Sans', 'font.notoSerif': 'Noto Serif',
            'color.white': 'Putih', 'color.cream': 'Kuning muda', 'color.yellow': 'Kuning', 'color.blue': 'Biru muda', 'color.green': 'Hijau muda', 'color.black': 'Hitam',
            'edge.soft': 'Bayangan lembut', 'edge.drop': 'Bayangan jatuh', 'edge.outline': 'Garis tepi', 'edge.none': 'Tidak ada',
            'background.none': 'Tidak ada', 'background.dim': 'Semi-transparan', 'background.solid': 'Pekat',
            'position.0': 'Rendah', 'position.1': 'Tengah', 'position.2': 'Tinggi',
            text: 'Teks', background: 'Latar Belakang', position: 'Posisi', reset: 'Reset', bgOpacity: 'Opasitas latar belakang',
            wide: 'Isi layar lebar', on: 'Aktif', off: 'Nonaktif',
            hqFellBackUhd: 'Kartu grafis atau drivernya tidak dapat memutar 4K HDR Disney+, jadi 1080p digunakan.', hqFellBackFhd: 'PC ini tidak dapat memutar kualitas tinggi, jadi kualitas bawaan Disney+ digunakan.',
            wideOn: 'Isi layar lebar: aktif ({scale}×)', wideOnLater: 'Isi layar lebar: aktif (diterapkan saat diputar)',
            wideOnNoZoom: 'Isi layar lebar: aktif (jendela ini tidak perlu diperbesar)', wideOff: 'Isi layar lebar: nonaktif',
            settingsName: 'Pengaturan', styleName: 'Tampilan Takarir',
            openHint: 'Saat video diputar, buka {settings} (⚙) di kanan bawah pemutar → {style}.',
            speed: 'Kecepatan putar', normal: '(Normal)',
            helpKeys: 'Ctrl+Shift+S  {style}\nCtrl+Shift+W  {wide}\nF11  Layar penuh    F5  Muat ulang    F1  Bantuan',
            tipNoPlayReady: 'Disney+ hanya memberi kualitas di atas bawaan (hingga 720p) dengan DRM perangkat keras (PlayReady SL3000), yang tidak terdeteksi di PC ini. Jika grafisnya mendukung, tutup aplikasi sepenuhnya lalu buka lagi.',
            tipNoHdcp: 'Sambungan layar tidak melaporkan HDCP, jadi Disney+ diputar dengan kualitas bawaan (hingga 720p). Penyebabnya desktop jarak jauh, kartu penangkap, splitter, dan beberapa dok: sambungkan monitor langsung ke PC.',
            tipNoHdcp22: '4K HDR memerlukan HDCP 2.2 pada sambungan layar, jadi 1080p digunakan. Gunakan monitor, kabel, dan port yang mendukung HDCP 2.2.',
            tipNoHevc: '4K HDR memerlukan dekode HEVC 10-bit dengan perangkat keras, yang tidak dilaporkan PC ini, jadi 1080p digunakan. Perbarui driver grafis atau instal "HEVC Video Extensions" dari Microsoft Store.',
            tipHdrOff: 'Untuk melihat 4K dalam HDR, aktifkan HDR di Windows: Pengaturan → Sistem → Layar → Gunakan HDR.',
            tipOutput: 'Kartu grafis tidak lolos perlindungan output Disney+, jadi diputar dalam 720p.',
            tipUhdCrash: 'Saat memulai 4K HDR, driver grafis mengalami crash atau PC berhenti merespons, jadi diputar dalam 1080p.',
            tipUseIgpu: 'Jika CPU Anda memiliki grafis terintegrasi Intel, sambungkan monitor ke output video motherboard.',
            tipIgpuHere: 'PC ini juga memiliki grafis Intel. Untuk menggunakannya, sambungkan monitor ke output video motherboard; di laptop, atur mode grafis ke hibrida.',
        },
        ms: {
            ...LATIN_SIZES,
            'font.sans': 'Sans-serif', 'font.light': 'Sans-serif nipis', 'font.kai': 'Tulisan tangan', 'font.ming': 'Serif', 'font.notoSans': 'Noto Sans', 'font.notoSerif': 'Noto Serif',
            'color.white': 'Putih', 'color.cream': 'Kuning cair', 'color.yellow': 'Kuning', 'color.blue': 'Biru muda', 'color.green': 'Hijau muda', 'color.black': 'Hitam',
            'edge.soft': 'Bayang lembut', 'edge.drop': 'Bayang jatuh', 'edge.outline': 'Garis luar', 'edge.none': 'Tiada',
            'background.none': 'Tiada', 'background.dim': 'Separa lut sinar', 'background.solid': 'Legap',
            'position.0': 'Rendah', 'position.1': 'Tengah', 'position.2': 'Tinggi',
            text: 'Teks', background: 'Latar Belakang', position: 'Kedudukan', reset: 'Tetapkan Semula', bgOpacity: 'Kelegapan latar belakang',
            wide: 'Isi skrin lebar', on: 'Hidup', off: 'Mati',
            hqFellBackUhd: 'Kad grafik atau pemacunya tidak dapat memainkan 4K HDR Disney+, jadi 1080p digunakan.', hqFellBackFhd: 'PC ini tidak dapat memainkan kualiti tinggi, jadi kualiti lalai Disney+ digunakan.',
            wideOn: 'Isi skrin lebar: hidup ({scale}×)', wideOnLater: 'Isi skrin lebar: hidup (digunakan semasa dimainkan)',
            wideOnNoZoom: 'Isi skrin lebar: hidup (tetingkap ini tidak perlu dizum)', wideOff: 'Isi skrin lebar: mati',
            settingsName: 'Tetapan', styleName: 'Penggayaan Sari Kata',
            openHint: 'Semasa video dimainkan, buka {settings} (⚙) di kanan bawah pemain → {style}.',
            speed: 'Kelajuan main balik', normal: '(Biasa)',
            helpKeys: 'Ctrl+Shift+S  {style}\nCtrl+Shift+W  {wide}\nF11  Skrin penuh    F5  Muat semula    F1  Bantuan',
            tipNoPlayReady: 'Disney+ hanya memberikan kualiti melebihi lalai (sehingga 720p) dengan DRM perkakasan (PlayReady SL3000), yang tidak dikesan pada PC ini. Jika grafiknya menyokong, tutup aplikasi sepenuhnya dan buka semula.',
            tipNoHdcp: 'Sambungan paparan tidak melaporkan HDCP, jadi Disney+ dimainkan pada kualiti lalai (sehingga 720p). Puncanya desktop jauh, kad tangkap, pemisah dan sesetengah dok: sambungkan monitor terus ke PC.',
            tipNoHdcp22: '4K HDR memerlukan HDCP 2.2 pada sambungan paparan, jadi 1080p digunakan. Gunakan monitor, kabel dan port yang menyokong HDCP 2.2.',
            tipNoHevc: '4K HDR memerlukan penyahkodan HEVC 10-bit perkakasan, yang tidak dilaporkan oleh PC ini, jadi 1080p digunakan. Kemas kini pemacu grafik atau pasang "HEVC Video Extensions" dari Microsoft Store.',
            tipHdrOff: 'Untuk menonton 4K dalam HDR, hidupkan HDR dalam Windows: Tetapan → Sistem → Paparan → Gunakan HDR.',
            tipOutput: 'Kad grafik tidak melepasi perlindungan output Disney+, jadi main balik dalam 720p.',
            tipUhdCrash: 'Semasa memulakan 4K HDR, pemacu grafik ranap atau PC berhenti bertindak balas, jadi main balik dalam 1080p.',
            tipUseIgpu: 'Jika CPU anda mempunyai grafik bersepadu Intel, sambungkan monitor ke output video papan induk.',
            tipIgpuHere: 'PC ini juga mempunyai grafik Intel. Untuk menggunakannya, sambungkan monitor ke output video papan induk; pada komputer riba, tetapkan mod grafik kepada hibrid.',
        },
        ar: {
            ...LATIN_SIZES,
            'font.sans': 'بدون تذييل', 'font.light': 'بدون تذييل رفيع', 'font.kai': 'خط يدوي', 'font.ming': 'بتذييل', 'font.notoSans': 'Noto Sans', 'font.notoSerif': 'Noto Serif',
            'color.white': 'أبيض', 'color.cream': 'أصفر فاتح', 'color.yellow': 'أصفر', 'color.blue': 'أزرق فاتح', 'color.green': 'أخضر فاتح', 'color.black': 'أسود',
            'edge.soft': 'ظل ناعم', 'edge.drop': 'ظل خلفي', 'edge.outline': 'حدّ خارجي', 'edge.none': 'بلا',
            'background.none': 'بلا', 'background.dim': 'شبه شفافة', 'background.solid': 'معتمة',
            'position.0': 'منخفض', 'position.1': 'متوسط', 'position.2': 'مرتفع',
            text: 'النص', background: 'الخلفية', position: 'الموضع', reset: 'إعادة تعيين', bgOpacity: 'عتامة الخلفية',
            wide: 'ملء الشاشة العريضة', on: 'تشغيل', off: 'إيقاف',
            hqFellBackUhd: 'لم تتمكن بطاقة الرسومات أو برنامج تشغيلها من تشغيل 4K HDR من Disney+، لذا تُستخدم دقة 1080p.', hqFellBackFhd: 'لا يمكن لهذا الكمبيوتر تشغيل الجودة العالية، لذا تُستخدم الجودة الافتراضية لـ Disney+.',
            wideOn: 'ملء الشاشة العريضة: تشغيل ({scale}×)', wideOnLater: 'ملء الشاشة العريضة: تشغيل (يُطبَّق عند التشغيل)',
            wideOnNoZoom: 'ملء الشاشة العريضة: تشغيل (لا تحتاج هذه النافذة إلى تكبير)', wideOff: 'ملء الشاشة العريضة: إيقاف',
            settingsName: 'الإعدادات', styleName: 'نمط الترجمة',
            openHint: 'أثناء تشغيل الفيديو، افتح {settings} (⚙) أسفل المشغّل ← {style}.',
            speed: 'سرعة التشغيل', normal: '(عادية)',
            helpKeys: 'Ctrl+Shift+S  {style}\nCtrl+Shift+W  {wide}\nF11  ملء الشاشة    F5  إعادة التحميل    F1  المساعدة',
            tipNoPlayReady: 'لا يقدّم Disney+ جودة أعلى من الجودة الافتراضية (حتى 720p) إلا مع إدارة الحقوق الرقمية عبر العتاد (PlayReady SL3000)، ولم يتم اكتشافها على هذا الكمبيوتر. إذا كانت الرسومات تدعمها، فأغلق التطبيق تمامًا ثم افتحه من جديد.',
            tipNoHdcp: 'لا يُبلغ اتصال الشاشة عن HDCP، لذا يُشغَّل Disney+ بالجودة الافتراضية (حتى 720p). يحدث هذا بسبب سطح المكتب البعيد وبطاقات الالتقاط والموزّعات وبعض محطات الإرساء: صِل الشاشة بالكمبيوتر مباشرةً.',
            tipNoHdcp22: 'تتطلب دقة 4K HDR وجود HDCP 2.2 في اتصال الشاشة، لذا تُستخدم دقة 1080p. استخدم شاشة وكابلاً ومنفذاً تدعم HDCP 2.2.',
            tipNoHevc: 'تتطلب دقة 4K HDR فك ترميز HEVC بعمق 10 بت عبر العتاد، ولا يُبلغ هذا الكمبيوتر عن دعمه، لذا تُستخدم دقة 1080p. حدّث برنامج تشغيل الرسومات أو ثبّت "HEVC Video Extensions" من Microsoft Store.',
            tipHdrOff: 'لمشاهدة 4K بتقنية HDR، فعّل HDR في Windows: الإعدادات ← النظام ← الشاشة ← استخدام HDR.',
            tipOutput: 'لم تجتز بطاقة الرسومات حماية الإخراج في Disney+، لذا يجري التشغيل بدقة 720p.',
            tipUhdCrash: 'عند بدء 4K HDR تعطّل برنامج تشغيل الرسومات أو توقف الكمبيوتر عن الاستجابة، لذا يجري التشغيل بدقة 1080p.',
            tipUseIgpu: 'إذا كان المعالج يحتوي على رسومات Intel مدمجة، فصِل الشاشة بمخرج الفيديو في اللوحة الأم.',
            tipIgpuHere: 'يحتوي هذا الكمبيوتر أيضًا على رسومات Intel. لاستخدامها، صِل الشاشة بمخرج الفيديو في اللوحة الأم؛ وفي الكمبيوتر المحمول، اضبط وضع الرسومات على الوضع الهجين.',
        },
        he: {
            ...LATIN_SIZES,
            'font.sans': 'ללא תגים', 'font.light': 'ללא תגים דק', 'font.kai': 'כתב יד', 'font.ming': 'עם תגים', 'font.notoSans': 'Noto Sans', 'font.notoSerif': 'Noto Serif',
            'color.white': 'לבן', 'color.cream': 'צהוב בהיר', 'color.yellow': 'צהוב', 'color.blue': 'תכלת', 'color.green': 'ירוק בהיר', 'color.black': 'שחור',
            'edge.soft': 'צל רך', 'edge.drop': 'הטלת צללית', 'edge.outline': 'קו מתאר', 'edge.none': 'ללא',
            'background.none': 'ללא', 'background.dim': 'שקוף למחצה', 'background.solid': 'אטום',
            'position.0': 'נמוך', 'position.1': 'אמצע', 'position.2': 'גבוה',
            text: 'טקסט', background: 'רקע', position: 'מיקום', reset: 'איפוס', bgOpacity: 'אטימות הרקע',
            wide: 'מילוי מסך רחב', on: 'פעיל', off: 'כבוי',
            hqFellBackUhd: 'כרטיס המסך או מנהל ההתקן שלו לא הצליח להפעיל את ה-4K HDR של Disney+, לכן נעשה שימוש ב-1080p.', hqFellBackFhd: 'המחשב הזה לא יכול להפעיל איכות גבוהה, לכן נעשה שימוש באיכות ברירת המחדל של Disney+.',
            wideOn: 'מילוי מסך רחב: פעיל ({scale}×)', wideOnLater: 'מילוי מסך רחב: פעיל (יוחל בזמן ההפעלה)',
            wideOnNoZoom: 'מילוי מסך רחב: פעיל (החלון הזה לא צריך הגדלה)', wideOff: 'מילוי מסך רחב: כבוי',
            settingsName: 'הגדרות', styleName: 'תצוגת הכתוביות',
            openHint: 'בזמן הפעלת סרטון, פתחו את {settings} (⚙) בתחתית הנגן ← {style}.',
            speed: 'מהירות הפעלה', normal: '(רגילה)',
            helpKeys: 'Ctrl+Shift+S  {style}\nCtrl+Shift+W  {wide}\nF11  מסך מלא    F5  טעינה מחדש    F1  עזרה',
            tipNoPlayReady: 'Disney+ מספק איכות גבוהה מברירת המחדל (עד 720p) רק עם DRM בחומרה (PlayReady SL3000), שלא זוהה במחשב הזה. אם הגרפיקה תומכת בו, סגרו את האפליקציה לגמרי ופתחו אותה מחדש.',
            tipNoHdcp: 'חיבור המסך לא מדווח על HDCP, לכן Disney+ מופעל באיכות ברירת המחדל (עד 720p). הגורמים לכך הם שולחן עבודה מרוחק, כרטיסי לכידה, מפצלים וחלק מתחנות העגינה: חברו את המסך ישירות למחשב.',
            tipNoHdcp22: '4K HDR דורש HDCP 2.2 בחיבור המסך, לכן נעשה שימוש ב-1080p. השתמשו במסך, בכבל וביציאה שתומכים ב-HDCP 2.2.',
            tipNoHevc: '4K HDR דורש פענוח HEVC של 10 ביט בחומרה, והמחשב הזה לא מדווח עליו, לכן נעשה שימוש ב-1080p. עדכנו את מנהל ההתקן של הגרפיקה או התקינו את "HEVC Video Extensions" מ-Microsoft Store.',
            tipHdrOff: 'כדי לראות 4K ב-HDR, הפעילו HDR ב-Windows: הגדרות ← מערכת ← תצוגה ← השתמש ב-HDR.',
            tipOutput: 'כרטיס המסך לא עבר את הגנת הפלט של Disney+, לכן ההפעלה היא ב-720p.',
            tipUhdCrash: 'בהפעלת 4K HDR מנהל ההתקן של הגרפיקה קרס או שהמחשב הפסיק להגיב, לכן ההפעלה היא ב-1080p.',
            tipUseIgpu: 'אם במעבד יש גרפיקה משולבת של Intel, חברו את המסך ליציאת הווידאו של לוח האם.',
            tipIgpuHere: 'במחשב הזה יש גם גרפיקה של Intel. כדי להשתמש בה, חברו את המסך ליציאת הווידאו של לוח האם; במחשב נייד, העבירו את מצב הגרפיקה להיברידי.',
        },
    }

    // Our sections on Disney+'s Settings page (profile icon → Settings), and the hints that point there.
    // usageName is Disney+'s official name of its "Data Usage" setting on that page, which also decides our quality.
    // {level} {res} {sec} are filled in by the caller; {recheck} {usage} are envRecheck / usageName (see t()).
    const I18N_PAGE = {
        en: {
            pageQuality: 'Playback quality', pageEnv: 'Environment check',
            qOff: 'Disney+ default', usageName: 'Data Usage',
            usageAuto: 'On this PC: {level} (see the environment check below)',
            usageOther: 'With this choice, Disney+ chooses the quality (up to 720p in a browser).',
            qNote: 'Changes apply from the next video you start. A video that is playing keeps its quality.',
            envGpu: 'Graphics', envDrm: 'Hardware DRM (PlayReady SL3000)', envHdcp: 'Output protection (HDCP)',
            envHevc: 'HEVC 10-bit decoding (4K HDR)', envHdr: 'HDR display',
            envYes: 'Supported', envNo: 'Not supported', envNone: 'Not reported', envChecking: 'Checking…',
            envResult: 'Highest quality on this PC: {level}',
            envFailed: '{level} failed during playback. This PC uses a lower quality until you check again.',
            envRecheck: 'Check again', envLast: 'Last video: {res}, picture after {sec} s',
            wideDesc: 'Zooms films wider than the window (up to 2.39:1) so they fill a 21:9 screen',
            shortcuts: 'Keyboard shortcuts',
            helpWhere: '{style}, {wide}: {settings} (⚙) at the bottom right of the player\n{speed}: the button next to it\nAll settings, including “{usage}”: profile icon → {settings}',
            qualityInPlayer: 'The quality follows “{usage}” on the {settings} page (profile icon → {settings}) and changes from the next video.',
            tipRetry: 'After updating the graphics driver, choose “{recheck}” on the {settings} page.',
            checkUpdates: 'Check for updates', autoUpdate: 'Check for updates automatically',
            'usage.auto': 'Automatic', 'usage.moderate': 'Moderate', 'usage.saveData': 'Save Data',
            hqGpuCrash: 'The graphics process crashed, so Disney+’s default quality is used. Restart the app to get high quality back.',
        },
        'zh-Hant': {
            pageQuality: '播放畫質', pageEnv: '環境偵測',
            qOff: 'Disney+ 預設', usageName: '數據用量',
            usageAuto: '這台電腦：{level}（見下方的環境偵測）',
            usageOther: '選擇這個選項時，由 Disney+ 決定畫質（瀏覽器最高 720p）。',
            qNote: '變更從下一部開始播放的影片套用，正在播放的影片維持原本的畫質。',
            envGpu: '顯示卡', envDrm: '硬體 DRM（PlayReady SL3000）', envHdcp: '輸出保護（HDCP）',
            envHevc: 'HEVC 10 位元解碼（4K HDR）', envHdr: 'HDR 顯示',
            envYes: '支援', envNo: '不支援', envNone: '未回報', envChecking: '偵測中…',
            envResult: '這台電腦的最高畫質：{level}',
            envFailed: '{level} 在播放時失敗，重新偵測之前這台電腦會使用較低的畫質。',
            envRecheck: '重新偵測', envLast: '上一部影片：{res}，{sec} 秒後出現畫面',
            wideDesc: '放大比視窗更寬的電影（最多 2.39:1），讓畫面填滿 21:9 螢幕',
            shortcuts: '快捷鍵',
            helpWhere: '{style}、{wide}：播放器右下角「{settings}」\n{speed}：「{settings}」旁的按鈕\n所有設定（包括「{usage}」）：個人頭像 →「{settings}」',
            qualityInPlayer: '畫質依「{settings}」頁面的「{usage}」決定（個人頭像 →「{settings}」），從下一部影片開始套用。',
            tipRetry: '更新顯示卡驅動程式後，到「{settings}」頁面按「{recheck}」。',
            checkUpdates: '檢查更新', autoUpdate: '自動檢查更新',
            'usage.auto': '自動', 'usage.moderate': '中等', 'usage.saveData': '節省數據',
            hqGpuCrash: '顯示卡程序剛才當機，已改用 Disney+ 預設畫質。重新開啟程式即可恢復高畫質。',
        },
        'zh-Hans': {
            pageQuality: '播放画质', pageEnv: '环境检测',
            qOff: 'Disney+ 默认', usageName: '数据使用',
            usageAuto: '这台电脑：{level}（见下方的环境检测）',
            usageOther: '选择这个选项时，由 Disney+ 决定画质（浏览器最高 720p）。',
            qNote: '更改从下一部开始播放的视频生效，正在播放的视频保持原来的画质。',
            envGpu: '显卡', envDrm: '硬件 DRM（PlayReady SL3000）', envHdcp: '输出保护（HDCP）',
            envHevc: 'HEVC 10 位解码（4K HDR）', envHdr: 'HDR 显示',
            envYes: '支持', envNo: '不支持', envNone: '未报告', envChecking: '检测中…',
            envResult: '这台电脑的最高画质：{level}',
            envFailed: '{level} 在播放时失败，重新检测之前这台电脑会使用较低的画质。',
            envRecheck: '重新检测', envLast: '上一部视频：{res}，{sec} 秒后出现画面',
            wideDesc: '放大比窗口更宽的电影（最多 2.39:1），让画面填满 21:9 屏幕',
            shortcuts: '快捷键',
            helpWhere: '{style}、{wide}：播放器右下角“{settings}”\n{speed}：“{settings}”旁边的按钮\n所有设置（包括“{usage}”）：个人头像 →“{settings}”',
            qualityInPlayer: '画质依“{settings}”页面的“{usage}”决定（个人头像 →“{settings}”），从下一部视频开始生效。',
            tipRetry: '更新显卡驱动程序后，到“{settings}”页面点击“{recheck}”。',
            checkUpdates: '检查更新', autoUpdate: '自动检查更新',
            'usage.auto': '自动', 'usage.moderate': '中等', 'usage.saveData': '节省数据',
            hqGpuCrash: '显卡进程刚才崩溃，已改用 Disney+ 默认画质。重新打开程序即可恢复高画质。',
        },
        ja: {
            pageQuality: '再生画質', pageEnv: '環境チェック',
            qOff: 'Disney+ の標準', usageName: 'データ使用量',
            usageAuto: 'この PC：{level}（下の環境チェックを参照）',
            usageOther: 'この設定では画質を Disney+ が選択します（ブラウザーでは最大 720p）。',
            qNote: '変更は次に再生を始める動画から適用されます。再生中の動画の画質は変わりません。',
            envGpu: 'グラフィックス', envDrm: 'ハードウェア DRM（PlayReady SL3000）', envHdcp: '出力保護（HDCP）',
            envHevc: 'HEVC 10 ビット デコード（4K HDR）', envHdr: 'HDR ディスプレイ',
            envYes: '対応', envNo: '非対応', envNone: '報告なし', envChecking: 'チェック中…',
            envResult: 'この PC の最高画質：{level}',
            envFailed: '再生中に {level} が失敗したため、再チェックするまでこの PC では低い画質を使用します。',
            envRecheck: '再チェック', envLast: '前回の動画：{res}、{sec} 秒で映像表示',
            wideDesc: 'ウィンドウより横長の映画（最大 2.39:1）を拡大して 21:9 の画面いっぱいに表示',
            shortcuts: 'キーボード ショートカット',
            helpWhere: '{style}、{wide}：プレーヤー右下の{settings}（⚙）\n{speed}：その隣のボタン\nすべての設定（「{usage}」を含む）：プロフィール アイコン → {settings}',
            qualityInPlayer: '画質は{settings}ページ（プロフィール アイコン → {settings}）の「{usage}」で決まり、次の動画から変わります。',
            tipRetry: 'グラフィックス ドライバーを更新したら、{settings}ページで「{recheck}」を選んでください。',
            checkUpdates: '更新を確認', autoUpdate: '更新を自動的に確認',
            'usage.auto': '自動', 'usage.moderate': '適度なデータ使用量を維持', 'usage.saveData': 'データ使用量を節約',
            hqGpuCrash: 'グラフィックス プロセスがクラッシュしたため、Disney+ の標準画質に切り替えました。アプリを再起動すると高画質に戻ります。',
        },
        ko: {
            pageQuality: '재생 화질', pageEnv: '환경 확인',
            qOff: 'Disney+ 기본값', usageName: '데이터 사용량',
            usageAuto: '이 PC: {level}(아래 환경 확인 참조)',
            usageOther: '이 설정에서는 Disney+가 화질을 선택합니다(브라우저에서 최대 720p).',
            qNote: '변경 사항은 다음에 재생을 시작하는 동영상부터 적용됩니다. 재생 중인 동영상의 화질은 그대로 유지됩니다.',
            envGpu: '그래픽', envDrm: '하드웨어 DRM(PlayReady SL3000)', envHdcp: '출력 보호(HDCP)',
            envHevc: 'HEVC 10비트 디코딩(4K HDR)', envHdr: 'HDR 디스플레이',
            envYes: '지원', envNo: '지원 안 함', envNone: '보고 없음', envChecking: '확인 중…',
            envResult: '이 PC의 최고 화질: {level}',
            envFailed: '재생 중 {level}이(가) 실패하여 다시 확인할 때까지 이 PC는 더 낮은 화질을 사용합니다.',
            envRecheck: '다시 확인', envLast: '마지막 동영상: {res}, {sec}초 후 화면 표시',
            wideDesc: '창보다 넓은 영화(최대 2.39:1)를 확대해 21:9 화면을 채웁니다',
            shortcuts: '바로 가기 키',
            helpWhere: '{style}, {wide}: 플레이어 오른쪽 아래 {settings}(⚙)\n{speed}: 그 옆의 버튼\n모든 설정(‘{usage}’ 포함): 프로필 아이콘 → {settings}',
            qualityInPlayer: '화질은 {settings} 페이지(프로필 아이콘 → {settings})의 ‘{usage}’에 따라 정해지며 다음 동영상부터 바뀝니다.',
            tipRetry: '그래픽 드라이버를 업데이트한 후 {settings} 페이지에서 ‘{recheck}’을(를) 선택하세요.',
            checkUpdates: '업데이트 확인', autoUpdate: '업데이트 자동 확인',
            'usage.auto': '자동', 'usage.moderate': '중간', 'usage.saveData': '데이터 절약',
            hqGpuCrash: '그래픽 프로세스가 중단되어 Disney+ 기본 화질로 전환했습니다. 앱을 다시 시작하면 고화질로 돌아갑니다.',
        },
        es: {
            pageQuality: 'Calidad de reproducción', pageEnv: 'Comprobación del equipo',
            qOff: 'Predeterminada de Disney+', usageName: 'Uso de datos',
            usageAuto: 'En este PC: {level} (consulta la comprobación de abajo)',
            usageOther: 'Con esta opción, Disney+ elige la calidad (hasta 720p en un navegador).',
            qNote: 'Los cambios se aplican desde el siguiente vídeo que empieces. El vídeo en reproducción mantiene su calidad.',
            envGpu: 'Gráficos', envDrm: 'DRM por hardware (PlayReady SL3000)', envHdcp: 'Protección de salida (HDCP)',
            envHevc: 'Decodificación HEVC de 10 bits (4K HDR)', envHdr: 'Pantalla HDR',
            envYes: 'Compatible', envNo: 'No compatible', envNone: 'No informado', envChecking: 'Comprobando…',
            envResult: 'Calidad máxima en este PC: {level}',
            envFailed: '{level} falló durante la reproducción. Este PC usará una calidad menor hasta que vuelvas a comprobarlo.',
            envRecheck: 'Volver a comprobar', envLast: 'Último vídeo: {res}, imagen en {sec} s',
            wideDesc: 'Amplía las películas más anchas que la ventana (hasta 2,39:1) para llenar una pantalla 21:9',
            shortcuts: 'Atajos de teclado',
            helpWhere: '{style}, {wide}: {settings} (⚙) abajo a la derecha del reproductor\n{speed}: el botón de al lado\nTodos los ajustes, incluido «{usage}»: icono del perfil → {settings}',
            qualityInPlayer: 'La calidad depende de «{usage}» en la página {settings} (icono del perfil → {settings}) y cambia desde el siguiente vídeo.',
            tipRetry: 'Después de actualizar el controlador de gráficos, elige «{recheck}» en la página {settings}.',
            checkUpdates: 'Buscar actualizaciones', autoUpdate: 'Buscar actualizaciones automáticamente',
            'usage.auto': 'Automático', 'usage.moderate': 'Moderado', 'usage.saveData': 'Ahorrar datos',
            hqGpuCrash: 'El proceso gráfico se bloqueó; se usa la calidad predeterminada de Disney+. Reinicia la aplicación para recuperar la alta calidad.',
        },
        fr: {
            pageQuality: 'Qualité de lecture', pageEnv: 'Vérification du PC',
            qOff: 'Par défaut de Disney+', usageName: 'Gestion des données',
            usageAuto: 'Sur ce PC : {level} (voir la vérification ci-dessous)',
            usageOther: 'Avec ce choix, Disney+ choisit la qualité (jusqu’à 720p dans un navigateur).',
            qNote: 'Les modifications s’appliquent à la prochaine vidéo lancée. La vidéo en cours garde sa qualité.',
            envGpu: 'Carte graphique', envDrm: 'DRM matériel (PlayReady SL3000)', envHdcp: 'Protection de sortie (HDCP)',
            envHevc: 'Décodage HEVC 10 bits (4K HDR)', envHdr: 'Affichage HDR',
            envYes: 'Pris en charge', envNo: 'Non pris en charge', envNone: 'Non signalée', envChecking: 'Vérification…',
            envResult: 'Qualité maximale sur ce PC : {level}',
            envFailed: 'La {level} a échoué pendant la lecture. Ce PC utilise une qualité inférieure jusqu’à la prochaine vérification.',
            envRecheck: 'Vérifier à nouveau', envLast: 'Dernière vidéo : {res}, image après {sec} s',
            wideDesc: 'Agrandit les films plus larges que la fenêtre (jusqu’à 2,39:1) pour remplir un écran 21:9',
            shortcuts: 'Raccourcis clavier',
            helpWhere: '{style}, {wide} : {settings} (⚙) en bas à droite du lecteur\n{speed} : le bouton à côté\nTous les réglages, dont « {usage} » : icône du profil → {settings}',
            qualityInPlayer: 'La qualité suit « {usage} » dans la page {settings} (icône du profil → {settings}) et change à partir de la vidéo suivante.',
            tipRetry: 'Après la mise à jour du pilote graphique, choisissez « {recheck} » dans la page {settings}.',
            checkUpdates: 'Rechercher des mises à jour', autoUpdate: 'Rechercher automatiquement les mises à jour',
            'usage.auto': 'Automatique', 'usage.moderate': 'Moyenne', 'usage.saveData': 'Économie des données',
            hqGpuCrash: 'Le processus graphique a planté ; la qualité par défaut de Disney+ est utilisée. Redémarrez l’application pour retrouver la haute qualité.',
        },
        de: {
            pageQuality: 'Wiedergabequalität', pageEnv: 'Systemprüfung',
            qOff: 'Disney+-Standard', usageName: 'Datennutzung',
            usageAuto: 'Auf diesem PC: {level} (siehe Systemprüfung unten)',
            usageOther: 'Bei dieser Auswahl wählt Disney+ die Qualität (im Browser bis 720p).',
            qNote: 'Änderungen gelten ab dem nächsten Video, das du startest. Ein laufendes Video behält seine Qualität.',
            envGpu: 'Grafik', envDrm: 'Hardware-DRM (PlayReady SL3000)', envHdcp: 'Ausgabeschutz (HDCP)',
            envHevc: 'HEVC-10-Bit-Decodierung (4K HDR)', envHdr: 'HDR-Anzeige',
            envYes: 'Unterstützt', envNo: 'Nicht unterstützt', envNone: 'Nicht gemeldet', envChecking: 'Wird geprüft…',
            envResult: 'Höchste Qualität auf diesem PC: {level}',
            envFailed: '{level} ist bei der Wiedergabe fehlgeschlagen. Bis zur nächsten Prüfung nutzt dieser PC eine niedrigere Qualität.',
            envRecheck: 'Erneut prüfen', envLast: 'Letztes Video: {res}, Bild nach {sec} s',
            wideDesc: 'Vergrößert Filme, die breiter als das Fenster sind (bis 2,39:1), sodass sie einen 21:9-Bildschirm füllen',
            shortcuts: 'Tastenkombinationen',
            helpWhere: '{style}, {wide}: {settings} (⚙) unten rechts im Player\n{speed}: die Schaltfläche daneben\nAlle Einstellungen inkl. „{usage}“: Profilsymbol → {settings}',
            qualityInPlayer: 'Die Qualität richtet sich nach „{usage}“ auf der Seite {settings} (Profilsymbol → {settings}) und ändert sich ab dem nächsten Video.',
            tipRetry: 'Wähle nach dem Update des Grafiktreibers auf der Seite {settings} „{recheck}“.',
            checkUpdates: 'Nach Updates suchen', autoUpdate: 'Automatisch nach Updates suchen',
            'usage.auto': 'Automatisch', 'usage.moderate': 'Mittel', 'usage.saveData': 'Weniger Datenverbrauch',
            hqGpuCrash: 'Der Grafikprozess ist abgestürzt, daher wird die Standardqualität von Disney+ verwendet. Starte die App neu, um wieder hohe Qualität zu erhalten.',
        },
        it: {
            pageQuality: 'Qualità di riproduzione', pageEnv: 'Verifica del PC',
            qOff: 'Predefinita di Disney+', usageName: 'Utilizzo dati',
            usageAuto: 'Su questo PC: {level} (vedi la verifica qui sotto)',
            usageOther: 'Con questa scelta, la qualità la sceglie Disney+ (fino a 720p in un browser).',
            qNote: 'Le modifiche valgono dal prossimo video avviato. Il video in riproduzione mantiene la sua qualità.',
            envGpu: 'Scheda grafica', envDrm: 'DRM hardware (PlayReady SL3000)', envHdcp: 'Protezione dell’uscita (HDCP)',
            envHevc: 'Decodifica HEVC a 10 bit (4K HDR)', envHdr: 'Display HDR',
            envYes: 'Supportato', envNo: 'Non supportato', envNone: 'Non segnalata', envChecking: 'Verifica in corso…',
            envResult: 'Qualità massima su questo PC: {level}',
            envFailed: '{level} non ha funzionato durante la riproduzione. Questo PC userà una qualità inferiore fino alla prossima verifica.',
            envRecheck: 'Verifica di nuovo', envLast: 'Ultimo video: {res}, immagine dopo {sec} s',
            wideDesc: 'Ingrandisce i film più larghi della finestra (fino a 2,39:1) per riempire uno schermo 21:9',
            shortcuts: 'Scorciatoie da tastiera',
            helpWhere: '{style}, {wide}: {settings} (⚙) in basso a destra nel player\n{speed}: il pulsante accanto\nTutte le impostazioni, compreso “{usage}”: icona del profilo → {settings}',
            qualityInPlayer: 'La qualità segue “{usage}” nella pagina {settings} (icona del profilo → {settings}) e cambia dal video successivo.',
            tipRetry: 'Dopo aver aggiornato il driver grafico, scegli “{recheck}” nella pagina {settings}.',
            checkUpdates: 'Controlla aggiornamenti', autoUpdate: 'Controlla automaticamente gli aggiornamenti',
            'usage.auto': 'Automatico', 'usage.moderate': 'Medio', 'usage.saveData': 'Risparmia dati',
            hqGpuCrash: 'Il processo grafico si è arrestato, quindi viene usata la qualità predefinita di Disney+. Riavvia l’app per riavere l’alta qualità.',
        },
        'pt-BR': {
            pageQuality: 'Qualidade de reprodução', pageEnv: 'Verificação do PC',
            qOff: 'Padrão do Disney+', usageName: 'Uso de dados',
            usageAuto: 'Neste PC: {level} (veja a verificação abaixo)',
            usageOther: 'Com esta opção, o Disney+ escolhe a qualidade (até 720p em um navegador).',
            qNote: 'As alterações valem a partir do próximo vídeo que você iniciar. O vídeo em reprodução mantém a qualidade.',
            envGpu: 'Placa de vídeo', envDrm: 'DRM por hardware (PlayReady SL3000)', envHdcp: 'Proteção de saída (HDCP)',
            envHevc: 'Decodificação HEVC de 10 bits (4K HDR)', envHdr: 'Tela HDR',
            envYes: 'Compatível', envNo: 'Não compatível', envNone: 'Não informado', envChecking: 'Verificando…',
            envResult: 'Qualidade máxima neste PC: {level}',
            envFailed: '{level} falhou durante a reprodução. Este PC usará uma qualidade menor até você verificar novamente.',
            envRecheck: 'Verificar novamente', envLast: 'Último vídeo: {res}, imagem em {sec} s',
            wideDesc: 'Amplia filmes mais largos que a janela (até 2,39:1) para preencher uma tela 21:9',
            shortcuts: 'Atalhos de teclado',
            helpWhere: '{style}, {wide}: {settings} (⚙) no canto inferior direito do player\n{speed}: o botão ao lado\nTodas as configurações, incluindo “{usage}”: ícone do perfil → {settings}',
            qualityInPlayer: 'A qualidade segue “{usage}” na página {settings} (ícone do perfil → {settings}) e muda a partir do próximo vídeo.',
            tipRetry: 'Depois de atualizar o driver de vídeo, escolha “{recheck}” na página {settings}.',
            checkUpdates: 'Verificar atualizações', autoUpdate: 'Verificar atualizações automaticamente',
            'usage.auto': 'Automático', 'usage.moderate': 'Moderado', 'usage.saveData': 'Economia de dados',
            hqGpuCrash: 'O processo gráfico travou, então é usada a qualidade padrão do Disney+. Reinicie o aplicativo para voltar à alta qualidade.',
        },
        'pt-PT': {
            pageQuality: 'Qualidade de reprodução', pageEnv: 'Verificação do PC',
            qOff: 'Predefinição do Disney+', usageName: 'Utilização de dados',
            usageAuto: 'Neste PC: {level} (consulte a verificação abaixo)',
            usageOther: 'Com esta opção, o Disney+ escolhe a qualidade (até 720p num browser).',
            qNote: 'As alterações aplicam-se a partir do próximo vídeo que iniciar. O vídeo em reprodução mantém a qualidade.',
            envGpu: 'Placa gráfica', envDrm: 'DRM por hardware (PlayReady SL3000)', envHdcp: 'Proteção de saída (HDCP)',
            envHevc: 'Descodificação HEVC de 10 bits (4K HDR)', envHdr: 'Ecrã HDR',
            envYes: 'Suportado', envNo: 'Não suportado', envNone: 'Não indicado', envChecking: 'A verificar…',
            envResult: 'Qualidade máxima neste PC: {level}',
            envFailed: '{level} falhou durante a reprodução. Este PC usa uma qualidade inferior até voltar a verificar.',
            envRecheck: 'Verificar novamente', envLast: 'Último vídeo: {res}, imagem após {sec} s',
            wideDesc: 'Amplia filmes mais largos do que a janela (até 2,39:1) para preencher um ecrã 21:9',
            shortcuts: 'Atalhos de teclado',
            helpWhere: '{style}, {wide}: {settings} (⚙) no canto inferior direito do leitor\n{speed}: o botão ao lado\nTodas as definições, incluindo “{usage}”: ícone do perfil → {settings}',
            qualityInPlayer: 'A qualidade segue “{usage}” na página {settings} (ícone do perfil → {settings}) e muda a partir do próximo vídeo.',
            tipRetry: 'Depois de atualizar o controlador gráfico, escolha “{recheck}” na página {settings}.',
            checkUpdates: 'Procurar atualizações', autoUpdate: 'Procurar atualizações automaticamente',
            'usage.auto': 'Automática', 'usage.moderate': 'Moderada', 'usage.saveData': 'Poupar dados',
            hqGpuCrash: 'O processo gráfico falhou, por isso é usada a qualidade predefinida do Disney+. Reinicie a aplicação para voltar à alta qualidade.',
        },
        nl: {
            pageQuality: 'Afspeelkwaliteit', pageEnv: 'Systeemcontrole',
            qOff: 'Standaard van Disney+', usageName: 'Dataverbruik',
            usageAuto: 'Op deze pc: {level} (zie de systeemcontrole hieronder)',
            usageOther: 'Bij deze keuze kiest Disney+ de kwaliteit (tot 720p in een browser).',
            qNote: 'Wijzigingen gelden vanaf de volgende video die je start. Een video die speelt, houdt zijn kwaliteit.',
            envGpu: 'Videokaart', envDrm: 'Hardware-DRM (PlayReady SL3000)', envHdcp: 'Uitvoerbeveiliging (HDCP)',
            envHevc: 'HEVC 10-bit-decodering (4K HDR)', envHdr: 'HDR-scherm',
            envYes: 'Ondersteund', envNo: 'Niet ondersteund', envNone: 'Niet gemeld', envChecking: 'Controleren…',
            envResult: 'Hoogste kwaliteit op deze pc: {level}',
            envFailed: '{level} is mislukt tijdens het afspelen. Deze pc gebruikt een lagere kwaliteit tot je opnieuw controleert.',
            envRecheck: 'Opnieuw controleren', envLast: 'Laatste video: {res}, beeld na {sec} s',
            wideDesc: 'Vergroot films die breder zijn dan het venster (tot 2,39:1) zodat ze een 21:9-scherm vullen',
            shortcuts: 'Sneltoetsen',
            helpWhere: '{style}, {wide}: {settings} (⚙) rechtsonder in de speler\n{speed}: de knop ernaast\nAlle instellingen, ook ‘{usage}’: profielicoon → {settings}',
            qualityInPlayer: 'De kwaliteit volgt ‘{usage}’ op de pagina {settings} (profielicoon → {settings}) en verandert vanaf de volgende video.',
            tipRetry: 'Kies na het bijwerken van het grafische stuurprogramma ‘{recheck}’ op de pagina {settings}.',
            checkUpdates: 'Controleren op updates', autoUpdate: 'Automatisch controleren op updates',
            'usage.auto': 'Automatisch', 'usage.moderate': 'Gemiddeld', 'usage.saveData': 'Data besparen',
            hqGpuCrash: 'Het grafische proces is vastgelopen, dus de standaardkwaliteit van Disney+ wordt gebruikt. Start de app opnieuw om hoge kwaliteit terug te krijgen.',
        },
        pl: {
            pageQuality: 'Jakość odtwarzania', pageEnv: 'Sprawdzanie komputera',
            qOff: 'Domyślna Disney+', usageName: 'Zużycie danych',
            usageAuto: 'Na tym komputerze: {level} (zobacz sprawdzanie poniżej)',
            usageOther: 'Przy tym wyborze jakość wybiera Disney+ (do 720p w przeglądarce).',
            qNote: 'Zmiany obowiązują od następnego uruchomionego filmu. Odtwarzany film zachowuje swoją jakość.',
            envGpu: 'Grafika', envDrm: 'Sprzętowy DRM (PlayReady SL3000)', envHdcp: 'Ochrona wyjścia (HDCP)',
            envHevc: 'Dekodowanie HEVC 10-bit (4K HDR)', envHdr: 'Wyświetlacz HDR',
            envYes: 'Obsługiwane', envNo: 'Nieobsługiwane', envNone: 'Brak informacji', envChecking: 'Sprawdzanie…',
            envResult: 'Najwyższa jakość na tym komputerze: {level}',
            envFailed: '{level} nie działa podczas odtwarzania. Do ponownego sprawdzenia ten komputer używa niższej jakości.',
            envRecheck: 'Sprawdź ponownie', envLast: 'Ostatni film: {res}, obraz po {sec} s',
            wideDesc: 'Powiększa filmy szersze niż okno (do 2,39:1), aby wypełniały ekran 21:9',
            shortcuts: 'Skróty klawiszowe',
            helpWhere: '{style}, {wide}: {settings} (⚙) w prawym dolnym rogu odtwarzacza\n{speed}: przycisk obok\nWszystkie ustawienia, w tym „{usage}”: ikona profilu → {settings}',
            qualityInPlayer: 'Jakość zależy od ustawienia „{usage}” na stronie {settings} (ikona profilu → {settings}) i zmienia się od następnego filmu.',
            tipRetry: 'Po aktualizacji sterownika grafiki wybierz „{recheck}” na stronie {settings}.',
            checkUpdates: 'Sprawdź aktualizacje', autoUpdate: 'Automatycznie sprawdzaj aktualizacje',
            'usage.auto': 'Automatyczne', 'usage.moderate': 'Średnie', 'usage.saveData': 'Oszczędzaj dane',
            hqGpuCrash: 'Proces graficzny uległ awarii, więc używana jest domyślna jakość Disney+. Uruchom aplikację ponownie, aby przywrócić wysoką jakość.',
        },
        tr: {
            pageQuality: 'Oynatma kalitesi', pageEnv: 'Sistem denetimi',
            qOff: 'Disney+ varsayılanı', usageName: 'Veri Kullanımı',
            usageAuto: 'Bu bilgisayarda: {level} (aşağıdaki sistem denetimine bakın)',
            usageOther: 'Bu seçenekte kaliteyi Disney+ seçer (tarayıcıda en fazla 720p).',
            qNote: 'Değişiklikler başlattığınız bir sonraki videodan itibaren geçerli olur. Oynatılan video kalitesini korur.',
            envGpu: 'Grafik', envDrm: 'Donanım DRM’i (PlayReady SL3000)', envHdcp: 'Çıkış koruması (HDCP)',
            envHevc: 'HEVC 10 bit kod çözme (4K HDR)', envHdr: 'HDR ekran',
            envYes: 'Destekleniyor', envNo: 'Desteklenmiyor', envNone: 'Bildirilmedi', envChecking: 'Denetleniyor…',
            envResult: 'Bu bilgisayardaki en yüksek kalite: {level}',
            envFailed: '{level} oynatma sırasında başarısız oldu. Yeniden denetleyene kadar bu bilgisayar daha düşük bir kalite kullanır.',
            envRecheck: 'Yeniden denetle', envLast: 'Son video: {res}, görüntü {sec} sn sonra',
            wideDesc: 'Pencereden geniş filmleri (en fazla 2,39:1) 21:9 ekranı dolduracak şekilde büyütür',
            shortcuts: 'Klavye kısayolları',
            helpWhere: '{style}, {wide}: oynatıcının sağ altındaki {settings} (⚙)\n{speed}: yanındaki düğme\n“{usage}” dahil tüm ayarlar: profil simgesi → {settings}',
            qualityInPlayer: 'Kalite, {settings} sayfasındaki “{usage}” ayarına göre belirlenir (profil simgesi → {settings}) ve bir sonraki videodan itibaren değişir.',
            tipRetry: 'Grafik sürücüsünü güncelledikten sonra {settings} sayfasında “{recheck}” seçeneğini seçin.',
            checkUpdates: 'Güncellemeleri denetle', autoUpdate: 'Güncellemeleri otomatik denetle',
            'usage.auto': 'Otomatik', 'usage.moderate': 'Orta', 'usage.saveData': 'Veri Tasarrufu',
            hqGpuCrash: 'Grafik işlemi çöktü, bu yüzden Disney+ varsayılan kalitesi kullanılıyor. Yüksek kaliteye dönmek için uygulamayı yeniden başlatın.',
        },
        sv: {
            pageQuality: 'Uppspelningskvalitet', pageEnv: 'Systemkontroll',
            qOff: 'Disney+ standard', usageName: 'Dataanvändning',
            usageAuto: 'På den här datorn: {level} (se systemkontrollen nedan)',
            usageOther: 'Med det här valet väljer Disney+ kvaliteten (upp till 720p i en webbläsare).',
            qNote: 'Ändringar gäller från nästa video du startar. En video som spelas behåller sin kvalitet.',
            envGpu: 'Grafik', envDrm: 'Hårdvaru-DRM (PlayReady SL3000)', envHdcp: 'Utgångsskydd (HDCP)',
            envHevc: 'HEVC 10-bitars avkodning (4K HDR)', envHdr: 'HDR-skärm',
            envYes: 'Stöds', envNo: 'Stöds inte', envNone: 'Rapporteras inte', envChecking: 'Kontrollerar…',
            envResult: 'Högsta kvalitet på den här datorn: {level}',
            envFailed: '{level} misslyckades under uppspelningen. Datorn använder en lägre kvalitet tills du kontrollerar igen.',
            envRecheck: 'Kontrollera igen', envLast: 'Senaste video: {res}, bild efter {sec} s',
            wideDesc: 'Förstorar filmer som är bredare än fönstret (upp till 2,39:1) så att de fyller en 21:9-skärm',
            shortcuts: 'Kortkommandon',
            helpWhere: '{style}, {wide}: {settings} (⚙) nere till höger i spelaren\n{speed}: knappen bredvid\nAlla inställningar, även ”{usage}”: profilikonen → {settings}',
            qualityInPlayer: 'Kvaliteten följer ”{usage}” på sidan {settings} (profilikonen → {settings}) och ändras från nästa video.',
            tipRetry: 'Välj ”{recheck}” på sidan {settings} när du har uppdaterat grafikdrivrutinen.',
            checkUpdates: 'Sök efter uppdateringar', autoUpdate: 'Sök efter uppdateringar automatiskt',
            'usage.auto': 'Automatisk', 'usage.moderate': 'Måttlig', 'usage.saveData': 'Spara data',
            hqGpuCrash: 'Grafikprocessen kraschade, så Disney+ standardkvalitet används. Starta om appen för att få tillbaka hög kvalitet.',
        },
        da: {
            pageQuality: 'Afspilningskvalitet', pageEnv: 'Systemkontrol',
            qOff: 'Disney+ standard', usageName: 'Dataforbrug',
            usageAuto: 'På denne pc: {level} (se systemkontrollen nedenfor)',
            usageOther: 'Med dette valg vælger Disney+ kvaliteten (op til 720p i en browser).',
            qNote: 'Ændringer gælder fra den næste video, du starter. En video, der afspilles, beholder sin kvalitet.',
            envGpu: 'Grafik', envDrm: 'Hardware-DRM (PlayReady SL3000)', envHdcp: 'Outputbeskyttelse (HDCP)',
            envHevc: 'HEVC 10-bit-afkodning (4K HDR)', envHdr: 'HDR-skærm',
            envYes: 'Understøttet', envNo: 'Ikke understøttet', envNone: 'Ikke rapporteret', envChecking: 'Kontrollerer…',
            envResult: 'Højeste kvalitet på denne pc: {level}',
            envFailed: '{level} mislykkedes under afspilningen. Denne pc bruger en lavere kvalitet, indtil du kontrollerer igen.',
            envRecheck: 'Kontrollér igen', envLast: 'Seneste video: {res}, billede efter {sec} s',
            wideDesc: 'Forstørrer film, der er bredere end vinduet (op til 2,39:1), så de fylder en 21:9-skærm',
            shortcuts: 'Tastaturgenveje',
            helpWhere: '{style}, {wide}: {settings} (⚙) nederst til højre i afspilleren\n{speed}: knappen ved siden af\nAlle indstillinger, også "{usage}": profilikonet → {settings}',
            qualityInPlayer: 'Kvaliteten følger "{usage}" på siden {settings} (profilikonet → {settings}) og ændres fra næste video.',
            tipRetry: 'Vælg "{recheck}" på siden {settings}, når du har opdateret grafikdriveren.',
            checkUpdates: 'Søg efter opdateringer', autoUpdate: 'Søg automatisk efter opdateringer',
            'usage.auto': 'Automatisk', 'usage.moderate': 'Moderat', 'usage.saveData': 'Spar data',
            hqGpuCrash: 'Grafikprocessen gik ned, så Disney+ standardkvalitet bruges. Genstart appen for at få høj kvalitet tilbage.',
        },
        no: {
            pageQuality: 'Avspillingskvalitet', pageEnv: 'Systemsjekk',
            qOff: 'Disney+ standard', usageName: 'Databruk',
            usageAuto: 'På denne PC-en: {level} (se systemsjekken nedenfor)',
            usageOther: 'Med dette valget velger Disney+ kvaliteten (opptil 720p i en nettleser).',
            qNote: 'Endringer gjelder fra neste video du starter. En video som spilles av, beholder kvaliteten.',
            envGpu: 'Grafikk', envDrm: 'Maskinvare-DRM (PlayReady SL3000)', envHdcp: 'Utgangsbeskyttelse (HDCP)',
            envHevc: 'HEVC 10-biters dekoding (4K HDR)', envHdr: 'HDR-skjerm',
            envYes: 'Støttes', envNo: 'Støttes ikke', envNone: 'Ikke rapportert', envChecking: 'Sjekker…',
            envResult: 'Høyeste kvalitet på denne PC-en: {level}',
            envFailed: '{level} mislyktes under avspillingen. PC-en bruker lavere kvalitet til du sjekker på nytt.',
            envRecheck: 'Sjekk på nytt', envLast: 'Siste video: {res}, bilde etter {sec} s',
            wideDesc: 'Forstørrer filmer som er bredere enn vinduet (opptil 2,39:1), slik at de fyller en 21:9-skjerm',
            shortcuts: 'Hurtigtaster',
            helpWhere: '{style}, {wide}: {settings} (⚙) nederst til høyre i avspilleren\n{speed}: knappen ved siden av\nAlle innstillinger, også «{usage}»: profilikonet → {settings}',
            qualityInPlayer: 'Kvaliteten følger «{usage}» på siden {settings} (profilikonet → {settings}) og endres fra neste video.',
            tipRetry: 'Velg «{recheck}» på siden {settings} når du har oppdatert grafikkdriveren.',
            checkUpdates: 'Se etter oppdateringer', autoUpdate: 'Se etter oppdateringer automatisk',
            'usage.auto': 'Automatisk', 'usage.moderate': 'Moderat', 'usage.saveData': 'Spar data',
            hqGpuCrash: 'Grafikkprosessen krasjet, så Disney+ standardkvalitet brukes. Start appen på nytt for å få tilbake høy kvalitet.',
        },
        fi: {
            pageQuality: 'Toistolaatu', pageEnv: 'Järjestelmän tarkistus',
            qOff: 'Disney+:n oletus', usageName: 'Tiedonsiirto',
            usageAuto: 'Tällä tietokoneella: {level} (katso tarkistus alta)',
            usageOther: 'Tällä valinnalla Disney+ valitsee laadun (selaimessa enintään 720p).',
            qNote: 'Muutokset koskevat seuraavaa aloittamaasi videota. Toistettavan videon laatu ei muutu.',
            envGpu: 'Näytönohjain', envDrm: 'Laitteisto-DRM (PlayReady SL3000)', envHdcp: 'Lähdön suojaus (HDCP)',
            envHevc: 'HEVC 10-bittinen purku (4K HDR)', envHdr: 'HDR-näyttö',
            envYes: 'Tuettu', envNo: 'Ei tuettu', envNone: 'Ei ilmoitettu', envChecking: 'Tarkistetaan…',
            envResult: 'Tämän tietokoneen paras laatu: {level}',
            envFailed: '{level} epäonnistui toiston aikana. Tietokone käyttää heikompaa laatua, kunnes tarkistat uudelleen.',
            envRecheck: 'Tarkista uudelleen', envLast: 'Edellinen video: {res}, kuva {sec} s:n kuluttua',
            wideDesc: 'Suurentaa ikkunaa leveämmät elokuvat (enintään 2,39:1) täyttämään 21:9-näytön',
            shortcuts: 'Pikanäppäimet',
            helpWhere: '{style}, {wide}: {settings} (⚙) soittimen oikeassa alakulmassa\n{speed}: sen vieressä oleva painike\nKaikki asetukset, myös ”{usage}”: profiilikuvake → {settings}',
            qualityInPlayer: 'Laatu määräytyy {settings}-sivun asetuksesta ”{usage}” (profiilikuvake → {settings}) ja muuttuu seuraavasta videosta alkaen.',
            tipRetry: 'Kun olet päivittänyt näytönohjaimen ajurin, valitse {settings}-sivulla ”{recheck}”.',
            checkUpdates: 'Tarkista päivitykset', autoUpdate: 'Tarkista päivitykset automaattisesti',
            'usage.auto': 'Automaattinen', 'usage.moderate': 'Kohtalainen', 'usage.saveData': 'Datansäästö',
            hqGpuCrash: 'Grafiikkaprosessi kaatui, joten käytetään Disney+:n oletuslaatua. Käynnistä sovellus uudelleen palataksesi korkeaan laatuun.',
        },
        cs: {
            pageQuality: 'Kvalita přehrávání', pageEnv: 'Kontrola počítače',
            qOff: 'Výchozí Disney+', usageName: 'Využití dat',
            usageAuto: 'Na tomto počítači: {level} (viz kontrola níže)',
            usageOther: 'Při této volbě kvalitu volí Disney+ (v prohlížeči až 720p).',
            qNote: 'Změny platí od dalšího videa, které spustíte. Přehrávané video si kvalitu ponechá.',
            envGpu: 'Grafika', envDrm: 'Hardwarové DRM (PlayReady SL3000)', envHdcp: 'Ochrana výstupu (HDCP)',
            envHevc: '10bitové dekódování HEVC (4K HDR)', envHdr: 'Displej HDR',
            envYes: 'Podporováno', envNo: 'Nepodporováno', envNone: 'Nehlášeno', envChecking: 'Probíhá kontrola…',
            envResult: 'Nejvyšší kvalita na tomto počítači: {level}',
            envFailed: '{level} při přehrávání selhalo. Do další kontroly používá tento počítač nižší kvalitu.',
            envRecheck: 'Zkontrolovat znovu', envLast: 'Poslední video: {res}, obraz za {sec} s',
            wideDesc: 'Zvětší filmy širší než okno (až 2,39:1), aby vyplnily obrazovku 21:9',
            shortcuts: 'Klávesové zkratky',
            helpWhere: '{style}, {wide}: {settings} (⚙) vpravo dole v přehrávači\n{speed}: tlačítko vedle\nVšechna nastavení včetně „{usage}“: ikona profilu → {settings}',
            qualityInPlayer: 'Kvalita se řídí nastavením „{usage}“ na stránce {settings} (ikona profilu → {settings}) a mění se od dalšího videa.',
            tipRetry: 'Po aktualizaci grafického ovladače zvolte na stránce {settings} „{recheck}“.',
            checkUpdates: 'Vyhledat aktualizace', autoUpdate: 'Automaticky vyhledávat aktualizace',
            'usage.auto': 'Automaticky', 'usage.moderate': 'Střední', 'usage.saveData': 'Šetřit data',
            hqGpuCrash: 'Grafický proces selhal, proto se používá výchozí kvalita Disney+. Pro obnovení vysoké kvality restartujte aplikaci.',
        },
        sk: {
            pageQuality: 'Kvalita prehrávania', pageEnv: 'Kontrola počítača',
            qOff: 'Predvolené Disney+', usageName: 'Využívanie dát',
            usageAuto: 'Na tomto počítači: {level} (pozri kontrolu nižšie)',
            usageOther: 'Pri tejto voľbe kvalitu volí Disney+ (v prehliadači až 720p).',
            qNote: 'Zmeny platia od ďalšieho videa, ktoré spustíte. Prehrávané video si kvalitu ponechá.',
            envGpu: 'Grafika', envDrm: 'Hardvérové DRM (PlayReady SL3000)', envHdcp: 'Ochrana výstupu (HDCP)',
            envHevc: '10-bitové dekódovanie HEVC (4K HDR)', envHdr: 'Displej HDR',
            envYes: 'Podporované', envNo: 'Nepodporované', envNone: 'Nehlásené', envChecking: 'Prebieha kontrola…',
            envResult: 'Najvyššia kvalita na tomto počítači: {level}',
            envFailed: '{level} pri prehrávaní zlyhalo. Do ďalšej kontroly používa tento počítač nižšiu kvalitu.',
            envRecheck: 'Skontrolovať znova', envLast: 'Posledné video: {res}, obraz za {sec} s',
            wideDesc: 'Zväčší filmy širšie ako okno (až 2,39:1), aby vyplnili obrazovku 21:9',
            shortcuts: 'Klávesové skratky',
            helpWhere: '{style}, {wide}: {settings} (⚙) vpravo dole v prehrávači\n{speed}: tlačidlo vedľa\nVšetky nastavenia vrátane „{usage}“: ikona profilu → {settings}',
            qualityInPlayer: 'Kvalita sa riadi nastavením „{usage}“ na stránke {settings} (ikona profilu → {settings}) a mení sa od ďalšieho videa.',
            tipRetry: 'Po aktualizácii grafického ovládača zvoľte na stránke {settings} „{recheck}“.',
            checkUpdates: 'Vyhľadať aktualizácie', autoUpdate: 'Automaticky vyhľadávať aktualizácie',
            'usage.auto': 'Automaticky', 'usage.moderate': 'Obmedzené', 'usage.saveData': 'Šetriť dáta',
            hqGpuCrash: 'Grafický proces zlyhal, preto sa používa predvolená kvalita Disney+. Na obnovenie vysokej kvality reštartujte aplikáciu.',
        },
        hu: {
            pageQuality: 'Lejátszási minőség', pageEnv: 'Rendszerellenőrzés',
            qOff: 'Disney+ alapértelmezés', usageName: 'Adathasználat',
            usageAuto: 'Ezen a számítógépen: {level} (lásd lent a rendszerellenőrzést)',
            usageOther: 'Ennél a beállításnál a minőséget a Disney+ választja (böngészőben legfeljebb 720p).',
            qNote: 'A módosítások a következő elindított videótól érvényesek. A lejátszás alatt álló videó megtartja a minőségét.',
            envGpu: 'Grafika', envDrm: 'Hardveres DRM (PlayReady SL3000)', envHdcp: 'Kimenetvédelem (HDCP)',
            envHevc: 'HEVC 10 bites dekódolás (4K HDR)', envHdr: 'HDR-kijelző',
            envYes: 'Támogatott', envNo: 'Nem támogatott', envNone: 'Nincs adat', envChecking: 'Ellenőrzés…',
            envResult: 'A legjobb minőség ezen a számítógépen: {level}',
            envFailed: 'A(z) {level} lejátszás közben sikertelen volt. Az újbóli ellenőrzésig ez a számítógép alacsonyabb minőséget használ.',
            envRecheck: 'Újbóli ellenőrzés', envLast: 'Legutóbbi videó: {res}, kép {sec} mp után',
            wideDesc: 'Felnagyítja az ablaknál szélesebb filmeket (legfeljebb 2,39:1), hogy kitöltsék a 21:9-es képernyőt',
            shortcuts: 'Billentyűparancsok',
            helpWhere: '{style}, {wide}: {settings} (⚙) a lejátszó jobb alsó sarkában\n{speed}: a mellette lévő gomb\nMinden beállítás, az „{usage}” is: profilikon → {settings}',
            qualityInPlayer: 'A minőség a(z) {settings} oldal „{usage}” beállításától függ (profilikon → {settings}), és a következő videótól változik.',
            tipRetry: 'A grafikus illesztőprogram frissítése után válassza az „{recheck}” lehetőséget a(z) {settings} oldalon.',
            checkUpdates: 'Frissítések keresése', autoUpdate: 'Frissítések automatikus keresése',
            'usage.auto': 'Automatikus', 'usage.moderate': 'Mérsékelt', 'usage.saveData': 'Adattakarékos',
            hqGpuCrash: 'A grafikus folyamat összeomlott, ezért a Disney+ alapértelmezett minősége van használatban. A jó minőséghez indítsa újra az alkalmazást.',
        },
        ro: {
            pageQuality: 'Calitatea redării', pageEnv: 'Verificarea sistemului',
            qOff: 'Implicit Disney+', usageName: 'Trafic de date',
            usageAuto: 'Pe acest PC: {level} (vezi verificarea de mai jos)',
            usageOther: 'Cu această opțiune, Disney+ alege calitatea (până la 720p într-un browser).',
            qNote: 'Modificările se aplică de la următorul videoclip pe care îl pornești. Videoclipul redat își păstrează calitatea.',
            envGpu: 'Placă video', envDrm: 'DRM hardware (PlayReady SL3000)', envHdcp: 'Protecția ieșirii (HDCP)',
            envHevc: 'Decodare HEVC pe 10 biți (4K HDR)', envHdr: 'Afișaj HDR',
            envYes: 'Acceptat', envNo: 'Neacceptat', envNone: 'Neraportat', envChecking: 'Se verifică…',
            envResult: 'Cea mai bună calitate pe acest PC: {level}',
            envFailed: '{level} a eșuat în timpul redării. Până la o nouă verificare, acest PC folosește o calitate mai mică.',
            envRecheck: 'Verifică din nou', envLast: 'Ultimul videoclip: {res}, imagine după {sec} s',
            wideDesc: 'Mărește filmele mai late decât fereastra (până la 2,39:1) ca să umple un ecran 21:9',
            shortcuts: 'Comenzi rapide de la tastatură',
            helpWhere: '{style}, {wide}: {settings} (⚙) în dreapta jos a playerului\n{speed}: butonul de alături\nToate setările, inclusiv „{usage}”: pictograma profilului → {settings}',
            qualityInPlayer: 'Calitatea urmează setarea „{usage}” din pagina {settings} (pictograma profilului → {settings}) și se schimbă de la următorul videoclip.',
            tipRetry: 'După ce actualizezi driverul plăcii video, alege „{recheck}” în pagina {settings}.',
            checkUpdates: 'Caută actualizări', autoUpdate: 'Caută automat actualizări',
            'usage.auto': 'Automat', 'usage.moderate': 'Mediu', 'usage.saveData': 'Economisește date',
            hqGpuCrash: 'Procesul grafic s-a blocat, așa că se folosește calitatea implicită Disney+. Repornește aplicația pentru a reveni la calitate înaltă.',
        },
        hr: {
            pageQuality: 'Kvaliteta reprodukcije', pageEnv: 'Provjera sustava',
            qOff: 'Zadano za Disney+', usageName: 'Korištenje podataka',
            usageAuto: 'Na ovom računalu: {level} (pogledajte provjeru u nastavku)',
            usageOther: 'Uz ovaj odabir kvalitetu bira Disney+ (do 720p u pregledniku).',
            qNote: 'Promjene vrijede od sljedećeg videozapisa koji pokrenete. Videozapis koji se reproducira zadržava kvalitetu.',
            envGpu: 'Grafika', envDrm: 'Hardverski DRM (PlayReady SL3000)', envHdcp: 'Zaštita izlaza (HDCP)',
            envHevc: '10-bitno dekodiranje HEVC (4K HDR)', envHdr: 'HDR zaslon',
            envYes: 'Podržano', envNo: 'Nije podržano', envNone: 'Nije prijavljeno', envChecking: 'Provjera…',
            envResult: 'Najviša kvaliteta na ovom računalu: {level}',
            envFailed: '{level} nije uspio tijekom reprodukcije. Do ponovne provjere ovo računalo koristi nižu kvalitetu.',
            envRecheck: 'Provjeri ponovno', envLast: 'Posljednji videozapis: {res}, slika nakon {sec} s',
            wideDesc: 'Povećava filmove šire od prozora (do 2,39:1) da ispune zaslon 21:9',
            shortcuts: 'Tipkovni prečaci',
            helpWhere: '{style}, {wide}: {settings} (⚙) dolje desno u playeru\n{speed}: gumb pokraj njega\nSve postavke, uključujući „{usage}”: ikona profila → {settings}',
            qualityInPlayer: 'Kvaliteta prati postavku „{usage}” na stranici {settings} (ikona profila → {settings}) i mijenja se od sljedećeg videozapisa.',
            tipRetry: 'Nakon ažuriranja upravljačkog programa grafike odaberite „{recheck}” na stranici {settings}.',
            checkUpdates: 'Provjeri ažuriranja', autoUpdate: 'Automatski provjeravaj ažuriranja',
            'usage.auto': 'Automatski', 'usage.moderate': 'Umjereno', 'usage.saveData': 'Uštedi podatke',
            hqGpuCrash: 'Grafički proces se srušio pa se koristi zadana kvaliteta Disney+. Ponovno pokrenite aplikaciju za povratak visoke kvalitete.',
        },
        el: {
            pageQuality: 'Ποιότητα αναπαραγωγής', pageEnv: 'Έλεγχος συστήματος',
            qOff: 'Προεπιλογή του Disney+', usageName: 'Χρήση δεδομένων',
            usageAuto: 'Σε αυτόν τον υπολογιστή: {level} (δείτε τον έλεγχο παρακάτω)',
            usageOther: 'Με αυτή την επιλογή, την ποιότητα την επιλέγει το Disney+ (έως 720p σε πρόγραμμα περιήγησης).',
            qNote: 'Οι αλλαγές ισχύουν από το επόμενο βίντεο που θα ξεκινήσετε. Το βίντεο που παίζει διατηρεί την ποιότητά του.',
            envGpu: 'Γραφικά', envDrm: 'DRM υλικού (PlayReady SL3000)', envHdcp: 'Προστασία εξόδου (HDCP)',
            envHevc: 'Αποκωδικοποίηση HEVC 10 bit (4K HDR)', envHdr: 'Οθόνη HDR',
            envYes: 'Υποστηρίζεται', envNo: 'Δεν υποστηρίζεται', envNone: 'Δεν αναφέρεται', envChecking: 'Γίνεται έλεγχος…',
            envResult: 'Υψηλότερη ποιότητα σε αυτόν τον υπολογιστή: {level}',
            envFailed: 'Το {level} απέτυχε κατά την αναπαραγωγή. Μέχρι τον επόμενο έλεγχο, ο υπολογιστής χρησιμοποιεί χαμηλότερη ποιότητα.',
            envRecheck: 'Νέος έλεγχος', envLast: 'Τελευταίο βίντεο: {res}, εικόνα σε {sec} δ.',
            wideDesc: 'Μεγεθύνει ταινίες πιο φαρδιές από το παράθυρο (έως 2,39:1) ώστε να γεμίζουν οθόνη 21:9',
            shortcuts: 'Συντομεύσεις πληκτρολογίου',
            helpWhere: '{style}, {wide}: {settings} (⚙) κάτω δεξιά στο πρόγραμμα αναπαραγωγής\n{speed}: το κουμπί δίπλα του\nΌλες οι ρυθμίσεις, μαζί με τη «{usage}»: εικονίδιο προφίλ → {settings}',
            qualityInPlayer: 'Η ποιότητα ακολουθεί τη ρύθμιση «{usage}» στη σελίδα {settings} (εικονίδιο προφίλ → {settings}) και αλλάζει από το επόμενο βίντεο.',
            tipRetry: 'Αφού ενημερώσετε το πρόγραμμα οδήγησης γραφικών, επιλέξτε «{recheck}» στη σελίδα {settings}.',
            checkUpdates: 'Έλεγχος για ενημερώσεις', autoUpdate: 'Αυτόματος έλεγχος για ενημερώσεις',
            'usage.auto': 'Αυτόματη', 'usage.moderate': 'Μέτρια', 'usage.saveData': 'Εξοικονόμηση δεδομένων',
            hqGpuCrash: 'Η διεργασία γραφικών κατέρρευσε, οπότε χρησιμοποιείται η προεπιλεγμένη ποιότητα του Disney+. Επανεκκινήστε την εφαρμογή για να επιστρέψει η υψηλή ποιότητα.',
        },
        th: {
            pageQuality: 'คุณภาพการเล่น', pageEnv: 'การตรวจสอบระบบ',
            qOff: 'ค่าเริ่มต้นของ Disney+', usageName: 'การใช้งานข้อมูล',
            usageAuto: 'พีซีเครื่องนี้: {level} (ดูการตรวจสอบระบบด้านล่าง)',
            usageOther: 'เมื่อเลือกตัวเลือกนี้ Disney+ จะเป็นผู้เลือกคุณภาพ (สูงสุด 720p ในเบราว์เซอร์)',
            qNote: 'การเปลี่ยนแปลงจะมีผลกับวิดีโอถัดไปที่คุณเริ่มเล่น วิดีโอที่กำลังเล่นจะคงคุณภาพเดิม',
            envGpu: 'กราฟิก', envDrm: 'DRM ระดับฮาร์ดแวร์ (PlayReady SL3000)', envHdcp: 'การป้องกันเอาต์พุต (HDCP)',
            envHevc: 'การถอดรหัส HEVC 10 บิต (4K HDR)', envHdr: 'จอแสดงผล HDR',
            envYes: 'รองรับ', envNo: 'ไม่รองรับ', envNone: 'ไม่มีรายงาน', envChecking: 'กำลังตรวจสอบ…',
            envResult: 'คุณภาพสูงสุดบนพีซีเครื่องนี้: {level}',
            envFailed: '{level} ล้มเหลวระหว่างการเล่น พีซีเครื่องนี้จะใช้คุณภาพที่ต่ำกว่าจนกว่าคุณจะตรวจสอบอีกครั้ง',
            envRecheck: 'ตรวจสอบอีกครั้ง', envLast: 'วิดีโอล่าสุด: {res} ภาพขึ้นใน {sec} วินาที',
            wideDesc: 'ขยายภาพยนตร์ที่กว้างกว่าหน้าต่าง (สูงสุด 2.39:1) ให้เต็มจอ 21:9',
            shortcuts: 'แป้นพิมพ์ลัด',
            helpWhere: '{style}, {wide}: {settings} (⚙) ที่มุมขวาล่างของเครื่องเล่น\n{speed}: ปุ่มที่อยู่ข้างกัน\nการตั้งค่าทั้งหมด รวมถึง “{usage}”: ไอคอนโปรไฟล์ → {settings}',
            qualityInPlayer: 'คุณภาพจะเป็นไปตาม “{usage}” ในหน้า{settings} (ไอคอนโปรไฟล์ → {settings}) และจะเปลี่ยนตั้งแต่วิดีโอถัดไป',
            tipRetry: 'หลังจากอัปเดตไดรเวอร์กราฟิกแล้ว ให้เลือก “{recheck}” ในหน้า{settings}',
            checkUpdates: 'ตรวจหาการอัปเดต', autoUpdate: 'ตรวจหาการอัปเดตโดยอัตโนมัติ',
            'usage.auto': 'อัตโนมัติ', 'usage.moderate': 'ปานกลาง', 'usage.saveData': 'ประหยัดข้อมูล',
            hqGpuCrash: 'กระบวนการกราฟิกขัดข้อง จึงใช้คุณภาพเริ่มต้นของ Disney+ รีสตาร์ทแอปเพื่อกลับไปใช้คุณภาพสูง',
        },
        id: {
            pageQuality: 'Kualitas pemutaran', pageEnv: 'Pemeriksaan sistem',
            qOff: 'Bawaan Disney+', usageName: 'Penggunaan Data',
            usageAuto: 'Di PC ini: {level} (lihat pemeriksaan sistem di bawah)',
            usageOther: 'Dengan pilihan ini, Disney+ yang memilih kualitas (hingga 720p di browser).',
            qNote: 'Perubahan berlaku mulai video berikutnya yang Anda putar. Video yang sedang diputar tetap dengan kualitasnya.',
            envGpu: 'Grafis', envDrm: 'DRM perangkat keras (PlayReady SL3000)', envHdcp: 'Perlindungan output (HDCP)',
            envHevc: 'Dekode HEVC 10-bit (4K HDR)', envHdr: 'Layar HDR',
            envYes: 'Didukung', envNo: 'Tidak didukung', envNone: 'Tidak dilaporkan', envChecking: 'Memeriksa…',
            envResult: 'Kualitas tertinggi di PC ini: {level}',
            envFailed: '{level} gagal saat pemutaran. PC ini memakai kualitas lebih rendah sampai Anda memeriksa lagi.',
            envRecheck: 'Periksa lagi', envLast: 'Video terakhir: {res}, gambar muncul dalam {sec} dtk',
            wideDesc: 'Memperbesar film yang lebih lebar dari jendela (hingga 2,39:1) agar memenuhi layar 21:9',
            shortcuts: 'Pintasan keyboard',
            helpWhere: '{style}, {wide}: {settings} (⚙) di kanan bawah pemutar\n{speed}: tombol di sebelahnya\nSemua setelan, termasuk “{usage}”: ikon profil → {settings}',
            qualityInPlayer: 'Kualitas mengikuti “{usage}” di halaman {settings} (ikon profil → {settings}) dan berubah mulai video berikutnya.',
            tipRetry: 'Setelah memperbarui driver grafis, pilih “{recheck}” di halaman {settings}.',
            checkUpdates: 'Periksa pembaruan', autoUpdate: 'Periksa pembaruan secara otomatis',
            'usage.auto': 'Otomatis', 'usage.moderate': 'Medium', 'usage.saveData': 'Hemat Data',
            hqGpuCrash: 'Proses grafis mogok, jadi kualitas bawaan Disney+ digunakan. Mulai ulang aplikasi untuk mengembalikan kualitas tinggi.',
        },
        ms: {
            pageQuality: 'Kualiti main balik', pageEnv: 'Semakan sistem',
            qOff: 'Lalai Disney+', usageName: 'Penggunaan Data',
            usageAuto: 'Pada PC ini: {level} (lihat semakan sistem di bawah)',
            usageOther: 'Dengan pilihan ini, Disney+ yang memilih kualiti (sehingga 720p dalam pelayar).',
            qNote: 'Perubahan berkuat kuasa mulai video seterusnya yang anda mainkan. Video yang sedang dimainkan mengekalkan kualitinya.',
            envGpu: 'Grafik', envDrm: 'DRM perkakasan (PlayReady SL3000)', envHdcp: 'Perlindungan output (HDCP)',
            envHevc: 'Penyahkodan HEVC 10-bit (4K HDR)', envHdr: 'Paparan HDR',
            envYes: 'Disokong', envNo: 'Tidak disokong', envNone: 'Tidak dilaporkan', envChecking: 'Menyemak…',
            envResult: 'Kualiti tertinggi pada PC ini: {level}',
            envFailed: '{level} gagal semasa main balik. PC ini menggunakan kualiti yang lebih rendah sehingga anda menyemak semula.',
            envRecheck: 'Semak semula', envLast: 'Video terakhir: {res}, gambar dalam {sec} saat',
            wideDesc: 'Membesarkan filem yang lebih lebar daripada tetingkap (sehingga 2.39:1) untuk memenuhi skrin 21:9',
            shortcuts: 'Pintasan papan kekunci',
            helpWhere: '{style}, {wide}: {settings} (⚙) di kanan bawah pemain\n{speed}: butang di sebelahnya\nSemua tetapan, termasuk “{usage}”: ikon profil → {settings}',
            qualityInPlayer: 'Kualiti mengikut “{usage}” di halaman {settings} (ikon profil → {settings}) dan berubah mulai video seterusnya.',
            tipRetry: 'Selepas mengemas kini pemacu grafik, pilih “{recheck}” di halaman {settings}.',
            checkUpdates: 'Semak kemas kini', autoUpdate: 'Semak kemas kini secara automatik',
            'usage.auto': 'Automatik', 'usage.moderate': 'Sederhana', 'usage.saveData': 'Jimatkan Data',
            hqGpuCrash: 'Proses grafik ranap, jadi kualiti lalai Disney+ digunakan. Mulakan semula aplikasi untuk mendapatkan semula kualiti tinggi.',
        },
        ar: {
            pageQuality: 'جودة التشغيل', pageEnv: 'فحص النظام',
            qOff: 'الإعداد الافتراضي لـ Disney+', usageName: 'استخدام البيانات',
            usageAuto: 'على هذا الكمبيوتر: {level} (راجع فحص النظام أدناه)',
            usageOther: 'مع هذا الخيار، يختار Disney+ الجودة (حتى 720p في المتصفح).',
            qNote: 'تسري التغييرات بدءاً من الفيديو التالي الذي تشغّله، ويحتفظ الفيديو الجاري تشغيله بجودته.',
            envGpu: 'الرسومات', envDrm: 'إدارة الحقوق الرقمية عبر العتاد (PlayReady SL3000)', envHdcp: 'حماية الإخراج (HDCP)',
            envHevc: 'فك ترميز HEVC بعمق 10 بت (4K HDR)', envHdr: 'شاشة HDR',
            envYes: 'مدعوم', envNo: 'غير مدعوم', envNone: 'غير مُبلَّغ عنه', envChecking: 'جارٍ الفحص…',
            envResult: 'أعلى جودة على هذا الكمبيوتر: {level}',
            envFailed: 'فشلت {level} أثناء التشغيل، لذا يستخدم هذا الكمبيوتر جودة أقل حتى تعيد الفحص.',
            envRecheck: 'إعادة الفحص', envLast: 'آخر فيديو: {res}، ظهرت الصورة بعد {sec} ث',
            wideDesc: 'يكبّر الأفلام الأعرض من النافذة (حتى 2.39:1) لتملأ شاشة 21:9',
            shortcuts: 'اختصارات لوحة المفاتيح',
            helpWhere: '{style}، {wide}: {settings} (⚙) أسفل المشغّل\n{speed}: الزر المجاور له\nكل الإعدادات، ومنها "{usage}": أيقونة الملف الشخصي ← {settings}',
            qualityInPlayer: 'تتبع الجودة إعداد "{usage}" في صفحة {settings} (أيقونة الملف الشخصي ← {settings}) وتتغير بدءاً من الفيديو التالي.',
            tipRetry: 'بعد تحديث برنامج تشغيل الرسومات، اختر "{recheck}" في صفحة {settings}.',
            checkUpdates: 'التحقق من وجود تحديثات', autoUpdate: 'التحقق من التحديثات تلقائياً',
            'usage.auto': 'تلقائي', 'usage.moderate': 'متوسط', 'usage.saveData': 'تقليل استخدام البيانات',
            hqGpuCrash: 'تعطلت عملية الرسومات، لذا تُستخدم الجودة الافتراضية لـ Disney+. أعد تشغيل التطبيق لاستعادة الجودة العالية.',
        },
        he: {
            pageQuality: 'איכות הפעלה', pageEnv: 'בדיקת מערכת',
            qOff: 'ברירת המחדל של Disney+', usageName: 'שימוש בנתונים',
            usageAuto: 'במחשב הזה: {level} (ראו את בדיקת המערכת למטה)',
            usageOther: 'בבחירה הזו Disney+ בוחר את האיכות (עד 720p בדפדפן).',
            qNote: 'השינויים חלים מהסרטון הבא שתפעילו. סרטון שמופעל כעת שומר על האיכות שלו.',
            envGpu: 'גרפיקה', envDrm: 'DRM בחומרה (PlayReady SL3000)', envHdcp: 'הגנת פלט (HDCP)',
            envHevc: 'פענוח HEVC של 10 ביט (4K HDR)', envHdr: 'תצוגת HDR',
            envYes: 'נתמך', envNo: 'לא נתמך', envNone: 'לא מדווח', envChecking: 'בודק…',
            envResult: 'האיכות הגבוהה ביותר במחשב הזה: {level}',
            envFailed: '{level} נכשל במהלך ההפעלה. עד הבדיקה הבאה המחשב הזה ישתמש באיכות נמוכה יותר.',
            envRecheck: 'בדיקה חוזרת', envLast: 'הסרטון האחרון: {res}, תמונה אחרי {sec} שנ׳',
            wideDesc: 'מגדיל סרטים רחבים מהחלון (עד 2.39:1) כדי שימלאו מסך 21:9',
            shortcuts: 'מקשי קיצור',
            helpWhere: '{style}, {wide}: {settings} (⚙) בתחתית הנגן\n{speed}: הכפתור שלידו\nכל ההגדרות, כולל "{usage}": סמל הפרופיל ← {settings}',
            qualityInPlayer: 'האיכות נקבעת לפי "{usage}" בדף {settings} (סמל הפרופיל ← {settings}) ומשתנה מהסרטון הבא.',
            tipRetry: 'לאחר עדכון מנהל ההתקן של הגרפיקה, בחרו "{recheck}" בדף {settings}.',
            checkUpdates: 'בדיקת עדכונים', autoUpdate: 'בדיקת עדכונים אוטומטית',
            'usage.auto': 'אוטומטי', 'usage.moderate': 'בינוני', 'usage.saveData': 'חיסכון בנתונים',
            hqGpuCrash: 'תהליך הגרפיקה קרס, לכן נעשה שימוש באיכות ברירת המחדל של Disney+. הפעילו מחדש את האפליקציה כדי להחזיר את האיכות הגבוהה.',
        },
    }
    for (const [code, table] of Object.entries(I18N_PAGE)) Object.assign(I18N[code], table)

    // Texts of the browsing features: the info card, the list tools and the episode picker. Running times are Disney+'s
    // official wording.
    const I18N_BROWSE = {
        en: {
            runtimeHours: '{h}h {m}m', runtimeMinutes: '{m}m', typeMovies: 'Movies', typeSeries: 'Series', listComma: ', ', loadFailed: 'Unable to load. Try again later.', retry: 'Retry',
            anyType: 'Movies & series', anyGenre: 'All genres', anyYear: 'All years', sortBy: 'Sort by', sortDefault: 'Disney+ order', sortAdded: 'Order added', sortAddedBack: 'Order added, reversed',
            sortTitle: 'Title', sortNewest: 'Year, newest first', sortOldest: 'Year, oldest first', findInList: 'Find in this list', listNone: 'No titles match.', listClear: 'Clear',
            episodes: 'Episodes', playerKeys: 'In the player:\nSpace  Play / pause    ← →  Back / forward 10 s\n↑ ↓  Volume    M  Mute    C  Subtitles\nF  Full screen    Shift+N  Next episode',
        },
        'zh-Hant': {
            runtimeHours: '{h} 小時 {m} 分鐘', runtimeMinutes: '{m} 分鐘', typeMovies: '電影', typeSeries: '影集', listComma: '、', loadFailed: '無法載入，請稍後再試。', retry: '重試', anyType: '電影和影集', anyGenre: '所有類別',
            anyYear: '所有年份', sortBy: '排序', sortDefault: 'Disney+ 預設順序', sortAdded: '加入順序', sortAddedBack: '加入順序（反向）', sortTitle: '片名', sortNewest: '年份（新到舊）', sortOldest: '年份（舊到新）',
            findInList: '在清單中尋找', listNone: '沒有符合的影片。', listClear: '清除', episodes: '集數', playerKeys: '播放器中：\n空白鍵　播放／暫停　　← →　倒轉／快轉 10 秒\n↑ ↓　音量　　M　靜音　　C　字幕\nF　全螢幕　　Shift+N　下一集',
        },
        'zh-Hans': {
            runtimeHours: '{h} 小时 {m} 分钟', runtimeMinutes: '{m} 分钟', typeMovies: '电影', typeSeries: '剧集', listComma: '，', loadFailed: '无法加载。稍后重试。', retry: '重试', anyType: '电影和剧集', anyGenre: '所有类别',
            anyYear: '所有年份', sortBy: '排序', sortDefault: 'Disney+ 默认顺序', sortAdded: '添加顺序', sortAddedBack: '添加顺序（反向）', sortTitle: '片名', sortNewest: '年份（新到旧）', sortOldest: '年份（旧到新）',
            findInList: '在列表中查找', listNone: '没有符合的影片。', listClear: '清除', episodes: '剧集', playerKeys: '播放器中：\n空格键　播放/暂停　　← →　倒回/快进 10 秒\n↑ ↓　音量　　M　静音　　C　字幕\nF　全屏　　Shift+N　下一集',
        },
        ja: {
            runtimeHours: '{h}時間{m}分', runtimeMinutes: '{m}分', typeMovies: '映画', typeSeries: 'シリーズ', listComma: '、', loadFailed: '読み込めません。後ほどもう一度お試しください。', retry: '再試行', anyType: '映画とシリーズ',
            anyGenre: 'すべてのジャンル', anyYear: 'すべての年', sortBy: '並べ替え', sortDefault: 'Disney+の表示順', sortAdded: '追加順', sortAddedBack: '追加順（逆）', sortTitle: 'タイトル順', sortNewest: '年が新しい順',
            sortOldest: '年が古い順', findInList: 'リスト内を検索', listNone: '該当する作品はありません。', listClear: 'クリア', episodes: 'エピソード',
            playerKeys: 'プレーヤー：\nスペース　再生／一時停止　　← →　10秒戻る／進む\n↑ ↓　音量　　M　ミュート　　C　字幕\nF　全画面　　Shift+N　次のエピソード',
        },
        ko: {
            runtimeHours: '{h}시간 {m}분', runtimeMinutes: '{m}분', typeMovies: '영화', typeSeries: '시리즈', listComma: ', ', loadFailed: '불러오지 못했습니다. 나중에 다시 시도해 주세요.', retry: '재시도', anyType: '영화 및 시리즈',
            anyGenre: '모든 장르', anyYear: '모든 연도', sortBy: '정렬', sortDefault: 'Disney+ 기본순', sortAdded: '추가한 순서', sortAddedBack: '추가한 순서(역순)', sortTitle: '제목순', sortNewest: '연도 최신순',
            sortOldest: '연도 오래된순', findInList: '목록에서 찾기', listNone: '일치하는 작품이 없습니다.', listClear: '지우기', episodes: '에피소드',
            playerKeys: '플레이어:\n스페이스바  재생/일시 중지    ← →  10초 뒤로/앞으로\n↑ ↓  볼륨    M  음소거    C  자막\nF  전체 화면    Shift+N  다음 에피소드',
        },
        es: {
            runtimeHours: '{h} h {m} min', runtimeMinutes: '{m} min', typeMovies: 'Películas', typeSeries: 'Series', listComma: ', ', loadFailed: 'No se puede cargar. Vuelve a intentarlo más tarde.',
            retry: 'Volver a intentar', anyType: 'Películas y series', anyGenre: 'Todos los géneros', anyYear: 'Todos los años', sortBy: 'Ordenar por', sortDefault: 'Orden de Disney+',
            sortAdded: 'Orden en que se añadieron', sortAddedBack: 'Orden en que se añadieron, inverso', sortTitle: 'Título', sortNewest: 'Año, más recientes primero',
            sortOldest: 'Año, más antiguos primero', findInList: 'Buscar en esta lista', listNone: 'No hay títulos que coincidan.', listClear: 'Borrar', episodes: 'Episodios',
            playerKeys: 'En el reproductor:\nEspacio  Reproducir / pausar    ← →  Retroceder / avanzar 10 s\n↑ ↓  Volumen    M  Silenciar    C  Subtítulos\nF  Pantalla completa    Shift+N  Siguiente episodio',
        },
        fr: {
            runtimeHours: '{h} h {m} min', runtimeMinutes: '{m} min', typeMovies: 'Films', typeSeries: 'Séries', listComma: ', ', loadFailed: 'Chargement impossible. Réessayez plus tard.',
            retry: 'Réessayer', anyType: 'Films et séries', anyGenre: 'Tous les genres', anyYear: 'Toutes les années', sortBy: 'Trier par', sortDefault: 'Ordre de Disney+', sortAdded: 'Ordre d’ajout',
            sortAddedBack: 'Ordre d’ajout inversé', sortTitle: 'Titre', sortNewest: 'Année, du plus récent au plus ancien', sortOldest: 'Année, du plus ancien au plus récent',
            findInList: 'Chercher dans cette liste', listNone: 'Aucun titre ne correspond.', listClear: 'Effacer', episodes: 'Épisodes',
            playerKeys: 'Dans le lecteur :\nEspace  Lecture / pause    ← →  Reculer / avancer de 10 s\n↑ ↓  Volume    M  Couper le son    C  Sous-titres\nF  Plein écran    Shift+N  Épisode suivant',
        },
        de: {
            runtimeHours: '{h} Std., {m} Min.', runtimeMinutes: '{m} Min.', typeMovies: 'Filme', typeSeries: 'Serien', listComma: ', ',
            loadFailed: 'Kann nicht geladen werden. Versuche es später erneut.', retry: 'Wiederholen', anyType: 'Filme und Serien', anyGenre: 'Alle Genres', anyYear: 'Alle Jahre',
            sortBy: 'Sortieren nach', sortDefault: 'Disney+ Reihenfolge', sortAdded: 'Reihenfolge des Hinzufügens', sortAddedBack: 'Reihenfolge des Hinzufügens, umgekehrt', sortTitle: 'Titel',
            sortNewest: 'Jahr, neueste zuerst', sortOldest: 'Jahr, älteste zuerst', findInList: 'In dieser Liste suchen', listNone: 'Keine passenden Titel.', listClear: 'Zurücksetzen',
            episodes: 'Folgen',
            playerKeys: 'Im Player:\nLeertaste  Abspielen / Anhalten    ← →  10 s zurück / vor\n↑ ↓  Lautstärke    M  Stummschalten    C  Untertitel\nF  Vollbild    Shift+N  Nächste Folge',
        },
        it: {
            runtimeHours: '{h} h {m} min', runtimeMinutes: '{m} min', typeMovies: 'Film', typeSeries: 'Serie', listComma: ', ', loadFailed: 'Impossibile caricare. Riprova più tardi.',
            retry: 'Riprova', anyType: 'Film e serie', anyGenre: 'Tutti i generi', anyYear: 'Tutti gli anni', sortBy: 'Ordina per', sortDefault: 'Ordine di Disney+', sortAdded: 'Ordine di aggiunta',
            sortAddedBack: 'Ordine di aggiunta inverso', sortTitle: 'Titolo', sortNewest: 'Anno, dal più recente', sortOldest: 'Anno, dal meno recente', findInList: 'Cerca in questo elenco',
            listNone: 'Nessun titolo corrispondente.', listClear: 'Cancella', episodes: 'Episodi',
            playerKeys: 'Nel player:\nSpazio  Riproduci / pausa    ← →  Indietro / avanti di 10 s\n↑ ↓  Volume    M  Disattiva audio    C  Sottotitoli\nF  Schermo intero    Shift+N  Prossimo episodio',
        },
        'pt-BR': {
            runtimeHours: '{h}h{m}min', runtimeMinutes: '{m}min', typeMovies: 'Filmes', typeSeries: 'Séries', listComma: ', ', loadFailed: 'Não foi possível carregar. Tente novamente mais tarde.',
            retry: 'Tentar novamente', anyType: 'Filmes e séries', anyGenre: 'Todos os gêneros', anyYear: 'Todos os anos', sortBy: 'Ordenar por', sortDefault: 'Ordem do Disney+',
            sortAdded: 'Ordem de adição', sortAddedBack: 'Ordem de adição, invertida', sortTitle: 'Título', sortNewest: 'Ano, mais recentes primeiro', sortOldest: 'Ano, mais antigos primeiro',
            findInList: 'Buscar nesta lista', listNone: 'Nenhum título encontrado.', listClear: 'Limpar', episodes: 'Episódios',
            playerKeys: 'No player:\nEspaço  Reproduzir / pausar    ← →  Retroceder / avançar 10 s\n↑ ↓  Volume    M  Silenciar    C  Legendas\nF  Tela cheia    Shift+N  Próximo episódio',
        },
        'pt-PT': {
            runtimeHours: '{h} h {m} min', runtimeMinutes: '{m} min', typeMovies: 'Filmes', typeSeries: 'Séries', listComma: ', ', loadFailed: 'Não é possível carregar. Tente novamente mais tarde.',
            retry: 'Tentar novamente', anyType: 'Filmes e séries', anyGenre: 'Todos os géneros', anyYear: 'Todos os anos', sortBy: 'Ordenar por', sortDefault: 'Ordem do Disney+',
            sortAdded: 'Ordem de adição', sortAddedBack: 'Ordem de adição, invertida', sortTitle: 'Título', sortNewest: 'Ano, mais recentes primeiro', sortOldest: 'Ano, mais antigos primeiro',
            findInList: 'Procurar nesta lista', listNone: 'Nenhum título corresponde.', listClear: 'Limpar', episodes: 'Episódios',
            playerKeys: 'No leitor:\nEspaço  Reproduzir / pausa    ← →  Recuar / avançar 10 s\n↑ ↓  Volume    M  Desativar o som    C  Legendas\nF  Ecrã inteiro    Shift+N  Próximo episódio',
        },
        nl: {
            runtimeHours: '{h} u {m} min', runtimeMinutes: '{m} min', typeMovies: 'Films', typeSeries: 'Series', listComma: ', ', loadFailed: 'Laden niet mogelijk. Probeer het later opnieuw.',
            retry: 'Opnieuw', anyType: 'Films en series', anyGenre: 'Alle genres', anyYear: 'Alle jaren', sortBy: 'Sorteren op', sortDefault: 'Volgorde van Disney+',
            sortAdded: 'Volgorde van toevoegen', sortAddedBack: 'Volgorde van toevoegen, omgekeerd', sortTitle: 'Titel', sortNewest: 'Jaar, nieuwste eerst', sortOldest: 'Jaar, oudste eerst',
            findInList: 'Zoeken in deze lijst', listNone: 'Geen titels gevonden.', listClear: 'Wissen', episodes: 'Afleveringen',
            playerKeys: 'In de speler:\nSpatiebalk  Afspelen / pauze    ← →  10 s terug / vooruit\n↑ ↓  Volume    M  Dempen    C  Ondertiteling\nF  Volledig scherm    Shift+N  Volgende aflevering',
        },
        pl: {
            runtimeHours: '{h} godz. {m} min', runtimeMinutes: '{m} min', typeMovies: 'Filmy', typeSeries: 'Seriale', listComma: ', ', loadFailed: 'Nie można wczytać. Spróbuj ponownie później.',
            retry: 'Spróbuj ponownie', anyType: 'Filmy i seriale', anyGenre: 'Wszystkie gatunki', anyYear: 'Wszystkie lata', sortBy: 'Sortuj według', sortDefault: 'Kolejność Disney+',
            sortAdded: 'Kolejność dodania', sortAddedBack: 'Kolejność dodania, odwrotnie', sortTitle: 'Tytuł', sortNewest: 'Rok, od najnowszych', sortOldest: 'Rok, od najstarszych',
            findInList: 'Szukaj na tej liście', listNone: 'Brak pasujących tytułów.', listClear: 'Wyczyść', episodes: 'Odcinki',
            playerKeys: 'W odtwarzaczu:\nSpacja  Odtwórz / wstrzymaj    ← →  10 s wstecz / do przodu\n↑ ↓  Głośność    M  Wycisz    C  Napisy\nF  Pełny ekran    Shift+N  Następny odcinek',
        },
        tr: {
            runtimeHours: '{h} sa {m} dk', runtimeMinutes: '{m} dk', typeMovies: 'Filmler', typeSeries: 'Diziler', listComma: ', ', loadFailed: 'Yüklenemiyor. Daha sonra tekrar deneyin.',
            retry: 'Tekrar Dene', anyType: 'Filmler ve diziler', anyGenre: 'Tüm türler', anyYear: 'Tüm yıllar', sortBy: 'Sıralama', sortDefault: 'Disney+ sırası', sortAdded: 'Eklenme sırası',
            sortAddedBack: 'Eklenme sırası, ters', sortTitle: 'Ad', sortNewest: 'Yıl, önce en yeni', sortOldest: 'Yıl, önce en eski', findInList: 'Bu listede ara', listNone: 'Eşleşen içerik yok.',
            listClear: 'Temizle', episodes: 'Bölümler',
            playerKeys: 'Oynatıcıda:\nBoşluk  Oynat / duraklat    ← →  10 sn geri / ileri\n↑ ↓  Ses düzeyi    M  Sesi kapat    C  Alt yazı\nF  Tam ekran    Shift+N  Sonraki bölüm',
        },
        sv: {
            runtimeHours: '{h} tim {m} min', runtimeMinutes: '{m} min', typeMovies: 'Filmer', typeSeries: 'Serier', listComma: ', ', loadFailed: 'Det gick inte att läsa in. Försök igen senare.',
            retry: 'Försök igen', anyType: 'Filmer och serier', anyGenre: 'Alla genrer', anyYear: 'Alla år', sortBy: 'Sortera efter', sortDefault: 'Disney+ ordning',
            sortAdded: 'Ordning de lades till', sortAddedBack: 'Ordning de lades till, omvänd', sortTitle: 'Titel', sortNewest: 'År, nyast först', sortOldest: 'År, äldst först',
            findInList: 'Sök i den här listan', listNone: 'Inga titlar matchar.', listClear: 'Rensa', episodes: 'Avsnitt',
            playerKeys: 'I spelaren:\nMellanslag  Spela / pausa    ← →  10 s bakåt / framåt\n↑ ↓  Volym    M  Stäng av ljud    C  Undertexter\nF  Helskärm    Shift+N  Nästa avsnitt',
        },
        da: {
            runtimeHours: '{h}t {m}m', runtimeMinutes: '{m}m', typeMovies: 'Film', typeSeries: 'Serier', listComma: ', ', loadFailed: 'Kan ikke indlæses. Prøv igen senere.', retry: 'Prøv igen',
            anyType: 'Film og serier', anyGenre: 'Alle genrer', anyYear: 'Alle år', sortBy: 'Sortér efter', sortDefault: 'Disney+ rækkefølge', sortAdded: 'Rækkefølge tilføjet',
            sortAddedBack: 'Rækkefølge tilføjet, omvendt', sortTitle: 'Titel', sortNewest: 'År, nyeste først', sortOldest: 'År, ældste først', findInList: 'Søg i denne liste',
            listNone: 'Ingen titler matcher.', listClear: 'Ryd', episodes: 'Episoder',
            playerKeys: 'I afspilleren:\nMellemrum  Afspil / pause    ← →  10 sek. tilbage / frem\n↑ ↓  Lydstyrke    M  Sluk lyd    C  Undertekster\nF  Fuld skærm    Shift+N  Næste episode',
        },
        no: {
            runtimeHours: '{h} t {m} m', runtimeMinutes: '{m} m', typeMovies: 'Filmer', typeSeries: 'Serier', listComma: ', ', loadFailed: 'Kan ikke laste inn. Prøv på nytt senere.',
            retry: 'Prøv på nytt', anyType: 'Filmer og serier', anyGenre: 'Alle sjangre', anyYear: 'Alle år', sortBy: 'Sorter etter', sortDefault: 'Disney+ rekkefølge',
            sortAdded: 'Rekkefølge lagt til', sortAddedBack: 'Rekkefølge lagt til, omvendt', sortTitle: 'Tittel', sortNewest: 'År, nyeste først', sortOldest: 'År, eldste først',
            findInList: 'Søk i denne listen', listNone: 'Ingen titler samsvarer.', listClear: 'Nullstill', episodes: 'Episoder',
            playerKeys: 'I avspilleren:\nMellomrom  Spill av / pause    ← →  10 sek tilbake / frem\n↑ ↓  Volum    M  Demp    C  Undertekster\nF  Fullskjerm    Shift+N  Neste episode',
        },
        fi: {
            runtimeHours: '{h} t {m} min', runtimeMinutes: '{m} min', typeMovies: 'Elokuvat', typeSeries: 'Sarjat', listComma: ', ', loadFailed: 'Lataus ei onnistu. Yritä myöhemmin uudelleen.',
            retry: 'Yritä uudelleen', anyType: 'Elokuvat ja sarjat', anyGenre: 'Kaikki genret', anyYear: 'Kaikki vuodet', sortBy: 'Järjestys', sortDefault: 'Disney+ järjestys',
            sortAdded: 'Lisäysjärjestys', sortAddedBack: 'Lisäysjärjestys käänteisesti', sortTitle: 'Nimi', sortNewest: 'Vuosi, uusin ensin', sortOldest: 'Vuosi, vanhin ensin',
            findInList: 'Etsi tästä luettelosta', listNone: 'Ei osumia.', listClear: 'Tyhjennä', episodes: 'Jaksot',
            playerKeys: 'Soittimessa:\nVälilyönti  Toista / keskeytä    ← →  10 s taakse / eteen\n↑ ↓  Äänenvoimakkuus    M  Mykistä    C  Tekstitys\nF  Koko näyttö    Shift+N  Seuraava jakso',
        },
        cs: {
            runtimeHours: '{h} h {m} min', runtimeMinutes: '{m} min', typeMovies: 'Filmy', typeSeries: 'Seriály', listComma: ', ', loadFailed: 'Nedá se načíst. Zkuste to znovu později.',
            retry: 'Zkusit znovu', anyType: 'Filmy a seriály', anyGenre: 'Všechny žánry', anyYear: 'Všechny roky', sortBy: 'Seřadit podle', sortDefault: 'Pořadí Disney+', sortAdded: 'Pořadí přidání',
            sortAddedBack: 'Pořadí přidání, obráceně', sortTitle: 'Název', sortNewest: 'Rok, od nejnovějších', sortOldest: 'Rok, od nejstarších', findInList: 'Hledat v tomto seznamu',
            listNone: 'Žádné odpovídající tituly.', listClear: 'Vymazat', episodes: 'Díly',
            playerKeys: 'V přehrávači:\nMezerník  Přehrát / pozastavit    ← →  10 s zpět / vpřed\n↑ ↓  Hlasitost    M  Vypnout zvuk    C  Titulky\nF  Celá obrazovka    Shift+N  Další díl',
        },
        sk: {
            runtimeHours: '{h} h {m} min', runtimeMinutes: '{m} min', typeMovies: 'Filmy', typeSeries: 'Seriály', listComma: ', ', loadFailed: 'Nepodarilo sa načítať. Skúste to neskôr.',
            retry: 'Skúsiť znova', anyType: 'Filmy a seriály', anyGenre: 'Všetky žánre', anyYear: 'Všetky roky', sortBy: 'Zoradiť podľa', sortDefault: 'Poradie Disney+', sortAdded: 'Poradie pridania',
            sortAddedBack: 'Poradie pridania, obrátene', sortTitle: 'Názov', sortNewest: 'Rok, od najnovších', sortOldest: 'Rok, od najstarších', findInList: 'Hľadať v tomto zozname',
            listNone: 'Žiadne zodpovedajúce tituly.', listClear: 'Vymazať', episodes: 'Epizódy',
            playerKeys: 'V prehrávači:\nMedzerník  Prehrať / pozastaviť    ← →  10 s dozadu / dopredu\n↑ ↓  Hlasitosť    M  Vypnúť zvuk    C  Titulky\nF  Celá obrazovka    Shift+N  Ďalšia epizóda',
        },
        hu: {
            runtimeHours: '{h} óra {m} perc', runtimeMinutes: '{m} perc', typeMovies: 'Filmek', typeSeries: 'Sorozatok', listComma: ', ', loadFailed: 'Nem sikerül betölteni. Próbálkozz újra később.',
            retry: 'Újra', anyType: 'Filmek és sorozatok', anyGenre: 'Minden műfaj', anyYear: 'Minden év', sortBy: 'Rendezés', sortDefault: 'Disney+ sorrendje', sortAdded: 'Hozzáadás sorrendje',
            sortAddedBack: 'Hozzáadás sorrendje, fordítva', sortTitle: 'Cím', sortNewest: 'Év, legújabb elöl', sortOldest: 'Év, legrégebbi elöl', findInList: 'Keresés ebben a listában',
            listNone: 'Nincs találat.', listClear: 'Törlés', episodes: 'Részek',
            playerKeys: 'A lejátszóban:\nSzóköz  Lejátszás / szünet    ← →  10 mp vissza / előre\n↑ ↓  Hangerő    M  Némítás    C  Felirat\nF  Teljes képernyő    Shift+N  Következő rész',
        },
        ro: {
            runtimeHours: '{h}h {m} min.', runtimeMinutes: '{m} min.', typeMovies: 'Filme', typeSeries: 'Seriale', listComma: ', ', loadFailed: 'Nu se poate încărca. Încearcă din nou mai târziu.',
            retry: 'Reîncearcă', anyType: 'Filme și seriale', anyGenre: 'Toate genurile', anyYear: 'Toți anii', sortBy: 'Sortează după', sortDefault: 'Ordinea Disney+', sortAdded: 'Ordinea adăugării',
            sortAddedBack: 'Ordinea adăugării, inversă', sortTitle: 'Titlu', sortNewest: 'An, cele mai noi întâi', sortOldest: 'An, cele mai vechi întâi', findInList: 'Caută în această listă',
            listNone: 'Niciun titlu nu corespunde.', listClear: 'Șterge', episodes: 'Episoade',
            playerKeys: 'În player:\nSpațiu  Redare / pauză    ← →  10 s înapoi / înainte\n↑ ↓  Volum    M  Oprește sunetul    C  Subtitrări\nF  Ecran complet    Shift+N  Episodul următor',
        },
        hr: {
            runtimeHours: '{h}h {m}m', runtimeMinutes: '{m}m', typeMovies: 'Filmovi', typeSeries: 'Serije', listComma: ', ', loadFailed: 'Ne može se učitati. Pokušaj ponovno kasnije.',
            retry: 'Pokušaj ponovo', anyType: 'Filmovi i serije', anyGenre: 'Svi žanrovi', anyYear: 'Sve godine', sortBy: 'Poredaj po', sortDefault: 'Redoslijed Disney+',
            sortAdded: 'Redoslijed dodavanja', sortAddedBack: 'Redoslijed dodavanja, obrnuto', sortTitle: 'Naslov', sortNewest: 'Godina, najnovije prvo', sortOldest: 'Godina, najstarije prvo',
            findInList: 'Traži na ovom popisu', listNone: 'Nema odgovarajućih naslova.', listClear: 'Očisti', episodes: 'Epizode',
            playerKeys: 'U playeru:\nRazmaknica  Pokreni / pauziraj    ← →  10 s natrag / naprijed\n↑ ↓  Glasnoća    M  Isključi zvuk    C  Titlovi\nF  Cijeli zaslon    Shift+N  Sljedeća epizoda',
        },
        el: {
            runtimeHours: '{h} ώ. {m} λ.', runtimeMinutes: '{m} λ.', typeMovies: 'Ταινίες', typeSeries: 'Σειρές', listComma: ', ', loadFailed: 'Δεν είναι δυνατή η φόρτωση. Προσπαθήστε ξανά αργότερα.',
            retry: 'Επανάληψη', anyType: 'Ταινίες και σειρές', anyGenre: 'Όλα τα είδη', anyYear: 'Όλα τα έτη', sortBy: 'Ταξινόμηση', sortDefault: 'Σειρά του Disney+', sortAdded: 'Σειρά προσθήκης',
            sortAddedBack: 'Σειρά προσθήκης, αντίστροφα', sortTitle: 'Τίτλος', sortNewest: 'Έτος, πρώτα τα νεότερα', sortOldest: 'Έτος, πρώτα τα παλαιότερα', findInList: 'Εύρεση σε αυτήν τη λίστα',
            listNone: 'Δεν βρέθηκαν τίτλοι.', listClear: 'Εκκαθάριση', episodes: 'Επεισόδια',
            playerKeys: 'Στο πρόγραμμα αναπαραγωγής:\nΔιάστημα  Αναπαραγωγή / παύση    ← →  10 δ. πίσω / μπροστά\n↑ ↓  Ένταση ήχου    M  Σίγαση    C  Υπότιτλοι\nF  Πλήρης οθόνη    Shift+N  Επόμενο επεισόδιο',
        },
        th: {
            runtimeHours: '{h} ชม. {m} นาที', runtimeMinutes: '{m} นาที', typeMovies: 'ภาพยนตร์', typeSeries: 'ซีรีส์', listComma: ', ', loadFailed: 'ไม่สามารถโหลดได้ กรุณาลองใหม่อีกครั้งในภายหลัง',
            retry: 'ลองใหม่อีกครั้ง', anyType: 'ภาพยนตร์และซีรีส์', anyGenre: 'ทุกประเภท', anyYear: 'ทุกปี', sortBy: 'เรียงตาม', sortDefault: 'ลำดับของ Disney+', sortAdded: 'ลำดับที่เพิ่ม',
            sortAddedBack: 'ลำดับที่เพิ่ม (ย้อนกลับ)', sortTitle: 'ชื่อเรื่อง', sortNewest: 'ปี ใหม่ไปเก่า', sortOldest: 'ปี เก่าไปใหม่', findInList: 'ค้นหาในรายการนี้',
            listNone: 'ไม่มีเรื่องที่ตรงกัน', listClear: 'ล้าง', episodes: 'ตอน',
            playerKeys: 'ในเครื่องเล่น:\nSpacebar  เล่น / หยุดชั่วคราว    ← →  ย้อนกลับ / ข้ามไป 10 วินาที\n↑ ↓  ระดับเสียง    M  ปิดเสียง    C  คำบรรยาย\nF  เต็มจอ    Shift+N  ตอนต่อไป',
        },
        id: {
            runtimeHours: '{h}j {m}m', runtimeMinutes: '{m}m', typeMovies: 'Film', typeSeries: 'Serial', listComma: ', ', loadFailed: 'Tidak dapat memuat. Coba lagi nanti.', retry: 'Coba Lagi',
            anyType: 'Film dan serial', anyGenre: 'Semua genre', anyYear: 'Semua tahun', sortBy: 'Urutkan', sortDefault: 'Urutan Disney+', sortAdded: 'Urutan ditambahkan',
            sortAddedBack: 'Urutan ditambahkan, terbalik', sortTitle: 'Judul', sortNewest: 'Tahun, terbaru dulu', sortOldest: 'Tahun, terlama dulu', findInList: 'Cari di daftar ini',
            listNone: 'Tidak ada judul yang cocok.', listClear: 'Hapus', episodes: 'Episode',
            playerKeys: 'Di pemutar:\nSpasi  Putar / jeda    ← →  Mundur / maju 10 detik\n↑ ↓  Volume    M  Bisukan    C  Takarir\nF  Layar penuh    Shift+N  Episode selanjutnya',
        },
        ms: {
            runtimeHours: '{h}j {m}m', runtimeMinutes: '{m} m', typeMovies: 'Filem', typeSeries: 'Siri', listComma: ', ', loadFailed: 'Tidak dapat memuatkan. Cuba lagi kemudian.',
            retry: 'Cuba Semula', anyType: 'Filem dan siri', anyGenre: 'Semua genre', anyYear: 'Semua tahun', sortBy: 'Isih mengikut', sortDefault: 'Susunan Disney+', sortAdded: 'Susunan ditambah',
            sortAddedBack: 'Susunan ditambah, terbalik', sortTitle: 'Tajuk', sortNewest: 'Tahun, terbaharu dahulu', sortOldest: 'Tahun, terlama dahulu', findInList: 'Cari dalam senarai ini',
            listNone: 'Tiada tajuk yang sepadan.', listClear: 'Kosongkan', episodes: 'Episod',
            playerKeys: 'Dalam pemain:\nRuang  Main / jeda    ← →  Undur / maju 10 saat\n↑ ↓  Kelantangan    M  Senyapkan    C  Sari kata\nF  Skrin penuh    Shift+N  Episod seterusnya',
        },
        ar: {
            runtimeHours: '{h} س {m} د', runtimeMinutes: '{m} د', typeMovies: 'أفلام', typeSeries: 'مسلسلات', listComma: '، ', loadFailed: 'تعذَّر التحميل. يُرجى المحاولة مرة أخرى لاحقاً.',
            retry: 'إعادة المحاولة', anyType: 'الأفلام والمسلسلات', anyGenre: 'كل الأنواع', anyYear: 'كل السنوات', sortBy: 'الترتيب حسب', sortDefault: 'ترتيب Disney+', sortAdded: 'ترتيب الإضافة',
            sortAddedBack: 'ترتيب الإضافة معكوسًا', sortTitle: 'العنوان', sortNewest: 'السنة، الأحدث أولاً', sortOldest: 'السنة، الأقدم أولاً', findInList: 'البحث في هذه القائمة',
            listNone: 'لا توجد عناوين مطابقة.', listClear: 'مسح', episodes: 'الحلقات',
            playerKeys: 'في المشغّل:\nمفتاح المسافة  تشغيل / إيقاف مؤقت    ← →  إرجاع / تقديم 10 ثوانٍ\n↑ ↓  مستوى الصوت    M  كتم الصوت    C  الترجمات\nF  ملء الشاشة    Shift+N  الحلقة التالية',
        },
        he: {
            runtimeHours: '{h}ש\' {m}ד\'', runtimeMinutes: '{m} דקות', typeMovies: 'סרטים', typeSeries: 'סדרות', listComma: ', ', loadFailed: 'לא ניתן לטעון. יש לנסות שוב מאוחר יותר.',
            retry: 'ניסיון חוזר', anyType: 'סרטים וסדרות', anyGenre: 'כל הז׳אנרים', anyYear: 'כל השנים', sortBy: 'מיון לפי', sortDefault: 'הסדר של Disney+', sortAdded: 'סדר ההוספה',
            sortAddedBack: 'סדר ההוספה, הפוך', sortTitle: 'שם', sortNewest: 'שנה, מהחדש לישן', sortOldest: 'שנה, מהישן לחדש', findInList: 'חיפוש ברשימה הזו', listNone: 'אין כותרים תואמים.',
            listClear: 'ניקוי', episodes: 'פרקים', playerKeys: 'בנגן:\nרווח  הפעלה / השהיה    ← →  10 שניות אחורה / קדימה\n↑ ↓  עוצמת קול    M  השתקה    C  כתוביות\nF  מסך מלא    Shift+N  הפרק הבא',
        },
    }
    for (const [code, table] of Object.entries(I18N_BROWSE)) Object.assign(I18N[code], table)

    // Disney+'s own names where a region words them differently from the main language.
    const REGIONAL = {
        'es-419': {
            settingsName: 'Ajustes', styleName: 'Estilo de subtítulos', tipHdrOff: 'Para ver 4K en HDR, activa HDR en Windows: Configuración → Sistema → Pantalla → Usar HDR.',
            qNote: 'Los cambios se aplican desde el siguiente video que inicies. El video en reproducción mantiene su calidad.',
            envLast: 'Último video: {res}, imagen en {sec} s', 'usage.saveData': 'Ahorro de datos',
            qualityInPlayer: 'La calidad depende de «{usage}» en la página {settings} (ícono del perfil → {settings}) y cambia desde el siguiente video.',
            helpWhere: '{style}, {wide}: {settings} (⚙) abajo a la derecha del reproductor\n{speed}: el botón de al lado\nTodos los ajustes, incluido «{usage}»: ícono del perfil → {settings}',
            sortAdded: 'Orden en que se agregaron', sortAddedBack: 'Orden en que se agregaron, inverso', loadFailed: 'No se puede cargar. Intenta de nuevo más tarde.', retry: 'Reintentar',
        },
        'en-gb': { styleName: 'Subtitle styling', usageName: 'Data usage', 'usage.saveData': 'Save data' },
        'fr-ca': { usageName: 'Utilisation de données', 'usage.moderate': 'Modéré', 'usage.saveData': 'Économiser les données', loadFailed: 'Impossible de charger. Réessayez plus tard.' },
        'zh-hk': { reset: '重設', typeSeries: '片集', anyType: '電影和片集', loadFailed: '無法載入。請稍後再試。' },
    }

    const RTL_LANGS = new Set(['ar', 'he'])

    // Disney+ UI locale, lower case: <html lang>, else the locale in the URL (/zh-hant/…), else the system language.
    // The public country pages only say "zh", "es", "pt"… there; which one it is, is in their URL (/zh-tw, /pt-pt).
    function locale() {
        const segment = (location.pathname.split('/')[1] || '').toLowerCase()
        const fromUrl = /^[a-z]{2}(-[a-z0-9]{2,4})?$/.test(segment) ? segment : ''
        const system = (navigator.language || 'en').toLowerCase()
        // This script runs before <html> exists, so documentElement can still be null.
        const page = ((document.documentElement && document.documentElement.lang) || '').toLowerCase()
        if (page && fromUrl.startsWith(`${page}-`)) return fromUrl
        const found = page || fromUrl || system
        return found === 'zh' && system.startsWith('zh-') ? system : found // Traditional or Simplified
    }

    // Our table for the Disney+ UI language (English when we don't have it).
    function lang() {
        const raw = locale()
        if (raw.startsWith('zh')) return /hant|-tw|-hk|-mo/.test(raw) ? 'zh-Hant' : 'zh-Hans'
        if (raw.startsWith('pt')) return raw === 'pt-pt' ? 'pt-PT' : 'pt-BR'
        const code = ({ nb: 'no', nn: 'no', iw: 'he', in: 'id' })[raw.slice(0, 2)] || raw.slice(0, 2)
        return I18N[code] ? code : 'en'
    }

    const uiDir = () => (RTL_LANGS.has(lang()) ? 'rtl' : 'ltr')

    function lookup(key) {
        const raw = locale()
        const regional = REGIONAL[raw] || (raw.startsWith('es-') && raw !== 'es-es' ? REGIONAL['es-419'] : null)
        return (regional && regional[key]) ?? (I18N[lang()] || I18N.en)[key] ?? I18N.en[key] ?? key
    }

    function t(key, vars) {
        let s = lookup(key)
        const names = {
            settings: lookup('settingsName'), style: lookup('styleName'), wide: lookup('wide'),
            speed: lookup('speed'), quality: lookup('pageQuality'), recheck: lookup('envRecheck'), usage: lookup('usageName'), ...vars,
        }
        for (const [k, v] of Object.entries(names)) s = s.split(`{${k}}`).join(v)
        // In right-to-left text the plus sign would move to the other side of the name without this mark.
        return uiDir() === 'rtl' ? s.replace(/Disney\+(?!\u200e)/g, 'Disney+\u200e') : s
    }

    // Font stacks: a Latin face first, then the UI language's own faces (Han characters look different in
    // Traditional / Simplified Chinese, Japanese and Korean fonts; Thai needs a Thai face).
    const CJK_FONTS = {
        sans: {
            'zh-Hant': ['"Microsoft JhengHei UI"', '"Microsoft JhengHei"'], 'zh-Hans': ['"Microsoft YaHei UI"', '"Microsoft YaHei"'],
            ja: ['"Yu Gothic UI"', '"Meiryo UI"', 'Meiryo'], ko: ['"Malgun Gothic"'], th: ['"Leelawadee UI"', 'Tahoma'],
        },
        serif: {
            'zh-Hant': ['PMingLiU', 'MingLiU'], 'zh-Hans': ['SimSun', 'NSimSun'],
            ja: ['"Yu Mincho"', '"MS PMincho"'], ko: ['Batang'], th: ['"Leelawadee UI"', 'Tahoma'],
            ar: ['"Times New Roman"'], he: ['"Times New Roman"'],
        },
        script: {
            'zh-Hant': ['DFKai-SB', 'BiauKai'], 'zh-Hans': ['KaiTi', 'STKaiti'], ja: ['DFKai-SB'], ko: ['Gungsuh'], th: ['"Leelawadee UI"'],
        },
    }

    function fontStack(kind, latin, generic) {
        const list = [...latin]
        for (const l of [lang(), 'zh-Hant', 'zh-Hans', 'ja', 'ko'])
            for (const f of CJK_FONTS[kind][l] || []) if (!list.includes(f)) list.push(f)
        list.push(generic)
        return list.join(', ')
    }

    const uiFont = () => fontStack('sans', ['"Segoe UI"'], 'sans-serif')

    // Noto (思源) families cover every script. They are used only if installed on this PC (no download);
    // the regional cuts follow the UI language, and the system fonts above are the fallback.
    const NOTO_REGIONS = { 'zh-Hant': ['TC', 'HK'], 'zh-Hans': ['SC'], ja: ['JP'], ko: ['KR'] }

    function notoStack(kind) {
        const list = [`"Noto ${kind}"`]
        for (const l of [lang(), 'zh-Hant', 'zh-Hans', 'ja', 'ko'])
            for (const region of NOTO_REGIONS[l] || []) {
                const f = `"Noto ${kind} ${region}"`
                if (!list.includes(f)) list.push(f)
            }
        return `${list.join(', ')}, ${kind === 'Serif' ? fontStack('serif', ['Georgia'], 'serif') : fontStack('sans', ['"Segoe UI"'], 'sans-serif')}`
    }

    // ------------------------------------------------------------------ options

    const DARK = '0,0,0'
    const LIGHT = '255,255,255'
    // Shadows and boxes take a colour that contrasts with the text: dark for light text, light for black text.
    const outline = (rgb) => [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1.3], [0, 1.3], [-1.3, 0], [1.3, 0]]
        .map(([x, y]) => `${(x * 0.045).toFixed(3)}em ${(y * 0.045).toFixed(3)}em 0 rgb(${rgb})`).join(', ')

    // Text sizes are a share of the window height, so they scale with the player like Netflix's do.
    // Five evenly spaced steps (0.75vh apart).
    const OPTIONS = {
        size: [
            { value: 0, vh: 3.0 }, { value: 1, vh: 3.75 }, { value: 2, vh: 4.5 }, { value: 3, vh: 5.25 }, { value: 4, vh: 6.0 },
        ],
        // Keys kept from earlier versions so saved settings still load.
        font: [
            { value: 'sans', weight: 600, family: () => fontStack('sans', ['"Segoe UI"'], 'sans-serif') },
            { value: 'light', weight: 400, family: () => fontStack('sans', ['"Segoe UI"'], 'sans-serif') },
            { value: 'kai', weight: 400, family: () => fontStack('script', ['"Segoe Print"'], 'cursive') },
            { value: 'ming', weight: 400, family: () => fontStack('serif', ['Georgia'], 'serif') },
            { value: 'notoSans', weight: 500, family: () => notoStack('Sans') },
            { value: 'notoSerif', weight: 600, family: () => notoStack('Serif') },
        ],
        color: [
            { value: 'white', css: '#ffffff', contrast: DARK },
            { value: 'cream', css: '#fff3b0', contrast: DARK },
            { value: 'yellow', css: '#ffd54a', contrast: DARK },
            { value: 'blue', css: '#9be3ff', contrast: DARK },
            { value: 'green', css: '#b9f6a5', contrast: DARK },
            { value: 'black', css: '#000000', contrast: LIGHT },
        ],
        edge: [
            { value: 'soft', css: (c) => `0 0 .06em rgb(${c}), 0 0 .18em rgba(${c},.9), 0 0 .4em rgba(${c},.55)` },
            { value: 'drop', css: (c) => `.05em .07em .06em rgba(${c},.95), 0 0 .16em rgba(${c},.5)` },
            { value: 'outline', css: outline },
            { value: 'none', css: () => 'none' },
        ],
        background: [
            { value: 'none', alpha: 0 }, { value: 'dim', alpha: 0.5 }, { value: 'solid', alpha: 0.85 },
        ],
        // Distance of the subtitle from the bottom of Disney+'s subtitle area. That area ends just above the
        // controls while they are shown and near the screen edge once they hide, so subtitles drop down
        // (and move back up for the controls) like Netflix's.
        position: [
            { value: 0, vh: 2 }, { value: 1, vh: 6 }, { value: 2, vh: 10 },
        ],
    }
    const optionLabel = (key, o) => t(`${key}.${o.value}`)

    // Netflix-like defaults: medium white text, soft shadow, no box.
    // (The playback quality has no setting of its own: it follows Disney+'s Data Usage, see hqPlan.)
    const DEFAULTS = Object.freeze({
        size: 2, font: 'sans', color: 'white', edge: 'soft', background: 'none', position: 0, wide: false,
    })

    // The last choices in the list tools, by kind of page (see "list tools" below).
    const LIST_KINDS = ['watchlist', 'search', 'movies', 'series', 'other']
    const LIST_SORTS = ['back', 'title', 'newest', 'oldest']

    function sanitizeLists(raw) {
        const lists = {}
        for (const kind of LIST_KINDS) {
            const from = raw && typeof raw === 'object' && raw[kind]
            if (!from || typeof from !== 'object') continue
            const choice = {}
            if (from.type === 'movie' || from.type === 'series') choice.type = from.type
            if (typeof from.genre === 'string' && from.genre && from.genre.length <= 60) choice.genre = from.genre
            if (/^\d{4}s?$/.test(from.year)) choice.year = from.year
            if (LIST_SORTS.includes(from.sort)) choice.sort = from.sort
            if (Object.keys(choice).length) lists[kind] = choice
        }
        return lists
    }

    function sanitize(raw) {
        const s = { ...DEFAULTS, lists: sanitizeLists(raw && raw.lists) }
        if (raw && typeof raw === 'object') {
            if (typeof raw.wide === 'boolean') s.wide = raw.wide
            for (const key of Object.keys(OPTIONS)) {
                if (OPTIONS[key].some((o) => o.value === raw[key])) s[key] = raw[key]
            }
        }
        return s
    }

    let settings = sanitize(SAVED)
    const pick = (key) => OPTIONS[key].find((o) => o.value === settings[key]) || OPTIONS[key][0]

    const post = (message) => {
        try { window.chrome?.webview?.postMessage(message) } catch (_) { /* not hosted */ }
    }

    // ------------------------------------------------------------------ subtitles

    const CUES = ['.hive-subtitle-renderer-cue', '.dss-subtitle-renderer-cue']
    const sel = (suffix) => CUES.map((c) => c + suffix).join(', ')
    // The cue is an inline <span>, so moving it up is done on its block-level positioning box.
    const BOXES = '.hive-subtitle-renderer-cue-positioning-box, .dss-subtitle-renderer-cue-positioning-box'
    const WINDOWS = '.hive-subtitle-renderer-cue-window, .dss-subtitle-renderer-cue-window'
    const sheet = new CSSStyleSheet()
    let sheetLang = null

    // Shadow / box colour contrasting with the chosen text colour.
    const edgeCss = () => pick('edge').css(pick('color').contrast)
    const boxCss = () => {
        const alpha = pick('background').alpha
        return alpha ? `rgba(${pick('color').contrast},${alpha})` : 'transparent'
    }

    function subtitleCss() {
        const font = pick('font')
        const box = boxCss()
        const fromBottom = pick('position').vh
        const text =
            `font-size: max(12px, ${pick('size').vh}vh) !important; line-height: 1.3 !important;` +
            `color: ${pick('color').css} !important; text-shadow: ${edgeCss()} !important;` +
            '-webkit-text-stroke: 0 transparent !important; opacity: 1 !important;' +
            `font-family: ${font.family()} !important; font-weight: ${font.weight} !important;`
        const padding = box === 'transparent' ? '' :
            'padding: 0 .3em !important; border-radius: .15em; -webkit-box-decoration-break: clone; box-decoration-break: clone;'
        // Bottom subtitles (marked by markSubtitleBoxes) are anchored to the bottom of Disney+'s subtitle area,
        // and subtitles Disney+ places at the top (e.g. translations of on-screen text) are moved to the same
        // distance from its top (markSubtitleBoxes). Disney+'s subtitle area starts 120px below the window top
        // even while the controls are hidden, which pushes top subtitles towards the middle; let its top edge
        // follow its bottom edge then, so both reach the window edge (it still makes room for the top controls
        // when they appear).
        return `
:host { --timed-text-override-region--inset-block-start-controls-decayed: var(--timed-text-override-region--inset-block-end-controls-decayed, 0px) !important; }
[data-dpd-bottom] { top: auto !important; bottom: ${fromBottom}vh !important; height: auto !important; }
${WINDOWS} { background-color: transparent !important; }
${sel('')}, ${sel(' *')} { ${text} background-color: transparent !important; }
${sel(' > *')} { background-color: ${box} !important; ${padding} }
video::cue { ${text} background-color: ${box} !important; }`
    }

    function refreshSubtitleSheet() {
        sheetLang = lang()
        sheet.replaceSync(subtitleCss())
    }

    // Disney+ places each subtitle box with an inline "top" (px) inside its subtitle area. Boxes in the lower part
    // of that area are regular bottom subtitles; mark them so our CSS can anchor them to the bottom instead.
    // Boxes in the upper part are top subtitles: they are moved up or down together (keeping the gaps Disney+
    // left between them) so the highest one sits at the Position setting's distance from the top of the area,
    // the same distance bottom subtitles keep from its bottom. Vertical (side) subtitles keep their place.
    function markSubtitleBoxes(root) {
        const tops = []
        for (const box of root.querySelectorAll(BOXES)) {
            const area = box.offsetParent || box.parentElement
            const top = parseFloat(box.style.top)
            const height = area ? area.clientHeight : 0
            const vertical = (box.style.writingMode || '').startsWith('vertical')
            const isBottom = !vertical && (!Number.isFinite(top) || !height || top > height * 0.4)
            const isTop = !vertical && !isBottom
            if (isBottom !== box.hasAttribute('data-dpd-bottom')) box.toggleAttribute('data-dpd-bottom', isBottom)
            if (isTop) tops.push({ box, top })
            else if (box.hasAttribute('data-dpd-shift')) { box.removeAttribute('data-dpd-shift'); box.style.removeProperty('translate') }
        }
        if (!tops.length) return
        const shift = Math.round(innerHeight * pick('position').vh / 100 - Math.min(...tops.map((t) => t.top)))
        for (const { box } of tops) {
            if (box.getAttribute('data-dpd-shift') === String(shift)) continue
            box.setAttribute('data-dpd-shift', String(shift))
            box.style.setProperty('translate', `0 ${shift}px`, 'important')
        }
    }

    // Mark new subtitle boxes before they are painted (no visible jump), not just on the next tick.
    const watchedSubtitleRoots = new WeakSet()

    function watchSubtitles(root) {
        if (watchedSubtitleRoots.has(root) || !root.querySelector || !root.host ||
            root.host.localName !== 'timed-text-override-region') return
        watchedSubtitleRoots.add(root)
        new MutationObserver(() => markSubtitleBoxes(root))
            .observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] })
        markSubtitleBoxes(root)
    }

    // Player components whose shadow trees hold the subtitles, the video, the controls and the settings dialog.
    const HOSTS = 'timed-text-override-region, disney-web-player, disney-web-player-ui, main-app-controls-overlay'

    function collectRoots() {
        const roots = [document]
        const seen = new Set()
        const visit = (root, depth) => {
            const elements = root === document ? document.querySelectorAll(HOSTS) : root.querySelectorAll('*')
            for (const el of elements) {
                const shadow = el.shadowRoot
                if (!shadow || seen.has(shadow)) continue
                seen.add(shadow)
                roots.push(shadow)
                if (depth < 6) visit(shadow, depth + 1)
            }
        }
        visit(document, 0)
        return roots
    }

    function adoptSheet(root, s) {
        try {
            const list = root.adoptedStyleSheets
            if (!list.includes(s)) root.adoptedStyleSheets = [...list, s]
        } catch (_) { /* root not ready */ }
    }

    // ------------------------------------------------------------------ widescreen fill

    const CINEMASCOPE = 2.39
    let scaledVideo = null
    let lastScale = 1
    let lastVideo = null

    function mainVideo(roots) {
        let best = null
        let bestArea = 0
        for (const root of roots) {
            for (const v of root.querySelectorAll('video')) {
                const area = v.offsetWidth * v.offsetHeight
                if (area > bestArea) { best = v; bestArea = area }
            }
        }
        return best
    }

    const inPlayer = () => /\/(play|video)\//.test(location.pathname)

    // Only the playback view, never the trailers on browse/detail pages.
    function isPlayerVideo(v) {
        return inPlayer() || (v.offsetWidth >= innerWidth * 0.9 && v.offsetHeight >= innerHeight * 0.9)
    }

    // Zoom so the picture fills the window width, but never past a 2.39:1 crop. Only while the video fills the
    // window: when Disney+ shrinks it (e.g. next to an "up next" card), a zoom would spill over its own UI.
    function wideScale(v) {
        const aspect = v.videoWidth > 0 && v.videoHeight > 0 ? v.videoWidth / v.videoHeight : 16 / 9
        const w = v.offsetWidth
        const h = v.offsetHeight
        if (!w || !h || (w < innerWidth * 0.9 && h < innerHeight * 0.9)) return 1
        const pictureWidth = Math.min(w, h * aspect)
        const s = Math.min(innerWidth / pictureWidth, CINEMASCOPE / aspect)
        return s > 1.005 ? s : 1
    }

    function applyWide(roots) {
        const v = mainVideo(roots)
        lastVideo = v && isPlayerVideo(v) ? v : null
        const target = settings.wide ? lastVideo : null
        lastScale = target ? wideScale(target) : 1
        const next = lastScale > 1 ? target : null
        if (scaledVideo && scaledVideo !== next) scaledVideo.style.removeProperty('scale')
        if (next) {
            const value = lastScale.toFixed(4)
            if (next.style.getPropertyValue('scale') !== value) next.style.setProperty('scale', value)
        }
        scaledVideo = next
    }

    // ------------------------------------------------------------------ menus
    // The look of our drop-down menus (list tools, season menu): a pill with Disney+'s colours, the list in the same style.
    const MENU_CSS = `
select { height: 42px; border: 1px solid rgba(255,255,255,.1); border-radius: 21px; background-color: #26272d; color: #f9f9f9;
  font: inherit; font-weight: 700; transition: background-color .15s; }
select { appearance: none; max-width: 300px; padding-block: 0; padding-inline: 18px 40px; cursor: pointer; outline: none; color-scheme: dark;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='M2 4l4 4 4-4' fill='none' stroke='%23f9f9f9' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
  background-repeat: no-repeat; background-position: right 16px center; background-size: 12px; text-overflow: ellipsis; white-space: nowrap; overflow: hidden; }
:host([dir="rtl"]) select { background-position-x: 16px; }
option { background: #26272d; color: #f9f9f9; font-weight: 400; }
@supports (appearance: base-select) {
  select, ::picker(select) { appearance: base-select; }
  select { display: inline-flex; align-items: center; }
  select::picker-icon { display: none; }
  ::picker(select) { margin-block: 6px; max-height: min(60vh, 560px); padding: 6px; border: 1px solid rgba(255,255,255,.14); border-radius: 10px;
    background: #1b1c23; color: #f9f9f9; box-shadow: 0 12px 36px rgba(0,0,0,.6); scrollbar-width: thin; scrollbar-color: #5a5b63 transparent; }
  option { min-height: 38px; padding: 8px 14px; border-radius: 6px; background: none; cursor: pointer; }
  option:hover, option:focus { background: rgba(255,255,255,.14); outline: none; }
  option:checked { font-weight: 700; }
  option::checkmark { order: 1; margin-inline-start: auto; padding-inline-start: 18px; }
  option.part { padding-inline-start: 30px; }
}`

    // Is one of the menus in this shadow root showing its list?
    const menuOpen = (root) => { try { return !!root.querySelector('select:open') } catch (_) { return false } }

    // ------------------------------------------------------------------ toast

    let toastEl = null
    let toastTimer = 0
    let toastHideTimer = 0

    function toast(text, ms = 2200) {
        const root = document.body || document.documentElement
        if (!root) return
        if (!toastEl || !toastEl.isConnected) {
            toastEl = document.createElement('div')
            toastEl.setAttribute('popover', 'manual')
            toastEl.style.cssText = [
                // Centred in the window, like a dialog; it closes by itself.
                'position:fixed', 'inset:auto', 'top:50%', 'left:50%', 'transform:translate(-50%,-50%)',
                'margin:0', 'border:1px solid rgba(255,255,255,.16)', 'border-radius:10px',
                'padding:12px 20px', 'width:max-content', 'max-width:min(560px,90vw)', 'box-sizing:border-box', 'max-height:90vh', 'overflow:hidden', 'background:rgba(20,20,20,.92)',
                'color:#fff', 'font-size:15px', 'font-weight:500', 'line-height:1.6',
                'white-space:pre-wrap', 'box-shadow:0 8px 28px rgba(0,0,0,.45)',
                'opacity:0', 'transition:opacity .2s ease', 'pointer-events:none',
            ].join(';')
            root.appendChild(toastEl)
        }
        toastEl.style.fontFamily = uiFont()
        toastEl.dir = uiDir()
        toastEl.replaceChildren(...String(text).split('\n').map((line) => {
            const el = document.createElement('div')
            el.style.cssText = 'min-height:1.6em;max-width:100%;box-sizing:border-box'
            el.textContent = line
            return el
        }))
        clearTimeout(toastTimer)
        clearTimeout(toastHideTimer)
        bringToTop(toastEl)
        for (const el of toastEl.children) evenLines(el)
        requestAnimationFrame(() => { toastEl.style.opacity = '1' })
        toastTimer = setTimeout(() => {
            toastEl.style.opacity = '0'
            toastHideTimer = setTimeout(() => { try { toastEl.hidePopover() } catch (_) { } }, 250)
        }, ms)
    }

    // A text that wraps gets lines of about the same length, instead of a last line of only a word or two: it is made
    // just wide enough to keep its number of lines.
    function evenLines(el) {
        const height = el.offsetHeight
        let wide = el.offsetWidth
        if (height <= parseFloat(getComputedStyle(el).lineHeight) * 1.5) return
        for (let narrow = Math.floor(wide / 3); wide - narrow > 1;) {
            const middle = Math.floor((narrow + wide) / 2)
            el.style.width = `${middle}px`
            if (el.offsetHeight > height || el.scrollWidth > middle) narrow = middle
            else wide = middle
        }
        el.style.width = `${wide}px`
    }

    // Where everything is and the shortcuts, plus why this PC gets less than the chosen quality (and what helps).
    function showHelp(ms = 7000) {
        let tip = null
        try { tip = qualityTip() } catch (_) { }
        const help = `Disney+ Desktop ${APP_VERSION}\n${t('helpWhere')}\n${t('helpKeys')}\n\n${t('playerKeys')}`
        toast(tip ? `${help}\n\n${tipText(tip)}` : help, tip ? Math.max(ms, 14000) : ms)
    }

    // Re-opening a popover puts it on top of the top layer (above fullscreen video and modal dialogs).
    function bringToTop(el) {
        try { el.hidePopover() } catch (_) { }
        try { el.showPopover() } catch (_) { }
    }

    // ------------------------------------------------------------------ our caption-style page (Disney+'s own UI)
    //
    // Built inside Disney+'s <caption-settings-view> with Disney+'s own layout classes and components
    // (caption-preview, captions-font-size, styled-radio-buttons, picker-dots, snap-slider), so it looks
    // like the original page; only the options are ours. Disney+'s original form is hidden.

    // Style variables that Disney+'s wrapper components (font-picker / color-opacity-picker) normally provide.
    const disneyFormSheet = new CSSStyleSheet()
    disneyFormSheet.replaceSync(`
.settings-container:not(.dpd-form) { display: none !important; }
.dpd-tiles {
  padding: 8px; background-color: rgba(255,255,255,.08); border-radius: 6px;
  --styled-radio-buttons--flex-wrap: wrap; --styled-radio-buttons--gap: 12px;
  --styled-radio-buttons--padding: 0; --styled-radio-buttons--margin: 0;
  --styled-radio-buttons__styled-radio--width: 40px; --styled-radio-buttons__styled-radio--height: 44px;
  --styled-radio-buttons__styled-radio--outline: 2px solid #ffffff;
  --styled-radio-buttons__styled-radio--focused-outline: 3px solid #ffffff;
  --styled-radio-buttons__styled-radio--background-color: rgba(255,255,255,.08);
  --styled-radio-buttons__styled-radio--border-radius: 4px;
  --styled-radio-buttons__styled-radio--padding: 7px 6px;
  --styled-radio-buttons__styled-radio__before--color: #ffffff;
  --styled-radio-buttons__styled-radio__before--font-size: 20px;
  --styled-radio-buttons__styled-radio__before--line-height: 30px;
  --styled-radio-buttons__styled-radio__before--text-align: center;
}
.dpd-tiles.dpd-screens {
  --styled-radio-buttons__styled-radio--width: 56px; --styled-radio-buttons__styled-radio--height: 36px;
  --styled-radio-buttons__styled-radio--padding: 0;
}
.dpd-dots {
  padding: 10px; background-color: #000000; border-radius: 6px;
  --picker-dots--gap: 12px; --picker-dots--flex-wrap: wrap;
  --picker-dots__dot--size: 24px;
  --picker-dots__dot--outline: 2px solid #ffffff;
  --picker-dots__dot--focused-outline: 3px solid #ffffff;
}
.dpd-slider {
  padding: 10px 14px; background-color: #000000; border-radius: 6px;
  --snap-slider--padding: 0 10px; --snap-slider__range--height: 24px; --snap-slider__range--width: 100%;
  --snap-slider__range--background-color: #f0f0f0;
  --snap-slider__range--background-image: linear-gradient(90deg, rgba(0,0,0,0), #000000);
  --snap-slider__range--before--background-color: #f0f0f0;
  --snap-slider__range--after--background-color: #000000;
  --snap-slider__range--border-width: 2px; --snap-slider__range--border-style: solid; --snap-slider__range--border-color: #666666;
  --snap-slider__thumb--background-color: #333333; --snap-slider__thumb--top: 0; --snap-slider__thumb--size: 24px;
  --snap-slider__thumb--transition: inset-inline-start 100ms ease-out;
  --snap-slider__snap-point--color: #ffffff; --snap-slider__snap-point--size: 10px;
  --snap-slider__snap-point--border-style: solid; --snap-slider__snap-point--border-color: #000000;
  --snap-slider__snap-point--border-width: 0.5px;
}`)

    // Faint ring so the black dot stays visible on the picker's black background.
    const dotsSheet = new CSSStyleSheet()
    dotsSheet.replaceSync('.dot { box-shadow: inset 0 0 0 1px rgba(255,255,255,.45); }')

    // Text size of each option inside Disney+'s size control (grows like the original's small/medium/large).
    const SIZE_BUTTON_PX = { 0: '12px', 1: '14px', 2: '16px', 3: '18px', 4: '20px' }
    const PREVIEW_PX_PER_VH = 4 // preview text is drawn larger than true scale so the steps are readable
    const BG_STEP = 100 / (OPTIONS.background.length - 1)
    const cssString = (s) => `"${String(s).replace(/["\\]/g, '\\$&')}"`

    const styleForms = new Set()

    function createStyleForm(view) {
        const original = view.shadowRoot.querySelector('.settings-container:not(.dpd-form)')
        const textOf = (selector, fallback) => (original && original.querySelector(selector)?.textContent.trim()) || fallback
        const set = (key, value) => { settings[key] = value; commit() }
        const sample = cssString('Aa') // same sample in every language, like Disney+'s own font tiles

        const form = document.createElement('div')
        form.className = 'settings-container dpd-form'
        form.setAttribute('role', 'form')

        const section = (title) => {
            const s = document.createElement('section')
            s.className = 'settings-section'
            const h = document.createElement('h3')
            h.className = 'settings-section__heading locale-metadata-heavy'
            h.textContent = title
            s.append(h)
            form.append(s)
            return s
        }
        const content = (sec, child, wrapClass) => {
            const c = document.createElement('div')
            c.className = 'settings-section__content'
            if (wrapClass) {
                const w = document.createElement('div')
                w.className = wrapClass
                w.append(child)
                c.append(w)
            } else {
                c.append(child)
            }
            sec.append(c)
        }
        const tiles = (name, items, onChange) => {
            const el = document.createElement('styled-radio-buttons')
            el.radioSetName = name
            el.shape = 'rounded-square'
            el.radioItems = items
            el.onChange = onChange
            return el
        }

        // Preview (Disney+'s own preview window, restyled with our settings).
        const previewBox = document.createElement('div')
        previewBox.className = 'caption-preview-container'
        const preview = document.createElement('caption-preview')
        try {
            preview.timedTextAppearance = view.effectiveTimedTextAppearance()
            preview.fontMapping = view.controller.fontMapping
            preview.fontFaceMapping = view.controller.fontFaceMapping
        } catch (_) { /* preview keeps its defaults */ }
        previewBox.append(preview)
        form.append(previewBox)
        const previewSheet = new CSSStyleSheet()

        // Text
        const text = section(textOf('#text-settings-label', t('text')))
        form.setAttribute('aria-label', view.getAttribute('aria-label') || t('text'))
        const size = document.createElement('captions-font-size')
        size.label = 'size'
        size.fontSizeOptions = OPTIONS.size.map((o) => ({ text: optionLabel('size', o), value: o.value }))
        size.fontMapping = SIZE_BUTTON_PX
        size.onChange = (change) => set('size', change.size)
        content(text, size)

        // Font tiles show "Aa" drawn in each font.
        const font = tiles('dpd-font', OPTIONS.font.map((o) => ({
            id: o.value, text: optionLabel('font', o),
            styleOverrides: {
                '--styled-radio-buttons__styled-radio__before--content': sample,
                '--styled-radio-buttons__styled-radio__before--font-family': o.family(),
                '--styled-radio-buttons__styled-radio__before--font-weight': String(o.weight),
            },
        })), (id) => set('font', id))
        content(text, font, 'dpd-tiles')

        const color = document.createElement('picker-dots')
        color.pickerName = 'dpd-color'
        color.dots = OPTIONS.color.map((o) => ({ id: o.value, text: optionLabel('color', o), value: o.css }))
        color.onChange = (id) => set('color', id)
        content(text, color, 'dpd-dots')

        const edge = tiles('dpd-edge', OPTIONS.edge.map((o) => ({
            id: o.value, text: optionLabel('edge', o), backgroundColor: '#7c828c',
            styleOverrides: {
                '--styled-radio-buttons__styled-radio__before--content': sample,
                '--styled-radio-buttons__styled-radio__before--font-family': uiFont(),
                'text-shadow': o.css(DARK),
            },
        })), (id) => set('edge', id))
        content(text, edge, 'dpd-tiles')

        // Background
        const background = section(textOf('#background-settings-label', t('background')))
        const slider = document.createElement('snap-slider')
        slider.min = 0
        slider.max = 100
        slider.numSnapPoints = OPTIONS.background.length
        slider.ariaLabel = t('bgOpacity')
        slider.onChange = (v) => set('background', OPTIONS.background[Math.round(v / BG_STEP)].value)
        content(background, slider, 'dpd-slider')

        // Position: each tile is a tiny screen with the subtitle line at that height.
        const position = section(t('position'))
        const pos = tiles('dpd-position', OPTIONS.position.map((o) => ({
            id: String(o.value), text: optionLabel('position', o), backgroundColor: 'rgba(255,255,255,.08)',
            styleOverrides: {
                '--styled-radio-buttons__styled-radio__before--content': 'none',
                'background-image': 'linear-gradient(#ffffff, #ffffff)',
                'background-repeat': 'no-repeat',
                'background-size': '56% 3px',
                'background-position': `center ${86 - o.value * 18}%`,
            },
        })), (id) => set('position', Number(id)))
        content(position, pos, 'dpd-tiles dpd-screens')

        const reset = document.createElement('button')
        reset.type = 'button'
        reset.className = 'caption-settings-reset locale-metadata-heavy'
        reset.textContent = textOf('.caption-settings-reset', t('reset'))
        reset.addEventListener('click', () => {
            settings = { ...settings, ...DEFAULTS, wide: settings.wide }
            commit()
        })
        form.append(reset)

        const entry = { form, preview, previewSheet, size, font, color, edge, slider, pos }
        styleForms.add(entry)
        renderStyleForm(entry)
        return form
    }

    function renderStyleForm(f) {
        f.size.value = settings.size
        f.font.value = settings.font
        f.color.value = settings.color
        f.edge.value = settings.edge
        f.slider.value = OPTIONS.background.findIndex((o) => o.value === settings.background) * BG_STEP
        f.pos.value = String(settings.position)

        const font = pick('font')
        const box = boxCss()
        f.previewSheet.replaceSync(`.caption-preview p {
  font-size: ${(pick('size').vh * PREVIEW_PX_PER_VH).toFixed(1)}px !important;
  font-family: ${font.family()} !important; font-weight: ${font.weight} !important;
  color: ${pick('color').css} !important; text-shadow: ${edgeCss()} !important;
  background-color: ${box} !important; ${box === 'transparent' ? '' : 'padding: 0 .3em !important;'}
}`)
        if (f.preview.shadowRoot) adoptSheet(f.preview.shadowRoot, f.previewSheet)
    }

    function renderStyleForms() {
        for (const f of styleForms) {
            if (!f.form.isConnected) styleForms.delete(f)
            else renderStyleForm(f)
        }
    }

    // ------------------------------------------------------------------ Disney+ settings dialog

    function wideLabel() {
        if (!settings.wide) return t('off')
        return lastScale > 1 ? `${t('on')} · ${lastScale.toFixed(2)}×` : t('on')
    }

    // Our items in Disney+'s settings menu, built with its own menu classes so they look native.
    function menuItem(menu, className, role, onClick) {
        let item = menu.querySelector(`.${className}`)
        if (!item) {
            item = document.createElement('button')
            item.type = 'button'
            item.className = `settings-nav-item ${className}`
            item.setAttribute('role', role)
            item.innerHTML =
                '<span class="settings-nav-item__label locale-body-large" aria-hidden="true"></span>' +
                '<span class="settings-nav-item__details" aria-hidden="true">' +
                '<span class="settings-nav-item__sublabel locale-body-copy"></span></span>'
            item.addEventListener('click', (e) => {
                e.stopPropagation()
                onClick()
            })
            menu.appendChild(item)
        }
        return item
    }

    function setMenuText(item, title, sublabel) {
        const label = item.querySelector('.settings-nav-item__label')
        if (label.textContent !== title) label.textContent = title
        const sub = item.querySelector('.settings-nav-item__sublabel')
        if (sub.textContent !== sublabel) sub.textContent = sublabel
        item.setAttribute('aria-label', `${title}, ${sublabel}`)
    }

    function enhanceMainMenu(view) {
        const menu = view.shadowRoot && view.shadowRoot.querySelector('.settings-main-menu')
        if (!menu) return
        // Quality only shows what this video plays at: switching mid-video is what used to go wrong, so it is
        // chosen on Disney+'s Settings page and applies from the next video.
        const quality = menuItem(menu, 'dpd-quality-item', 'menuitem', () => toast(t('qualityInPlayer'), 5000))
        setMenuText(quality, t('pageQuality'), qualityLabel())
        const wide = menuItem(menu, 'dpd-wide-item', 'menuitemcheckbox', toggleWide)
        setMenuText(wide, t('wide'), wideLabel())
        wide.setAttribute('aria-checked', String(settings.wide))
    }

    // Swap Disney+'s caption-style form for ours, keeping its header (title, back, close) on top.
    function enhanceCaptionSettings(view) {
        const shadow = view.shadowRoot
        if (!shadow || !shadow.querySelector('modal-menu-header')) return
        adoptSheet(shadow, disneyFormSheet)
        let ours = shadow.querySelector('.dpd-form')
        if (!ours) {
            ours = createStyleForm(view)
            shadow.appendChild(ours)
        }
        // The view lays its children out top-to-bottom; keep ours right under Disney+'s header.
        const header = shadow.querySelector('modal-menu-header')
        if (header.nextElementSibling !== ours) header.after(ours)
        // Disney+'s components render asynchronously; restyle them once their shadow roots exist.
        for (const f of styleForms) {
            if (f.form !== ours) continue
            if (f.preview.shadowRoot) adoptSheet(f.preview.shadowRoot, f.previewSheet)
            if (f.color.shadowRoot) adoptSheet(f.color.shadowRoot, dotsSheet)
        }
    }

    function enhanceDialog(root) {
        for (const view of root.querySelectorAll('main-settings-view')) enhanceMainMenu(view)
        for (const view of root.querySelectorAll('caption-settings-view')) enhanceCaptionSettings(view)
    }

    // React as soon as the dialog switches pages, so Disney+'s own form never shows.
    const watchedDialogs = new WeakSet()

    function watchDialogs(root) {
        for (const dialog of root.querySelectorAll('dialog.settingsModal-dialog')) {
            if (watchedDialogs.has(dialog)) continue
            watchedDialogs.add(dialog)
            new MutationObserver(() => {
                enhanceDialog(root)
                for (const ms of [0, 30, 120]) setTimeout(() => enhanceDialog(root), ms)
            }).observe(dialog, { attributes: true, attributeFilter: ['class'], childList: true })
        }
    }

    function settingsModals(roots) {
        const list = []
        for (const root of roots) for (const m of root.querySelectorAll('settings-modal')) if (m.controller) list.push(m)
        return list
    }

    // The player keeps one settings control per layout (wide / narrow / extra-narrow); use the one laid out now.
    function activeSettingsModal() {
        const modals = settingsModals(collectRoots())
        return modals.find((m) => m.controller.isModalOpen) ||
            modals.find((m) => { const host = m.getRootNode().host; return host && host.getBoundingClientRect().width > 0 }) ||
            null
    }

    // When idle, Disney+ removes its controls overlay entirely; a mouse move brings it back.
    function wakeControls() {
        const target = document.querySelector('disney-web-player-ui') || document.body
        const r = target.getBoundingClientRect()
        for (const type of ['pointermove', 'mousemove']) {
            target.dispatchEvent(new PointerEvent(type, {
                bubbles: true, composed: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2,
            }))
        }
    }

    // Open Disney+'s settings dialog straight on the caption-style page (toggles it closed again).
    async function toggleSettings() {
        let modal = activeSettingsModal()
        if (!modal && inPlayer()) {
            wakeControls()
            for (let i = 0; i < 15 && !modal; i++) {
                await new Promise((r) => setTimeout(r, 100))
                modal = activeSettingsModal()
            }
        }
        if (!modal) {
            toast(t('openHint'), 3500)
            return
        }
        const c = modal.controller
        try {
            if (c.isModalOpen && c.currentViewName === 'captionSettings') { c.closeModal(); return }
            if (!c.isModalOpen) c.toggle()
            c.navigateToCaptionSettings()
        } catch (_) {
            toast(t('openHint'), 3500)
        }
    }

    // ------------------------------------------------------------------ playback speed (Netflix-style)
    //
    // A speed button sits next to Disney+'s settings button; it opens a picker with five speeds.
    // The speed holds while you stay in the player (next episodes included) and resets to 1× when you leave it.

    const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5]
    let speed = keptSpeed()

    const SPEED_ICON =
        '<svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true" fill="none" stroke="currentColor" ' +
        'stroke-width="2" stroke-linecap="round"><path d="M4.4 17.6a8.6 8.6 0 1 1 15.2 0"/>' +
        '<path d="M12 14l4.2-4.6"/><circle cx="12" cy="14" r="1.4" fill="currentColor" stroke="none"/></svg>'

    const EPISODES_ICON =
        '<svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true" fill="none" stroke="currentColor" ' +
        'stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5h13.5V20H3z"/>' +
        '<path d="M6.5 7h13.5v9"/><path d="M10 3.5h13v9"/></svg>'

    // In the order they stand, before Disney+'s settings button.
    const PLAYER_BUTTONS = [
        { className: 'dpd-episodes-btn', icon: EPISODES_ICON, panel: () => episodesPanel, wanted: () => !!currentSeries() },
        { className: 'dpd-speed-btn', icon: SPEED_ICON, panel: () => speedPanel, wanted: () => true },
    ]
    const buttonPanels = new WeakMap() // our button → the panel it opens

    const controlsSheet = new CSSStyleSheet()
    controlsSheet.replaceSync(`
.dpd-player-btn { all: unset; box-sizing: border-box; flex: none; display: inline-flex; align-items: center; justify-content: center;
  width: 32px; height: 32px; color: #ffffff; cursor: pointer; transition: transform .15s ease; }
.dpd-player-btn:hover { transform: scale(1.12); }
.dpd-player-btn:focus-visible { outline: 2px solid #ffffff; outline-offset: 4px; border-radius: 4px; }`)

    function enhanceControls(root) {
        for (const ctl of root.querySelectorAll('settings-modal-control')) {
            const parent = ctl.parentElement
            if (!parent) continue
            let next = ctl
            for (const { className, icon, panel, wanted } of [...PLAYER_BUTTONS].reverse()) {
                let btn = parent.querySelector(`:scope > .${className}`)
                if (!wanted()) { if (btn) btn.remove(); continue }
                if (!btn) {
                    adoptSheet(root, controlsSheet)
                    btn = document.createElement('button')
                    btn.type = 'button'
                    btn.className = `dpd-player-btn ${className}`
                    btn.innerHTML = icon
                    buttonPanels.set(btn, panel())
                    btn.addEventListener('click', (e) => {
                        e.stopPropagation()
                        togglePlayerPanel(panel(), e.currentTarget)
                    })
                    parent.insertBefore(btn, next)
                }
                next = btn
                fitControl(btn, ctl, className, panel().label())
            }
        }
    }

    function fitControl(btn, ctl, component, label) {
        btn.setAttribute('aria-label', label)
        btn.title = label
        // Match the neighbouring Disney+ button's size and spacing (they change with the layout).
        const r = ctl.getBoundingClientRect()
        let moved = false
        if (r.width > 0) {
            const w = `${Math.round(r.width)}px`
            if (btn.style.width !== w) { btn.style.width = w; btn.style.height = `${Math.round(r.height)}px`; moved = true }
            const m = getComputedStyle(ctl).marginInlineEnd
            if (btn.style.marginInlineEnd !== m) { btn.style.marginInlineEnd = m; moved = true }
        }
        // The layer only remembers what registers while it is there; if it was created (or re-created) later,
        // our registration is lost. When the layer still lies over the button, register again.
        const covered = pointerLayerCovers(btn)
        registerPointerHole(btn, component, covered)
        if (moved || covered) pointerGeometryChanged(btn)
    }

    // What lies at a point, through shadow roots.
    function deepElementFromPoint(x, y) {
        let el = document.elementFromPoint(x, y)
        while (el && el.shadowRoot) {
            const inner = el.shadowRoot.elementFromPoint(x, y)
            if (!inner || inner === el) break
            el = inner
        }
        return el
    }

    const buttonShown = (btn) => {
        const r = btn.getBoundingClientRect()
        return r.width > 0 && r.height > 0 && btn.checkVisibility({ visibilityProperty: true, opacityProperty: true })
    }

    // Is Disney+'s click-to-pause layer what a click on this button would hit?
    function pointerLayerCovers(btn) {
        if (!buttonShown(btn)) return false
        const r = btn.getBoundingClientRect()
        for (let node = deepElementFromPoint(r.left + r.width / 2, r.top + r.height / 2); node;) {
            if (node === btn) return false
            if (node.localName === POINTER_LAYER) return true
            const root = node.getRootNode && node.getRootNode()
            node = node.parentNode instanceof ShadowRoot ? node.parentNode.host : node.parentNode || (root && root.host)
        }
        return false
    }

    // Until the hole is there (it takes a tick), a click at the button must never reach the layer: it would pause
    // the video. The layer's click handler runs after ours, so take the click for the button instead.
    const pressedOnButton = (e) => {
        for (const btn of pointerHoles.keys()) {
            if (!btn.isConnected || !buttonShown(btn)) continue
            const r = btn.getBoundingClientRect()
            if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) return btn
        }
        return null
    }
    for (const type of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'dblclick']) {
        addEventListener(type, (e) => {
            const path = e.composedPath()
            if (!path.some((n) => n instanceof Element && n.localName === POINTER_LAYER)) return
            const btn = pressedOnButton(e)
            if (!btn || path.includes(btn)) return
            e.preventDefault()
            e.stopImmediatePropagation()
            if (type === 'click') safely(togglePlayerPanel, buttonPanels.get(btn), btn)
        }, true)
    }

    // Disney+'s player lays a transparent click-to-pause layer (<pointer-actions>) over itself, with holes only
    // where its own controls are. Its controls register with the layer by sending "ui-ptr-exclude-register"
    // (detail: the element) to their scope element (the nearest ancestor with data-ui-ptr-scope); without that,
    // a click on our button lands on the layer and pauses the video instead.
    const POINTER_LAYER = 'pointer-actions' // Disney+'s click-to-pause layer
    const PTR_SCOPE_ATTR = 'data-ui-ptr-scope'
    const PTR_SCOPE_ROOT = Symbol.for('ui.ptr.scope.root')
    const pointerHoles = new Map() // our element → the scope it is registered with

    function pointerScope(el) {
        for (let node = el; node;) {
            if (node instanceof Element && (node.hasAttribute(PTR_SCOPE_ATTR) || node[PTR_SCOPE_ROOT])) return node
            const root = node.getRootNode && node.getRootNode()
            node = root && root.host ? root.host : node.parentNode
        }
        return null
    }

    function registerPointerHole(el, component, again = false) {
        const scope = pointerScope(el)
        if (!scope || (!again && pointerHoles.get(el) === scope)) return
        pointerHoles.set(el, scope)
        scope.dispatchEvent(new CustomEvent('ui-ptr-exclude-register', { detail: { el, component } }))
    }

    // The layer re-measures its holes on this ping (Disney+'s controls send it when they move or animate).
    function pointerGeometryChanged(el) {
        const scope = pointerHoles.get(el)
        if (scope) scope.dispatchEvent(new CustomEvent('ui-ptr-exclude-geometry'))
    }

    // Disney+ removes its controls when idle, taking our button with them: unregister what has left the page.
    function prunePointerHoles() {
        for (const [el, scope] of pointerHoles) {
            if (el.isConnected) continue
            pointerHoles.delete(el)
            scope.dispatchEvent(new CustomEvent('ui-ptr-exclude-unregister', { detail: { el } }))
        }
    }

    // A panel opens above its button, one at a time (like Netflix): the speed picker and the episode picker.
    // Each has: css, html, label(), wire(root) for its own events, render(root), opened(root) when it has been opened,
    // and stays: keep Disney+'s controls (and so the panel) on screen while it is being read.
    const PLAYER_PANEL_CSS = `
* { box-sizing: border-box; }
.panel { border-radius: 4px; background: #262626; color: #ffffff; box-shadow: 0 10px 32px rgba(0,0,0,.55); user-select: none;
  cursor: default; outline: none; }
h2 { margin: 0; font-size: 22px; font-weight: 700; letter-spacing: .01em; }`
    const PANEL_STAYS_MS = 30000

    let openPanel = null
    let panelAnchor = null
    let panelUsed = 0 // when the pointer or the keyboard was last used in the open panel

    function buildPlayerPanel(panel) {
        const host = document.createElement('div')
        host.setAttribute('popover', 'manual')
        host.style.cssText = 'position:fixed;inset:auto;margin:0;padding:0;border:0;background:transparent;overflow:visible;color-scheme:dark'
        const root = host.attachShadow({ mode: 'open' })
        root.innerHTML = `<style>${PLAYER_PANEL_CSS}${panel.css}</style><div class="panel" role="dialog" tabindex="-1">${panel.html}</div>`
        panel.host = host
        panel.root = root
        panel.wire(root)
        // Disney+ hides its controls (and so this panel) when it sees no pointer activity, and activity over the
        // panel happens outside its player: pass it on so the panel stays while it is being used.
        let lastWake = 0
        const keepControlsAwake = () => {
            panelUsed = Date.now()
            if (panelUsed - lastWake < 500) return
            lastWake = panelUsed
            safely(wakeControls)
        }
        for (const type of ['pointermove', 'keydown', 'wheel']) host.addEventListener(type, keepControlsAwake, { passive: true })
        // Keep clicks and keys away from the player underneath.
        for (const type of ['click', 'pointerdown', 'mousedown', 'dblclick', 'keydown', 'keyup', 'wheel'])
            host.addEventListener(type, (e) => e.stopPropagation(), { passive: true })
    }

    // While an element is fullscreen, everything outside it is inert: shown when in the top layer, but deaf to mouse and
    // keyboard. So the panel moves into that element.
    function placePlayerPanel(host) {
        let box = document.fullscreenElement
        while (box && box.shadowRoot && box.shadowRoot.fullscreenElement) box = box.shadowRoot.fullscreenElement
        if (!box || box.localName === 'video') box = document.body || document.documentElement
        if (host.parentNode !== box) box.appendChild(host)
    }

    // Entering or leaving fullscreen with a panel open.
    function replacePlayerPanel() {
        const { host, root } = openPanel
        const list = root.querySelector('.list')
        const top = list ? list.scrollTop : 0
        const focused = root.activeElement
        placePlayerPanel(host)
        bringToTop(host)
        if (list) list.scrollTop = top
        if (focused) focused.focus({ preventScroll: true })
    }

    const isPlayerPanelOpen = () => !!openPanel && openPanel.host.isConnected && openPanel.host.matches(':popover-open')

    function renderPlayerPanel() {
        if (!openPanel) return
        const { host, root } = openPanel
        const box = root.querySelector('.panel')
        host.dir = uiDir()
        box.style.fontFamily = uiFont()
        box.setAttribute('aria-label', openPanel.label())
        root.querySelector('h2').textContent = openPanel.label()
        openPanel.render(root)
    }

    function positionPlayerPanel() {
        if (!panelAnchor) return
        const a = panelAnchor.getBoundingClientRect()
        const p = openPanel.host.getBoundingClientRect()
        const left = Math.min(Math.max(12, a.left + a.width / 2 - p.width / 2), innerWidth - p.width - 12)
        const top = Math.max(12, a.top - p.height - 18)
        openPanel.host.style.left = `${left}px`
        openPanel.host.style.top = `${top}px`
    }

    function openPlayerPanel(panel, anchor) {
        closePlayerPanel()
        // Disney+'s settings dialog counts too: close it if it is open.
        for (const m of settingsModals(collectRoots())) {
            try { if (m.controller.isModalOpen) m.controller.closeModal() } catch (_) { }
        }
        if (!panel.host) buildPlayerPanel(panel)
        placePlayerPanel(panel.host)
        openPanel = panel
        panelAnchor = anchor
        panelUsed = Date.now()
        renderPlayerPanel()
        bringToTop(panel.host)
        positionPlayerPanel()
        panel.opened(panel.root)
    }

    function closePlayerPanel() {
        if (!openPanel) return
        try { openPanel.host.hidePopover() } catch (_) { }
        openPanel = null
        panelAnchor = null
    }

    function togglePlayerPanel(panel, anchor) {
        if (isPlayerPanelOpen() && openPanel === panel && panelAnchor === anchor) closePlayerPanel()
        else openPlayerPanel(panel, anchor)
    }

    // Close the panel when clicking elsewhere or when the player controls go away.
    document.addEventListener('pointerdown', (e) => {
        if (!isPlayerPanelOpen()) return
        const path = e.composedPath()
        if (!path.includes(openPanel.host) && !path.includes(panelAnchor)) closePlayerPanel()
    }, true)

    function checkPlayerPanel() {
        if (!isPlayerPanelOpen()) return
        const anchorShown = panelAnchor && panelAnchor.isConnected &&
            panelAnchor.checkVisibility({ visibilityProperty: true, opacityProperty: true })
        if (!anchorShown || !inPlayer()) { closePlayerPanel(); return }
        positionPlayerPanel()
        if (openPanel.stays && Date.now() - panelUsed < PANEL_STAYS_MS) wakeControls()
    }

    // "1x (Normal)" / "1x（正常）": no space before full-width brackets.
    const speedLabel = (s) => {
        if (s !== 1) return `${s}x`
        const normal = t('normal')
        return normal.startsWith('（') ? `1x${normal}` : `1x ${normal}`
    }

    const speedPanel = {
        css: `
.panel { padding: 22px 34px 24px; }
h2 { margin: 0 0 22px; }
.track { position: relative; display: grid; grid-template-columns: repeat(${SPEEDS.length}, minmax(92px, 1fr)); }
.track::before { content: ''; position: absolute; left: ${50 / SPEEDS.length}%; right: ${50 / SPEEDS.length}%;
  top: 13px; height: 2px; background: #8c8c8c; }
.stop { all: unset; position: relative; display: flex; flex-direction: column; align-items: center; gap: 14px; cursor: pointer; }
.dot { width: 12px; height: 12px; margin: 7px 0; border-radius: 50%; background: #8c8c8c; transition: background .12s; }
.stop:hover .dot { background: #d9d9d9; }
.stop[aria-checked="true"] .dot { width: 26px; height: 26px; margin: 0; background: #ffffff; box-shadow: 0 0 0 5px rgba(255,255,255,.22); }
.label { font-size: 15px; color: #b3b3b3; white-space: nowrap; }
.stop:hover .label { color: #e5e5e5; }
.stop[aria-checked="true"] .label { color: #ffffff; font-weight: 700; }
.stop:focus-visible .dot { outline: 2px solid #ffffff; outline-offset: 4px; }`,
        html: `<h2></h2><div class="track" role="radiogroup">${SPEEDS.map((s) =>
            `<button class="stop" role="radio" data-speed="${s}"><span class="dot"></span><span class="label"></span></button>`).join('')}</div>`,
        label: () => t('speed'),
        wire(root) {
            root.addEventListener('click', (e) => {
                const stop = e.target.closest('[data-speed]')
                if (stop) setSpeed(Number(stop.dataset.speed))
            })
            root.addEventListener('keydown', (e) => {
                const step = ({ ArrowLeft: -1, ArrowRight: 1 })[e.key]
                if (!step) return
                // The track follows the reading direction (right to left in Arabic and Hebrew), so the arrows do too.
                const next = SPEEDS[SPEEDS.indexOf(speed) + (uiDir() === 'rtl' ? -step : step)]
                if (next === undefined) return
                setSpeed(next)
                e.preventDefault()
                root.querySelector('[aria-checked="true"]')?.focus()
            })
        },
        render(root) {
            for (const stop of root.querySelectorAll('[data-speed]')) {
                const s = Number(stop.dataset.speed)
                stop.setAttribute('aria-checked', String(s === speed))
                stop.querySelector('.label').textContent = speedLabel(s)
            }
        },
        opened(root) { root.querySelector('[aria-checked="true"]')?.focus({ preventScroll: true }) },
    }

    function setSpeed(s) {
        speed = s
        speedChosen = Date.now()
        if (lastVideo) lastVideo.playbackRate = speed
        renderPlayerPanel()
    }

    // Keep the speed applied (Disney+ may reset it when it swaps the video for the next episode).
    function applySpeed() {
        safely(keepFullscreen)
        if (!inPlayer()) { speed = 1; return }
        if (lastVideo && Math.abs(lastVideo.playbackRate - speed) > 0.001) lastVideo.playbackRate = speed
        safely(stereoForSpeed)
    }

    // ---- another speed with Dolby sound
    // Windows plays Dolby sound at normal speed only: at 1.5× the video with Atmos goes on at 1×, and with 5.1 it stutters
    // (measured 2027-01-01 on an RTX 5070 Ti PC; stereo keeps the pace at every speed). The sound is chosen once per playback
    // session, so the video starts again in stereo, at the same place and speed. While the speed isn't 1×, the next episodes
    // are asked for in stereo right away (see createPlaybackSession); at 1×, Dolby sound is back with the next video.
    let speedChosen = 0
    function stereoForSpeed() {
        if (speed === 1 || !hq.active || !hq.sound || hq.failing || !playId()) return
        // Not while the viewer still goes through the speeds (arrow keys), nor while the video is paused.
        if (Date.now() - speedChosen < 900 || !lastVideo || lastVideo.paused) return
        hq.failing = true // on its way out: nothing that happens now is a failure
        clearInterval(hq.timer)
        markStart(false)
        safely(notePosition)
        sessionStorage.setItem(SPEED_KEPT_KEY, JSON.stringify({ id: playId(), speed }))
        safely(keepPosition)
        if (document.fullscreenElement) {
            sessionStorage.setItem(FULLSCREEN_KEY, '1')
            post({ fullscreen: 'keep' })
        }
        location.reload()
    }

    // A page that loads again loses the player's full screen. The host app keeps the window in full screen meanwhile, and
    // lets the player enter its own again (a page may not do that without a click or key of the viewer).
    const FULLSCREEN_KEY = 'dpd.fullscreen' // sessionStorage: the last page was in full screen
    let fullscreenKept = (() => {
        try { const kept = !!sessionStorage.getItem(FULLSCREEN_KEY); sessionStorage.removeItem(FULLSCREEN_KEY); return kept } catch (_) { return false }
    })()
    let fullscreenAsked = 0
    function keepFullscreen() {
        if (!fullscreenKept) return
        if (document.fullscreenElement) { fullscreenKept = false; return }
        if (!inPlayer() || fullscreenAsked >= 20) { fullscreenKept = false; post({ fullscreen: 'end' }); return }
        if (!lastVideo || !playerBox()) return
        fullscreenAsked++
        post({ fullscreen: 'again' })
    }

    // What Disney+'s own full-screen button makes full screen: the part of the page with the player, right inside <body>.
    function playerBox() {
        for (let el = lastVideo; el;) {
            if (el.parentElement === document.body) return el
            const root = el.getRootNode()
            el = el.parentElement || (root instanceof ShadowRoot ? root.host : null)
        }
        return null
    }

    // ------------------------------------------------------------------ episode picker
    //
    // While an episode plays, a button next to the speed button lists the series' episodes by season, with picture, length,
    // synopsis and how far each was watched. The lists and the watch progress come from the API Disney+'s own series page
    // uses, asked for only when the picker is opened. Picking one starts it the way Disney+ starts the next episode: its
    // own router changes the address, so nothing is reloaded and the speed stays. It resumes where it was left.

    function playId() { return (/\/play\/([^/?#]+)/.exec(location.pathname) || [])[1] || '' }
    const seriesOf = new Map() // id in /play/<id> → { series, season: number }, from every answer that has a play button
    let episodesWord = { lang: '', text: '' } // what Disney+ calls the list on its series pages

    function rememberEpisode(action) {
        const series = action.partnerFeed && action.partnerFeed.evaSeriesEntityId
        if (!series || !action.deeplinkId || /^(live|linear)$/.test(action.contentType || '')) return
        seriesOf.delete(action.deeplinkId)
        seriesOf.set(action.deeplinkId, {
            series, season: Number((/ - s(\d+)e\d+/i.exec(action.internalTitle || '') || [])[1]) || 0, // "9-1-1 - s1e7 - mediaId:…"
        })
        if (seriesOf.size > MAX_TITLES) seriesOf.delete(seriesOf.keys().next().value)
    }

    function rememberEpisodesName(box) {
        if (box.visuals && typeof box.visuals.name === 'string' && box.visuals.name) episodesWord = { lang: locale(), text: box.visuals.name }
    }

    const currentSeries = () => seriesOf.get(playId()) || null

    // ---- the lists
    const SERIES_KEPT_MS = 30 * 60000
    const seriesLists = new Map() // series and language → { at, focus, seasons: [{ id, name, episodes, after, more }] }

    function toEpisode(item) {
        const v = item && item.visuals
        const action = ((item && item.actions) || []).find((a) => a && a.type === 'playback' && a.deeplinkId)
        if (!v || !(action || item.id)) return null
        if (action) rememberEpisode(action)
        const about = v.description || {}
        const art = v.artwork && v.artwork.standard && v.artwork.standard.thumbnail
        const picture = art && (art['1.78'] || Object.values(art)[0])
        const title = v.episodeTitle || v.title || ''
        return {
            id: action ? action.deeplinkId : item.id,
            pid: (item.personalization && item.personalization.pid) || '',
            title: v.episodeNumber ? `${v.episodeNumber}. ${title}` : title, // Disney+'s own pattern, the same in every language
            runtimeMs: v.durationMs || (v.metastringParts && v.metastringParts.runtime && v.metastringParts.runtime.runtimeMs) || 0,
            about: about.brief || about.medium || about.full || '',
            picture: (picture && picture.imageId) || '',
            playable: !!action && !v.isUnavailable,
            watched: 0, // per cent
        }
    }

    function addEpisodes(season, answer) {
        const added = []
        for (const item of answer.items || []) {
            const episode = toEpisode(item)
            if (!episode || season.episodes.some((e) => e.id === episode.id)) continue
            season.episodes.push(episode)
            added.push(episode)
        }
        season.after = (answer.cursorPagination && answer.cursorPagination.next) || ''
        season.more = !!(answer.pagination && answer.pagination.hasMore) && (!season.episodes.length || (added.length > 0 && !!season.after))
        return added
    }

    async function loadSeries(series) {
        const key = `${series} ${locale()}`
        const kept = seriesLists.get(key)
        if (kept && Date.now() - kept.at < SERIES_KEPT_MS) return kept
        const json = await exploreGet(`page/entity-${series}?disableSmartFocus=true&enhancedContainersLimit=15&limit=15`)
        const page = json && json.data && json.data.page
        const box = ((page && page.containers) || []).find((c) => c && c.type === 'episodes' && Array.isArray(c.seasons))
        if (!box) return null
        rememberEpisodesName(box)
        const list = {
            at: Date.now(), focus: (box.focus && box.focus.seasonId) || '',
            seasons: box.seasons.filter((s) => s && s.id).map((s) => {
                const season = { id: s.id, name: (s.visuals && s.visuals.name) || '', episodes: [], after: '', more: false }
                addEpisodes(season, s)
                return season
            }),
        }
        seriesLists.set(key, list)
        return list
    }

    async function loadMoreEpisodes(season) {
        const json = await exploreGet(`season/${season.id}?${season.after ? `after=${encodeURIComponent(season.after)}&limit=24` : 'limit=15'}`)
        const answer = json && json.data && json.data.season
        if (!answer) throw new Error('no episode list')
        const added = addEpisodes(season, answer)
        if (!added.length) season.more = false // whatever it says: asking again would give the same
        return added
    }

    async function loadWatched(episodes) {
        const pids = episodes.map((e) => e.pid).filter(Boolean)
        const json = pids.length ? await exploreGet('userState', { pids }) : null
        const states = json && json.data && json.data.entityStates
        if (!states) return
        for (const e of episodes) {
            const progress = states[e.pid] && states[e.pid].progress
            e.watched = progress ? Math.max(0, Math.min(100, Number(progress.progressPercentage) || 0)) : 0
        }
    }

    // The season being watched: the one that has the episode, else by its number, else Disney+'s choice.
    function seasonPlaying(list, playing) {
        const id = playId()
        return list.seasons.find((s) => s.episodes.some((e) => e.id === id)) ||
            (playing.season && (list.seasons.find((s) => Number((/\d+/.exec(s.name) || [])[0]) === playing.season) || list.seasons[playing.season - 1])) ||
            list.seasons.find((s) => s.id === list.focus) || list.seasons[0]
    }

    // ---- the panel
    const picker = { list: null, season: null, state: 'loading', run: 0 } // state: loading, ready, failed

    async function fillEpisodes(wanted = null) {
        const run = ++picker.run
        const stale = () => run !== picker.run || !isPlayerPanelOpen() || openPanel !== episodesPanel
        const show = (state) => { picker.state = state; renderPlayerPanel(); positionPlayerPanel() }
        const playing = currentSeries()
        try {
            if (!wanted) { picker.list = null; picker.season = null }
            show('loading')
            const list = wanted ? picker.list : playing && await loadSeries(playing.series)
            if (stale()) return
            if (!list || !list.seasons.length) throw new Error('no seasons')
            picker.list = list
            const season = picker.season = wanted || seasonPlaying(list, playing)
            let fresh = season.episodes.slice() // already loaded: shown at once, then their watch progress
            for (;;) {
                show(season.more ? 'loading' : 'ready')
                if (fresh.length) {
                    await loadWatched(fresh).catch(() => { })
                    if (stale()) return
                    show(picker.state)
                }
                if (!season.more) break
                fresh = await loadMoreEpisodes(season)
                if (stale()) return
            }
            if (!season.episodes.length) throw new Error('no episodes')
            show('ready')
        } catch (e) {
            if (stale()) return
            console.warn('[Disney+ Desktop] episode list', e)
            show('failed')
        }
    }

    const episodePicture = (id) =>
        `https://disney.images.edge.bamgrid.com/ripcut-delivery/v2/variant/disney/${encodeURIComponent(id)}/compose?format=webp&label=standard_regular_list_178&width=800`

    const episodeRow = (e) =>
        `<button type="button" class="episode" data-id="${html(e.id)}"${e.playable ? '' : ' disabled'}><span class="picture">` +
        (e.picture ? `<img alt="" loading="lazy" src="${html(episodePicture(e.picture))}">` : '') +
        '<svg class="play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6L19 12z" fill="currentColor"/></svg>' +
        '<span class="bars" aria-hidden="true"><i></i><i></i><i></i></span><span class="watched" hidden><i></i></span></span>' +
        `<span class="text"><span class="name">${html(e.title)}</span>` +
        (e.runtimeMs ? `<span class="length">${html(runtimeText(e.runtimeMs))}</span>` : '') +
        (e.about ? `<span class="about">${html(e.about)}</span>` : '') + '</span></button>'

    const episodesPanel = {
        stays: true,
        css: `${MENU_CSS}
[hidden] { display: none !important; }
.panel { display: flex; flex-direction: column; width: min(660px, calc(100vw - 24px)); max-height: min(680px, calc(100vh - 150px)); overflow: hidden; }
.head { flex: none; display: flex; align-items: center; justify-content: space-between; gap: 20px; min-height: 78px; padding: 16px 28px; }
h2 { white-space: nowrap; }
select { max-width: 340px; }
.season { font-size: 16px; color: #cacaca; }
.list { flex: 1; min-height: 120px; overflow-y: auto; overscroll-behavior: contain; padding: 0 12px 14px; scrollbar-width: thin; scrollbar-color: #6a6a6a transparent; }
.episode { all: unset; box-sizing: border-box; display: flex; gap: 18px; width: 100%; padding: 10px 16px; border-radius: 6px; cursor: pointer; }
.episode:hover { background: rgba(255,255,255,.1); }
.episode[aria-current] { background: rgba(255,255,255,.16); }
.episode:focus-visible { outline: 2px solid #ffffff; outline-offset: -2px; }
.episode[disabled] { opacity: .45; cursor: default; background: none; }
.picture { position: relative; flex: none; align-self: flex-start; width: 176px; aspect-ratio: 16 / 9; border-radius: 6px; overflow: hidden; background: #3a3b43; }
img { display: block; width: 100%; height: 100%; object-fit: cover; }
.play, .bars { position: absolute; inset: 0; margin: auto; width: 44px; height: 44px; border-radius: 50%; background: rgba(0,0,0,.62); opacity: 0; transition: opacity .12s; }
.play { padding: 9px; }
.episode:not([disabled], [aria-current]):hover .play, .episode:not([aria-current]):focus-visible .play { opacity: 1; }
.bars { display: flex; align-items: flex-end; justify-content: center; gap: 4px; padding: 13px 0; }
.bars i { width: 4px; height: 100%; border-radius: 2px; background: #ffffff; transform-origin: bottom; animation: bar 1s ease-in-out infinite alternate; }
.bars i:nth-child(2) { animation-delay: -.45s; }
.bars i:nth-child(3) { animation-delay: -.8s; }
@keyframes bar { from { transform: scaleY(.35); } to { transform: scaleY(1); } }
@media (prefers-reduced-motion: reduce) { .bars i { animation: none; } .bars i:nth-child(2) { transform: scaleY(.6); } }
.episode[aria-current] .bars { opacity: 1; }
.watched { position: absolute; inset-inline: 8px; bottom: 8px; height: 4px; border-radius: 2px; background: rgba(255,255,255,.4); overflow: hidden; }
.watched i { display: block; height: 100%; background: #ffffff; }
.text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.name { font-size: 16px; line-height: 22px; font-weight: 700; overflow-wrap: anywhere; }
.length { font-size: 13px; line-height: 18px; color: #b3b3b3; }
.about { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; margin-top: 3px; font-size: 14px; line-height: 20px; color: #cacaca; }
.more { flex: none; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 16px; min-height: 64px; padding: 4px 28px 22px; text-align: center; font-size: 15px; line-height: 22px; color: #cacaca; }
.busy { width: 26px; height: 26px; border: 3px solid rgba(255,255,255,.25); border-top-color: #f9f9f9; border-radius: 50%; animation: turn .8s linear infinite; }
@keyframes turn { to { transform: rotate(1turn); } }
.retry { all: unset; padding: 9px 22px; border-radius: 4px; background: #ffffff; color: #16171d; font-weight: 700; cursor: pointer; }
.retry:focus-visible { outline: 2px solid #ffffff; outline-offset: 3px; }`,
        html: '<div class="head"><h2></h2><select hidden></select><span class="season" hidden></span></div><div class="list" hidden></div>' +
            '<div class="more" role="status"><span class="busy"></span><span class="failed" hidden></span><button type="button" class="retry" hidden></button></div>',
        label: () => (episodesWord.lang === locale() && episodesWord.text) || t('episodes'),
        wire(root) {
            root.addEventListener('click', (e) => {
                if (e.target.closest('.retry')) { fillEpisodes(picker.season); return }
                const row = e.target.closest('.episode')
                if (!row || row.disabled) return
                if (row.dataset.id === playId()) closePlayerPanel()
                else playEpisode(row.dataset.id)
            })
            root.querySelector('select').addEventListener('change', (e) => {
                const season = picker.list && picker.list.seasons.find((s) => s.id === e.target.value)
                if (season) fillEpisodes(season)
            })
            root.addEventListener('keydown', (e) => {
                const row = e.target.closest('.episode')
                if (!row) return
                const rows = [...root.querySelectorAll('.episode:not([disabled])')]
                const to = { ArrowDown: rows.indexOf(row) + 1, ArrowUp: rows.indexOf(row) - 1, Home: 0, End: rows.length - 1 }[e.key]
                if (to === undefined) return
                e.preventDefault()
                if (rows[to]) rows[to].focus()
            })
        },
        render(root) {
            const { list, season, state } = picker
            const many = !!list && list.seasons.length > 1
            const menu = root.querySelector('select')
            const only = root.querySelector('.season')
            menu.hidden = !many
            only.hidden = !list || many
            if (many) {
                const options = list.seasons.map((s) => `<option value="${html(s.id)}">${html(s.name)}</option>`).join('')
                if (menu.dataset.key !== options) { menu.innerHTML = options; menu.dataset.key = options }
                if (season && menu.value !== season.id) menu.value = season.id
                menu.setAttribute('aria-label', season ? season.name : '')
            } else if (list && season) {
                only.textContent = season.name
            }
            root.querySelector('.busy').hidden = state !== 'loading'
            root.querySelector('.more').hidden = state === 'ready'
            const failed = root.querySelector('.failed')
            const retry = root.querySelector('.retry')
            failed.hidden = retry.hidden = state !== 'failed'
            failed.textContent = t('loadFailed')
            retry.textContent = t('retry')
            this.renderRows(root, season)
        },
        // Rows are only added: what is there keeps its place, focus and pictures while the rest of a long season arrives.
        renderRows(root, season) {
            const box = root.querySelector('.list')
            const episodes = season ? season.episodes : []
            const key = season ? `${season.id} ${locale()}` : ''
            if (box.dataset.key !== key) { box.innerHTML = ''; box.dataset.key = key; box.scrollTop = 0 }
            box.hidden = !episodes.length
            const first = !box.children.length && episodes.length > 0
            if (episodes.length > box.children.length) box.insertAdjacentHTML('beforeend', episodes.slice(box.children.length).map(episodeRow).join(''))
            const id = playId()
            episodes.forEach((e, i) => {
                const row = box.children[i]
                if (e.id === id) row.setAttribute('aria-current', 'true')
                else row.removeAttribute('aria-current')
                const bar = row.querySelector('.watched')
                bar.hidden = !(e.watched > 0)
                bar.firstElementChild.style.width = `${e.watched}%`
            })
            const current = box.querySelector('[aria-current]')
            if (current && (first || current.dataset.shown !== id)) {
                current.dataset.shown = id
                box.scrollTop = current.offsetTop - box.offsetTop - (box.clientHeight - current.offsetHeight) / 2
                if (!root.activeElement || root.activeElement.classList.contains('panel')) current.focus({ preventScroll: true })
            }
        },
        opened(root) {
            root.querySelector('.panel').focus({ preventScroll: true })
            nextEpisodeNotice() // looked up now, so that it is there when an episode is picked
            fillEpisodes()
        },
    }

    // ---- starting another episode
    const SPEED_KEPT_KEY = 'dpd.speed' // sessionStorage: { id, speed } over the page load that starts an episode
    let episodeSwitch = 0
    let playbackAsked = 0 // performance.now() when the player last asked Disney+ for a video

    function keptSpeed() {
        try {
            const kept = JSON.parse(sessionStorage.getItem('dpd.speed') || 'null')
            sessionStorage.removeItem('dpd.speed')
            if (kept && kept.id === playId() && SPEEDS.includes(kept.speed)) return kept.speed
        } catch (_) { }
        return 1
    }

    // The web app's router (React Router), from the React tree it put on the page: { basename, navigator }.
    function appRouter() {
        const seen = new Set()
        for (const el of document.querySelectorAll('body *')) {
            const key = Object.keys(el).find((k) => k.startsWith('__reactFiber$'))
            for (let fiber = key && el[key]; fiber && !seen.has(fiber); fiber = fiber.return) {
                seen.add(fiber)
                const value = fiber.memoizedProps && fiber.memoizedProps.value
                if (value && value.navigator && typeof value.navigator.replace === 'function') return value
            }
        }
        return null
    }

    // When a player page goes away, Disney+'s app stops the video and leaves the player, unless it was told which video
    // comes next. The function it tells itself with has no name to go by, so it is recognised by what it does: one
    // function stores an id and exactly one other says whether a given id differs from the stored one.
    let noticeLookup = null

    function nextEpisodeNotice() {
        noticeLookup = noticeLookup || (async () => {
            const file = document.querySelector('link[href*="/assets/App-"][href$=".js"], script[src*="/assets/App-"]')
            if (!file) return null
            const functions = Object.values(await import(file.href || file.src)).filter((f) => typeof f === 'function').map((f) => [f, String(f)])
            const asks = functions.map(([, code]) => /^function [\w$]+\(([\w$]+)\)\{return ([\w$]+)!==void 0&&\2!==\1\}$/.exec(code)).filter(Boolean)
            if (asks.length !== 1) return null
            const stores = functions.filter(([, code]) => {
                const m = /^function [\w$]+\(([\w$]+)\)\{([\w$]+)=\1\}$/.exec(code)
                return m && m[2] === asks[0][2]
            })
            return stores.length === 1 ? stores[0][0] : null
        })().catch(() => null)
        return noticeLookup
    }

    const pause = (ms) => new Promise((r) => setTimeout(r, ms))

    async function playEpisode(id) {
        const run = ++episodeSwitch
        const kept = speed
        closePlayerPanel()
        const notice = await Promise.race([nextEpisodeNotice(), pause(500)])
        if (run !== episodeSwitch || !playId()) return
        const since = performance.now()
        const before = lastVideo && lastVideo.src
        const started = () => playbackAsked > since ||
            (!!lastVideo && !!lastVideo.src && lastVideo.src !== before && lastVideo.readyState >= 2)
        let router = null
        try { router = appRouter() } catch (_) { }
        if (router) {
            const base = router.basename && router.basename !== '/' && location.pathname.startsWith(`${router.basename}/`) ? router.basename.length : 0
            const path = location.pathname.slice(base).replace(/[^/]+$/, id)
            const go = () => router.navigator.replace(path, {})
            let again = false
            let end = since + 6000
            try {
                if (notice) notice(id)
                go()
                while (performance.now() < end) {
                    await pause(50)
                    if (run !== episodeSwitch) return
                    if (playId() === id) {
                        if (!started()) continue
                        if (speed !== kept) setSpeed(kept)
                        return
                    }
                    if (performance.now() - since > 2000) return // the viewer went elsewhere
                    // Without the notice Disney+ has now left the player; nothing is playing any more, so go there again.
                    // It is still closing the old player, which can leave the new one without a video: wait a little
                    // first, and don't wait long for the video (it is asked for within half a second).
                    if (again) break
                    again = true
                    await pause(300)
                    if (run !== episodeSwitch) return
                    go()
                    end = performance.now() + 2000
                }
            } catch (e) { console.warn('[Disney+ Desktop] episode by a page load', e) }
        }
        try { sessionStorage.setItem(SPEED_KEPT_KEY, JSON.stringify({ id, speed: kept })) } catch (_) { }
        location.assign(`${localePrefix()}/play/${id}`)
    }

    // ------------------------------------------------------------------ high quality (1080p / 4K HDR)
    //
    // Disney+'s player decides the stream from a device profile. For Edge on Windows it has a PlayReady profile
    // (hardware DRM, up to 1080p), but its server config keeps Edge on Widevine (720p, or 480p without HDCP).
    // When this PC really can play protected HD — hardware PlayReady and HDCP on the display output — we give
    // the player that PlayReady profile (1080p), or for 4K HDR additionally allow HEVC/HDR10 and ask for
    // Disney+'s HEVC HDR10 stream. Nothing is decrypted or spoofed: Disney+'s licence server and the CDM still
    // decide, and if playback does not start we step down (4K HDR → 1080p HEVC → 1080p H.264 → Disney+'s default).

    const nativeRequestMediaKeySystemAccess = navigator.requestMediaKeySystemAccess.bind(navigator)
    const HQ_FAILED_KEY = 'dpd.hq.failed'   // sessionStorage: highest level that failed in this tab
    const HQ_NOTICE_KEY = 'dpd.hq.notice'   // sessionStorage: show a one-time "stepped down" toast
    const HQ_FORCE_KEY = 'dpd.hq.force'     // localStorage (diagnostics): skip the HDCP pre-check

    // Tried in this order, each failure moving on to the next. Both need hardware PlayReady (SL3000): Disney+
    // licenses software PlayReady (SL2000) for 720p at most — its own player drops to that when hardware DRM fails.
    // fhd10 is Disney+'s HEVC 10-bit version of the same 1080p picture (less banding); its protection asks for no more
    // than the H.264 one does. Where Disney+ has none (e.g. EU countries with the HEVC patent dispute), it sends H.264.
    const HQ_ORDER = ['uhd', 'fhd10', 'fhd']
    const HQ_PROFILES = {
        fhd: { label: '1080p', scenario: null, resolution: '1920x1080', maxHeight: 1080, minHdcp: '1.0', filtering: {} },
        uhd: {
            label: '4K HDR', scenario: 'tv-drm-ctr-h265-hdr10-atmos', resolution: '3840x2160', maxHeight: 2160, minHdcp: '2.2',
            // Windows browsers can't decode Dolby Vision or HDR10+; everything else HEVC is allowed.
            filtering: {
                maxFrameRate: 60, blockHdr10Plus: true,
                blockVideoFormats: ['HEVC_DOLBY_VISION_5', 'HEVC_DOLBY_VISION_8', 'HEVC_DOLBY_VISION_20', 'HEVC_HDR10_PLUS'],
            },
        },
        fhd10: {
            label: '1080p', scenario: 'tv-drm-ctr-h265-atmos', resolution: '1920x1080', maxHeight: 1080, minHdcp: '1.0',
            filtering: {
                maxFrameRate: 60, blockHdr10Plus: true,
                blockVideoFormats: ['HEVC_DOLBY_VISION_5', 'HEVC_DOLBY_VISION_8', 'HEVC_DOLBY_VISION_20', 'HEVC_HDR10_PLUS', 'HEVC_HDR10'],
            },
        },
    }

    // `restricted`: the player has capped this session's quality itself (see hqTrouble), so requests stay as it makes them.
    const hq = {
        checked: false, checking: null, playReady: false, drmError: null, hdcp: {}, hevcDrm: false,
        dolby: false, output: '', sound: null, // see "Dolby sound"
        active: null, restricted: false, askedHeight: 0, since: 0, height: 0, timer: 0, licences: [], keyAsked: 0, keyUsable: false, failing: false, diag: null,
        errors: new Set(), // the media errors of this session, each one once
        session: null, at: 0, atPath: '',
    }
    const HQ_FAILURES_KEY = 'dpd.hq.failures' // sessionStorage: why each level stepped down, by level

    // The environment check: hardware PlayReady (SL3000), what it decodes, and which HDCP versions the display output
    // can do. It runs once per page; HDCP is asked again when it may have changed (see askHdcpAgain).
    // The browser looks for hardware DRM only once, and a page asking too early, or replaced by the next one while it
    // looks, can leave a lasting "not supported" on a PC that has it (Issue #12). So the host app asks first from a page of
    // its own (HardwareDrm.cs), and nothing on this page asks before that is done (hardwareDrmReady).
    // Windows can only tell HDCP of any version (Type 0) from HDCP 2.2 (Type 1). Since Chromium 149 the PlayReady CDM
    // asks for Type 0 only when "1.0" is given; "1.1" to "2.2" all ask for 2.2. So "1.0" stands for HDCP 1.x
    // (enough for Disney+'s 1080p) and "2.2" for 2.2 (needed for its 4K HDR).
    // Graphics reset: on an RTX 5070 Ti the driver resets the graphics card as 4K HDR starts. A media error tells at once,
    // but only 4 to 5 s later the card is back and the browser's graphics process replaced. The page for the next level
    // is loaded in the meantime; it asks nothing about hardware DRM or HDCP and starts no video before the graphics are back.
    const GPU_RESET_KEY = 'dpd.gpu.reset' // sessionStorage: when (ms) that media error came, until the graphics are back
    const GPU_RESET_MS = 8000 // the graphics process hasn't ended by then: there was no reset
    const GRAPHICS_RESET_ERROR = /0x8004d401/i
    const expectGraphicsReset = () => { try { sessionStorage.setItem(GPU_RESET_KEY, String(Date.now())) } catch (_) { } }
    const graphicsResetting = () => { try { return Date.now() - Number(sessionStorage.getItem(GPU_RESET_KEY) || 0) < GPU_RESET_MS } catch (_) { return false } }
    const afterGraphicsReset = graphicsResetting()
    // (Looked up, as the end of the graphics process may still be reported to the page before this one.)
    const graphicsBack = !afterGraphicsReset ? Promise.resolve() : new Promise((resolve) => {
        const timer = setInterval(() => {
            if (graphicsResetting()) return
            clearInterval(timer)
            try { sessionStorage.removeItem(GPU_RESET_KEY) } catch (_) { }
            resolve()
        }, 50)
    })

    let hardwareDrmKnown = () => { }
    const hardwareDrmReady = appState
        ? new Promise((resolve) => { hardwareDrmKnown = resolve; setTimeout(resolve, 10000) })
        : Promise.resolve()
    if (appState) post({ drm: 'known?' }) // the host app answers with hardwareDrmKnown, now or once it is done

    let playReadyAccess = null // of the last check, to ask about HDCP again
    const askPlayReady = (video, audio) => nativeRequestMediaKeySystemAccess('com.microsoft.playready.recommendation', [{
        initDataTypes: ['cenc'], distinctiveIdentifier: 'not-allowed',
        videoCapabilities: [{ contentType: `video/mp4; codecs="${video}"`, robustness: '3000' }],
        ...(audio ? { audioCapabilities: [{ contentType: audio }] } : {}),
    }])

    // With a new MediaKeys object each time: one that is kept would keep the connection it was made on.
    async function askHdcp(access) {
        const hdcp = {}
        const keys = await access.createMediaKeys()
        if (typeof keys.getStatusForPolicy !== 'function') return hdcp
        for (const version of ['1.0', '2.2']) {
            try { hdcp[version] = (await keys.getStatusForPolicy({ minHdcpVersion: version })) === 'usable' }
            catch (_) { hdcp[version] = false }
        }
        return hdcp
    }

    function checkHqSupport() {
        hq.checking = (async () => {
            await hardwareDrmReady
            await graphicsBack // (asked while the card is being reset, the answers would be "no")
            const changes = displayChanges
            let hdcp = {}
            let access = null
            let playReady = false
            let hevcDrm = false
            let dolby = false
            let drmError = null
            try {
                access = await askPlayReady('avc1.640028')
                hdcp = await askHdcp(access)
                playReady = true
                hevcDrm = decodable(HEVC_1080P) && await askPlayReady(HEVC_1080P).then(() => true, () => false)
                dolby = MediaSource.isTypeSupported(DOLBY) && await askPlayReady('avc1.640028', DOLBY).then(() => true, () => false)
                if (dolby) await askSound()
            } catch (e) { drmError = `${(e && e.name) || 'Error'}: ${(e && e.message) || e}` }
            playReadyAccess = access
            hq.playReady = playReady
            hq.drmError = drmError
            hq.hdcp = hdcp
            hq.hevcDrm = hevcDrm
            hq.dolby = dolby
            if (displayChanges === changes) hdcpStale = false
            hq.checked = true
            hq.checking = null
            // stay: the page must not be reopened, as a video was asked for or a level failed in this app session.
            post({ drm: { ok: playReady, stay: hq.since > 0 || !!hqFailed() || gpuCrashed() } })
            safely(renderSettingsPage)
        })()
        return hq.checking
    }

    // HDCP again. The answer is of the moment: asked while the monitor sleeps, wakes up or switches inputs, or while
    // remote control has the screen, it is "no" on a PC that has it, and that used to hold until the next page load. So it
    // is asked again when the host app sees the displays change, and, while the answer is "none at all", before each video.
    let displayChanges = 0
    let hdcpStale = false // the displays changed since it was asked
    let hdcpAsking = null
    function askHdcpAgain() {
        if (!playReadyAccess) return Promise.resolve()
        if (!hdcpAsking) {
            const changes = displayChanges
            hdcpAsking = askHdcp(playReadyAccess).then((hdcp) => {
                hq.hdcp = hdcp
                if (displayChanges === changes) hdcpStale = false
                safely(renderSettingsPage)
            }).catch(() => { }).then(() => { hdcpAsking = null })
        }
        return hdcpAsking
    }

    // From the host app. Not while a video plays: that one keeps its quality, and the next one asks first.
    function displayChanged() {
        displayChanges++
        hdcpStale = true
        const ask = () => { if (!inPlayer()) return Promise.resolve(hq.checking).then(askHdcpAgain) }
        const now = displayChanges
        // A connection that was just made may need a few more seconds for HDCP 2.2.
        Promise.resolve(ask()).then(() => { if (!hdcpAtLeast('2.2')) setTimeout(() => { if (now === displayChanges) ask() }, 8000) })
    }

    async function hdcpBeforePlaying() {
        if (!hq.playReady || dataSaving() || !(hdcpStale || !hdcpAtLeast('1.0'))) return
        const reset = afterGraphicsReset && gpuCrashed()
        const until = Date.now() + (reset ? 4000 : 2000)
        const limit = new Promise((resolve) => setTimeout(resolve, until - Date.now()))
        await Promise.race([askHdcpAgain(), limit])
        // The connection to the monitor is set up again after a graphics reset, and HDCP a moment after that.
        while (reset && !hdcpAtLeast('1.0') && Date.now() < until) {
            await new Promise((resolve) => setTimeout(resolve, 250))
            await Promise.race([askHdcpAgain(), limit])
        }
    }

    // ------------------------------------------------------------------ Dolby sound
    //
    // Disney+'s player asks for stereo AAC in a browser, although Disney+ has Dolby Digital Plus 5.1 and Atmos for the
    // same video and Windows can decode them. They are used with our quality levels when the sound output can do more than
    // stereo: more than two channels, or spatial sound (Dolby Atmos for Headphones / home theater, Windows Sonic). Only the
    // host app can tell that (SoundOutput.cs): the browser says "yes" to spatial sound on every PC.
    const DOLBY = 'audio/mp4; codecs="ec-3"'
    const SOUND_OFF_KEY = 'dpd.sound.off'     // localStorage: { since, reason }: Dolby sound kept a video from playing
    const SOUND_TRIAL_KEY = 'dpd.sound.trial' // sessionStorage: 'stereo' (trying without), 'off' (for this app session), 'fine' (it wasn't the sound)
    let soundAnswered = () => { }

    function askSound() {
        if (!appState) return Promise.resolve()
        return new Promise((resolve) => { soundAnswered = resolve; setTimeout(resolve, 700); post({ sound: '?' }) })
    }

    const soundTrial = () => { try { return sessionStorage.getItem(SOUND_TRIAL_KEY) } catch (_) { return null } }
    function soundOff() {
        if (soundTrial() === 'stereo' || soundTrial() === 'off') return true
        try { return Date.now() - (JSON.parse(localStorage.getItem(SOUND_OFF_KEY) || 'null') || { since: 0 }).since < HQ_BLOCK_MS } catch (_) { return false }
    }

    // 'atmos', 'surround' (5.1) or null (stereo).
    const dolbySound = () => (!hq.dolby || soundOff() ? null : { spatial: 'atmos', surround: 'surround' }[hq.output] || null)

    // A video that fails with Dolby sound is tried once more at the same level in stereo, so that the sound never costs
    // picture quality. If it then plays, stereo stays (for a week when it failed as it started); if not, it wasn't the sound.
    const NOT_THE_SOUND = /licen[cs]e|DRM|HDCP|output protection|0x8004[cd]|0xc026|lowered its request|graphics process/i
    function retryInStereo(level, reason, cause) {
        const trial = soundTrial()
        if (trial === 'stereo') { setSoundTrial('fine'); return false }
        if (!hq.sound || trial || hq.restricted || cause === 'crash' || cause === 'gpu' || gpuCrashed()) return false
        if (NOT_THE_SOUND.test([reason, ...((hq.diag && hq.diag.mediaErrors) || [])].join(' '))) return false
        const starting = !hq.diag || Date.now() - hq.diag.started < STARTING_MS
        setSoundTrial(starting ? 'stereo' : 'off')
        console.warn('[Disney+ Desktop] trying the same quality with stereo sound:', reason)
        try { sessionStorage.setItem(HQ_FAILURES_KEY, JSON.stringify({ ...hqFailures(), sound: { level, sound: hq.sound, reason } })) } catch (_) { }
        return true
    }

    function setSoundTrial(state) { try { sessionStorage.setItem(SOUND_TRIAL_KEY, state) } catch (_) { } }

    function stereoWorks() {
        if (soundTrial() !== 'stereo') return
        setSoundTrial('off')
        try { localStorage.setItem(SOUND_OFF_KEY, JSON.stringify({ since: Date.now(), reason: ((hqFailures().sound || {}).reason) || '' })) } catch (_) { }
        safely(renderSettingsPage)
    }

    // Failures caused by this PC's setup (the display output failing Disney+'s protection, 0x8004CD22, or 4K HDR that the
    // graphics can't decode or whose licence its driver can't handle) happen every time, so they are
    // remembered for that graphics card for a week instead of being retried (and reloading the player) on every
    // launch. "Check again" on the Settings page, e.g. after a driver update, forgets them.
    // level 'fhd': hardware DRM fails at all (so 4K HDR too); level 'uhd': only 4K HDR fails. fhd10 has a record of its own.
    // cause 'output' (hardware DRM output protection error), 'keys' (licence keys output-restricted), 'gpu' (the
    // graphics process crashed), 'stopped' (the whole PC or app did, see noteStopped4k) or 'decode' (media or DRM errors
    // until the player gave up).
    // `gpu` is the card the browser draws on, `card` the one the monitor is connected to (missing in records before 1.0.7).
    const HQ_BLOCKED_KEY = 'dpd.hq.blocked' // localStorage: { gpu, card, since, reason, level, cause }
    const HEVC_BLOCKED_KEY = 'dpd.hq.hevc'  // localStorage: the same for level fhd10
    const HQ_BLOCK_MS = 7 * 24 * 3600 * 1000
    let gpu
    // (Not while the card is being reset: asking then stops the whole page until it is back.)
    const gpuOnce = () => (gpu !== undefined ? gpu : graphicsResetting() ? null : (gpu = gpuName()))
    // After several graphics crashes the browser withholds the name for a while. Then a record counts for whatever card it
    // is: trying once more could reset the card again.
    const aboutThisGpu = (block) => !block.gpu || !gpuOnce() || block.gpu === gpuOnce()
    // Hardware DRM runs on the card of the monitor, whichever one the browser draws on: with the monitor on an RTX 5080 and
    // the browser on Intel, 4K HDR still reset the RTX 5080; on the Intel output of the same PC it plays (issue #15). So that
    // card decides. After a move to another one, the record counts until the app (or "Check again") starts a new browser
    // process: the running one was set up with the old card, and failing in it would be remembered for the good output.
    const screenCard = () => (appState && appState.screenCard) || ''
    const cardsKnown = (block) => !!block.card && !!screenCard()
    const onThatCard = (block) => block.card === screenCard() || block.card === appState.startCard
    function hqBlocked() {
        try {
            const block = JSON.parse(localStorage.getItem(HQ_BLOCKED_KEY) || 'null')
            if (!block || !(cardsKnown(block) ? onThatCard(block) : aboutThisGpu(block)) || !(Date.now() - block.since < HQ_BLOCK_MS)) return null
            // Entries from 1.0.x had neither: they were hardware output failures at 1080p.
            return { ...block, level: block.level === 'uhd' ? 'uhd' : 'fhd', cause: block.cause || 'output' }
        } catch (_) {
            return null
        }
    }

    function hevcBlocked() {
        try {
            const block = JSON.parse(localStorage.getItem(HEVC_BLOCKED_KEY) || 'null')
            // Decoding is up to the card that draws, too.
            return block && aboutThisGpu(block) && (!cardsKnown(block) || onThatCard(block)) && Date.now() - block.since < HQ_BLOCK_MS ? block : null
        } catch (_) {
            return null
        }
    }

    function blockHq(level, reason, cause, { gpu, card } = { gpu: gpuOnce(), card: screenCard() }) {
        const current = level !== 'fhd10' && hqBlocked()
        if (current && current.level === 'fhd') return // already the wider block
        const key = level === 'fhd10' ? HEVC_BLOCKED_KEY : HQ_BLOCKED_KEY
        try { localStorage.setItem(key, JSON.stringify({ gpu, card: card || undefined, since: Date.now(), reason, level, cause })) } catch (_) { }
    }

    // A graphics driver can stop the whole PC as 4K HDR starts (an AMD card: a freeze or blue screen). Then nothing on this
    // page gets to remember it, and the next start would do it again. So the host app keeps a small file while 4K HDR is
    // starting (markStart), and tells the next start when one was left behind (appState.stopped4k).
    const STOPPED_KEY = 'dpd.hq.stopped' // localStorage: the last one that was noted
    function noteStopped4k() {
        const stopped = appState && appState.stopped4k
        if (!stopped) return
        try {
            if (localStorage.getItem(STOPPED_KEY) !== String(stopped.at)) {
                localStorage.setItem(STOPPED_KEY, String(stopped.at))
                blockHq('uhd', 'the PC or the app stopped as 4K HDR started', 'stopped', { gpu: stopped.gpu || gpuOnce(), card: stopped.card })
            }
        } catch (_) { }
        post({ stopped4k: 'noted' })
    }

    let markedStart = false
    function markStart(starting) {
        if (!appState || starting === markedStart) return
        markedStart = starting
        post({ starting4k: starting ? gpuOnce() || '' : null })
    }
    // Whatever the page before this one was starting is over (after a graphics reset: once the graphics are back).
    if (appState) graphicsBack.then(() => post({ starting4k: null }))
    safely(noteStopped4k)

    const hqForced = () => { try { return localStorage.getItem(HQ_FORCE_KEY) === '1' } catch (_) { return false } }
    const hqFailed = () => { try { return sessionStorage.getItem(HQ_FAILED_KEY) } catch (_) { return null } }
    const hevcHdrDecodable = () => decodable('hvc1.2.4.L153.90')
    const HEVC_1080P = 'hvc1.2.4.H120.90'
    // Not after a graphics crash in this app session: H.264 is what is known to play then.
    const hevcReady = () => decodable(HEVC_1080P) && (hq.hevcDrm || hqForced()) && !gpuCrashed()
    // The diagnostics flag skips the whole pre-check (Chromium also turns hardware DRM off for a while after
    // a hardware decryption failure, which would otherwise hide the path on a test PC).
    // A usable higher HDCP version covers the lower ones.
    const hdcpAtLeast = (min) => Object.entries(hq.hdcp).some(([version, usable]) => usable && parseFloat(version) >= parseFloat(min))
    const hqSupported = (level) => hqForced() || (hq.playReady && hdcpAtLeast(HQ_PROFILES[level].minHdcp))

    // Disney+'s own "Data Usage" setting (Settings page) is the quality setting: Automatic ("stream in the highest
    // quality available up to 4K") gets the best level this PC passes; Moderate and Save Data are left to Disney+.
    const dataUsage = () => { try { return localStorage.getItem('data-usage') || 'auto' } catch (_) { return 'auto' } }
    const dataSaving = () => dataUsage() !== 'auto'

    // A level that failed on this PC: in this app session (sessionStorage, by order) or remembered (hqBlocked).
    function hqLevelFailed(level) {
        const failed = hqFailed()
        if (failed && HQ_ORDER.indexOf(level) <= HQ_ORDER.indexOf(failed)) return true
        if (hqForced()) return false
        const block = hqBlocked()
        return (!!block && (block.level === 'fhd' || level === 'uhd')) || (level === 'fhd10' && !!hevcBlocked())
    }

    // The best level the environment check allows, ignoring the quality setting (for the Settings page).
    function hqCapability() {
        if (!hq.checked) return undefined
        for (const level of HQ_ORDER) {
            if ((level === 'uhd' && !hevcHdrDecodable()) || (level === 'fhd10' && !hevcReady())) continue
            if (hqSupported(level) && !hqLevelFailed(level)) return level
        }
        return null
    }

    // The level for the next playback session, or null for Disney+'s default.
    function hqPlan() {
        if (!hq.checked || dataSaving()) return null
        return hqCapability()
    }

    function hqOverrides(level, sound) {
        const p = HQ_PROFILES[level]
        // Disney+'s settings for Edge leave out Atmos and Dolby Digital Plus in stereo.
        const dolby = sound ? { blockAudioFormats: sound === 'atmos' ? ['DTS_X'] : ['DTS_X', 'EAC3_ATMOS'] } : {}
        return {
            engine: {
                drmKeySystem: 'PLAYREADY', drmPlayReadyRecommendationFlow: true, drmWidevineHdcpCheckEnabled: false,
                // A video that starts at its beginning has a short intro first that isn't encrypted. With hardware
                // PlayReady already attached, Edge never shows it, and the player gives up on it only after 15 s.
                // So PlayReady is attached when the first encrypted part comes.
                drmDeferSetMediaKeysUntilCreateKeySession: true,
                allowSeamlessSwitch: false, allowMediaSourceReuse: false,
            },
            session: {
                enableDrmPreflightCheck: false,
                vod: {
                    playlistFiltering: { maxHeight: p.maxHeight, ...p.filtering, ...dolby },
                    playbackAttributesConfig: { resolution: { max: [p.resolution] } },
                },
            },
        }
    }

    // Deep merge where arrays replace (same rule as Disney+'s own config merge).
    const isPlainObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v)
    function mergeConfig(target, source) {
        for (const [key, value] of Object.entries(source)) {
            if (isPlainObject(value)) {
                if (!isPlainObject(target[key])) target[key] = {}
                mergeConfig(target[key], value)
            } else {
                target[key] = Array.isArray(value) ? [...value] : value
            }
        }
        return target
    }

    // The browser device profile declares no FHD/UHD and no HEVC at all, which filters those streams out
    // whatever the config says. The service keeps that list in `mediaCapabilitiesInfo` and hands it to each
    // new playback session, so declare what this PC really decodes for the level in use (and restore Disney+'s
    // own list otherwise).
    const decodable = (codecs) => {
        try { return MediaSource.isTypeSupported(`video/mp4; codecs="${codecs}"`) } catch (_) { return false }
    }

    function applyHqCapabilities(service, level, sound) {
        if (!service || typeof service !== 'object' || !('mediaCapabilitiesInfo' in service)) return
        if (!Object.prototype.hasOwnProperty.call(service, '__dpdCapabilities'))
            Object.defineProperty(service, '__dpdCapabilities', { value: service.mediaCapabilitiesInfo, writable: true })
        const original = service.__dpdCapabilities
        if (!level || !original) { service.mediaCapabilitiesInfo = original; return }
        const tiers = new Set([...(original.videoResolutions || []), 'SD', 'HD', 'FHD'])
        if (level === 'uhd') tiers.add('UHD')
        const caps = { ...original, videoResolutions: ['SD', 'HD', 'FHD', 'UHD'].filter((r) => tiers.has(r)) }
        if (level !== 'fhd') {
            const formats = new Set(original.videoFormats || [])
            if (level === 'fhd10' || decodable('hvc1.1.6.L150.90')) formats.add('HEVC_SDR')
            if (level === 'uhd' && hevcHdrDecodable()) formats.add('HEVC_HDR10')
            caps.videoFormats = [...formats]
        }
        if (sound) caps.audioFormats = [...new Set([...(original.audioFormats || ['AAC_STEREO']), 'EAC3_FIVE_DOT_ONE', ...(sound === 'atmos' ? ['EAC3_ATMOS'] : [])])]
        service.mediaCapabilitiesInfo = caps
    }

    // Hook Disney+'s playback SDK as soon as its script defines the "playback-service" global.
    function patchPlaybackService(exports) {
        const proto = exports && exports.PlaybackService && exports.PlaybackService.prototype
        if (!proto || typeof proto.createPlaybackSession !== 'function' || proto.__dpdHq) return
        const create = proto.createPlaybackSession
        Object.defineProperty(proto, '__dpdHq', { value: true })
        // createPlaybackSession is async in the SDK, so waiting for our (fast) support check is safe.
        proto.createPlaybackSession = async function (options, ...rest) {
            await graphicsBack
            if (hq.checking) await Promise.race([hq.checking, new Promise((resolve) => setTimeout(resolve, afterGraphicsReset ? 6000 : 2000))])
            await hdcpBeforePlaying()
            if (hq.dolby && hqPlan()) await askSound() // e.g. headphones instead of the TV by now
            safely(reportSdkProblem) // a problem or scripts found before the player opened
            safely(sendSdkScripts)
            // The level is decided here, once per video, and never changed while it plays (see hqTrouble).
            const level = hqPlan()
            const sound = level && speed === 1 ? dolbySound() : null // see stereoForSpeed
            safely(startSessionLog, level)
            safely(() => showTip(qualityTip(), 4000))
            safely(applyHqCapabilities, this, level, sound)
            if (level && options && typeof options === 'object') {
                try {
                    const client = { ...(options.clientParameters || {}) }
                    const overrides = { ...(client.configOverrides || {}) }
                    overrides['hive-dmp'] = mergeConfig(JSON.parse(JSON.stringify(overrides['hive-dmp'] || {})), hqOverrides(level, sound))
                    client.configOverrides = overrides
                    options = { ...options, clientParameters: client }
                    hqStart(level, sound)
                } catch (e) {
                    console.warn('[Disney+ Desktop] high quality not applied', e)
                    hqStart(null)
                }
            } else {
                hqStart(null)
            }
            const diag = hq.diag // of this session: another one may be asked for before the player answers
            const session = await create.call(this, options, ...rest)
            safely(watchPlayerErrors, session, level, diag)
            if (hq.diag === diag) hq.session = session
            safely(startWhereItWas, session)
            safely(steadySkips, session)
            return session
        }
    }

    // ------------------------------------------------------------------ 10 s skips in quick succession
    // Disney+'s player works out a skip from where it believes the video is, and it learns the new place only some tenths
    // of a second after the last skip (later with hardware DRM, HEVC and Dolby sound). Skips asked for meanwhile all start
    // from the same place, so three of them went 10 or 20 s instead of 30. Keep them until the player knows its place
    // again, then hand them on together, which it takes as one skip. Keys and buttons both end up in the same two functions.
    // Before that, the player drops a key that looks like a repeat of one some 0.3 s ago, which fast ones do while the place
    // doesn't change; those are added here.
    const SKIP_LIMIT_MS = 4000 // a skip that takes longer isn't waited for
    const SKIP_SETTLE_MS = 400 // no progress is reported while the video is paused
    const SKIP_REPEAT_MS = 400
    const skips = { session: null, moving: false, left: false, kept: 0, timer: 0, go: null, last: null } // last: { by, at, player }

    function steadySkips(session) {
        const player = (document.querySelector('disney-web-player') || {}).mediaPlayer
        if (!player || !session || typeof session.on !== 'function') return
        if (typeof player.quickFastForward !== 'function' || typeof player.quickRewind !== 'function') return
        clearTimeout(skips.timer)
        Object.assign(skips, { session, moving: false, left: false, kept: 0 })
        session.on('PLAYBACK_STATE_CHANGED', (change) => { if (change && skips.session === session) safely(skipState, change.newState) })
        session.on('TIMELINE_PROGRESS', () => { if (skips.left && skips.session === session) skipDone(0) })
        if (player.__dpdSkips) return // the next video in the same player
        Object.defineProperty(player, '__dpdSkips', { value: true })
        const { quickFastForward, quickRewind } = player
        const keep = (native, sign) => function (by, ...rest) {
            if (Number(by) > 0) skips.last = { by: sign * Number(by), at: Date.now(), player }
            if (!skips.moving || !(Number(by) > 0)) return native.call(this, by, ...rest)
            skips.kept += sign * Number(by)
        }
        player.quickFastForward = keep(quickFastForward, 1)
        player.quickRewind = keep(quickRewind, -1)
        skips.go = (by) => (by > 0 ? quickFastForward : quickRewind).call(player, Math.abs(by))
    }

    addEventListener('keydown', (e) => {
        const way = { ArrowRight: 1, d: 1, ArrowLeft: -1, a: -1 }[e.key]
        const { last } = skips
        if (!way || !last || e.repeat || way !== Math.sign(last.by) || Date.now() - last.at > SKIP_REPEAT_MS) return
        // (Handled by the player, which then calls preventDefault, but no skip came of it.)
        setTimeout(() => {
            if (!e.defaultPrevented || skips.last !== last) return
            last.player[way > 0 ? 'quickFastForward' : 'quickRewind'](Math.abs(last.by))
        }, 0)
    }, true)

    function skipState(state) {
        if (state === 'SEEKING') {
            skips.moving = true
            skips.left = false
            skipDone(SKIP_LIMIT_MS)
        } else if (skips.moving && !skips.left) {
            skips.left = true // the next progress report has the new place
            if (state === 'COMPLETE' || state === 'ERROR') skips.kept = 0
            skipDone(SKIP_SETTLE_MS)
        }
    }

    // (After a moment at the earliest: the player hears of the new place after this does.)
    function skipDone(ms) {
        clearTimeout(skips.timer)
        skips.timer = setTimeout(() => {
            const by = skips.kept
            Object.assign(skips, { moving: false, left: false, kept: 0 })
            if (by && skips.go) safely(skips.go, by)
        }, ms)
    }

    // ------------------------------------------------------------------ player SDK: high quality first
    // The host app gives the page a newer Disney+ web player SDK only when its background check found that one able to
    // play high quality (PlayerSdk.cs). This is the safety net for when it turns out unable to after all: when this PC
    // would play high quality (hqPlan) and the playback SDK this player brought can't take the app's settings, the host
    // reloads the page with an older player. Nothing is remembered. Two checks: the host reads each playback SDK script
    // this page has loaded (this page itself may not: Disney+'s policy blocks it) and looks for the interfaces the high
    // quality feature needs; and at the first licence request, the app's hook must have run and the licence must come
    // from PlayReady.
    let sdkProblem = null // why this player can't play high quality (reported once)
    let sdkReported = false
    let licenceChecked = false
    const sdkScripts = [] // playback SDK scripts this page loaded: { url, sent }

    function sdkCannotPlayHq(reason) {
        if (!sdkProblem) sdkProblem = reason
        reportSdkProblem()
    }

    // Only in the player, and only when this PC would play high quality: otherwise the newest player is kept.
    function reportSdkProblem() {
        if (!sdkProblem || sdkReported || !inPlayer()) return
        Promise.resolve(hq.checking).then(() => {
            if (sdkReported || !inPlayer() || !hqPlan()) return
            sdkReported = true
            console.warn('[Disney+ Desktop] this player SDK cannot play high quality, asking for an older one:', sdkProblem)
            post({ playerSdk: 'noHq', reason: sdkProblem })
        })
    }

    function seeSdkScript(url) {
        if (!/\/artifacts\/hive\/(playback-service|playback-session)\//.test(url) || sdkScripts.some((s) => s.url === url)) return
        sdkScripts.push({ url, sent: false })
        sendSdkScripts()
    }

    // Once this PC is known to play high quality here, the host checks the scripts (also those seen before the player).
    function sendSdkScripts() {
        if (!inPlayer() || !sdkScripts.some((s) => !s.sent)) return
        Promise.resolve(hq.checking).then(() => {
            if (!inPlayer() || !hqPlan()) return
            for (const s of sdkScripts) {
                if (s.sent) continue
                s.sent = true
                post({ playerSdkScript: s.url })
            }
        })
    }

    try {
        new PerformanceObserver((list) => { for (const e of list.getEntries()) safely(seeSdkScript, e.name) })
            .observe({ type: 'resource', buffered: true })
    } catch (_) { }

    function licenceSdkCheck(url) {
        if (licenceChecked || !inPlayer()) return
        licenceChecked = true
        if (hq.active && /widevine/i.test(url)) sdkCannotPlayHq('licence requested from Widevine, not PlayReady')
        else if (!hq.active && !hq.since) sdkCannotPlayHq('the playback SDK never reached the app\'s hook')
    }

    function trapGlobal(name, onValue) {
        let current = globalThis[name]
        if (current) safely(onValue, current)
        try {
            Object.defineProperty(globalThis, name, {
                configurable: true, enumerable: true,
                get: () => current,
                set: (value) => { current = value; safely(onValue, value) },
            })
        } catch (e) { console.warn('[Disney+ Desktop] cannot watch', name, e) }
    }

    // Playback request: Disney+'s HEVC HDR10 stream for 4K HDR, its HEVC SDR one for fhd10, and each level's resolution.
    const PLAYBACK_URL = /^https:\/\/disney\.playback\.edge\.bamgrid\.com\/v7\/playback\/([^/?#]+)/
    const REWRITABLE_SCENARIOS = new Set(['ctr-regular', 'ctr-high', 'tv-drm-ctr-h265-atmos', 'tv-drm-ctr-h265-hdr10-atmos'])

    const rewriting = () => !!hq.active && !hq.restricted

    function hqRequestUrl(url) {
        const p = rewriting() && HQ_PROFILES[hq.active]
        const m = p && p.scenario && PLAYBACK_URL.exec(url)
        return m && REWRITABLE_SCENARIOS.has(m[1]) ? url.replace(`/v7/playback/${m[1]}`, `/v7/playback/${p.scenario}`) : url
    }

    // Highest height in a request's `resolution.max`, e.g. ["1280x720"] → 720.
    const requestedHeight = (resolution) =>
        Math.max(0, ...((resolution && Array.isArray(resolution.max) && resolution.max) || []).map((r) => parseInt(String(r).split('x')[1], 10) || 0))

    function hqRequestBody(body) {
        if (!rewriting() || typeof body !== 'string') return body
        try {
            const json = JSON.parse(body)
            const attributes = json && json.playback && json.playback.attributes
            if (!attributes) return body
            // A later request in the same session asking for less than the first one means the player has
            // capped quality after a DRM problem; follow it (overriding it gets the licence refused: error 83).
            const asked = requestedHeight(attributes.resolution)
            if (!hq.askedHeight) hq.askedHeight = asked
            else if (asked && asked < hq.askedHeight) { hqTrouble(`player lowered its request to ${asked}p`); return body }
            attributes.resolution = { max: [HQ_PROFILES[hq.active].resolution] }
            return JSON.stringify(json)
        } catch (_) {
            return body
        }
    }

    // Licence refusals (e.g. insufficient security level) make the player retry at a lower quality.
    const LICENCE_URL = /^https:\/\/[^/?#]*(bamgrid|disney)[^/?#]*\/[^?#]*licen[cs]e/i
    // (Rate limits and timeouts are retried by the player and aren't a refusal.)
    const checkLicenceResponse = (status) => {
        if (status >= 400 && status < 500 && status !== 408 && status !== 429 && hq.active)
            hqTrouble(`licence request refused (HTTP ${status})`)
    }

    // Quality labels on Disney+'s pages. The web app labels every title "HD" at most: the line under a title
    // keeps only a few labels (HD, IMAX Enhanced, CC, AD) whatever the title offers, while the details tab
    // lists everything the title has. Relabel both from what this PC really plays: 4K (plus HDR10 on an HDR
    // display) when the 4K HDR level would be used, otherwise HD. Dolby Vision, 3D and DTS:X never reach a browser, so
    // those labels go, and Dolby Atmos and 5.1 stay only when that sound would be used (see dolbySound).
    const EXPLORE_URL = /^https:\/\/disney\.api\.edge\.bamgrid\.com\/explore\/v[\d.]+\//
    const NEVER_DELIVERED = new Set(['three_dimensional', 'dolby_vision', 'dts_x'])
    const DOLBY_LABELS = { dolby_atmos: ['atmos'], dolby_51: ['atmos', 'surround'] } // label → the sound it is right for
    const HD_LABEL = { value: 'hd', imageId: 'B8D865E2C27C15120BEA079C2490163A2BDAE0E41873483A29AF7AD0F78471D5', tts: 'HD' }

    // `short`: the line under a title, which drops values other than "hd" & co., so real labels go in as "hd".
    function relabelFlags(flags, short, tier, sound, hdLabel) {
        const has = new Set(flags.map((f) => f && f.value))
        const uhd = tier === 'uhd' && has.has('uhd')
        const hdr = uhd && has.has('hdr_10') && matchMedia('(dynamic-range: high)').matches
        const kept = (f) => (short ? { ...f, value: 'hd' } : f)
        const out = []
        let hdShown = false
        for (const f of flags) {
            const value = f && f.value
            if (NEVER_DELIVERED.has(value)) continue
            if (DOLBY_LABELS[value]) { if (DOLBY_LABELS[value].includes(sound)) out.push(kept(f)); continue }
            if (tier && (value === 'uhd' || value === 'hd')) {
                if (uhd) { if (value === 'uhd') out.push(kept(f)) }
                else if (!hdShown) { out.push(value === 'hd' ? f : hdLabel); hdShown = true }
                continue
            }
            if (tier && value === 'hdr_10') { if (hdr) out.push(kept(f)); continue }
            out.push(f)
        }
        return out
    }

    // Relabel every `audioVisual.flags` list in an explore API response (pages, sets, details).
    function relabelExplore(json) {
        // Unknown until the support check has run: then only the never-delivered labels go.
        const tier = hq.checked ? (hqPlan() === 'uhd' ? 'uhd' : 'hd') : null
        const sound = hq.checked && hqPlan() ? dolbySound() : null
        const labels = []
        let hdLabel = null
        const walk = (node, short) => {
            if (!node || typeof node !== 'object') return
            if (Array.isArray(node)) { for (const item of node) walk(item, false); return }
            if (node.type === 'playback') safely(rememberEpisode, node)
            else if (node.type === 'episodes') safely(rememberEpisodesName, node)
            if (typeof node.id === 'string' && Array.isArray(node.actions)) {
                if (node.visuals && node.visuals.title) safely(rememberTitle, node)
                if (Array.isArray(node.items) && node.pagination) lists.set(node.id, { total: node.pagination.totalCount || 0, more: !!node.pagination.hasMore })
            }
            for (const [key, value] of Object.entries(node)) {
                if (key === 'audioVisual' && value && Array.isArray(value.flags)) {
                    labels.push([value, short])
                    hdLabel = hdLabel || value.flags.find((f) => f && f.value === 'hd') || null
                } else {
                    walk(value, key === 'metastringParts')
                }
            }
        }
        walk(json, false)
        for (const [audioVisual, short] of labels) audioVisual.flags = relabelFlags(audioVisual.flags, short, tier, sound, hdLabel || HD_LABEL)
        return labels.length > 0
    }

    // What Disney+'s pages already know about the titles they show, by the id their cards carry (data-item-id).
    const titles = new Map()
    const MAX_TITLES = 6000
    const lists = new Map() // set id → { total, more: not all of it is loaded yet }

    // 'movie', 'series' or something else (e.g. 'event'), from the name Disney+ gives the title in its own logs.
    function titleKind(item, runtimeMs) {
        let log = ''
        try { log = atob(String(item.infoBlock || '').replace(/-/g, '+').replace(/_/g, '/')) } catch (_) { }
        const kind = (/urn:ds:cmp:eva:([a-z]+)/.exec(log) || [])[1] || (runtimeMs ? 'movie' : 'series')
        return kind === 'episode' ? 'series' : kind
    }

    function rememberTitle(item) {
        const v = item.visuals
        const meta = v.metastringParts || {}
        const entity = (item.actions.find((a) => a && a.type === 'browse' && /^entity-/.test(a.pageId || '')) || {}).pageId
        if (!entity) return // a collection, an episode, a trailer …
        const years = meta.releaseYearRange || {}
        const about = v.description || {}
        const runtimeMs = (meta.runtime && meta.runtime.runtimeMs) || 0
        titles.delete(item.id)
        titles.set(item.id, {
            entity, title: v.title, kind: titleKind(item, runtimeMs),
            episode: v.episodeTitle ? v.fullEpisodeTitle || v.episodeTitle : '',
            description: about.medium || about.full || about.brief || '',
            genres: (meta.genres && meta.genres.values) || [],
            rating: (meta.ratingInfo && meta.ratingInfo.rating && meta.ratingInfo.rating.text) || '',
            year: years.startYear || '', endYear: years.endYear || '',
            runtimeMs,
            seasons: meta.seasonsAvailable || '',
        })
        if (titles.size > MAX_TITLES) titles.delete(titles.keys().next().value)
    }

    // Ask Disney+'s own page API for more about a title, the way its web app does: same address and headers.
    let explore = null // { base, headers } of the web app's latest request
    const exploreVersion = (base) => { const m = /\/v(\d+)(?:\.(\d+))?/.exec(base) || []; return (Number(m[1]) || 0) * 1000 + (Number(m[2]) || 0) }

    // The player itself uses an older version of this API: keep to the web app's, with the latest sign-in token of both.
    function rememberExplore(request) {
        const token = request.headers.authorization
        if (!explore || exploreVersion(request.base) >= exploreVersion(explore.base)) explore = request
        else if (token) explore = { base: explore.base, headers: { ...explore.headers, authorization: token } }
    }

    async function exploreGet(path, body = null) {
        if (!explore) return null
        const headers = { ...explore.headers, 'x-request-id': crypto.randomUUID() }
        const response = await nativeFetch.call(window, explore.base + path, body
            ? { method: 'POST', headers: { ...headers, 'content-type': 'application/json' }, body: JSON.stringify(body) }
            : { headers })
        return response.ok ? response.json() : null
    }

    // Season count, director and cast of a title (Disney+'s details page without its lists), asked for once.
    const titleDetails = new Map() // entity → promise of { seasons, credits: [{ heading, names }] } or null

    function loadTitleDetails(entity) {
        if (!titleDetails.has(entity)) {
            titleDetails.set(entity, exploreGet(`page/${entity}?disableSmartFocus=true&enhancedContainersLimit=0&limit=1`).then((json) => {
                const page = json && json.data && json.data.page
                if (!page) return null
                const details = (page.containers || []).find((c) => c && c.type === 'details')
                const credits = ((details && details.visuals && details.visuals.credits) || [])
                    .map((c) => ({ heading: c.heading || '', names: (c.items || []).map((i) => i && i.displayText).filter(Boolean) }))
                    .filter((c) => c.heading && c.names.length)
                const meta = (page.visuals && page.visuals.metastringParts) || {}
                return { seasons: meta.seasonsAvailable || '', credits }
            }).catch(() => null).then((found) => {
                if (!found) titleDetails.delete(entity) // e.g. offline: ask again next time
                return found
            }))
        }
        return titleDetails.get(entity)
    }

    // The web app reads explore responses through XHR; hand it the relabelled data whichever way it reads.
    const nativeResponseText = Object.getOwnPropertyDescriptor(XMLHttpRequest.prototype, 'responseText').get
    const nativeResponse = Object.getOwnPropertyDescriptor(XMLHttpRequest.prototype, 'response').get
    function relabelXhr(xhr) {
        let source = null
        let text = null
        const relabelled = () => {
            const raw = nativeResponseText.call(xhr)
            if (raw !== source) {
                source = raw
                text = raw
                try {
                    const json = JSON.parse(raw)
                    if (relabelExplore(json)) text = JSON.stringify(json)
                } catch (_) { }
            }
            return text
        }
        const done = new WeakSet()
        Object.defineProperty(xhr, 'responseText', {
            configurable: true,
            get: () => (xhr.readyState === 4 ? relabelled() : nativeResponseText.call(xhr)),
        })
        Object.defineProperty(xhr, 'response', {
            configurable: true,
            get: () => {
                if (xhr.readyState === 4 && (xhr.responseType === '' || xhr.responseType === 'text')) return relabelled()
                const value = nativeResponse.call(xhr)
                if (xhr.readyState === 4 && xhr.responseType === 'json' && value && typeof value === 'object' && !done.has(value)) {
                    done.add(value)
                    safely(relabelExplore, value)
                }
                return value
            },
        })
    }

    const nativeXhrOpen = XMLHttpRequest.prototype.open
    const nativeXhrSend = XMLHttpRequest.prototype.send
    XMLHttpRequest.prototype.open = function (method, url, ...rest) {
        if (!this.__dpdExplore && String(method).toUpperCase() === 'GET' && EXPLORE_URL.test(String(url))) {
            this.__dpdExplore = { base: EXPLORE_URL.exec(String(url))[0], headers: {} }
            safely(relabelXhr, this)
        }
        const post = String(method).toUpperCase() === 'POST'
        if (post && !licenceChecked && LICENCE_URL.test(String(url))) safely(licenceSdkCheck, String(url))
        const playback = post && PLAYBACK_URL.test(String(url))
        if (playback) playbackAsked = performance.now()
        this.__dpdPlayback = playback && rewriting()
        // Registered before the player's own handlers, so the reaction comes before its retry.
        if (hq.active && post && !this.__dpdLicence && LICENCE_URL.test(String(url))) {
            this.__dpdLicence = true
            this.addEventListener('readystatechange', () => { if (this.readyState === 4) checkLicenceResponse(this.status) })
        }
        return nativeXhrOpen.call(this, method, this.__dpdPlayback ? hqRequestUrl(String(url)) : url, ...rest)
    }
    const nativeSetRequestHeader = XMLHttpRequest.prototype.setRequestHeader
    XMLHttpRequest.prototype.setRequestHeader = function (name, value) {
        if (this.__dpdExplore) this.__dpdExplore.headers[String(name).toLowerCase()] = String(value)
        return nativeSetRequestHeader.apply(this, arguments)
    }
    XMLHttpRequest.prototype.send = function (body) {
        if (this.__dpdExplore) safely(rememberExplore, this.__dpdExplore)
        return nativeXhrSend.call(this, this.__dpdPlayback ? hqRequestBody(body) : body)
    }

    const nativeFetch = window.fetch
    window.fetch = async function (input, init) {
        try {
            const url = typeof input === 'string' ? input : input instanceof URL ? input.href : (input && input.url) || ''
            const method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase()
            if (method === 'POST' && PLAYBACK_URL.test(url)) playbackAsked = performance.now()
            if (method === 'POST' && !licenceChecked && LICENCE_URL.test(url)) safely(licenceSdkCheck, url)
        } catch (_) { }
        let licence = false
        if (hq.active) {
            try {
                const isRequest = typeof Request !== 'undefined' && input instanceof Request
                const url = typeof input === 'string' ? input : input instanceof URL ? input.href : isRequest ? input.url : ''
                const method = String((init && init.method) || (isRequest ? input.method : 'GET')).toUpperCase()
                licence = method === 'POST' && LICENCE_URL.test(url)
                if (method === 'POST' && rewriting() && PLAYBACK_URL.test(url)) {
                    let body = init && init.body
                    if (body == null && isRequest) body = await input.clone().text()
                    return nativeFetch.call(this, hqRequestUrl(url), {
                        ...(init || {}),
                        method: 'POST',
                        headers: (init && init.headers) || (isRequest ? input.headers : undefined),
                        credentials: (init && init.credentials) || (isRequest ? input.credentials : undefined),
                        body: hqRequestBody(body),
                    })
                }
            } catch (e) { console.warn('[Disney+ Desktop] playback request left unchanged', e) }
        }
        if (!licence) return nativeFetch.apply(this, arguments)
        // Checked before the player sees the response, so the reaction comes before its retry.
        const response = await nativeFetch.apply(this, arguments)
        safely(checkLicenceResponse, response.status)
        return response
    }

    // PlayReady in Edge's recommendation flow runs without a distinctive identifier.
    navigator.requestMediaKeySystemAccess = async function (keySystem, configurations) {
        if (hq.active && /playready/i.test(keySystem) && Array.isArray(configurations))
            configurations = configurations.map((c) => ({ ...c, distinctiveIdentifier: 'not-allowed' }))
        await hardwareDrmReady
        return nativeRequestMediaKeySystemAccess(keySystem, configurations)
    }

    // Disney+'s player treats these media errors as "hardware DRM failed" and restarts the stream with
    // software PlayReady at 720p. 0x8004CD22 is DRM_E_TEE_OUTPUT_PROTECTION_REQUIREMENTS_NOT_MET: the
    // display connection doesn't meet the content's output protection. The player reads `video.error`
    // synchronously when it fails, so watching that getter lets us step aside before its retry request.
    const HARDWARE_DRM_ERRORS = /0x8004cd22|0xc00d7159/i
    // Seen on NVIDIA cards as 4K HDR starts: 0x8004D401 as the driver resets the card (see "Graphics reset"), 0x8004C006 without.
    const FINAL_4K_ERRORS = /0x8004(?:d401|c006)/i
    const mediaErrorProperty = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'error')
    if (mediaErrorProperty && mediaErrorProperty.get) {
        Object.defineProperty(HTMLMediaElement.prototype, 'error', {
            ...mediaErrorProperty,
            get() {
                const error = mediaErrorProperty.get.call(this)
                if (error && hq.active && !hq.restricted) safely(hqMediaError, error)
                return error
            },
        })
    }

    function hqMediaError(error) {
        const text = `media error ${error.code} ${error.message || ''}`.trim()
        if (hq.diag && hq.diag.mediaErrors.length < 4 && !hq.diag.mediaErrors.includes(text)) hq.diag.mediaErrors.push(text)
        if (HARDWARE_DRM_ERRORS.test(error.message || '')) { hqTrouble(`hardware DRM output protection failed: ${text}`, 'output'); return }
        if (hq.height || hq.failing || !inPlayer()) return
        // After an error the player sets the stream up once more, and a second error before the picture has lasted makes it
        // give up, for decode errors only some 7 s later. So step down at the second one, and at the first one when 4K HDR
        // fails in a way that is the same every time.
        hq.errors.add(error)
        const final = hq.active === 'uhd' && FINAL_4K_ERRORS.test(error.message || '')
        if (!final && !(hq.errors.size > 1 && (error.code === 3 || error.code === 4))) return
        if (final && GRAPHICS_RESET_ERROR.test(error.message)) expectGraphicsReset()
        hqFail(hq.active, text, final ? 'decode' : gpuCrashed() ? 'crash' : hq.active === 'fhd' ? null : 'decode')
    }

    // Disney+'s player handles trouble by itself for some seconds (an error is cleared, the stream set up again). When
    // it gives up, its session changes to the ERROR state and the web app shows an error message (83 for most).
    // Every failure ends there, also one after the picture has started, so this is what a high quality level is
    // stepped down on; the timers in hqStart are for a player that hangs without giving up.
    // `internalCode` tells what went wrong. A lower quality doesn't help against network, account and service errors.
    const NOT_ABOUT_QUALITY = new RegExp('^(?:PBO_(?!MEDIA_RIGHTS_(?:BAD|UNKNOWN)|OTHER)' +
        '|LICENSE_(?:AGE|AUTH|BLACKOUT|HEADERS|KIDS|NETWORK|NOT_|PARENTAL|PIN_|PLATFORM|PROFILE|REQUEST_ABORT|SERVER)' +
        '|(?!DRM_)\\w+_(?:REQUEST_ERROR|RESPONSE_NOT_OK|RESPONSE_TEXT_ERROR|WHILE_FETCHING)$)')
    // The stream itself can't be shown on this PC; as 4K HDR starts, that happens the same way every time.
    const STREAM_REFUSED = new RegExp('^(?:MEDIAELEMENT_ERROR|INCOMPATIBLE_CODECS_ERROR|PLAYBACK_DECODING_ERROR' +
        '|SOURCE_BUFFER_(?:APPEND_ERROR|ERROR_EVENT|INVALID_STATE_ERROR)' +
        '|DRM_(?:CDM_INTERNAL_ERROR|DECRYPTION_INIT_FAILED|HDCP_ERROR)|LICENSE_(?:DOWNGRADED|INSUFFICIENT_SECURITY_LEVEL))$')
    const STARTING_MS = 60000 // later than this, it did play: maybe a one-off (e.g. the PC slept), so not remembered
    const PLAYER_ERROR_KEY = 'dpd.player.error' // sessionStorage: the last time the player gave up, for qualityInfo

    const lastPlayerError = () => { try { return JSON.parse(sessionStorage.getItem(PLAYER_ERROR_KEY) || 'null') } catch (_) { return null } }

    function watchPlayerErrors(session, level, diag) {
        if (!session || typeof session.on !== 'function') return
        const started = Date.now()
        session.on('PLAYBACK_STATE_CHANGED', (change) => {
            if (!change || change.newState !== 'ERROR' || (change.error && change.error.isStreamFailover)) return
            safely(playerGaveUp, change.error || {}, level, diag, Date.now() - started)
        })
    }

    function playerGaveUp(error, level, diag, after) {
        const code = String(error.internalCode || error.code || 'unknown')
        const detail = String(error.trace || '').replace(/\bhttps?:\S+/g, '(url)').slice(0, 200)
        const about = detail && detail !== code ? `${code}: ${detail}` : code
        const seconds = Math.round(after / 1000)
        try { sessionStorage.setItem(PLAYER_ERROR_KEY, JSON.stringify({ level: level || null, code, detail, afterSeconds: seconds })) } catch (_) { }
        console.warn('[Disney+ Desktop] the player gave up', level, about)
        if (!level || !inPlayer() || hq.active !== level || hq.diag !== diag) return // default quality, or no longer this video
        const refused = STREAM_REFUSED.test(code)
        if (NOT_ABOUT_QUALITY.test(code) || (!refused && !navigator.onLine)) return
        const lasting = level !== 'fhd' && refused && after < STARTING_MS
        hqFail(level, `player gave up after ${seconds} s: ${about}`, gpuCrashed() ? 'crash' : lasting ? (code === 'DRM_HDCP_ERROR' ? 'keys' : 'decode') : null)
    }

    // Watch the session. It works once the encrypted picture actually advances (or is decoded and paused by the user);
    // the intro before it isn't encrypted, so it says nothing about that, but time spent showing it isn't waiting.
    // Trouble the player handles itself is in hqTrouble, a player that gives up in playerGaveUp, and media errors that are
    // known to end there in hqMediaError. Without any of them, the
    // session has failed on a media error that lasts 8 s, when no picture comes after 45 s of actually trying to play,
    // or when the player renews licences in a loop. The first of these is watched for the whole video: the player clears
    // an error within about 7 s, but after a second one it may stand still without ever giving up.
    // Waiting that isn't a failure doesn't count: a paused player, an "up next" card, a "still watching?"
    // prompt, or a minimised window (failing there used to reload the player and drop the quality by mistake).
    function hqStart(level, sound = null) {
        clearInterval(hq.timer)
        markStart(level === 'uhd')
        hq.active = level
        hq.sound = sound
        hq.restricted = false
        hq.askedHeight = 0
        hq.height = 0
        hq.licences = []
        hq.keyAsked = 0
        hq.keyUsable = false
        hq.failing = false
        hq.errors = new Set()
        hq.session = null
        hq.at = 0
        hq.since = Date.now()
        hq.diag = level ? { level, sound, started: Date.now(), sourceBuffers: [], keyStatuses: [], mediaErrors: [] } : null
        if (!level) return
        let source = null
        let firstTime = null
        let pausedSince = 0
        let errorFor = 0
        let works = 0 // since when the picture has advanced: from then on only an error that stays counts
        let paused = false // by the user, before any error
        let waited = 0
        let last = Date.now()
        hq.timer = setInterval(() => {
            if (!inPlayer()) { clearInterval(hq.timer); markStart(false); return }
            const now = Date.now()
            if (works ? now - works > 10000 : now - (hq.keyAsked || hq.since + 60000) > 60000) markStart(false) // it has started
            const step = now - last
            last = now
            const v = lastVideo
            const error = v && v.error
            if (error) {
                const text = `media error ${error.code} ${error.message || ''}`.trim()
                if (!errorFor) {
                    if (hq.diag.mediaErrors.length < 4 && !hq.diag.mediaErrors.includes(text)) hq.diag.mediaErrors.push(text)
                }
                paused = paused && v.paused
                if (works && paused) return // nobody is waiting for it, and a reload would start playing
                errorFor += Math.min(step, 2000) // (one long step: the PC slept)
                // 4K HDR that the graphics can't decode (or isn't allowed to) fails the same way every time.
                const lasting = level !== 'fhd' && (error.code === 3 || error.code === 4) && (!works || now - hq.diag.started < STARTING_MS)
                if (errorFor > 8000) hqFail(level, text, lasting ? 'decode' : null)
                return
            }
            errorFor = 0
            paused = !!v && v.paused
            if (works) { if (v && v.readyState >= 2) safely(notePosition); return }
            if (v && v.src !== source) { source = v.src; firstTime = null; pausedSince = 0 } // the intro, then the video itself
            if (v && v.readyState >= 2 && v.videoHeight > 0) {
                if (firstTime === null) firstTime = v.currentTime
                pausedSince = v.paused ? pausedSince || now : 0
                if (v.currentTime - firstTime >= 2 || (pausedSince && now - pausedSince > 5000)) {
                    if (hq.keyUsable && v.mediaKeys) {
                        hq.height = v.videoHeight
                        works = now
                        safely(stereoWorks)
                        return
                    }
                    firstTime = v.currentTime
                    waited = 0
                }
            }
            // A key session that never gets a usable key can't play, and the player then stays paused (so it isn't
            // counted below). Seen after the graphics process crashed: hardware DRM no longer answers.
            if (hq.keyAsked && !hq.keyUsable && now - hq.keyAsked > KEY_WAIT_MS) {
                hqFail(level, `no usable licence key ${Math.round((now - hq.keyAsked) / 1000)} s after asking`, gpuCrashed() ? 'crash' : null)
                return
            }
            if (v && !v.paused && !v.ended && document.visibilityState === 'visible') waited += step
            if (waited > 45000) {
                hqFail(level, `no picture after 45 s of playback (readyState ${v.readyState}, ${v.videoWidth}x${v.videoHeight}, t=${Math.round(v.currentTime)})`)
            }
        }, 1000)
    }

    // A DRM problem at this level while the player is still running (hardware DRM failure, refused keys or
    // licence). 4K HDR reloads straight into 1080p, and 1080p in HEVC into H.264. There, Disney+'s player recovers by itself
    // at 720p with software DRM, so let it: stop shaping its requests (forcing 1080p again gets the licence refused and
    // ends in error 83) and keep watching that it plays. Later sessions in this app session use the next level.
    // `cause` 'output' / 'keys': this PC's display output failed the level's protection, which is remembered
    // (see blockHq); other trouble (e.g. a refused licence request) only counts for this app session.
    function hqTrouble(reason, cause = null) {
        const level = hq.active
        if (!level || hq.restricted || hq.failing) return
        hq.restricted = true
        if (cause) blockHq(level, reason, cause)
        if (level !== 'fhd') { hqFail(level, reason); return }
        recordHqFailure(level, reason)
        if (cause === 'output') safely(showTip, 'tipOutput')
        else safely(toast, t('hqFellBackFhd'), 4500)
        hq.since = Date.now()
    }

    // Disney+'s player moves the video (a 10 s skip, a click on the bar) as soon as the first piece of picture or sound at
    // the new place is loaded. Its streams have no length, so the browser can't go past what is loaded at that moment: when
    // one of them isn't there yet, the video stops some seconds short, and the player leaves it at that. 10 s ahead became
    // 4 to 8 s, and 10 s back up to 16 s. The rest is loaded a few milliseconds later, so finish the move then.
    const nativePlace = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'currentTime')
    const SHORT_MOVE_MS = 2000 // later than this, it would be a jump of its own
    let shortMove = null // { video, place, reached, at }
    if (nativePlace && nativePlace.set) {
        Object.defineProperty(HTMLMediaElement.prototype, 'currentTime', {
            ...nativePlace,
            set(place) {
                nativePlace.set.call(this, place)
                safely(noteShortMove, this, Number(place))
            },
        })
    }

    function noteShortMove(video, place) {
        const reached = nativePlace.get.call(video)
        if (video.duration === Infinity && video.readyState && place - reached > 0.25) shortMove = { video, place, reached, at: Date.now() }
        else if (shortMove && shortMove.video === video) shortMove = null // moved again, and all the way
    }

    function finishShortMove() {
        if (!shortMove) return
        const { video, place, reached, at } = shortMove
        const now = nativePlace.get.call(video)
        if (Date.now() - at > SHORT_MOVE_MS || now < reached - 0.25 || now >= place) { shortMove = null; return }
        const loaded = video.buffered
        for (let i = 0; i < loaded.length; i++) {
            if (place < loaded.start(i) || place >= loaded.end(i)) continue
            shortMove = null
            nativePlace.set.call(video, place)
            return
        }
    }

    // Also record which streams the player sets up, for diagnostics (e.g. whether 4K picked HEVC).
    const nativeAddSourceBuffer = MediaSource.prototype.addSourceBuffer
    MediaSource.prototype.addSourceBuffer = function (type) {
        if (hq.diag && hq.diag.sourceBuffers.length < 12) hq.diag.sourceBuffers.push(type)
        const buffer = nativeAddSourceBuffer.call(this, type)
        buffer.addEventListener('updateend', () => safely(finishShortMove))
        return buffer
    }

    const REFUSED_KEY_STATUSES = new Set(['output-restricted', 'output-downscaled', 'internal-error'])
    const OUTPUT_KEY_STATUSES = new Set(['output-restricted', 'output-downscaled'])
    const KEY_WAIT_MS = 25000 // a key session with no usable key by then is stuck
    const LICENCE_LOOP = { count: 8, ms: 60000 } // more key sessions than this within the window is a loop
    const nativeGenerateRequest = MediaKeySession.prototype.generateRequest
    MediaKeySession.prototype.generateRequest = function (...args) {
        const level = hq.active
        if (level) {
            // Counted in a sliding window, not per session: a long movie (key rotation) or the next episodes
            // played in the same session must not add up to a "loop".
            const now = Date.now()
            hq.licences = hq.licences.filter((at) => now - at < LICENCE_LOOP.ms)
            hq.licences.push(now)
            if (hq.licences.length > LICENCE_LOOP.count) hqFail(level, `licence loop (${hq.licences.length} key sessions in 60 s)`)
            if (!hq.keyAsked) hq.keyAsked = now
            this.addEventListener('keystatuseschange', () => {
                if (hq.active !== level) return
                const statuses = []
                this.keyStatuses.forEach((status) => statuses.push(status))
                if (statuses.includes('usable')) hq.keyUsable = true
                if (hq.diag && hq.diag.keyStatuses.length < 24) hq.diag.keyStatuses.push(statuses.join('/') || '(none)')
                if (statuses.length && statuses.every((s) => REFUSED_KEY_STATUSES.has(s)))
                    hqTrouble(`licence keys refused: ${[...new Set(statuses)].join(', ')}`, statuses.every((s) => OUTPUT_KEY_STATUSES.has(s)) ? 'keys' : null)
            })
        }
        return nativeGenerateRequest.apply(this, args)
    }

    // Remember why a level failed (per level, for __dpd.qualityInfo) and skip it for the rest of this app session.
    function recordHqFailure(level, reason) {
        const failure = {
            reason, afterSeconds: hq.diag ? Math.round((Date.now() - hq.diag.started) / 1000) : null,
            licenceSessions: hq.licences.length, sourceBuffers: hq.diag ? hq.diag.sourceBuffers : [],
            keyStatuses: hq.diag ? hq.diag.keyStatuses : [], mediaErrors: hq.diag ? hq.diag.mediaErrors : [],
        }
        if (hq.diag) hq.diag.reason = reason
        try {
            sessionStorage.setItem(HQ_FAILURES_KEY, JSON.stringify({ ...hqFailures(), [level]: failure }))
            sessionStorage.setItem(HQ_FAILED_KEY, level)
        } catch (_) { }
        console.warn('[Disney+ Desktop] high quality did not hold; stepping down from', level, failure)
    }

    // Stepping down loads the page again, and Disney+ then goes on from the position it saved last: minutes away right
    // after a seek. So the position goes along, and the next session starts there instead of at Disney+'s bookmark.
    const HQ_RESUME_KEY = 'dpd.hq.resume' // sessionStorage: { path, at (ms), time }

    function notePosition() {
        const timeline = hq.session && hq.session.timeline
        if (!timeline || timeline.type !== 'VOD' || !(timeline.playheadPositionMs > 0)) return
        hq.at = Math.floor(timeline.playheadPositionMs)
        hq.atPath = location.pathname
    }

    function keepPosition() {
        if (hq.at > 0 && hq.atPath === location.pathname) sessionStorage.setItem(HQ_RESUME_KEY, JSON.stringify({ path: hq.atPath, at: hq.at, time: Date.now() }))
    }

    function startWhereItWas(session) {
        const saved = JSON.parse(sessionStorage.getItem(HQ_RESUME_KEY) || 'null')
        sessionStorage.removeItem(HQ_RESUME_KEY)
        if (!saved || saved.path !== location.pathname || Date.now() - saved.time > 60000) return
        const { prepare, start } = session
        if (typeof prepare !== 'function' || typeof start !== 'function') return
        hq.at = saved.at // in case this session doesn't get to a picture either
        hq.atPath = saved.path
        const from = (own) => function (type, authorization, at, ...rest) {
            if (own === start) Object.assign(session, { prepare, start }) // only this once
            return type === 'BOOKMARK' ? own.call(this, 'POSITION', authorization, saved.at, ...rest) : own.call(this, type, authorization, at, ...rest)
        }
        session.prepare = from(prepare)
        session.start = from(start)
    }

    // Give up on this level and reload into the next one (once: the failure is recorded, so the reloaded player
    // and the next episodes start at the lower level straight away). `cause`: see hqTrouble.
    function hqFail(level, reason, cause = null) {
        if (hq.failing) return
        hq.failing = true
        clearInterval(hq.timer)
        if (!graphicsResetting()) markStart(false)
        safely(keepPosition)
        // The page goes on until the next one is there, long enough for the player's error message: keep that off the screen.
        document.documentElement.style.visibility = 'hidden'
        if (retryInStereo(level, reason, cause)) { location.reload(); return }
        // After a graphics crash hardware DRM is gone for every level until the app restarts, so skip straight to
        // Disney+'s default; it isn't a fault of this PC's setup, so it isn't remembered beyond this app session.
        if (cause === 'crash') { level = 'fhd'; cause = null }
        if (cause) blockHq(level, reason, cause)
        // After hqTrouble at 1080p the step down is already recorded and announced; keep its first cause.
        const told = hq.restricted && level === 'fhd'
        const first = told && hq.diag && hq.diag.reason
        recordHqFailure(level, first && first !== reason ? `${first}; then ${reason}` : reason)
        try {
            // Tell the user only when the picture quality actually drops: 4K → 1080p, or 1080p → default.
            const next = hqPlan()
            // ("Restart to get it back" only fits a crash that isn't remembered for this graphics card.)
            const notice = !next ? (gpuCrashed() && cause !== 'gpu' ? 'crash' : 'fhd') : level === 'uhd' ? 'uhd' : ''
            if (notice && !told) sessionStorage.setItem(HQ_NOTICE_KEY, notice)
        } catch (_) { }
        location.reload()
    }

    function gpuName() {
        try {
            const gl = document.createElement('canvas').getContext('webgl')
            const ext = gl && gl.getExtension('WEBGL_debug_renderer_info')
            return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : null
        } catch (_) {
            return null
        }
    }

    function hqFailures() {
        try { return JSON.parse(sessionStorage.getItem(HQ_FAILURES_KEY)) || {} } catch (_) { return {} }
    }

    // ------------------------------------------------------------------ quality tips
    // Why this PC gets less than the chosen quality, and what helps (e.g. moving the monitor to the integrated
    // graphics when the graphics card's driver can't handle Disney+'s 4K HDR). Shown once per app session, and what is
    // remembered (hqBlocked) once per record.
    const hardwareOutputFailed = () => {
        const block = hqBlocked()
        return (!!block && block.level === 'fhd' && block.cause === 'output') ||
            /^hardware DRM output/.test(((hqFailures().fhd || {}).reason) || '')
    }

    // 4K HDR stepped down because the graphics process crashed as it started (an RTX 5070 Ti on driver 621.47: the
    // NVIDIA driver resets the GPU on a licence that asks for both HDCP 2.2 and the analog TV output rule, as Disney+'s
    // 4K HDR ones do; its 1080p licences don't ask for HDCP 2.2), or the whole PC stopped. 'crash' entries come from
    // 1.0.2 builds before this was told apart.
    const uhdCrashed = () => {
        const block = hqBlocked()
        return (!!block && block.level === 'uhd' && ['gpu', 'crash', 'stopped'].includes(block.cause)) ||
            /^graphics process crashed/.test(((hqFailures().uhd || {}).reason) || '')
    }

    // Why 4K HDR isn't used, when that is remembered: 'keys' is the display connection, anything else the graphics.
    function uhdTip() {
        if (uhdCrashed()) return 'tipUhdCrash'
        const block = hqBlocked()
        return !block || block.level !== 'uhd' ? null : block.cause === 'keys' ? 'tipNoHdcp22' : 'hqFellBackUhd'
    }

    function qualityTip() {
        if (!hq.checked || hqForced() || dataSaving()) return null
        if (hardwareOutputFailed()) return 'tipOutput'
        if (uhdCrashed()) return 'tipUhdCrash'
        if (!hq.playReady) return 'tipNoPlayReady'
        if (!hdcpAtLeast('1.0')) return 'tipNoHdcp'
        if (!hevcHdrDecodable()) return 'tipNoHevc'
        if (!hdcpAtLeast('2.2')) return 'tipNoHdcp22'
        if (uhdTip()) return uhdTip()
        if (hqPlan() === 'uhd' && !matchMedia('(dynamic-range: high)').matches) return 'tipHdrOff'
        return null
    }

    // The graphics driver tips go on with the way around it (Intel graphics, which are known to play it) and end with how to
    // retry after a driver update (from the Settings page).
    const DRIVER_TIPS = new Set(['tipOutput', 'tipUhdCrash', 'hqFellBackUhd'])
    function tipText(tip) {
        if (!DRIVER_TIPS.has(tip) || (tip === 'hqFellBackUhd' && !hqBlocked())) return t(tip)
        const intel = (appState && appState.intelGraphics) || '' // 'unused' (there, but not showing this window), 'used' or ''
        // (The browser may draw on Intel graphics while the monitor is on the other card.)
        const around = intel === 'used' ? null : intel === 'unused' ? 'tipIgpuHere' : /intel/i.test(gpuOnce() || '') ? null : 'tipUseIgpu'
        return [tip, around, 'tipRetry'].filter(Boolean).map((key) => t(key)).join(/^(zh|ja)/.test(lang()) ? '' : ' ')
    }

    const TIPS_SEEN_KEY = 'dpd.tips.seen' // localStorage: driver tip → `since` of the record (hqBlocked) it was shown for
    function showTip(tip, delay = 0) {
        if (!tip) return
        try {
            const key = `dpd.tip.${tip}`
            if (sessionStorage.getItem(key)) return
            sessionStorage.setItem(key, '1')
            const block = DRIVER_TIPS.has(tip) && hqBlocked()
            if (block) {
                const seen = JSON.parse(localStorage.getItem(TIPS_SEEN_KEY) || '{}') || {}
                if (seen[tip] === block.since) return
                localStorage.setItem(TIPS_SEEN_KEY, JSON.stringify({ ...seen, [tip]: block.since }))
            }
        } catch (_) { }
        setTimeout(() => toast(tipText(tip), 12000), delay)
    }

    function showHqNotice() {
        let notice = null
        try { notice = sessionStorage.getItem(HQ_NOTICE_KEY); sessionStorage.removeItem(HQ_NOTICE_KEY) } catch (_) { }
        if (notice === 'uhd') { showTip(uhdTip() || 'hqFellBackUhd', afterGraphicsReset ? 500 : 2500); return }
        const text = { fhd: 'hqFellBackFhd', crash: 'hqGpuCrash' }[notice]
        if (text) setTimeout(() => toast(t(text), notice === 'crash' ? 8000 : 4500), 2500)
    }

    // The host app reports that the graphics process crashed (Chromium restarts it, hardware DRM doesn't recover).
    const GPU_CRASH_KEY = 'dpd.gpu.crashed' // sessionStorage: until the app closes
    const gpuCrashed = () => { try { return sessionStorage.getItem(GPU_CRASH_KEY) === '1' } catch (_) { return false } }
    // The reset that a media error at 4K HDR told of. That level has been stepped down from already; only the cause is new.
    function graphicsWereReset() {
        const reason = 'graphics process crashed while starting playback'
        try {
            const failures = hqFailures()
            if (failures.uhd) sessionStorage.setItem(HQ_FAILURES_KEY, JSON.stringify({ ...failures, uhd: { ...failures.uhd, reason } }))
            const block = JSON.parse(localStorage.getItem(HQ_BLOCKED_KEY) || 'null')
            if (block && block.level === 'uhd' && block.cause === 'decode') localStorage.setItem(HQ_BLOCKED_KEY, JSON.stringify({ ...block, reason, cause: 'gpu' }))
        } finally {
            sessionStorage.removeItem(GPU_RESET_KEY)
        }
    }

    const reportGpuCrash = () => {
        try { sessionStorage.setItem(GPU_CRASH_KEY, '1') } catch (_) { }
        if (graphicsResetting()) { safely(graphicsWereReset); return }
        // Crashed while a high quality session was starting or playing: it is lost, so step down one level at once
        // (the player would try again, crash the graphics process again and end in error 83). Before any picture it
        // is most likely the protected video itself that does it every time (an RTX 5070 Ti: the NVIDIA driver
        // resets the GPU as Disney+'s 4K HDR starts), so the level is remembered for this graphics card.
        const level = hq.active
        if (!level || hq.failing || !inPlayer()) return
        hqFail(level, `graphics process crashed ${hq.height ? 'during' : 'while starting'} playback`, hq.height ? null : 'gpu')
    }

    const levelLabel = (level) => (level ? HQ_PROFILES[level].label : `${t('qOff')} (720p)`)

    // Player settings-menu text: the Data Usage choice as the Settings page words it, then the resolution that is
    // really playing, e.g. "Automatic · 2160p". (A title without a 4K version also plays as Automatic.)
    function qualityLabel() {
        const usage = dataUsage()
        const label = ['auto', 'moderate', 'saveData'].includes(usage) ? t(`usage.${usage}`) : t('qOff')
        const height = lastVideo && lastVideo.videoHeight
        return height ? `${label} · ${height}p` : label
    }

    // "Check again" on the Settings page: forget remembered failures and run the environment check again
    // (e.g. after a driver update or moving the monitor to another output). The host app does it in a new browser
    // process and comes back to this page; when it can't, it calls checkEnvironment.
    async function recheckEnvironment() {
        try {
            for (const key of [HQ_FAILED_KEY, HQ_FAILURES_KEY, HQ_NOTICE_KEY, SOUND_TRIAL_KEY]) sessionStorage.removeItem(key)
            for (const key of Object.keys(sessionStorage)) if (key.startsWith('dpd.tip.')) sessionStorage.removeItem(key)
            for (const key of [HQ_BLOCKED_KEY, HEVC_BLOCKED_KEY, SOUND_OFF_KEY, TIPS_SEEN_KEY]) localStorage.removeItem(key)
        } catch (_) { }
        gpu = undefined
        hq.checked = false
        safely(renderSettingsPage)
        if (appState) post({ drm: 'recheck' })
        else await checkHqSupport()
    }

    // ------------------------------------------------------------------ playback start times
    // How long each video took from the player asking for it to the first picture, and the highest resolution
    // it reached (shown on the Settings page and in __dpd.qualityInfo, e.g. to compare next-episode starts).
    const SESSIONS_KEY = 'dpd.sessions' // sessionStorage: the last few playback starts
    let sessionLog = null
    let sessionPoll = 0

    function playbackStarts() {
        try { return JSON.parse(sessionStorage.getItem(SESSIONS_KEY) || '[]') } catch (_) { return [] }
    }

    // Polled briefly (100 ms) until the first picture, then on every tick for the resolution it reaches.
    function startSessionLog(level) {
        const v = lastVideo
        sessionLog = { level, at: Date.now(), start: performance.now(), src: v ? v.src : null, reset: false, picture: null, height: 0 }
        clearInterval(sessionPoll)
        sessionPoll = setInterval(() => {
            safely(() => { const m = mainVideo(collectRoots()); if (m && isPlayerVideo(m)) lastVideo = m })
            safely(watchSessionLog)
            const s = sessionLog
            if (!s || s.picture !== null || performance.now() - s.start > 60000) clearInterval(sessionPoll)
        }, 100)
    }

    function watchSessionLog() {
        const s = sessionLog
        const v = lastVideo
        if (!s || !inPlayer()) { sessionLog = null; return }
        // The previous episode may still be on screen when the next session starts: count only a new picture.
        if (!v || v.src !== s.src || !(v.readyState >= 2 && v.videoHeight > 0)) s.reset = true
        if (!v || !s.reset || !(v.readyState >= 2 && v.videoHeight > 0)) return
        let changed = false
        if (s.picture === null && !v.paused) { s.picture = Math.round(performance.now() - s.start); changed = true }
        if (v.videoHeight > s.height) { s.height = v.videoHeight; changed = true }
        if (!changed || s.picture === null) return
        const list = playbackStarts().filter((e) => e.at !== s.at)
        list.unshift({ at: s.at, level: s.level, seconds: Math.round(s.picture / 100) / 10, height: s.height })
        try { sessionStorage.setItem(SESSIONS_KEY, JSON.stringify(list.slice(0, 5))) } catch (_) { }
    }

    checkHqSupport()
    trapGlobal('playback-service', patchPlaybackService)
    graphicsBack.then(() => safely(showHqNotice))

    // ------------------------------------------------------------------ Disney+'s Settings page
    //
    // Disney+'s own Settings page (profile icon → Settings, /app-settings). Its "Data Usage" is the quality setting:
    // right under it a note says what Automatic plays on this PC. Below Disney+'s Save button come our sections:
    // the environment check that decides the quality, Subtitle Styling, Widescreen fill and the app's own settings.
    // They live in shadow roots styled like Disney+'s page and apply immediately (Save is for Data Usage only).

    const onSettingsPage = () => /\/app-settings\/?$/.test(location.pathname)
    const PENDING_SECTION_KEY = 'dpd.settings.section' // sessionStorage: section to scroll to once the page is shown
    let pageHost = null
    let pageRoot = null
    let pageSignature = ''
    let usageHost = null
    let usageRoot = null

    function localePrefix() {
        const segment = location.pathname.split('/')[1] || ''
        return /^[a-z]{2}(-[a-z0-9]{2,4})?$/i.test(segment) ? `/${segment}` : ''
    }

    // The column that holds Disney+'s heading, its "Data usage" options and Save button.
    function settingsPageColumn() {
        const page = document.querySelector('[data-testid="app-settings"]')
        const h1 = page && page.querySelector('h1')
        return h1 ? h1.parentElement : null
    }

    // Open the Settings page (optionally at one of our sections), the way Disney+'s profile menu does.
    function openSettingsPage(section) {
        sectionShown = 0
        try { if (section) sessionStorage.setItem(PENDING_SECTION_KEY, JSON.stringify({ section, since: Date.now() })) } catch (_) { }
        if (onSettingsPage()) { scrollToPendingSection(); return }
        const path = `${localePrefix()}/app-settings`
        // The player handles a history change as "leave the player" (it goes to the title's page), so from
        // there load the page directly.
        if (inPlayer()) { location.assign(path); return }
        // Elsewhere Disney+'s web app routes with the History API, so a popstate after pushState switches pages
        // without a reload. If it didn't end up there, load the page.
        history.pushState(null, '', path)
        dispatchEvent(new PopStateEvent('popstate', { state: null }))
        setTimeout(() => { if (!onSettingsPage() || !settingsPageColumn()) location.assign(path) }, 3000)
    }

    // Disney+ fills its page in steps, which moves our sections down; keep the section in place for a moment
    // (re-checked on every tick) instead of scrolling once. That moment starts when the section is there: the page
    // itself can take a while to load. It ends as soon as the user scrolls, clicks or presses a key.
    let sectionShown = 0 // since when, on this page (after a reload it starts again)
    function scrollToPendingSection() {
        let pending = null
        try { pending = JSON.parse(sessionStorage.getItem(PENDING_SECTION_KEY) || 'null') } catch (_) { }
        if (!pending) return
        if (sectionShown ? Date.now() - sectionShown > 4000 : Date.now() - pending.since > 30000) { dropPendingSection(); return }
        const target = pageRoot && pageHost.isConnected && pageRoot.querySelector(`[data-section="${pending.section}"]`)
        if (!target) return
        const top = target.getBoundingClientRect().top
        if (top < 0 || top > 160) target.scrollIntoView({ block: 'start' })
        if (sectionShown) return
        sectionShown = Date.now()
        const first = target.querySelector('button')
        if (first) first.focus({ preventScroll: true })
    }

    function dropPendingSection() {
        sectionShown = 0
        try { sessionStorage.removeItem(PENDING_SECTION_KEY) } catch (_) { }
    }

    for (const type of ['wheel', 'touchmove', 'pointerdown', 'keydown']) {
        addEventListener(type, () => { if (sectionShown) dropPendingSection() }, { capture: true, passive: true })
    }

    const PAGE_CSS = `
:host { display: block; margin-top: 64px; color: #f9f9f9; }
.arrow { font-family: "Segoe UI", "Segoe UI Symbol", sans-serif; }
* { box-sizing: border-box; }
section { margin: 0 0 52px; scroll-margin-top: 96px; }
.legend { margin: 0; padding: 0 0 8px; font-size: 13px; font-weight: 400; line-height: 19px; color: #cacaca;
  border-bottom: 1px solid rgba(255,255,255,.3); }
.row { all: unset; box-sizing: border-box; display: flex; align-items: center; gap: 16px; width: 100%; padding: 15px 12px;
  border-bottom: 1px solid rgba(255,255,255,.3); cursor: pointer; }
.row:hover { background: rgba(255,255,255,.06); }
.row:focus-visible, .pill:focus-visible { outline: 2px solid #ffffff; outline-offset: 2px; }
.text { flex: 1; min-width: 0; }
.title { display: block; font-size: 15px; font-weight: 700; line-height: 26px; }
.desc { display: block; padding: 8px 0 4px; font-size: 14px; line-height: 21px; color: #cacaca; }
.check { flex: none; width: 28px; height: 28px; visibility: hidden; }
[aria-checked="true"] > .check { visibility: visible; }
.note { margin: 14px 12px 0; font-size: 14px; line-height: 21px; color: #cacaca; white-space: pre-wrap; }
.warn { color: #ffd479; }
.fact { display: flex; justify-content: space-between; align-items: baseline; gap: 16px; padding: 12px;
  border-bottom: 1px solid rgba(255,255,255,.15); font-size: 14px; line-height: 21px; }
.fact .name { color: #cacaca; }
.fact .value { font-weight: 700; text-align: end; overflow-wrap: anywhere; }
.value.ok::before { content: '\\2713\\00a0'; }
.value.bad { color: #ffd479; }
.value.bad::before { content: '\\2715\\00a0'; }
.result { margin: 16px 12px 0; font-size: 15px; font-weight: 700; line-height: 24px; }
.pill { all: unset; box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; min-height: 42px;
  margin: 20px 12px 0 0; padding: 0 24px; border: 1px solid rgba(255,255,255,.6); border-radius: 9999px;
  font-size: 15px; font-weight: 700; cursor: pointer; }
.pill:hover { background: rgba(255,255,255,.1); }
.pill[aria-disabled="true"] { opacity: .5; cursor: default; }
.keys { margin: 14px 12px 0; font-size: 14px; line-height: 24px; color: #cacaca; white-space: pre-wrap; }`

    const CHECK_ICON = '<svg class="check" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12.5l5 5 10-11" fill="none" ' +
        'stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    const html = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

    // "ANGLE (Intel, Intel(R) UHD Graphics 770 (0x00004680) Direct3D11 vs_5_0 ps_5_0, D3D11)" → "Intel(R) UHD Graphics 770"
    function gpuLabel() {
        const raw = gpuOnce() || ''
        const m = /^ANGLE \([^,]*, (.+?)(?: \(0x[0-9a-f]+\))?(?: Direct3D.*)?(?:, D3D\d+)?\)$/i.exec(raw)
        return (m ? m[1] : raw) || '—'
    }

    function buildSettingsPage() {
        pageHost = document.createElement('div')
        pageHost.className = 'dpd-settings'
        pageRoot = pageHost.attachShadow({ mode: 'open' })
        pageRoot.addEventListener('click', (e) => {
            const el = e.target.closest('[data-wide], [data-action]')
            if (!el || el.getAttribute('aria-disabled') === 'true') return
            if (el.dataset.wide) { settings.wide = el.dataset.wide === 'on'; commit(); return }
            switch (el.dataset.action) {
                case 'recheck': recheckEnvironment(); break
                case 'autoUpdate':
                    appState = { ...(appState || {}), autoUpdate: !(appState && appState.autoUpdate) }
                    post({ app: { autoUpdate: appState.autoUpdate } })
                    renderSettingsPage()
                    break
                case 'checkUpdates': post({ cmd: 'checkUpdates' }); break
            }
        })
    }

    // Everything the page shows, so it is redrawn only when something changed.
    function settingsPageState() {
        const last = playbackStarts()[0]
        return JSON.stringify([lang(), settings, hq.checked, hq.playReady, hq.hdcp, dolbySound(), selectedUsage(), hqBlocked(), hqFailed(),
            appState, last && last.at, last && last.height, matchMedia('(dynamic-range: high)').matches])
    }

    // Disney+'s Data Usage choice as shown on the page (before Save too), else the saved one.
    function selectedUsage() {
        const column = settingsPageColumn()
        const input = column && column.querySelector('fieldset input[type="radio"]:checked')
        return input ? input.value : dataUsage()
    }

    // The note under Disney+'s Data Usage options: what Automatic plays on this PC, or that Disney+ decides.
    function renderUsageNote() {
        if (!usageRoot) return
        usageHost.dir = uiDir()
        const level = hq.checked ? levelLabel(hqCapability()) : t('envChecking')
        const line = selectedUsage() === 'auto' ? t('usageAuto', { level }) : t('usageOther')
        usageRoot.innerHTML = `<style>:host { display: block; margin: 0 0 28px; } p { margin: 12px 12px 0; font-size: 14px; line-height: 21px; color: #cacaca; }` +
            ` .main { color: #f9f9f9; font-weight: 700; }</style><p class="main">${html(line)}</p><p>${html(t('qNote'))}</p>`
    }

    const radioRow = (attr, value, checked, title, desc) =>
        `<button type="button" class="row" role="radio" aria-checked="${checked}" ${attr}="${value}" data-focus="${attr}-${value}">` +
        `<span class="text"><span class="title">${html(title)}</span>${desc ? `<span class="desc">${html(desc)}</span>` : ''}</span>${CHECK_ICON}</button>`
    const fact = (name, value, mood = '') => `<div class="fact"><span class="name">${html(name)}</span><span class="value ${mood}">${html(value)}</span></div>`

    function environmentSection() {
        let body
        if (!hq.checked) {
            body = `<p class="result">${html(t('envChecking'))}</p>`
        } else {
            const hdcp = hdcpAtLeast('2.2') ? '2.2' : hdcpAtLeast('1.0') ? '1.x' : t('envNone')
            const hdr = matchMedia('(dynamic-range: high)').matches
            const dolby = !!(hqCapability() && dolbySound())
            body = fact(t('envGpu'), gpuLabel()) +
                fact(t('envDrm'), hq.playReady ? t('envYes') : t('envNo'), hq.playReady ? 'ok' : 'bad') +
                fact(t('envHdcp'), hdcp, hdcpAtLeast('1.0') ? 'ok' : 'bad') +
                fact(t('envHevc'), hevcHdrDecodable() ? t('envYes') : t('envNo'), hevcHdrDecodable() ? 'ok' : 'bad') +
                fact(t('envHdr'), hdr ? t('on') : t('off'), hdr ? 'ok' : '') +
                fact('Dolby Digital Plus / Dolby Atmos', !hq.dolby ? t('envNo') : dolby ? t('on') : t('off'), dolby ? 'ok' : '') +
                `<p class="result">${html(t('envResult', { level: levelLabel(hqCapability()) }))}</p>`
            const block = !hqForced() && hqBlocked()
            const failed = block ? block.level : hqFailed() === 'fhd10' ? (hqFailures().uhd ? 'uhd' : null) : hqFailed()
            if (failed) body += `<p class="note warn">${html(t('envFailed', { level: HQ_PROFILES[failed].label }))}</p>`
            const tip = qualityTip()
            if (tip) body += `<p class="note">${html(tipText(tip))}</p>`
            const last = playbackStarts()[0]
            if (last) body += `<p class="note">${html(t('envLast', { res: `${last.height}p`, sec: last.seconds }))}</p>`
        }
        return `<section data-section="env"><h2 class="legend">${html(t('pageEnv'))}</h2>${body}` +
            `<button type="button" class="pill" data-action="recheck" data-focus="recheck" aria-disabled="${!hq.checked}">${html(t('envRecheck'))}</button></section>`
    }

    // Subtitle Styling stays in the player's own Subtitle Styling page (built from Disney+'s player components,
    // which only exist while the player is loaded); here it just says where to find it.
    function styleSection() {
        return `<section data-section="style"><h2 class="legend">${html(t('styleName'))}</h2><p class="note">${html(t('openHint'))}</p></section>`
    }

    function wideSection() {
        return `<section data-section="wide"><h2 class="legend">${html(t('wide'))}</h2><div role="radiogroup" aria-label="${html(t('wide'))}">` +
            radioRow('data-wide', 'on', settings.wide, t('on'), t('wideDesc')) + radioRow('data-wide', 'off', !settings.wide, t('off')) +
            '</div></section>'
    }

    function appSection() {
        const hosted = !!appState
        return `<section data-section="app"><h2 class="legend">Disney+ Desktop</h2>${fact('Disney+ Desktop', APP_VERSION)}` +
            (hosted
                ? `<button type="button" class="row" role="checkbox" aria-checked="${!!appState.autoUpdate}" data-action="autoUpdate" data-focus="autoUpdate">` +
                  `<span class="text"><span class="title">${html(t('autoUpdate'))}</span></span>${CHECK_ICON}</button>` +
                  `<button type="button" class="pill" data-action="checkUpdates" data-focus="checkUpdates">${html(t('checkUpdates'))}</button>`
                : '') +
            '</section>'
    }

    // Its own section, spaced like the others (a small heading right under the buttons was too close to them).
    function keysSection() {
        return `<section data-section="keys"><h2 class="legend">${html(t('shortcuts'))}</h2><p class="keys">${html(t('helpKeys'))}</p><p class="keys">${html(t('playerKeys'))}</p></section>`
    }

    function renderSettingsPage() {
        if (!pageRoot) return
        pageSignature = settingsPageState()
        const focused = pageRoot.activeElement && pageRoot.activeElement.dataset.focus
        pageHost.dir = uiDir()
        // Disney+'s font, which this page uses, draws "←" as an arrow to the right.
        const sections = (environmentSection() + styleSection() + wideSection() + appSection() + keysSection()).replace(/[←→↑↓]/g, '<span class="arrow">$&</span>')
        pageRoot.innerHTML = `<style>${PAGE_CSS}</style>` + sections
        if (focused) { const el = pageRoot.querySelector(`[data-focus="${CSS.escape(focused)}"]`); if (el) el.focus({ preventScroll: true }) }
        renderUsageNote()
    }

    // Typos in Disney+'s own wording on its Settings page, by our language table and the exact locale they
    // occur in. zh-TW "現省數據" (Save Data) is "節省數據" in Disney+'s own zh-HK and zh-Hans dictionaries.
    const DISNEY_TYPOS = [{ lang: 'zh-Hant', locales: /^zh-(hant|tw)$/, from: '現省數據', to: '節省數據' }]

    // Fix them in place in the text node React renders, so a later render of the same text keeps the fix
    // and a render with new text simply replaces it.
    function fixDisneyWording(column) {
        for (const typo of DISNEY_TYPOS) {
            if (lang() !== typo.lang || !typo.locales.test(locale())) continue
            for (const heading of column.querySelectorAll('fieldset h3')) {
                const node = heading.firstChild
                if (node && node.nodeType === Node.TEXT_NODE && node.nodeValue.trim() === typo.from) node.nodeValue = typo.to
            }
        }
    }

    function enhanceSettingsPage() {
        if (!onSettingsPage()) return
        const column = settingsPageColumn()
        if (!column) return
        safely(fixDisneyWording, column)
        if (!pageHost) buildSettingsPage()
        if (!usageHost) {
            usageHost = document.createElement('div')
            usageHost.className = 'dpd-usage-note'
            usageRoot = usageHost.attachShadow({ mode: 'open' })
        }
        if (column.lastElementChild !== pageHost) column.appendChild(pageHost)
        // Right under Disney+'s Data Usage options (before its Save button), following the choice as it is clicked.
        const usage = column.querySelector('fieldset')
        if (usage && usage.nextElementSibling !== usageHost) usage.after(usageHost)
        if (usage && !usage.__dpdWatched) {
            usage.__dpdWatched = true
            usage.addEventListener('change', () => safely(renderSettingsPage))
        }
        if (settingsPageState() !== pageSignature || !pageRoot.firstChild) renderSettingsPage()
        scrollToPendingSection()
    }

    // ------------------------------------------------------------------ more cards per row in wide windows
    //
    // Disney+ adds cards per row up to a 1440 px wide window; in wider ones the same few cards just keep growing. Its
    // rows and grids take the number of cards from a CSS variable in their element's inline style (the variable's name
    // changes with Disney+'s builds, so it is found by its value). In a wider window we raise that number, so the cards
    // keep the size they have at 1440 px. Disney+'s own code still counts its original number, so for the cards we add:
    //  • an arrow click moves by the whole visible page (Disney+ would move by its own number),
    //  • the right arrow is hidden when nothing is left to show,
    //  • the added cards on screen can be reached with Tab and by screen readers.

    const ROW_REFERENCE_WIDTH = 1440
    const ROWS = 'section[data-set-style] div[style*="--"]'
    const ROW_SHELF = '[data-testid="set-shelf"], [data-testid="hero-inline-set-shelf"]'
    const ROW_CARD = '[data-testid^="set-shelf-item"]'
    const rowInfo = new WeakMap() // row element → { name, kind, base: Disney+'s number, applied: ours, seen }
    // What a window is wider than the cards of a full-width row, by kind of row; measured again on every page.
    const rowMargin = { shelf: 135, grid: 135, inline: 462 }

    // { name, count, kind } of the element's cards-per-row variable, or null when it is something else.
    function rowVariable(el) {
        const names = [...el.style].filter((n) => n.startsWith('--'))
        const values = names.map((n) => el.style.getPropertyValue(n).trim())
        if (!/^\d{1,2}$/.test(values[0] || '')) return null
        const grid = el.dataset.testid === 'set-grid'
        if (!grid && !/^\([\d.]+ \/ [\d.]+\)$/.test(values[1] || '')) return null
        return { name: names[0], count: Number(values[0]), kind: grid ? 'grid' : names.length > 2 ? 'inline' : 'shelf' }
    }

    function cardsPerRow(info, el) {
        if (innerWidth <= ROW_REFERENCE_WIDTH) return info.base
        const atReference = ROW_REFERENCE_WIDTH - rowMargin[info.kind]
        if (atReference < 600) return info.base // not a row across the window
        // A little slack, so a card may be up to about 1% smaller rather than one fewer per row.
        let count = Math.floor(info.base * (innerWidth - rowMargin[info.kind]) / atReference + 0.12)
        if (info.kind !== 'grid') {
            // Disney+'s endless rows repeat the first cards after the last one, two of its own pages of them: never show
            // more than that, nor a card and its repeat side by side.
            count = Math.min(count, info.base * 2 - 1)
            if (el.querySelector('[data-testid="set-shelf-item-clone"]'))
                count = Math.min(count, el.querySelectorAll(`${ROW_CARD}:not([data-testid="set-shelf-item-clone"])`).length)
        }
        return Math.max(info.base, count)
    }

    // measure: only from the tick. A new row is fitted before it is first drawn, without measuring it, or Disney+'s
    // width transition would run.
    function fitRow(el, measure) {
        const found = rowVariable(el)
        if (!found) return
        const set = el.closest('section[data-set-style]').dataset.setStyle
        if (set === 'brand') return // as many cards as there are brands
        let info = rowInfo.get(el)
        if (!info || found.count !== info.applied) { // new, or Disney+ changed its own number (window resized)
            info = { ...found, base: found.count, applied: found.count, seen: '' }
            rowInfo.set(el, info)
        }
        if (measure && el.offsetWidth) {
            const margin = innerWidth - el.offsetWidth + (info.kind === 'shelf' ? 130 : info.kind === 'grid' ? -2 : 0)
            if (margin > 0 && margin < innerWidth) rowMargin[info.kind] = margin
        }
        const count = cardsPerRow(info, el)
        if (count !== info.applied) {
            info.applied = count
            el.style.setProperty(info.name, String(count))
        }
        if (measure && info.kind !== 'grid') refreshRow(el, info)
    }

    function refreshRow(el, info) {
        const shelf = el.querySelector(ROW_SHELF)
        const box = el.getBoundingClientRect()
        if (!shelf || !box.width || box.bottom < 0 || box.top > innerHeight) return
        const seen = [shelf.scrollLeft, info.applied, shelf.childElementCount, innerWidth].join()
        if (seen === info.seen) return
        info.seen = seen
        const raised = info.applied > info.base
        const left = shelf.scrollWidth - shelf.clientWidth - Math.abs(shelf.scrollLeft)
        const atEnd = raised && left < 2 && !shelf.querySelector('[data-testid="set-shelf-item-clone"]')
        const next = el.querySelector(':scope > [data-testid="arrow-right"]')
        if (next) next.style.visibility = atEnd ? 'hidden' : ''
        const area = shelf.getBoundingClientRect()
        for (const card of shelf.querySelectorAll(ROW_CARD)) {
            const r = card.getBoundingClientRect()
            const middle = r.left + r.width / 2
            // The outer cards only peek in at the window's edges.
            const shown = raised && r.width > 0 && middle > area.left + r.width / 2 && middle < area.right - r.width / 2
            const links = [...card.querySelectorAll('a[data-item-id]')]
            if (shown && (card.getAttribute('aria-hidden') === 'true' || links.some((a) => a.tabIndex < 0))) {
                card.setAttribute('aria-hidden', 'false')
                card.dataset.dpdShown = ''
                for (const a of links) a.tabIndex = 0
            } else if (!shown && 'dpdShown' in card.dataset) {
                delete card.dataset.dpdShown
                card.setAttribute('aria-hidden', 'true')
                for (const a of links) a.tabIndex = -1
            }
        }
    }

    // Move by one visible page, with Disney+'s own timing. At the end of an endless row Disney+ jumps back by the length
    // of the row while it scrolls (the repeated cards look the same), which moves our position along.
    const ROW_PAGE_MS = 900
    let rowMove = null

    function pageRow(shelf, count, forward) {
        if (rowMove) rowMove.finish()
        const card = shelf.querySelector(ROW_CARD)
        const width = card ? card.getBoundingClientRect().width : 0
        if (!width) return
        const sign = getComputedStyle(shelf).direction === 'rtl' ? -1 : 1
        const endless = !!shelf.querySelector('[data-testid="set-shelf-item-clone"]')
        const from = Math.abs(shelf.scrollLeft)
        let to = Math.round(from / width) * width + (forward ? count : -count) * width
        if (!endless || !forward) to = Math.min(Math.max(0, to), shelf.scrollWidth - shelf.clientWidth)
        const start = performance.now()
        let jumped = 0
        let last = from
        const at = (position) => {
            const now = Math.abs(shelf.scrollLeft)
            if (Math.abs(now - last) > width / 2) jumped += now - last
            shelf.scrollLeft = sign * (position + jumped)
            last = Math.abs(shelf.scrollLeft)
        }
        const move = rowMove = {
            finish() { rowMove = null; at(to) },
        }
        const frame = (now) => {
            if (rowMove !== move) return
            const part = Math.min(1, Math.max(0, (now - start) / ROW_PAGE_MS))
            if (part >= 1 || !shelf.isConnected) { move.finish(); return }
            at(from + (to - from) * (1 - (1 - part) ** 3))
            requestAnimationFrame(frame)
        }
        requestAnimationFrame(frame)
    }

    addEventListener('click', (e) => {
        const arrow = e.target instanceof Element && e.target.closest('[data-testid="arrow-left"], [data-testid="arrow-right"]')
        const info = arrow && rowInfo.get(arrow.parentElement)
        if (!info || info.kind !== 'shelf' || info.applied <= info.base || arrow.getAttribute('aria-disabled') === 'true') return
        const shelf = arrow.parentElement.querySelector(ROW_SHELF)
        if (!shelf) return
        e.preventDefault()
        e.stopImmediatePropagation()
        safely(pageRow, shelf, info.applied, arrow.dataset.testid === 'arrow-right')
    }, true)

    document.addEventListener('scroll', (e) => {
        const el = e.target instanceof Element && e.target.matches(ROW_SHELF) && e.target.closest('div[style*="--"]')
        const info = el && rowInfo.get(el)
        if (!info || info.waiting) return
        info.waiting = setTimeout(() => { info.waiting = 0; safely(refreshRow, el, info) }, 150)
    }, { capture: true, passive: true })

    function fitRows(root, measure) {
        if (root.matches && root.matches(ROWS)) safely(fitRow, root, measure)
        for (const el of root.querySelectorAll(ROWS)) safely(fitRow, el, measure)
    }

    new MutationObserver((changes) => {
        if (innerWidth <= ROW_REFERENCE_WIDTH || inPlayer()) return
        for (const change of changes)
            for (const node of change.addedNodes) if (node.nodeType === Node.ELEMENT_NODE) fitRows(node, false)
    }).observe(document, { childList: true, subtree: true })

    // ------------------------------------------------------------------ info card on hover
    //
    // Resting the pointer on a title's card shows its synopsis, year, running time or seasons, genres, rating, director
    // and cast beside it. All of it comes from Disney+: what the page has already loaded at once, the season count and
    // the people from the title's details, asked for only now and kept.

    const INFO_DELAY_MS = 500
    const INFO_CSS = `
:host { position: fixed; z-index: 2147483000; width: 350px; pointer-events: none; opacity: 0; transition: opacity .14s ease; }
:host([data-shown]) { opacity: 1; }
* { box-sizing: border-box; margin: 0; }
.card { padding: 18px 20px 20px; border: 1px solid rgba(255,255,255,.14); border-radius: 10px; background: #1b1c23; color: #f9f9f9;
  box-shadow: 0 12px 36px rgba(0,0,0,.6); }
h3 { font-size: 18px; line-height: 25px; font-weight: 700; }
p { font-size: 14px; line-height: 21px; }
.meta { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 8px; margin-top: 8px; color: #cacaca; }
.rating { padding: 0 6px; border-radius: 4px; background: rgba(255,255,255,.16); color: #f9f9f9; font-size: 12px; font-weight: 700; line-height: 19px; }
.genres { margin-top: 4px; color: #cacaca; }
.episode { margin-top: 12px; font-weight: 700; }
.about { margin-top: 12px; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 7; overflow: hidden; white-space: pre-line; }
.episode + .about { margin-top: 4px; }
.people { margin-top: 12px; }
.people p { color: #cacaca; }
.people p + p { margin-top: 4px; }
.people b { color: #f9f9f9; font-weight: 600; }`

    let infoHost = null
    let infoRoot = null
    let infoCard = null // the Disney+ card the pointer is on
    let infoTimer = 0

    function runtimeText(ms) {
        const minutes = Math.max(1, Math.round(ms / 60000))
        const h = Math.floor(minutes / 60)
        return h ? t('runtimeHours', { h, m: minutes % 60 }) : t('runtimeMinutes', { m: minutes })
    }

    const listText = (names) => names.join(t('listComma'))

    function renderInfo(info, details) {
        const years = info.endYear && info.endYear !== info.year ? `${info.year} – ${info.endYear}` : info.year
        const length = info.runtimeMs ? runtimeText(info.runtimeMs) : info.seasons || (details && details.seasons) || ''
        const facts = [years, length].filter(Boolean).map(html).join(' • ')
        infoRoot.innerHTML = `<style>${INFO_CSS}</style><div class="card"><h3>${html(info.title)}</h3>` +
            (info.rating || facts ? `<p class="meta">${info.rating ? `<span class="rating">${html(info.rating)}</span>` : ''}<span>${facts}</span></p>` : '') +
            (info.genres.length ? `<p class="genres">${html(listText(info.genres))}</p>` : '') +
            (info.episode ? `<p class="episode">${html(info.episode)}</p>` : '') +
            (info.description ? `<p class="about">${html(info.description)}</p>` : '') +
            (details && details.credits.length
                ? `<div class="people">${details.credits.slice(0, 3).map((c) => `<p>${html(c.heading)} <b>${html(listText(c.names.slice(0, 6)))}</b></p>`).join('')}</div>`
                : '') + '</div>'
    }

    // Beside the card, on the side with more room, and inside the window.
    function placeInfo() {
        const r = infoCard.getBoundingClientRect()
        const w = infoHost.offsetWidth
        const h = infoHost.offsetHeight
        const after = innerWidth - r.right
        let left = after >= w + 20 || after >= r.left ? r.right + 8 : r.left - w - 8
        left = Math.min(Math.max(12, left), innerWidth - w - 12)
        const top = Math.max(12, Math.min(r.top + 10, innerHeight - h - 12))
        infoHost.style.left = `${Math.round(left)}px`
        infoHost.style.top = `${Math.round(top)}px`
    }

    function showInfo(card, info) {
        if (card !== infoCard || !card.isConnected || inPlayer() || document.visibilityState !== 'visible') return
        if (!infoHost) {
            infoHost = document.createElement('div')
            infoHost.className = 'dpd-info'
            infoHost.setAttribute('aria-hidden', 'true') // the card's own label and its details page say the same
            infoRoot = infoHost.attachShadow({ mode: 'open' })
        }
        if (!infoHost.isConnected) document.body.appendChild(infoHost)
        infoHost.dir = uiDir()
        renderInfo(info, null)
        placeInfo()
        infoHost.setAttribute('data-shown', '')
        loadTitleDetails(info.entity).then((details) => {
            if (!details || card !== infoCard || !infoHost.hasAttribute('data-shown')) return
            renderInfo(info, details)
            placeInfo()
        })
    }

    function hideInfo() {
        clearTimeout(infoTimer)
        infoCard = null
        if (infoHost) infoHost.removeAttribute('data-shown')
    }

    // The card under the mouse (with or without an info card) and where the mouse is.
    let hoveredCard = null
    let pointer = null
    let settleTimer = 0
    const INFO_SETTLE_MS = 150
    const cardAt = (el) => (el instanceof Element && el.closest('a[data-item-id], [data-testid="cw-set-item-metadata"]')) || null

    function hoverCard(card) {
        if (card === hoveredCard) return
        hoveredCard = card
        hideInfo()
        if (!card || inPlayer()) return
        // "Continue watching" has the title's text in a second link under its picture.
        const picture = card.dataset.itemId ? card : card.parentElement && card.parentElement.querySelector('a[data-item-id]')
        const info = picture && titles.get(picture.dataset.itemId)
        // Not for the large pictures at the top of the home page, which say all this themselves.
        if (!info || card.closest('[data-set-style="hero_carousel"]') || card.offsetWidth > innerWidth / 2) return
        infoCard = card
        infoTimer = setTimeout(() => safely(showInfo, card, info), INFO_DELAY_MS)
    }

    // Hides the info card. The card under the mouse gets it again when the mouse moves or, with `settle`, once scrolling
    // has stopped (the mouse often rests on a card while the page scrolls under it).
    function dismissInfo(settle) {
        hideInfo()
        hoveredCard = null
        clearTimeout(settleTimer)
        if (settle) settleTimer = setTimeout(() => {
            if (pointer && !inPlayer()) safely(hoverCard, cardAt(document.elementFromPoint(pointer.x, pointer.y)))
        }, INFO_SETTLE_MS)
    }

    const trackPointer = (e) => {
        if (e.pointerType !== 'mouse') return
        pointer = { x: e.clientX, y: e.clientY }
        hoverCard(cardAt(e.target))
    }
    addEventListener('pointerover', trackPointer, true)
    addEventListener('pointermove', trackPointer, { capture: true, passive: true })
    // Only scrolling that moves the card under the mouse counts. The carousel at the top of the home page turns by itself
    // every few seconds, even when it's out of view, and used to hide the info card or keep it from showing.
    addEventListener('scroll', (e) => {
        if (e.target === document || (hoveredCard && e.target instanceof Node && e.target.contains(hoveredCard))) dismissInfo(true)
    }, { capture: true, passive: true })
    addEventListener('wheel', () => dismissInfo(true), { capture: true, passive: true })
    for (const type of ['pointerdown', 'keydown']) addEventListener(type, () => dismissInfo(false), { capture: true, passive: true })
    // The window losing focus (not an element inside it, which Disney+ moves around by itself).
    addEventListener('blur', (e) => { if (e.target === window) dismissInfo(false) }, true)
    document.addEventListener('mouseleave', () => { pointer = null; dismissInfo(false) })

    // ------------------------------------------------------------------ list tools
    //
    // Above the watchlist, the search results and the movie and series categories: type, genre, year, order and a box to
    // find a title in the list. The grid stays Disney+'s own: its cards are only hidden or moved with CSS. A choice needs
    // the whole list, so while one is active the rest of it is loaded the way scrolling to its end loads it.

    const LIST_GRID = '[data-testid="set-grid"]'
    const LIST_SPY = 'grid-pagination-spy' // Disney+ loads the next part when this card (the last one) comes near the window
    const LIST_STALLED_MS = 10000
    const LIST_CSS = `${MENU_CSS}
:host { display: block; margin: -8px 0 14px; color: #f9f9f9; }
* { box-sizing: border-box; }
[hidden] { display: none !important; }
.tools { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; font-size: 15px; line-height: 20px; }
.find, .clear { height: 42px; border: 1px solid rgba(255,255,255,.1); border-radius: 21px; background-color: #26272d; color: #f9f9f9;
  font: inherit; font-weight: 700; transition: background-color .15s; }
.find { display: flex; align-items: center; width: 270px; padding: 0 6px 0 14px; gap: 8px; cursor: text; }
.find svg { flex: none; width: 18px; height: 18px; }
input { flex: 1; min-width: 0; height: 38px; padding: 0; border: 0; background: none; color: inherit; font: inherit; outline: none; text-overflow: ellipsis; }
input::placeholder { color: #cacaca; opacity: 1; font-weight: 400; }
input::-webkit-search-cancel-button { filter: invert(1) grayscale(1); cursor: pointer; }
.find:hover, select:hover, .clear:hover { background-color: #3a3b43; }
select[data-on] { background-color: #f9f9f9; color: #16171d; border-color: #f9f9f9;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='M2 4l4 4 4-4' fill='none' stroke='%2316171d' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E"); }
.find:focus-within, select:focus-visible, .clear:focus-visible { outline: 2px solid #ffffff; outline-offset: 2px; }
.state { display: flex; align-items: center; gap: 10px; padding-inline-start: 6px; color: #cacaca; font-variant-numeric: tabular-nums; }
.busy { width: 18px; height: 18px; border: 2px solid rgba(255,255,255,.25); border-top-color: #f9f9f9; border-radius: 50%; animation: turn .8s linear infinite; }
@keyframes turn { to { transform: rotate(1turn); } }
.clear { padding: 0 18px; cursor: pointer; background-color: transparent; border-color: rgba(255,255,255,.6); }
.none { margin: 46px 0 60px; font-size: 18px; line-height: 26px; text-align: center; color: #cacaca; }`

    let listHost = null
    let listRoot = null
    let listPage = ''       // the kind of page the tools are on
    let listThere = 0       // when the page last had a list
    let listSeen = ''       // what the grid was last arranged for
    let listArranged = null // the grid with our CSS on its cards
    let listFirst = { id: '', since: 0 }    // the list's first card, to notice a new list
    let listParts = { count: 0, since: 0 }  // cards loaded so far, to notice when loading stops
    const listWords = {}    // text in the box by kind of page: not saved

    function listKind() {
        const page = (/\/browse\/([^/?#]+)/.exec(location.pathname) || [])[1]
        if (!page || inPlayer() || page.startsWith('entity-')) return ''
        return LIST_KINDS.includes(page) ? page : 'other'
    }

    // Compare without case, accents and full-width forms.
    const plainText = (s) => String(s).normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()

    const inYear = (year, wanted) => (wanted.endsWith('s') ? String(year).slice(0, 3) === wanted.slice(0, 3) : String(year) === wanted)

    function saveListChoice(kind, choice) {
        settings.lists = sanitizeLists({ ...settings.lists, [kind]: choice })
        post({ settings })
        checkList()
    }

    function buildListTools() {
        listHost = document.createElement('div')
        listHost.className = 'dpd-list'
        listRoot = listHost.attachShadow({ mode: 'open' })
        listRoot.innerHTML = `<style>${LIST_CSS}</style><div class="tools" role="group">
<label class="find"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M15.5 15.5L21 21" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg><input type="search" autocomplete="off" spellcheck="false" maxlength="60"></label>
<select data-part="type"></select><select data-part="genre"></select><select data-part="year"></select><select data-part="sort"></select>
<span class="state" role="status"><span class="busy" hidden></span><span class="count"></span></span><button class="clear" type="button"></button></div><p class="none" hidden></p>`
        listRoot.addEventListener('change', (e) => {
            const part = e.target.dataset.part
            if (part) saveListChoice(listPage, { ...settings.lists[listPage], [part]: e.target.value })
        })
        listRoot.querySelector('input').addEventListener('input', (e) => { listWords[listPage] = e.target.value; safely(checkList) })
        listRoot.querySelector('.clear').addEventListener('click', () => {
            listWords[listPage] = ''
            saveListChoice(listPage, null)
            listRoot.querySelector('select:not([hidden])').focus({ preventScroll: true })
        })
        // Keys typed here are not for the page.
        for (const type of ['keydown', 'keyup', 'keypress']) listHost.addEventListener(type, (e) => e.stopPropagation())
    }

    // options: [value, text, class]. Returns false when they could not be changed because the menu is open.
    function setListOptions(part, options, value) {
        const select = listRoot.querySelector(`[data-part="${part}"]`)
        const next = JSON.stringify(options)
        let current = true
        if (select.dataset.options !== next) {
            let open = false
            try { open = select.matches(':open') } catch (_) { }
            if (open) current = false
            else {
                select.dataset.options = next
                select.innerHTML = options.map(([v, text, type]) => `<option value="${html(v)}"${type ? ` class="${type}"` : ''}>${html(text)}</option>`).join('')
            }
        }
        if (current && select.value !== value) select.value = value
        select.toggleAttribute('data-on', !!value)
        select.hidden = options.length < 2
        select.setAttribute('aria-label', part === 'sort' ? t('sortBy') : options[0][1])
        return current
    }

    function checkList() {
        const kind = listKind()
        const grid = kind && document.querySelector(LIST_GRID)
        if (!grid) {
            // Between two categories the list is gone for a moment: the tools stay where they are.
            const waiting = kind === listPage && Date.now() - listThere < 4000 && !document.querySelector('[data-testid="empty-state-view"], section[data-set-style] a')
            if (listHost && listHost.isConnected && !waiting) listHost.remove()
            return
        }
        listThere = Date.now()
        const links = [...grid.querySelectorAll('a[data-item-id]')]
        const list = lists.get((grid.closest('[data-set-id]') || grid).dataset.setId) || { total: links.length, more: false }
        const now = Date.now()
        const first = links.length ? links[0].dataset.itemId : ''
        if (first !== listFirst.id) { listFirst = { id: first, since: now }; listParts = { count: 0, since: now } }
        if (links.length !== listParts.count) listParts = { count: links.length, since: now }
        const choice = { ...settings.lists[kind] }
        const words = kind === 'search' ? '' : (listWords[kind] || '').trim() // the search page has Disney+'s own box
        const chosen = !!words || Object.keys(choice).length > 0
        // Search results change with every letter: load the rest once they stay.
        const load = chosen && list.more && now - listParts.since < LIST_STALLED_MS && (kind !== 'search' || now - listFirst.since > 600)
        const seen = [kind, lang(), list.total, list.more, load, JSON.stringify(choice), words, links.map((a) => a.dataset.itemId)].join('|')
        const set = grid.closest('[data-testid="set"]') || grid.closest('section')
        if (seen === listSeen && listArranged === grid && (!listHost || listHost.nextElementSibling === set || !listHost.isConnected)) return

        const items = [...grid.children].map((cell, place) => {
            const a = cell.querySelector('a[data-item-id]')
            const info = a && titles.get(a.dataset.itemId)
            return { cell, place, card: !!a, info: info || { genres: [] }, title: info ? info.title : (a && a.getAttribute('aria-label')) || '' }
        })
        const cards = items.filter((i) => i.card)
        const genres = [...new Set(cards.flatMap((i) => i.info.genres))].sort((a, b) => a.localeCompare(b, locale()))
        const years = [...new Set(cards.map((i) => String(i.info.year || '')).filter((y) => /^\d{4}$/.test(y)))].sort().reverse()
        const kinds = ['movie', 'series'].filter((k) => cards.some((i) => i.info.kind === k))
        if (!list.more) { // a remembered choice that this list doesn't offer
            if (choice.genre && !genres.includes(choice.genre)) delete choice.genre
            if (choice.year && !years.some((y) => inYear(y, choice.year))) delete choice.year
            if (choice.type && kinds.length < 2) delete choice.type
        }
        if (choice.sort === 'back' && kind !== 'watchlist') delete choice.sort
        const filtered = !!(words || choice.type || choice.genre || choice.year)
        if (cards.length < 2 && !chosen) { if (listHost) listHost.remove(); return }

        if (!listHost) buildListTools()
        if (listHost.nextElementSibling !== set) set.parentElement.insertBefore(listHost, set)
        listPage = kind
        listHost.dir = uiDir()
        const yearOptions = []
        for (const y of years) {
            const decade = y.slice(0, 3)
            if (!yearOptions.some(([v]) => v === `${decade}0s`)) yearOptions.push([`${decade}0s`, `${decade}0–${decade}9`])
            yearOptions.push([y, y, 'part'])
        }
        const current = [
            setListOptions('type', [['', t('anyType')], ...(kinds.length > 1 || choice.type ? [['movie', t('typeMovies')], ['series', t('typeSeries')]] : [])], choice.type || ''),
            setListOptions('genre', [['', t('anyGenre')], ...genres.map((g) => [g, g])], choice.genre || ''),
            setListOptions('year', [['', t('anyYear')], ...yearOptions], choice.year || ''),
            setListOptions('sort', [['', t(kind === 'watchlist' ? 'sortAdded' : 'sortDefault')], ...(kind === 'watchlist' ? [['back', t('sortAddedBack')]] : []),
                ['title', t('sortTitle')], ['newest', t('sortNewest')], ['oldest', t('sortOldest')]], choice.sort || ''),
        ].every(Boolean)
        const find = listRoot.querySelector('input')
        find.parentElement.hidden = kind === 'search'
        find.placeholder = t('findInList')
        find.setAttribute('aria-label', t('findInList'))
        if (find.value.trim() !== words) find.value = words
        listRoot.querySelector('.tools').setAttribute('aria-label', t('sortBy'))
        const clear = listRoot.querySelector('.clear')
        clear.textContent = t('listClear')
        clear.hidden = !filtered && !choice.sort

        const wanted = plainText(words).split(/\s+/).filter(Boolean)
        const shown = cards.filter(({ info, title }) => (!choice.type || info.kind === choice.type) &&
            (!choice.genre || info.genres.includes(choice.genre)) && (!choice.year || inYear(info.year, choice.year)) &&
            (!wanted.length || wanted.every((w) => plainText(title).includes(w))))
        listRoot.querySelector('.busy').hidden = !load
        listRoot.querySelector('.count').textContent = filtered ? `${shown.length} / ${load ? cards.length : Math.max(list.more ? 0 : list.total, cards.length)}` : ''
        const none = listRoot.querySelector('.none')
        none.textContent = t('listNone')
        none.hidden = load || shown.length > 0
        arrangeCards(grid, items, new Set(shown), choice.sort, load)
        listArranged = grid
        listSeen = current ? seen : ''
    }

    // Hide and order the grid's cards.
    function arrangeCards(grid, items, shown, sort, load) {
        const order = new Map()
        if (sort) {
            const names = new Intl.Collator(locale(), { numeric: true, ignorePunctuation: true, sensitivity: 'base' })
            const year = (i) => Number(i.info.year) || (sort === 'newest' ? -Infinity : Infinity) // unknown years go last
            const by = {
                back: (a, b) => b.place - a.place,
                title: (a, b) => names.compare(a.title, b.title) || a.place - b.place,
                newest: (a, b) => (year(a) === year(b) ? a.place - b.place : year(b) - year(a)),
                oldest: (a, b) => (year(a) === year(b) ? a.place - b.place : year(a) - year(b)),
            }[sort]
            ;[...shown].sort(by).forEach((item, n) => order.set(item, n))
        }
        for (const item of items) {
            const style = item.cell.style
            // While more is to be loaded, Disney+'s last card waits in the window's corner, which makes Disney+ load it.
            const spy = load && item.cell.dataset.testid === LIST_SPY
            const values = {
                display: shown.has(item) || spy || !item.card ? '' : 'none',
                order: spy || !order.size ? '' : String(order.has(item) ? order.get(item) : items.length),
                position: spy ? 'fixed' : '', inset: spy ? '0 auto auto 0' : '', width: spy ? '1px' : '', height: spy ? '1px' : '',
                overflow: spy ? 'hidden' : '', opacity: spy ? '0' : '', 'pointer-events': spy ? 'none' : '',
            }
            for (const [name, value] of Object.entries(values)) if (value) style.setProperty(name, value); else if (style.length) style.removeProperty(name)
        }
        grid.style.setProperty('reading-flow', sort ? 'grid-order' : 'normal') // Tab follows the order on screen
        // Cards still change places while a sorted list is loading: don't let a click hit the wrong one.
        grid.style.opacity = sort && load ? '.35' : ''
        grid.style.pointerEvents = sort && load ? 'none' : ''
    }

    new MutationObserver((changes) => {
        if (inPlayer()) return
        const grid = (node) => node.nodeType === Node.ELEMENT_NODE && (node.matches(LIST_GRID) || !!node.querySelector(LIST_GRID))
        if (changes.some((c) => (c.target.nodeType === Node.ELEMENT_NODE && c.target.matches(LIST_GRID)) || [...c.addedNodes].some(grid))) safely(checkList)
    }).observe(document, { childList: true, subtree: true })

    // ------------------------------------------------------------------ state changes

    // Each feature runs on its own, so a failure in one (e.g. after a Disney+ update) never stops the others.
    function safely(fn, ...args) {
        try { fn(...args) } catch (e) { console.warn('[Disney+ Desktop]', fn.name, e) }
    }

    function tick() {
        safely(() => { if (sheetLang !== lang()) refreshSubtitleSheet() })
        let roots = [document]
        safely(() => { roots = collectRoots() })
        for (const root of roots) {
            safely(adoptSheet, root, sheet)
            safely(watchSubtitles, root)
            safely(markSubtitleBoxes, root)
            safely(watchDialogs, root)
            safely(enhanceDialog, root)
            safely(enhanceControls, root)
        }
        safely(applyWide, roots)
        safely(applySpeed)
        safely(checkPlayerPanel)
        safely(prunePointerHoles)
        safely(watchSessionLog)
        safely(enhanceSettingsPage)
        if (!inPlayer()) safely(fitRows, document, true)
        safely(checkList)
        // Disney+ sometimes draws a card again: look at what is under the mouse now.
        if (hoveredCard && (!hoveredCard.isConnected || inPlayer())) dismissInfo(!inPlayer())
    }

    function commit() {
        refreshSubtitleSheet()
        tick()
        renderStyleForms()
        safely(renderSettingsPage)
        post({ settings })
        post({ state: { wide: settings.wide } })
    }

    function toggleWide() {
        settings.wide = !settings.wide
        commit()
        if (!settings.wide) toast(t('wideOff'))
        else if (!lastVideo) toast(t('wideOnLater'))
        else if (lastScale > 1) toast(t('wideOn', { scale: lastScale.toFixed(2) }))
        else toast(t('wideOnNoZoom'))
    }

    // ------------------------------------------------------------------ hotkeys & lifecycle

    addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && isPlayerPanelOpen()) {
            if (menuOpen(openPanel.root)) return // Escape closes the season menu first
            e.preventDefault()
            e.stopImmediatePropagation()
            closePlayerPanel()
            return
        }
        let cmd = null
        const plain = !e.ctrlKey && !e.altKey && !e.shiftKey && !e.metaKey
        if (plain && e.key === 'F11') cmd = 'fullscreen'
        else if (plain && e.key === 'F1') cmd = 'help'
        else if (e.ctrlKey && e.shiftKey && !e.altKey && !e.metaKey) {
            if (e.code === 'KeyW') cmd = 'wide'
            else if (e.code === 'KeyS') cmd = 'settings'
        }
        if (!cmd) return
        e.preventDefault()
        e.stopImmediatePropagation()
        if (!e.repeat) post({ cmd })
    }, true)

    addEventListener('resize', tick)

    // Entering fullscreen puts the player on top of the top layer; lift our overlays back above it.
    document.addEventListener('fullscreenchange', () => {
        if (toastEl && toastEl.matches(':popover-open')) bringToTop(toastEl)
        if (openPanel) replacePlayerPanel()
        tick()
    })

    Object.defineProperty(window, '__dpd', {
        value: Object.freeze({
            toast,
            showHelp,
            toggleSettings,
            toggleWide,
            openSettingsPage,
            reportGpuCrash,
            checkEnvironment: () => { checkHqSupport() },
            hardwareDrmKnown: () => hardwareDrmKnown(),
            displayChanged,
            enterFullscreen: () => { const box = !document.fullscreenElement && playerBox(); if (box) box.requestFullscreen().catch(() => { }) },
            soundOutput: (output) => { hq.output = String(output); soundAnswered() },
            // The host app reports its own settings (e.g. auto update toggled from the window menu).
            setAppState: (state) => { if (state && typeof state === 'object') { appState = { ...(appState || {}), ...state }; safely(renderSettingsPage) } },
            getSettings: () => ({ ...settings }),
            getSpeed: () => speed,
            qualityInfo: () => ({
                appVersion: APP_VERSION,
                dataUsage: dataUsage(), checked: hq.checked,
                hardwarePlayReady: hq.playReady, drmError: hq.drmError, browserRestarts: (appState && appState.browserRestarts) || 0,
                hdcp: { ...hq.hdcp }, capability: hqCapability(),
                nextSession: hqPlan(), activeSession: hq.active, playerCappedQuality: hq.restricted,
                steppedDownFrom: hqFailed(), failures: hqFailures(), blocked: hqBlocked(), hevcBlocked: hevcBlocked(), tip: qualityTip(),
                dolby: { decodable: hq.dolby, output: hq.output, next: dolbySound(), session: hq.active ? hq.sound : null, off: soundOff(), trial: soundTrial() }, playerSdk: { scripts: sdkScripts.map((s) => s.url.split("/").slice(-4, -2).join("/")), problem: sdkProblem, reported: sdkReported },
                language: `${locale()} → ${lang()}`,
                playbackStarts: playbackStarts(),
                currentSession: hq.diag ? { ...hq.diag, started: undefined, licenceSessions: hq.licences.length } : null,
                playerError: lastPlayerError(),
                playing: lastVideo ? `${lastVideo.videoWidth}x${lastVideo.videoHeight}` : null,
                environment: {
                    gpu: gpuOnce(),
                    screen: `${Math.round(screen.width * devicePixelRatio)}x${Math.round(screen.height * devicePixelRatio)}`,
                    hdrDisplay: matchMedia('(dynamic-range: high)').matches,
                    hevcMain: decodable('hvc1.1.6.L150.90'), hevcMain10: decodable('hvc1.2.4.L153.90'), hevc1080pDrm: hq.hevcDrm,
                    intelGraphics: (appState && appState.intelGraphics) || '',
                    screenCard: screenCard(), startCard: (appState && appState.startCard) || '',
                },
            }),
        }),
    })

    setInterval(tick, 500)
    safely(refreshSubtitleSheet)
    safely(adoptSheet, document, sheet)
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tick, { once: true })
    else tick()
    post({ state: { wide: settings.wide } })
})()
