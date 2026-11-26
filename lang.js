// 表示する言語を選ぶ（日本語・英語・韓国語・繁體中文。D-213・Q-473）。原本は非公開リポジトリにある。ここは直接編集しない
// 優先順: URL の #ja・#en・#ko・#zh-Hant（アプリ・他のページからのリンク）> 節の #ja-…・#zh-Hant-…（言語を 1 ページに持つページ）
// > 覚えた言語（言語のメニューで選んだ言語と、言語を 1 ページに持つページからヘルプへ移ったときに出ていた言語）
// > ブラウザの言語（アプリの「OS に従う」と同じ規則。Q-457）> 英語。
// <head> の最後で読み、本文を描く前に決める（ちらつかせない）。
// - 言語を 1 ページに持つページ（<html data-bilingual>）: [data-l] の要素のうち、選んだ言語のものだけを出す
// - 言語ごとに別のページ（ヘルプ）: 選んだ言語が違えば、<link rel="alternate" hreflang> のページへ移る
(function () {
  var KEY = "jotteo-lang";
  var LANGS = ["ja", "en", "ko", "zh-Hant"];
  var root = document.documentElement;
  var bilingual = root.hasAttribute("data-bilingual");

  // "zh-hant" なども受け、決まった書き方（"zh-Hant"）に直す。知らない値は null
  function known(v) {
    var lower = String(v || "").toLowerCase();
    for (var i = 0; i < LANGS.length; i++) {
      if (LANGS[i].toLowerCase() === lower) return LANGS[i];
    }
    return null;
  }
  function load() {
    try {
      return known(localStorage.getItem(KEY));
    } catch (e) {
      return null;
    }
  }
  function save(lang) {
    try {
      localStorage.setItem(KEY, lang);
    } catch (e) {}
  }
  // BCP 47 のタグ 1 つを 4 言語に当てる。当たらなければ null（次の言語を見る）。
  // 中国語は、文字の種類が Hant か、文字の種類がなく地域が TW・HK・MO のときだけ繁體中文にする
  // （簡体字の人に繁体字を出さない。アプリの解決と同じ。spec 18 §2.2）
  function languageOfTag(tag) {
    var parts = String(tag || "").toLowerCase().replace(/_/g, "-").split("-");
    var primary = parts[0];
    if (primary === "ja" || primary === "en" || primary === "ko") return primary;
    if (primary !== "zh") return null;
    var script = null;
    var region = null;
    for (var i = 1; i < parts.length; i++) {
      var p = parts[i];
      if (script === null && region === null && /^[a-z]{4}$/.test(p)) script = p;
      else if (region === null && /^([a-z]{2}|[0-9]{3})$/.test(p)) region = p;
      else break;
    }
    if (script !== null) return script === "hant" ? "zh-Hant" : null;
    return region === "tw" || region === "hk" || region === "mo" ? "zh-Hant" : null;
  }
  // 言語の一覧を上から見て、最初に当たったもの。どれでもなければ英語
  function fromList(list) {
    for (var i = 0; i < list.length; i++) {
      var lang = languageOfTag(list[i]);
      if (lang) return lang;
    }
    return "en";
  }
  function fromBrowser() {
    return fromList(navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""]);
  }
  function alternate(lang) {
    var links = document.querySelectorAll('link[rel="alternate"][hreflang]');
    for (var i = 0; i < links.length; i++) {
      if (known(links[i].getAttribute("hreflang")) === lang) return links[i].getAttribute("href");
    }
    return null;
  }
  function apply(lang) {
    root.setAttribute("data-lang", lang);
    root.lang = lang;
    var title = root.getAttribute("data-title-" + lang.toLowerCase());
    if (title) document.title = title;
  }
  // 言語のメニューの今の言語に印を付ける（読み上げにも伝える）
  function mark(lang) {
    var items = document.querySelectorAll("[data-switch-lang]");
    for (var i = 0; i < items.length; i++) {
      if (items[i].getAttribute("data-switch-lang") === lang) items[i].setAttribute("aria-current", "true");
      else items[i].removeAttribute("aria-current");
    }
  }

  // 言語の指定（#ja など）と、言語の節（#ja-lecture など）。id は大文字と小文字を分けるので、節は決まった書き方だけ
  var LANG_HASH = /^#(ja|en|ko|zh-hant)$/i;
  var SECTION_HASH = /^#(ja|en|ko|zh-Hant)-/;
  var PREFIXED_HASH = /^#(ja|en|ko|zh-Hant)(-.*)?$/;
  var hash = LANG_HASH.test(location.hash) ? known(location.hash.slice(1)) : null;
  if (hash) {
    save(hash);
    // #ja などは言語の指定として使ったので URL から消す。ふつうは見出しへ飛ばさずに先頭から見せ、
    // <html data-lang-anchor> のページ（製品のページ。アプリの「サポート」は index.html#ja などを開く）
    // だけ、本文を描いた後に id="ja"・id="zh-Hant" などの節（お問い合わせ・よくある質問）へ移る。file:// などで
    // 書き換えられなくても、言語は決める
    try {
      history.replaceState(null, "", location.pathname + location.search);
    } catch (e) {}
  }
  // 言語を 1 ページに持つページの節（use-cases.html#ja-lecture など）へのリンクは、その節の言語で見せる
  // （ほかの言語で見せると、節が隠れて移れない）。言語の指定ではないので覚えない
  var section = bilingual && !hash ? SECTION_HASH.exec(location.hash) : null;
  var lang = hash || (section && section[1]) || load() || fromBrowser();

  if (!bilingual && lang !== known(root.lang)) {
    var href = alternate(lang);
    if (href) {
      location.replace(href + location.hash);
      return;
    }
  }
  if (bilingual) apply(lang);

  document.addEventListener("DOMContentLoaded", function () {
    if (hash && root.hasAttribute("data-lang-anchor")) {
      var anchor = document.getElementById(hash);
      if (anchor) anchor.scrollIntoView();
    }
    var shown = bilingual ? lang : known(root.lang);
    mark(shown);
    var menus = document.querySelectorAll("details.lang");
    function closeMenus() {
      for (var i = 0; i < menus.length; i++) menus[i].open = false;
    }
    // メニューの外を押す・Esc で閉じる
    document.addEventListener("click", function (event) {
      for (var i = 0; i < menus.length; i++) {
        if (menus[i].open && !menus[i].contains(event.target)) menus[i].open = false;
      }
    });
    document.addEventListener("keydown", function (event) {
      if (event.key !== "Escape") return;
      for (var i = 0; i < menus.length; i++) {
        if (menus[i].open) {
          // 焦点がメニューの中にあったときだけ、メニューのボタンへ戻す（外の焦点は動かさない）
          var inside = menus[i].contains(document.activeElement);
          menus[i].open = false;
          var summary = menus[i].querySelector("summary");
          if (summary && inside) summary.focus();
        }
      }
    });
    // 言語を 1 ページに持つページから言語ごとのページ（ヘルプ）へ移るときは、出ている言語を覚える。
    // ヘルプの節へのリンク（help-ko.html#search など）には言語を付けられず、節の言語（#ko-lecture）や
    // ブラウザーの言語で出していると、移った先で別の言語のヘルプへ移り直してしまうため
    if (bilingual) {
      var leaving = document.querySelectorAll('a[href^="help"]');
      for (var j = 0; j < leaving.length; j++) {
        leaving[j].addEventListener("click", function () {
          var current = known(root.getAttribute("data-lang"));
          if (current) save(current);
        });
      }
    }
    var items = document.querySelectorAll("[data-switch-lang]");
    for (var i = 0; i < items.length; i++) {
      items[i].addEventListener("click", function (event) {
        var to = known(this.getAttribute("data-switch-lang"));
        if (!to) return;
        var menu = this.closest ? this.closest("details") : null;
        save(to);
        if (bilingual) {
          event.preventDefault();
          apply(to);
          mark(to);
          // URL に前の言語の #ja・#ja-… が残っていると（ページ内の「サポート」・目次のリンク）、
          // 読み直したときに前の言語に戻るので、選んだ言語の方へ書き換える
          var m = PREFIXED_HASH.exec(location.hash);
          if (m) {
            try {
              history.replaceState(null, "", location.pathname + location.search + "#" + to + (m[2] || ""));
            } catch (e) {}
          }
          // 選んだらメニューを閉じ、キーボードの焦点をメニューのボタンへ戻す
          if (menu) {
            closeMenus();
            var summary = menu.querySelector("summary");
            if (summary) summary.focus();
          }
          return;
        }
        var target = alternate(to);
        if (!target) {
          // 今のページの言語を選んだときは、閉じるだけ
          event.preventDefault();
          closeMenus();
          return;
        }
        // 同じ見出しのまま、ほかの言語のページへ。見出しがなければ #ja などで言語を渡す
        // （localStorage が使えないと、移った先でブラウザの言語に戻ってしまう）
        target += location.hash || "#" + to;
        this.setAttribute("href", target);
        // 新しいタブ・ウィンドウで開く操作は、ブラウザに任せる
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        // 履歴に足さない（戻ると、覚えた言語でこちらへ移り直してしまう）
        event.preventDefault();
        location.replace(target);
      });
    }
  });
})();
