/* OneM kod kartı + önizleme paneli
 * Sirius şu biçimde yazar:
 *   ///code<dosya.py>
 *   print("merhaba")
 *   ///
 *   ///comment<Terminale Yapıştır>
 *   sudo apt install ffmpeg
 *   ///
 * Çalıştırma (Python = Pyodide, HTML/JS = sandbox iframe) opak kökenli iframe içinde yapılır:
 * kod sayfanın oturumuna (IndexedDB, Firebase belirteci) erişemez.
 */
(function () {
  "use strict";
  var PYODIDE = "https://cdn.jsdelivr.net/pyodide/v0.27.2/full/";
  var REG = new Map(); // anahtar -> { files:[{name,code,trunc}], i }
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var tr = function (a, b) { return (document.documentElement.lang || "").slice(0, 2) === "en" ? b : a; };

  // ---------- ayrıştırma ----------
  var BLK = /\/\/\/(code|comment)<([^>\n]{1,120})>([\s\S]*?)(?:(?:^|\n)[ \t]*\/\/\/[ \t]*(?=\n|$)|\/\/\/(?![\w/:]))|\/\/\/(code|comment)<([^>\n]{1,120})>([\s\S]*)$/g;
  function unwrap(c) {
    c = c.replace(/^\s*\.?\s*(?=[\r\n"“”])/, "").replace(/^\r?\n/, "");
    var m = /^\s*(["“”])(?!\1)([\s\S]*?)(["“”])\s*$/.exec(c);
    if (m && !/^["“”]{2}/.test(c.trim())) c = m[2];
    return c.replace(/\s+$/, "").replace(/^\n+/, "");
  }
  function parse(text) {
    var parts = [], last = 0, m;
    var EXT = { python: "py", py: "py", javascript: "js", js: "js", html: "html", css: "css", json: "json", bash: "sh", sh: "sh", shell: "sh", svg: "svg", c: "c", cpp: "cpp", java: "java", sql: "sql", typescript: "ts" };
    text = String(text || "").replace(/(^|\n)```([\w+#-]*)[ \t]*\n([\s\S]*?)(?:\n```(?=\n|$)|$)/g, function (a, nl, l, body) { return nl + "///code<kod." + (EXT[l.toLowerCase()] || "txt") + ">\n" + body + "\n///"; });
    BLK.lastIndex = 0;
    while ((m = BLK.exec(text))) {
      if (m.index > last) parts.push({ t: "text", s: text.slice(last, m.index) });
      var kind = m[1] || m[4], name = (m[2] || m[5]).trim(), body = m[3] != null ? m[3] : m[6], trunc = m[3] == null;
      parts.push({ t: kind, name: name, code: unwrap(body || ""), trunc: trunc });
      last = BLK.lastIndex;
      if (m[0].length === 0) BLK.lastIndex++;
    }
    if (last < text.length) parts.push({ t: "text", s: text.slice(last) });
    return parts;
  }
  function has(text) { return /\/\/\/(code|comment)<|```/.test(String(text || "")); }
  function plain(text) { // liste önizlemesi / sesli okuma için
    return String(text || "").replace(/\[([^\]\n]+)\]\((?:https?:\/\/|#)[^\s)]+\)/g, "$1").replace(BLK, function (a, k1, n1, b1, k2, n2) { return (k1 || k2) === "code" ? (n1 || n2).trim() + " " : (n1 || n2).trim() + " "; }).replace(/\*\*|~~|`/g, "").replace(/(^|\n)\s*#{1,4}\s+/g, "$1").replace(/\s+/g, " ").trim();
  }

  var APPHASH = /^#(sirius|onechat|grapi|yeni-grup|kisiler|gruplar|kulupler|ayarlar(\/[a-z]+)?)$/;
  function anchor(url, label) { return '<a href="' + esc(url) + '" data-lk="1" target="_blank" rel="noopener noreferrer nofollow">' + label + "</a>"; }
  // Sirius'un işaretleri silinmez, biçime çevrilir: **kalın**, *eğik*, `komut`, "alıntı", başlık, liste
  function fmt(s) {
    var link = window.__ccText || esc, out = "", prevPlain = false;
    String(s).split("\n").forEach(function (line) {
      var cls = "", num = "", m;
      if ((m = /^\s{0,3}#{1,4}\s+(.*)$/.exec(line))) { cls = "md-h"; line = m[1]; }
      else if ((m = /^\s*[-*]\s+(.*)$/.exec(line))) { cls = "md-li"; line = m[1]; }
      else if ((m = /^\s*(\d{1,2})[.)]\s+(.*)$/.exec(line))) { cls = "md-ol"; num = m[1]; line = m[2]; }
      else if ((m = /^\s*>\s?(.*)$/.exec(line))) { cls = "md-bq"; line = m[1]; }
      var keep = [], hold = function (x) { keep.push(x); return "\u0001" + (keep.length - 1) + "\u0001"; };
      var h = line.split(/(`[^`\n]+`|\[[^\]\n]{1,80}\]\((?:https?:\/\/|#)[^\s)]+\))/).map(function (p) {
        var k = /^\[([^\]\n]+)\]\(((?:https?:\/\/|#)[^\s)]+)\)$/.exec(p);
        if (k) {
          // uygulama içi ekran bağlantısı ya da dış bağlantı (dışta gerçek alan adı da gösterilir)
          if (k[2].charAt(0) === "#") return APPHASH.test(k[2]) ? hold('<a href="' + esc(k[2]) + '" data-app="1">' + esc(k[1]) + "</a>") : link(k[1]);
          var host = k[2].replace(/^https?:\/\//i, "").split(/[\/?#]/)[0];
          return hold(anchor(k[2], esc(k[1]))) + (k[1].indexOf(host) < 0 ? " (" + esc(host) + ")" : "");
        }
        if (/^`https?:\/\/[^\s`]+`$/.test(p)) return hold(anchor(p.slice(1, -1), esc(p.slice(1, -1))));
        if (/^`[^`\n]+`$/.test(p)) return hold('<code class="md-c">' + esc(p.slice(1, -1)) + "</code>");
        return link(p).replace(/<[^>]+>/g, hold);
      }).join("");
      h = h.replace(/\*\*(?=\S)([^\n]*?\S)\*\*/g, "<b>$1</b>")
        .replace(/(^|[^*\w])\*(?=[^\s*])([^*\n]*?[^\s*])\*(?![*\w])/g, "$1<em>$2</em>")
        .replace(/~~(?=\S)([^\n]*?\S)~~/g, "<s>$1</s>")
        .replace(/(&quot;(?=\S)[^\n]{0,160}?\S&quot;|“[^”\n]{1,160}”|«[^»\n]{1,160}»)/g, '<span class="md-q">$1</span>')
        .replace(/\u0001(\d+)\u0001/g, function (a, i) { return keep[+i]; });
      if (cls) { out += '<div class="' + cls + '"' + (num ? ' data-n="' + num + '."' : "") + ">" + h + "</div>"; prevPlain = false; }
      else { out += (prevPlain ? "\n" : "") + h; prevPlain = true; }
    });
    return '<span class="md">' + out + "</span>";
  }

  // ---------- dil ----------
  var LANG = { py: "Python", js: "JavaScript", mjs: "JavaScript", ts: "TypeScript", html: "HTML", htm: "HTML", css: "CSS", json: "JSON", c: "C", h: "C", cpp: "C++", cc: "C++", hpp: "C++", cs: "C#", java: "Java", kt: "Kotlin", go: "Go", rs: "Rust", rb: "Ruby", php: "PHP", sh: "Shell", bash: "Shell", sql: "SQL", md: "Markdown", yml: "YAML", yaml: "YAML", xml: "XML", svg: "SVG", swift: "Swift", lua: "Lua", r: "R", txt: "Text", toml: "TOML", ini: "INI", bat: "Batch", ps1: "PowerShell", dart: "Dart", jsx: "JSX", tsx: "TSX", vue: "Vue", csv: "CSV" };
  function ext(n) { var m = /\.([A-Za-z0-9+#]+)$/.exec(n); return m ? m[1].toLowerCase() : ""; }
  function langOf(n) { return LANG[ext(n)] || (ext(n) || "Text").toUpperCase(); }
  var RUNNABLE = { py: 1, html: 1, htm: 1, js: 1, mjs: 1, svg: 1, json: 1, css: 1, md: 1 };

  // ---------- renklendirme (hafif) ----------
  var KW = "abstract|and|as|assert|async|await|bool|break|case|catch|char|class|const|continue|def|default|del|do|double|elif|else|enum|except|export|extends|extern|false|final|finally|float|fn|for|from|func|function|global|go|if|impl|import|in|int|interface|is|lambda|let|long|match|mod|namespace|new|nil|none|not|null|of|or|override|package|pass|private|protected|pub|public|raise|return|select|self|static|str|string|struct|super|switch|this|throw|true|try|type|typeof|undefined|union|unsigned|use|using|var|void|volatile|while|with|yield|insert|update|delete|create|table|where|values|set|join|group|order|by|limit";
  var TOK = new RegExp("(\\/\\*[\\s\\S]*?\\*\\/|<!--[\\s\\S]*?-->|(?:\\/\\/|#(?![0-9a-fA-F]{3,8}\\b)|--\\s)[^\\n]*)|(\"\"\"[\\s\\S]*?\"\"\"|'''[\\s\\S]*?'''|\"(?:\\\\.|[^\"\\\\\\n])*\"|'(?:\\\\.|[^'\\\\\\n])*'|`(?:\\\\.|[^`\\\\])*`)|(\\b0x[0-9a-fA-F]+\\b|\\b\\d+(?:\\.\\d+)?\\b)|(\\b(?:" + KW + ")\\b)|(&lt;\\/?[a-zA-Z][\\w:-]*)", "gi");
  function hl(code, name) {
    var e = ext(name), s = esc(code);
    if (e === "json") s = s.replace(/&quot;/g, '"');
    var out = "", last = 0, m;
    TOK.lastIndex = 0;
    while ((m = TOK.exec(s))) {
      out += s.slice(last, m.index);
      var c = m[1] ? "c" : m[2] ? "s" : m[3] ? "n" : m[4] ? "k" : "t";
      out += '<i class="cc-' + c + '">' + m[0] + "</i>";
      last = TOK.lastIndex;
      if (!m[0]) TOK.lastIndex++;
    }
    return out + s.slice(last);
  }

  // ---------- yardımcılar ----------
  function toast(m) { try { if (window.toast) return window.toast(m); } catch (e) {} }
  function copy(text) {
    var done = function () { toast(tr("Kopyalandı", "Copied")); };
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).then(done, function () { fb(); });
    function fb() { var t = document.createElement("textarea"); t.value = text; t.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); done(); } catch (e) {} t.remove(); }
    fb();
  }
  function download(name, code) {
    var safe = String(name).replace(/[\\/:*?"<>|\r\n]+/g, "_").slice(0, 120) || "kod.txt";
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([code], { type: "text/plain;charset=utf-8" }));
    a.download = safe; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  var hash = function (s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
  var SV = function (d) { return "<svg class='cc-ic' viewBox='0 0 24 24' width='15' height='15' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'>" + d + "</svg>"; };
  var IC = {
    ok: SV("<circle cx='12' cy='12' r='9'/><path d='M8 12.5l3 3 5-6'/>").replace("currentColor", "#5bd68a"),
    err: SV("<circle cx='12' cy='12' r='9'/><path d='M12 7.5v5.5M12 16.5v.1'/>").replace("currentColor", "#ff6b6b"),
    stop: SV("<rect x='6' y='6' width='12' height='12' rx='2'/>"),
    play: SV("<path d='M8 5.5l10 6.5-10 6.5z'/>"),
    info: SV("<circle cx='12' cy='12' r='9'/><path d='M12 11v5M12 7.5v.1'/>"),
    file: SV("<path d='M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z'/><path d='M14 3v5h5'/>"),
    term: SV("<rect x='3' y='5' width='18' height='14' rx='2'/><path d='M7 10l3 2-3 2M12 15h5'/>"),
    spin: SV("<path d='M12 3a9 9 0 1 0 9 9' />").replace("class='cc-ic'", "class='cc-ic cc-spin'")
  };
  var I = {
    copy: '<svg viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>',
    dl: '<svg viewBox="0 0 24 24"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/></svg>',
    run: '<svg viewBox="0 0 24 24"><path d="M7 5l12 7-12 7z" fill="currentColor"/></svg>',
    stop: '<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
    full: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>',
    open: '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>'
  };


  // ---------- data.endat: onay kartı (yalnızca özel Sirius sohbetinde, OM varsa) ----------
  var PLANS = new Map();
  var RAN = (function () { try { return JSON.parse(localStorage.getItem("endatRan") || "{}"); } catch (e) { return {}; } })();
  function saveRan(id, res) {
    RAN[id] = res; var k = Object.keys(RAN); while (k.length > 40) delete RAN[k.shift()], k = Object.keys(RAN);
    try { localStorage.setItem("endatRan", JSON.stringify(RAN)); } catch (e) {}
  }
  var KI = {
    style: SV("<path d='M12 3a9 9 0 1 0 0 18c1.3 0 2-.8 2-1.7 0-1.2-1-1.6-1-2.8 0-1 .8-1.5 1.8-1.5H17a4 4 0 0 0 4-4c0-4-4-8-9-8z'/>"),
    theme: SV("<path d='M21 14.5A9 9 0 0 1 9.5 3 9 9 0 1 0 21 14.5z'/>"),
    lang: SV("<circle cx='12' cy='12' r='9'/><path d='M3 12h18M12 3c2.5 2.7 3.5 5.7 3.5 9s-1 6.3-3.5 9c-2.5-2.7-3.5-5.7-3.5-9s1-6.3 3.5-9z'/>"),
    sound: SV("<path d='M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7'/>"),
    message: SV("<path d='M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-5 4V6a1 1 0 0 1 1-1z'/>"),
    open: SV("<path d='M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5'/>"),
    call: SV("<path d='M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z'/>")
  };
  function planPrep(id, code) {
    var P = PLANS.get(id);
    if (P) return P;
    var r = window.OM.endatPrepare(code);
    if (!r.ok) { P = { bad: r.err }; PLANS.set(id, P); return P; }
    P = { id: id, steps: r.steps, state: "ask", st: {} };
    if (RAN[id]) { P.state = "done"; P.res = RAN[id]; P.steps.forEach(function (s, i) { var x = RAN[id][i] || {}; P.st[i] = x.skip ? "skip" : x.ok ? "ok" : "err"; P.st["m" + i] = x.msg; }); }
    PLANS.set(id, P); if (PLANS.size > 60) PLANS.delete(PLANS.keys().next().value);
    return P;
  }
  function planHtml(id, code) {
    var P = planPrep(id, code);
    if (P.bad) return '<div class="cc-card cc-plan"><div class="cc-ch">' + IC.err + "<b>" + window.OM.ea("Bu dosya okunamadı", "Couldn't read this file") + "</b></div><div class=\"cc-pn\">" + esc(P.bad) + "</div></div>";
    var ea = window.OM.ea, ask = P.state === "ask", head, rows = "", pending = false;
    P.steps.forEach(function (s, i) {
      var stt = P.st[i], ic;
      if (ask) ic = s.skip ? IC.info : (KI[s.do] || IC.info);
      else ic = stt === "run" ? IC.spin : stt === "ok" ? IC.ok : stt === "err" ? IC.err : stt === "skip" ? IC.info : IC.stop;
      var pick = "";
      if (s.cands && s.cands.length > 1) {
        if (ask && s.pick == null && !s.skip) pending = true;
        pick = ask ? '<select data-plpick="' + i + '"><option value="">' + ea("Kişiyi seç", "Choose person") + "</option>" + s.cands.map(function (c, j) { return '<option value="' + j + '"' + (s.pick === j ? " selected" : "") + ">" + esc((c.peer && (c.peer.name + " (" + (c.peer.email || "") + ")")) || c.email) + "</option>"; }).join("") + "</select>" : "";
      }
      var note = s.skip ? '<div class="cc-pw">' + esc(s.warn || "") + (ask ? " " + ea("(atlanacak)", "(will be skipped)") : "") + "</div>" : "";
      var err = P.st["m" + i] ? '<div class="cc-pw">' + esc(P.st["m" + i]) + "</div>" : "";
      rows += '<li class="' + (s.skip ? "sk" : "") + '">' + ic + "<div><b>" + esc(s.label || s.do) + "</b>" + (s.detail ? "<span>" + esc(s.detail) + "</span>" : "") + pick + note + err + "</div></li>";
    });
    head = ask ? ea("Onayınızı bekliyor", "Waiting for your approval") : P.state === "run" ? ea("Uygulanıyor", "Applying") : P.state === "cancel" ? ea("Vazgeçildi", "Cancelled") : ea("Tamamlandı", "Finished");
    var any = P.steps.some(function (s) { return !s.skip; });
    var foot = "";
    if (ask) {
      foot = '<div class="cc-pq">' + ea("Bunları yapayım mı?", "Shall I do these?") + "</div>" +
        '<div class="cc-pb"><button type="button" data-pl="no">' + ea("Vazgeç", "Cancel") + '</button><button type="button" class="pri" data-pl="go"' + (!any || pending ? " disabled" : "") + ">" + ea("Evet, yap", "Yes, do it") + "</button></div>";
    }
    return '<div class="cc-card cc-plan" data-plid="' + esc(id) + '"><div class="cc-ch">' + IC.file + "<b>" + esc(head) + '</b></div><ol class="cc-pl">' + rows + "</ol>" + foot + "</div>";
  }
  function planRefresh(id) {
    var el = document.querySelector('[data-plid="' + id.replace(/"/g, "") + '"]'), P = PLANS.get(id);
    if (!el || !P) return;
    var t = document.createElement("div"); t.innerHTML = planHtml(id, ""); if (t.firstChild) el.replaceWith(t.firstChild);
  }
  function planAct(id, act) {
    var P = PLANS.get(id); if (!P || P.state !== "ask") return;
    if (act === "no") { P.state = "cancel"; planRefresh(id); return; }
    P.state = "run"; P.steps.forEach(function (s, i) { P.st[i] = s.skip ? "skip" : "wait"; });
    planRefresh(id);
    window.OM.endatRun(P.steps, function (s, k, msg) {
      var i = P.steps.indexOf(s); P.st[i] = k; if (msg) P.st["m" + i] = msg; planRefresh(id);
    }).then(function (res) { P.state = "done"; P.res = res; saveRan(id, res); planRefresh(id); },
      function () { P.state = "done"; planRefresh(id); });
  }

  // ---------- balon içi kart ----------
  function render(text, opts) {
    css();
    if (!has(text)) return fmt(String(text || ""));
    var parts = parse(text), files = [];
    parts.forEach(function (p) { if (p.t === "code") files.push({ name: p.name, code: p.code, trunc: p.trunc }); });
    var key = "cc" + hash(files.map(function (f) { return f.name + f.code.length + f.code.slice(0, 40); }).join("|"));
    REG.set(key, { files: files });
    if (REG.size > 200) REG.delete(REG.keys().next().value);
    var fi = -1, h = "";
    parts.forEach(function (p) {
      if (p.t === "text") { var s = p.s.replace(/^\s+|\s+$/g, ""); if (s) h += fmt(s); return; }
      if (p.t === "comment") {
        h += '<div class="cc-cmt"><div class="cc-ch">' + IC.term + '<b>' + esc(p.name) + '</b><button type="button" class="cc-b" data-cc-copycmt="1" aria-label="Copy">' + I.copy + "</button></div><pre>" + esc(p.code) + "</pre></div>";
        return;
      }
      if (/^data\.endat$/i.test(p.name) && opts && opts.plan && window.OM) {
        var ph = planHtml(opts.id || ("p" + hash(p.code)), p.code);
        if (ph) { h += ph; return; }
      }
      fi++;
      var lines = p.code.split("\n"), shown = lines.slice(0, 7).join("\n");
      var e = ext(p.name), js = !!(opts && opts.plan), html = files.length && parts.some(function (x) { return x.t === "code" && /\.html?$/i.test(x.name); });
      var doc = /^html?$/.test(e) ? htmlDoc(p, parts.filter(function (x) { return x.t === "code"; })) : e === "svg" ? "<body style='margin:0;display:grid;place-items:center;min-height:100vh;background:#fff'>" + p.code : e === "md" ? mdHtml(p.code) : (/^m?js$/.test(e) && js && !html) ? jsRunner(p.code) : "";
      h += '<div class="cc-card' + (doc ? " live" : "") + '" data-cc="' + key + '" data-i="' + fi + '"><div class="cc-ch">' + IC.file + "<b title=\"" + esc(langOf(p.name)) + "\">" + esc(p.name) + "</b>" +
        '<button type="button" class="cc-b" data-cc-act="copy" aria-label="Copy">' + I.copy + '</button><button type="button" class="cc-b" data-cc-act="dl" aria-label="Download">' + I.dl + "</button>" +
        (RUNNABLE[ext(p.name)] ? '<button type="button" class="cc-b cc-go" data-cc-act="run" aria-label="Run">' + I.run + "</button>" : "") +
        (doc ? '<button type="button" class="cc-b cc-t2" data-cc-act="view">' + tr("Kod", "Code") + '</button><button type="button" class="cc-b" data-cc-act="full" aria-label="' + tr("Tam ekran", "Full screen") + '">' + I.full + "</button>" : "") +
        "</div>" + (doc ? '<iframe class="cc-live" loading="lazy" sandbox="' + (js ? "allow-scripts allow-forms" : "") + '" referrerpolicy="no-referrer" srcdoc="' + esc(doc) + '"></iframe>' : "") + '<pre class="cc-pv">' + hl(shown, p.name) + (lines.length > 7 ? '\n<i class="cc-c">… +' + (lines.length - 7) + " " + tr("satır", "lines") + "</i>" : "") + "</pre>" +
        '<button type="button" class="cc-more" data-cc-act="open">' + I.open + "<span>" + tr("Aç", "Open") + "</span></button>" +
        (p.trunc ? '<div class="cc-warn">' + IC.err + " " + tr("Cevap yarıda kesilmiş olabilir.", "The reply may have been cut off.") + "</div>" : "") + "</div>";
    });
    return '<div class="cc-wrap" data-cc-wrap="1">' + h + "</div>";
  }

  // ---------- çalıştırıcı sayfaları (iframe srcdoc) ----------
  var BASE_CSS = "html,body{margin:0;background:#0d0f14;color:#e8eaf2;font:13px/1.45 ui-monospace,Menlo,Consolas,monospace}";
  function pyRunner() {
    var worker = "var P=" + JSON.stringify(PYODIDE) + ";importScripts(P+'pyodide.js');var py=null,stdin=[];" +
      "function out(k,s){postMessage({k:k,s:String(s)})}" +
      "self.__img=function(b){postMessage({k:'img',s:String(b)})};" +
      "async function boot(){if(py)return;out('st','boot');py=await loadPyodide({indexURL:P});" +
      "py.setStdout({batched:function(s){out('o',s)}});py.setStderr({batched:function(s){out('e',s)}});" +
      "py.setStdin({stdin:function(){return stdin.length?stdin.shift():null}});await py.loadPackage('micropip')}" +
      "var PRE=\"import sys,io,base64\\ndef _cc_hook():\\n  try:\\n    import matplotlib\\n    matplotlib.use('agg')\\n    import matplotlib.pyplot as plt\\n  except Exception:\\n    return\\n  import js\\n  def _show(*a,**k):\\n    for n in plt.get_fignums():\\n      b=io.BytesIO();plt.figure(n).savefig(b,format='png',dpi=110,bbox_inches='tight');js.__img(base64.b64encode(b.getvalue()).decode())\\n    plt.close('all')\\n  plt.show=_show\\n_cc_hook()\\n\";" +
      "async function run(code,sin){stdin=String(sin||'').split('\\n');if(stdin.length&&stdin[stdin.length-1]==='')stdin.pop();" +
      "try{await boot();out('st','pkg');try{await py.loadPackagesFromImports(code)}catch(e){out('e','paket: '+e.message)}" +
      "if(/matplotlib/.test(code))await py.runPythonAsync(PRE);out('st','run');var tries=0;" +
      "for(;;){try{await py.runPythonAsync(code);break}catch(e){var m=/No module named '([\\w.]+)'/.exec(e.message||'');" +
      "if(m&&tries++<4){var mod=m[1].split('.')[0];out('st','pip:'+mod);try{await py.runPythonAsync('import micropip\\nawait micropip.install('+JSON.stringify(mod)+')');continue}catch(e2){out('e','pip '+mod+': '+(e2.message||e2).toString().split('\\n').pop());throw e}}throw e}}" +
      "if(/matplotlib/.test(code))await py.runPythonAsync('import matplotlib.pyplot as _p\\n_p.show()');out('st','done')}" +
      "catch(e){out('e',String(e.message||e).trim().split('\\n').slice(-12).join('\\n'));out('st','err')}}" +
      "onmessage=function(ev){if(ev.data.k==='run')run(ev.data.code,ev.data.stdin)};postMessage({k:'ready'});";
    var page = "<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><style>" + BASE_CSS +
      "#o{padding:10px 12px;white-space:pre-wrap;word-break:break-word}.e{color:#ff8a8a}.m{color:#8b90a0}img{display:block;max-width:100%;margin:8px 0;background:#fff;border-radius:8px}svg{vertical-align:-3px}</style><div id=o><span class=m>" + IC.play + " Çalıştır / Run</span></div>" +
      "<script>var IC=" + JSON.stringify({ stop: IC.stop }) + ";var W=null,o=document.getElementById('o'),T0=0;var src=" + JSON.stringify(worker) + ";" +
      "function mk(){try{W=new Worker(URL.createObjectURL(new Blob([src],{type:'text/javascript'})))}catch(e){o.innerHTML='<span class=e>Worker: '+e.message+'</span>';parent.postMessage({cc:1,k:'st',s:'err'},'*');return}" +
      "W.onmessage=function(ev){var d=ev.data;if(d.k==='o'||d.k==='e'){var s=document.createElement('span');if(d.k==='e')s.className='e';s.textContent=d.s+'\\n';o.appendChild(s)}" +
      "else if(d.k==='img'){var i=new Image();i.src='data:image/png;base64,'+d.s;o.appendChild(i)}" +
      "else if(d.k==='st')parent.postMessage({cc:1,k:'st',s:d.s,t:Date.now()-T0},'*');window.scrollTo(0,1e9)};" +
      "W.onerror=function(e){o.insertAdjacentHTML('beforeend','<span class=e>'+(e.message||'worker error')+'</span>');parent.postMessage({cc:1,k:'st',s:'err'},'*')}}" +
      "addEventListener('message',function(ev){var d=ev.data||{};if(d.k==='run'){o.textContent='';T0=Date.now();if(!W)mk();if(W)W.postMessage({k:'run',code:d.code,stdin:d.stdin})}" +
      "else if(d.k==='stop'){if(W){W.terminate();W=null}o.insertAdjacentHTML('beforeend','<span class=m>'+IC.stop+' durduruldu / stopped</span>');parent.postMessage({cc:1,k:'st',s:'stopped'},'*')}});" +
      "parent.postMessage({cc:1,k:'ready'},'*');<\/script>";
    return page;
  }
  function jsRunner(code) {
    return "<!doctype html><meta charset=utf-8><style>" + BASE_CSS + "#o{padding:10px 12px;white-space:pre-wrap;word-break:break-word}.e{color:#ff8a8a}</style><div id=o></div><script>" +
      "var o=document.getElementById('o');function L(c,a){var s=document.createElement('div');if(c)s.className=c;s.textContent=Array.prototype.map.call(a,function(x){try{return typeof x==='string'?x:JSON.stringify(x,null,1)}catch(e){return String(x)}}).join(' ');o.appendChild(s)}" +
      "['log','info','warn','error'].forEach(function(k){var f=console[k];console[k]=function(){L(k==='error'?'e':'',arguments);f.apply(console,arguments)}});" +
      "onerror=function(m){L('e',[m]);parent.postMessage({cc:1,k:'st',s:'err'},'*')};addEventListener('unhandledrejection',function(e){L('e',[String(e.reason)])});<\/script><script>try{\n" +
      code.replace(/<\/script/gi, "<\\/script") + "\n}catch(e){L('e',[e&&e.stack||e])}<\/script><script>parent.postMessage({cc:1,k:'st',s:'done'},'*')<\/script>";
  }
  function htmlDoc(file, files) {
    var h = file.code;
    // aynı mesajdaki css/js dosyalarını içe göm
    h = h.replace(/<link\b[^>]*href=["']([^"']+)["'][^>]*>/gi, function (a, href) {
      var f = files.filter(function (x) { return x.name === href.split("/").pop(); })[0];
      return f ? "<style>" + f.code + "</style>" : a;
    }).replace(/<script\b([^>]*)src=["']([^"']+)["']([^>]*)>\s*<\/script>/gi, function (a, p, src, q) {
      var f = files.filter(function (x) { return x.name === src.split("/").pop(); })[0];
      return f ? "<script" + p + q + ">" + f.code.replace(/<\/script/gi, "<\\/script") + "<\/script>" : a;
    });
    if (!/<meta[^>]+viewport/i.test(h)) h = '<meta name="viewport" content="width=device-width,initial-scale=1">' + h;
    return h;
  }
  function mdHtml(md) {
    var s = esc(md).replace(/^### (.*)$/gm, "<h3>$1</h3>").replace(/^## (.*)$/gm, "<h2>$1</h2>").replace(/^# (.*)$/gm, "<h1>$1</h1>")
      .replace(/\*\*([^*\n]+)\*\*/g, "<b>$1</b>").replace(/`([^`\n]+)`/g, "<code>$1</code>").replace(/^[-*] (.*)$/gm, "<li>$1</li>").replace(/\n{2,}/g, "<br><br>");
    return "<!doctype html><meta charset=utf-8><style>body{font:15px/1.5 system-ui;padding:14px;color:#111;background:#fff}code{background:#eee;padding:1px 4px;border-radius:4px}</style>" + s;
  }

  // ---------- panel ----------
  var panel = null;
  function css() {
    if (document.getElementById("cc-css")) return;
    var s = document.createElement("style"); s.id = "cc-css";
    s.textContent =
      ".m:has(.cc-wrap){max-width:min(96%,680px)}.cc-wrap{display:flex;flex-direction:column;gap:6px;white-space:normal;min-width:min(78vw,460px);max-width:100%}.cc-wrap>span{white-space:pre-wrap}" +
      ".cc-card,.cc-cmt{border:1px solid var(--bd);border-radius:12px;background:var(--bg);overflow:hidden;text-align:start;user-select:text;-webkit-user-select:text}" +
      ".cc-ch{display:flex;align-items:center;gap:6px;padding:6px 8px;background:var(--fld);border-bottom:1px solid var(--bd);font-size:13px}.cc-ch b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}" +
      ".cc-ln{font-size:10px;letter-spacing:.04em;text-transform:uppercase;color:var(--mut);border:1px solid var(--bd);border-radius:6px;padding:1px 5px;flex:none}" +
      ".cc-b{width:30px;height:30px;flex:none;display:grid;place-items:center;border:0;border-radius:8px;background:transparent;padding:0}.cc-b:hover{background:var(--glh)}.cc-b svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.cc-go{color:var(--ok)}" +
      ".cc-card pre,.cc-cmt pre,.cc-pv{margin:0;padding:8px 10px;font:12px/1.5 ui-monospace,Menlo,Consolas,monospace;white-space:pre;overflow-x:auto;color:var(--fg);tab-size:2}" +
      ".cc-more{display:flex;align-items:center;gap:6px;width:100%;border:0;border-top:1px solid var(--bd);background:transparent;padding:7px 10px;font-size:13px;color:var(--mut)}.cc-more svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2}.cc-warn{padding:4px 10px 6px;font-size:12px;color:var(--err)}" +
      ".cc-plan .cc-pl{list-style:none;margin:0;padding:6px 10px;display:flex;flex-direction:column;gap:8px}.cc-pl li{display:flex;gap:8px;align-items:flex-start;font-size:13px}.cc-pl li>div{display:flex;flex-direction:column;gap:2px;min-width:0}.cc-pl li b{font-weight:600}.cc-pl li span{color:var(--mut);word-break:break-word}.cc-pl li.sk{opacity:.65}.cc-pl .cc-ic{margin-top:2px}.cc-pl select{margin-top:3px;background:var(--fld);color:var(--fg);border:1px solid var(--bd);border-radius:8px;padding:4px 6px;font:inherit;font-size:12px;max-width:100%}.cc-pw{font-size:12px;color:var(--err)}.cc-pn{padding:8px 10px;font-size:13px;color:var(--err)}.cc-pq{padding:2px 10px 6px;font-size:12px;color:var(--mut)}.cc-pb{display:flex;gap:6px;justify-content:flex-end;padding:0 10px 10px}.cc-pb button{border:1px solid var(--bd);background:none;border-radius:9px;padding:7px 14px;font-size:13px}.cc-pb .pri{background:var(--btn);color:var(--btnt);border-color:transparent}.cc-pb button:disabled{opacity:.4;cursor:default}.m:has(.cc-wrap){background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important}.cc-wrap{width:min(88vw,520px)}.cc-wrap>.md{align-self:flex-start;max-width:100%;background:var(--fld);color:var(--fg);border:1px solid var(--bd);border-radius:14px;padding:8px 12px}.cc-card,.cc-cmt{color:var(--fg)}.cc-card .cc-ch>.cc-ic{color:var(--mut)}" +
      ".md a{color:#62baff;text-decoration:underline;text-underline-offset:2px;word-break:break-all;cursor:pointer}[data-theme=light] .md a{color:#0a5fb4}.md{white-space:pre-wrap;line-height:1.55;overflow-wrap:anywhere}.md b{font-weight:700}.md em{font-style:italic}.md-c{font:.88em ui-monospace,Menlo,Consolas,monospace;background:rgba(127,127,160,.2);border-radius:6px;padding:1px 6px}.md-q{font-family:Georgia,'Times New Roman',serif;font-style:italic;font-size:1.04em}.md-h{display:block;font-weight:700;font-size:1.12em;margin:6px 0 2px}.md-li,.md-ol{display:block;position:relative;padding-inline-start:18px;margin:2px 0}.md-li::before{content:'';position:absolute;inset-inline-start:5px;top:.68em;width:5px;height:5px;border-radius:50%;background:currentColor;opacity:.6}.md-ol::before{content:attr(data-n);position:absolute;inset-inline-start:0;opacity:.65}.md-bq{display:block;border-inline-start:3px solid var(--bd);padding-inline-start:9px;color:var(--mut)}" +
      ".ccp-run{display:inline-flex;align-items:center;gap:5px;flex:none;border:0;border-radius:9px;background:var(--btn);color:var(--btnt);padding:6px 11px;font-size:13px;font-weight:600}.ccp-run[hidden]{display:none}.ccp-run svg{width:13px;height:13px;fill:currentColor;stroke:none}.ccp .ccp-h .nm{flex:0 1 auto;min-width:0;max-width:none}" +
      ".cc-ic{flex:none;vertical-align:-3px}.cc-spin{animation:ccspin .8s linear infinite}@keyframes ccspin{to{transform:rotate(360deg)}}.ccp-st{display:inline-flex;align-items:center;gap:5px}.cc-cmt .cc-ch{color:var(--mut)}.cc-cmt .cc-ch b{color:var(--fg)}.cc-warn{display:flex;align-items:center;gap:5px}.cc-c{color:var(--mut);font-style:normal}.cc-s{color:#5bd68a;font-style:normal}.cc-n{color:#e8b25b;font-style:normal}.cc-k{color:#8f78ff;font-style:normal}.cc-t{color:#4fb4ff;font-style:normal}[data-theme=light] .cc-s{color:#127a41}[data-theme=light] .cc-n{color:#955800}[data-theme=light] .cc-k{color:#5638d4}[data-theme=light] .cc-t{color:#0a66ab}" +
      ".ccp{position:fixed;inset:0;z-index:90;display:flex;flex-direction:column;background:var(--bg);color:var(--fg);animation:pop .18s var(--ease)}" +
      ".ccp-h{display:flex;align-items:center;gap:4px;padding:max(8px,env(safe-area-inset-top)) 8px 8px;border-bottom:1px solid var(--bd);background:var(--fld)}" +
      ".ccp-h .nm{font-weight:600;font-size:14px;max-width:34vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-inline:4px 2px}.ccp-h .sp{flex:1}.ccp-st{font-size:12px;color:var(--mut);margin-inline:6px;white-space:nowrap}" +
      ".ccp-tabs{display:none;border-bottom:1px solid var(--bd)}.ccp-tabs button{flex:1;border:0;background:none;padding:9px;color:var(--mut);border-bottom:2px solid transparent}.ccp-tabs button.on{color:var(--fg);border-color:var(--fg)}" +
      ".ccp-files{display:flex;gap:4px;padding:6px 8px;overflow-x:auto;border-bottom:1px solid var(--bd)}.ccp-files button{border:1px solid var(--bd);background:none;border-radius:8px;padding:3px 9px;font-size:12px;white-space:nowrap;color:var(--mut)}.ccp-files button.on{color:var(--fg);background:var(--fld)}" +
      ".ccp-b{flex:1;display:grid;grid-template-columns:1fr 1fr;min-height:0}.ccp-l,.ccp-r{min-width:0;min-height:0;display:flex;flex-direction:column}.ccp-l{border-inline-end:1px solid var(--bd)}" +
      ".ccp-code{flex:1;margin:0;overflow:auto;display:flex;font:12.5px/1.55 ui-monospace,Menlo,Consolas,monospace}.ccp-gut{padding:10px 8px;text-align:right;color:var(--mut);user-select:none;border-inline-end:1px solid var(--bd);white-space:pre}.ccp-src{padding:10px;white-space:pre;flex:1;outline:none;tab-size:2;min-width:max-content}" +
      ".ccp-ed{flex:1;width:100%;resize:none;border:0;outline:0;background:var(--bg);color:var(--fg);padding:10px;font:12.5px/1.55 ui-monospace,Menlo,Consolas,monospace;tab-size:2;white-space:pre}" +
      ".ccp-in{border-top:1px solid var(--bd);padding:6px 8px;display:flex;gap:6px;align-items:flex-start;font-size:12px;color:var(--mut)}.ccp-in textarea{flex:1;height:44px;background:var(--fld);border:1px solid var(--bd);border-radius:8px;color:var(--fg);font:12px ui-monospace,monospace;padding:5px 7px;resize:none}" +
      ".ccp-fr{flex:1;width:100%;border:0;background:#fff}.ccp-note{padding:14px;color:var(--mut);font-size:14px;white-space:normal}" +
      "@media(max-width:760px){.ccp-b{grid-template-columns:1fr}.ccp-tabs{display:flex}.ccp-r{display:none}.ccp.pv .ccp-l{display:none}.ccp.pv .ccp-r{display:flex}.ccp-h .nm{max-width:30vw}}";
    // sayfa temasıyla uyum: renkler balonun yazı renginden türetilir
    s.textContent += ".cc-card,.cc-cmt{background:color-mix(in srgb,currentColor 5%,transparent);border-color:color-mix(in srgb,currentColor 14%,transparent)}.cc-ch{background:color-mix(in srgb,currentColor 6%,transparent);border-color:color-mix(in srgb,currentColor 12%,transparent)}.cc-card pre,.cc-cmt pre,.cc-pv{color:inherit}" +
      ".cc-live{display:block;width:100%;height:300px;border:0;background:#fff}.cc-card.live:not(.code) .cc-pv,.cc-card.live:not(.code) .cc-more,.cc-card.code .cc-live{display:none}.cc-b.cc-t2{width:auto;padding:0 8px;font-size:12px;color:inherit}" +
      ".ccp.full .ccp-l,.ccp.full .ccp-tabs{display:none}.ccp.full .ccp-b{grid-template-columns:1fr}.ccp.full .ccp-r{display:flex}";
    document.head.appendChild(s);
  }
  function closePanel() {
    if (!panel) return;
    window.removeEventListener("message", panel.onMsg);
    document.removeEventListener("keydown", panel.onKey);
    panel.el.remove(); panel = null;
  }
  function openPanel(key, idx, autorun) {
    var reg = REG.get(key); if (!reg || !reg.files[idx]) return;
    css(); closePanel();
    var files = reg.files.map(function (f) { return { name: f.name, code: f.code }; });
    var cur = idx, editing = false, frame = null, ready = false, pend = null, timer = 0;
    var el = document.createElement("div"); el.className = "ccp";
    el.innerHTML = '<div class="ccp-h"><button class="cc-b" data-a="x" aria-label="Close">' + I.x + '</button><span class="nm"></span>' +
      '<button class="cc-b" data-a="dl" aria-label="Download">' + I.dl + '</button><button class="cc-b" data-a="copy" aria-label="Copy">' + I.copy + '</button>' +
      '<button class="cc-b" data-a="edit" aria-label="Edit">' + I.edit + '</button><span class="sp"></span><span class="ccp-st"></span>' +
      '<button class="ccp-run" data-a="run">' + I.run + '<span>' + tr("Çalıştır", "Run") + '</span></button><button class="ccp-run stop" data-a="stop" hidden>' + I.stop + '<span>' + tr("Durdur", "Stop") + '</span></button></div>' +
      '<div class="ccp-files" hidden></div><div class="ccp-tabs"><button data-a="tc" class="on">' + tr("Kod", "Code") + '</button><button data-a="tp">' + tr("Önizleme", "Preview") + '</button></div>' +
      '<div class="ccp-b"><div class="ccp-l"><div class="ccp-code"></div></div><div class="ccp-r"><div class="ccp-pvbox" style="flex:1;display:flex;flex-direction:column;min-height:0"></div><div class="ccp-in" hidden><span>' + tr("Programa yazılacaklar", "Program input") + '</span><textarea spellcheck="false"></textarea></div></div></div>';
    document.body.appendChild(el);
    var $ = function (s) { return el.querySelector(s); };
    var st = $(".ccp-st"), box = $(".ccp-pvbox"), codeBox = $(".ccp-code"), inBox = $(".ccp-in");
    function msg(s, k) { st.innerHTML = s ? (IC[k] || "") + "<span>" + esc(s) + "</span>" : ""; }
    function showCode() {
      var f = files[cur];
      $(".nm").textContent = f.name;
      var n = f.code.split("\n").length, g = ""; for (var i = 1; i <= n; i++) g += i + "\n";
      if (editing) {
        codeBox.innerHTML = '<textarea class="ccp-ed" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea>';
        var ta = codeBox.firstChild; ta.value = f.code; ta.oninput = function () { f.code = ta.value; };
      } else codeBox.innerHTML = '<div class="ccp-gut">' + g + '</div><pre class="ccp-src" style="margin:0">' + hl(f.code, f.name) + "</pre>";
      var fl = $(".ccp-files");
      fl.hidden = files.length < 2;
      fl.innerHTML = files.map(function (x, i) { return '<button data-f="' + i + '" class="' + (i === cur ? "on" : "") + '">' + esc(x.name) + "</button>"; }).join("");
    }
    function killFrame() { if (frame) { frame.remove(); frame = null; } ready = false; pend = null; clearTimeout(timer); $('[data-a="stop"]').hidden = true; $('[data-a="run"]').hidden = false; }
    function mkFrame(srcdoc, wantReady) {
      killFrame(); box.innerHTML = "";
      frame = document.createElement("iframe"); frame.className = "ccp-fr";
      frame.setAttribute("sandbox", "allow-scripts allow-modals allow-forms allow-popups");
      frame.setAttribute("referrerpolicy", "no-referrer"); frame.setAttribute("allow", "");
      frame.srcdoc = srcdoc; box.appendChild(frame);
      if (!wantReady) ready = true;
    }
    function note(t, k) { killFrame(); box.innerHTML = '<div class="ccp-note">' + IC[k || "info"] + " " + t + "</div>"; }
    function run() {
      var f = files[cur], e = ext(f.name);
      el.classList.add("pv"); setTab("p");
      inBox.hidden = e !== "py";
      if (e === "py") {
        msg(tr("Python yükleniyor", "Loading Python"), "spin");
        mkFrame(pyRunner(), true);
        pend = { k: "run", code: f.code, stdin: $(".ccp-in textarea").value };
        $('[data-a="stop"]').hidden = false; $('[data-a="run"]').hidden = true;
        clearTimeout(timer); timer = setTimeout(function () { if (frame) { frame.contentWindow.postMessage({ k: "stop" }, "*"); msg(tr("Zaman aşımı (90 sn)", "Timed out (90 s)"), "err"); } }, 90000);
      } else if (e === "html" || e === "htm") { msg(""); mkFrame(htmlDoc(f, files)); }
      else if (e === "svg") { msg(""); mkFrame("<!doctype html><body style='margin:0;display:grid;place-items:center;height:100vh;background:#fff'>" + f.code.replace(/<script[\s\S]*?<\/script>/gi, "")); }
      else if (e === "js" || e === "mjs") {
        var h = files.filter(function (x) { return /^html?$/.test(ext(x.name)); })[0];
        if (h) { msg(""); mkFrame(htmlDoc(h, files)); } else { msg(""); mkFrame(jsRunner(f.code)); }
      } else if (e === "css") {
        var h2 = files.filter(function (x) { return /^html?$/.test(ext(x.name)); })[0];
        if (h2) { msg(""); mkFrame(htmlDoc(h2, files)); } else note(tr("CSS tek başına önizlenmez; bir HTML dosyasıyla birlikte iste.", "CSS needs an HTML file to preview."));
      } else if (e === "json") {
        try { var j = JSON.stringify(JSON.parse(f.code), null, 2); msg(tr("JSON geçerli","JSON valid"), "ok"); mkFrame("<!doctype html><style>" + BASE_CSS + "pre{margin:0;padding:10px 12px;white-space:pre-wrap}</style><pre>" + esc(j) + "</pre>"); }
        catch (er) { msg(tr("JSON geçersiz","JSON invalid"), "err"); note("<span style='color:var(--err)'>" + esc(String(er.message)) + "</span>", "err"); }
      } else if (e === "md") { msg(""); mkFrame(mdHtml(f.code)); }
      else note(tr("Bu dil tarayıcıda çalıştırılamaz. Kodu indirip kendi bilgisayarınızda çalıştırabilirsiniz.", "This language can't run in the browser. Download it and run it locally."));
    }
    function setTab(t) { el.classList.toggle("pv", t === "p"); el.querySelectorAll(".ccp-tabs button").forEach(function (b) { b.classList.toggle("on", b.dataset.a === (t === "p" ? "tp" : "tc")); }); }
    panel = {
      el: el,
      onMsg: function (ev) {
        if (!frame || ev.source !== frame.contentWindow || !ev.data || ev.data.cc !== 1) return;
        var d = ev.data;
        if (d.k === "ready") { ready = true; if (pend) { frame.contentWindow.postMessage(pend, "*"); pend = null; } return; }
        if (d.k === "st") {
          var m = { boot: [tr("Python yükleniyor", "Loading Python"), "spin"], pkg: [tr("Paketler yükleniyor", "Loading packages"), "spin"], run: [tr("Çalışıyor", "Running"), "spin"], err: [tr("Hata", "Error"), "err"], stopped: [tr("Durduruldu", "Stopped"), "stop"] }[d.s];
          if (d.s === "done") msg(d.t != null ? (d.t / 1000).toFixed(1) + " s" : tr("Tamam", "Done"), "ok");
          else if (/^pip:/.test(d.s)) msg("pip " + d.s.slice(4), "spin"); else if (m) msg(m[0], m[1]); else msg(d.s);
          if (/^(done|err|stopped)$/.test(d.s)) { clearTimeout(timer); $('[data-a="stop"]').hidden = true; $('[data-a="run"]').hidden = false; }
        }
      },
      onKey: function (e) { if (e.key === "Escape") closePanel(); }
    };
    window.addEventListener("message", panel.onMsg); document.addEventListener("keydown", panel.onKey);
    el.addEventListener("click", function (e) {
      var b = e.target.closest("[data-a],[data-f]"); if (!b) return;
      if (b.dataset.f != null) { cur = +b.dataset.f; editing = false; showCode(); return; }
      var a = b.dataset.a;
      if (a === "x") closePanel();
      else if (a === "dl") download(files[cur].name, files[cur].code);
      else if (a === "copy") copy(files[cur].code);
      else if (a === "edit") { editing = !editing; showCode(); }
      else if (a === "run") run();
      else if (a === "stop") { if (frame) frame.contentWindow.postMessage({ k: "stop" }, "*"); }
      else if (a === "tc") setTab("c"); else if (a === "tp") setTab("p");
    });
    showCode();
    var e0 = ext(files[cur].name);
    if (autorun) run(); else if (RUNNABLE[e0] && e0 !== "py") run(), setTab("c");
    else if (!RUNNABLE[e0]) note(tr("Bu dil tarayıcıda çalıştırılamaz. Kodu indirip kendi bilgisayarınızda çalıştırabilirsiniz.", "This language can't run in the browser. Download it and run it locally."));
    else note(tr("Çalıştır düğmesine basınca çıktı burada görünür.", "Press Run and the output will appear here."), "info");
  }

  // ---------- olay yakalama (belge geneli, bir kez) ----------
  document.addEventListener("click", function (e) {
    var cm = e.target.closest && e.target.closest("[data-cc-copycmt]");
    if (cm) { e.stopPropagation(); copy(cm.closest(".cc-cmt").querySelector("pre").textContent); return; }
    var b = e.target.closest && e.target.closest("[data-cc-act]");
    if (!b) return;
    e.stopPropagation();
    var card = b.closest(".cc-card"), reg = REG.get(card.dataset.cc), f = reg && reg.files[+card.dataset.i];
    if (!f) return;
    var a = b.dataset.ccAct;
    if (a === "copy") copy(f.code); else if (a === "dl") download(f.name, f.code);
    else if (a === "open") { css(); openPanel(card.dataset.cc, +card.dataset.i, false); }
    else if (a === "run") { css(); openPanel(card.dataset.cc, +card.dataset.i, true); }
    else if (a === "full") { openPanel(card.dataset.cc, +card.dataset.i, true); if (panel) panel.el.classList.add("full"); }
    else if (a === "view") b.textContent = card.classList.toggle("code") ? tr("Önizleme", "Preview") : tr("Kod", "Code");
  }, true);
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-pl]");
    if (!b || b.disabled) return;
    e.stopPropagation();
    planAct(b.closest("[data-plid]").dataset.plid, b.dataset.pl);
  }, true);
  document.addEventListener("change", function (e) {
    var sel = e.target.closest && e.target.closest("[data-plpick]");
    if (!sel) return;
    var id = sel.closest("[data-plid]").dataset.plid, P = PLANS.get(id);
    if (P && P.state === "ask") { P.steps[+sel.dataset.plpick].pick = sel.value === "" ? null : +sel.value; planRefresh(id); }
  }, true);
  // basılı tutma menüsü kod kartlarında açılmasın, metin seçilebilsin
  ["contextmenu", "pointerdown"].forEach(function (t) { document.addEventListener(t, function (e) { if (e.target.closest && e.target.closest(".cc-wrap")) e.stopPropagation(); }, true); });

  window.CC = { icon: function (k) { css(); return IC[k] || ""; }, has: has, parse: parse, render: render, plain: plain, open: openPanel };
})();
