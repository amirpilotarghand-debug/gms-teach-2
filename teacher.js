/* GMS TEACH — AI teacher UI. Talks only to /api/teacher (key stays on the server). */
(function () {
  var MODES = {
    grammar: { t: "توضیح گرامر", ph: "مثلاً: تفاوت Akkusativ و Dativ چیست؟", hello: "هر سؤالی دربارهٔ گرامر آلمانی داری بپرس؛ ساده و با مثال توضیح می‌دهم." },
    correct: { t: "تصحیح جمله", ph: "یک یا چند جملهٔ آلمانی بنویس…", hello: "جمله‌هایت را به آلمانی بنویس تا خطاها را پیدا و دلیلشان را توضیح بدهم." },
    chat: { t: "گفت‌وگوی آزاد", ph: "Schreib etwas auf Deutsch…", hello: "Hallo! Wie geht es dir heute? 😊\n📝 به آلمانی جواب بده؛ اشتباهاتت را آرام اصلاح می‌کنم." }
  };
  var ERR = {
    no_key: "هنوز کلید ChatGPT وارد نشده؛ دکمهٔ 🔑 بالا را بزن و کلیدت را بگذار.",
    bad_key: "کلید ChatGPT معتبر نیست؛ با دکمهٔ 🔑 دوباره واردش کن.",
    quota: "اعتبار یا سهمیهٔ حساب OpenAI تمام شده است.",
    rate_limited: "درخواست‌ها زیاد بود؛ یک دقیقه صبر کن.",
    timeout: "پاسخ دیر آمد؛ دوباره امتحان کن.",
    forbidden_origin: "این آدرس اجازهٔ استفاده ندارد."
  };
  var KEYSTORE = "gms-teacher.key", KEY = "gms-teacher.v1", mode = "grammar", busy = false, built = false, S;
  function load() { try { S = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { S = {}; } S.h = S.h || {}; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function esc(s) { return s.replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function fmt(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").split("\n").map(function (l) { return '<div dir="auto">' + (l || "&nbsp;") + "</div>"; }).join(""); }
  function level() { try { return (window.GMS_HOST && window.GMS_HOST.level()) || "A2"; } catch (e) { return "A2"; } }
  function getKey() { try { return localStorage.getItem(KEYSTORE) || ""; } catch (e) { return ""; } }
  function setKey(k) { try { k ? localStorage.setItem(KEYSTORE, k) : localStorage.removeItem(KEYSTORE); } catch (e) {} }
  function hdrs() { var h = { "Content-Type": "application/json" }, k = getKey(); if (k) h["x-user-key"] = k; return h; }
  function hist() { return (S.h[mode] = S.h[mode] || []); }
  function speak(t) {
    try { var u = new SpeechSynthesisUtterance(t.replace(/📝[\s\S]*$/, "")); u.lang = "de-DE"; u.rate = .9; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {}
  }
  function bubble(role, text) {
    var d = document.createElement("div");
    d.className = "tb " + (role === "user" ? "u" : "a");
    d.innerHTML = fmt(text);
    if (role !== "user" && mode === "chat" && text.indexOf("⚠️") !== 0) {
      var b = document.createElement("button"); b.type = "button"; b.className = "tspk"; b.textContent = "🔊"; b.setAttribute("aria-label", "پخش");
      b.onclick = function () { speak(text); }; d.appendChild(b);
    }
    return d;
  }
  function render() {
    var log = document.getElementById("tLog"); log.innerHTML = "";
    log.appendChild(bubble("assistant", MODES[mode].hello));
    hist().forEach(function (m) { log.appendChild(bubble(m.role, m.content)); });
    document.getElementById("tIn").placeholder = MODES[mode].ph;
    document.querySelectorAll("#teacherRoot .ttab").forEach(function (b) { b.classList.toggle("on", b.dataset.m === mode); });
    log.scrollTop = log.scrollHeight;
  }
  function build() {
    var root = document.getElementById("teacherRoot");
    root.innerHTML =
      '<div class="tbar"><b>👩‍🏫 معلم هوشمند</b><span><button type="button" class="tclr" id="tKeyBtn">🔑 کلید</button> <button type="button" class="tclr" id="tClr">پاک‌کردن</button></span></div>' +
      '<div class="tkey" id="tKey" hidden><p>کلید OpenAI خودت را اینجا بگذار. فقط روی همین دستگاه ذخیره می‌شود و برای هر پیام مستقیم به OpenAI می‌رسد. کلید را برای کسی نفرست.</p><input id="tKeyIn" type="password" dir="ltr" autocomplete="off" placeholder="sk-..."><div class="trow"><button type="button" class="tsend" id="tKeySave">ذخیره</button><button type="button" class="tclr" id="tKeyDel">حذف کلید</button></div><small id="tKeyMsg"></small></div>' +
      '<div class="ttabs">' + Object.keys(MODES).map(function (k) { return '<button type="button" class="ttab" data-m="' + k + '">' + MODES[k].t + "</button>"; }).join("") + "</div>" +
      '<div class="tlog" id="tLog" aria-live="polite"></div>' +
      '<form class="tform" id="tForm"><textarea id="tIn" rows="2" maxlength="1000" dir="auto"></textarea><button class="tmic" id="tMic" type="button" aria-label="صحبت با میکروفون" hidden>🎙</button><button class="tsend" id="tSend" type="submit">ارسال</button></form>' +
      '<p class="tnote" id="tMicNote" hidden></p>' +
      '<p class="tnote">پاسخ‌ها را هوش مصنوعی می‌سازد و ممکن است اشتباه داشته باشد؛ برای آزمون به منبع رسمی هم نگاه کن.</p>';
    root.querySelectorAll(".ttab").forEach(function (b) { b.onclick = function () { if (busy) return; mode = b.dataset.m; S.mode = mode; save(); render(); }; });
    var kb = document.getElementById("tKey"), ki = document.getElementById("tKeyIn"), km = document.getElementById("tKeyMsg");
    function keyUI() { km.textContent = getKey() ? "✅ کلید ذخیره شده است." : "کلیدی ذخیره نشده."; }
    window.__tOpenKey = function () { kb.hidden = false; keyUI(); };
    document.getElementById("tKeyBtn").onclick = function () { kb.hidden = !kb.hidden; keyUI(); };
    document.getElementById("tKeySave").onclick = function () {
      var v = ki.value.trim();
      if (!/^sk-[A-Za-z0-9_\-]{20,200}$/.test(v)) { km.textContent = "⚠️ شکل کلید درست نیست؛ باید با sk- شروع شود."; return; }
      setKey(v); ki.value = ""; keyUI(); kb.hidden = true;
    };
    document.getElementById("tKeyDel").onclick = function () { setKey(""); ki.value = ""; keyUI(); };
    document.getElementById("tClr").onclick = function () { if (busy) return; S.h[mode] = []; save(); render(); };
    document.getElementById("tForm").onsubmit = function (e) { e.preventDefault(); viaVoice = false; send(); };
    document.getElementById("tIn").onkeydown = function (e) { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); viaVoice = false; send(); } };
    initMic();
    built = true;
  }
  var viaVoice = false, rec = null, listening = false;
  function initMic() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition, mic = document.getElementById("tMic"), note = document.getElementById("tMicNote");
    if (!SR) { note.hidden = false; note.textContent = "این مرورگر تشخیص صدا ندارد؛ برای صحبت کردن از کروم استفاده کن."; return; }
    mic.hidden = false;
    mic.onclick = function () {
      if (busy) return;
      if (listening && rec) { rec.stop(); return; }
      try { speechSynthesis.cancel(); } catch (e) {}
      rec = new SR(); rec.lang = mode === "grammar" ? "fa-IR" : "de-DE"; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
      var inp = document.getElementById("tIn"), finalText = "";
      rec.onstart = function () { listening = true; mic.classList.add("on"); note.hidden = false; note.textContent = "🎙 در حال شنیدن… حرف بزن"; };
      rec.onresult = function (e) {
        var t = ""; for (var i = e.resultIndex; i < e.results.length; i++) { t += e.results[i][0].transcript; if (e.results[i].isFinal) finalText = t; }
        inp.value = t;
      };
      rec.onerror = function (e) {
        var m = { "not-allowed": "اجازهٔ میکروفون داده نشد؛ در تنظیمات مرورگر آن را فعال کن.", "service-not-allowed": "اجازهٔ میکروفون داده نشد؛ در تنظیمات مرورگر آن را فعال کن.", "no-speech": "صدایی شنیده نشد؛ دوباره امتحان کن.", "audio-capture": "میکروفون پیدا نشد.", "network": "برای تشخیص صدا اینترنت لازم است." }[e.error];
        note.hidden = false; note.textContent = "⚠️ " + (m || "تشخیص صدا انجام نشد.");
        finalText = "";
      };
      rec.onend = function () {
        listening = false; mic.classList.remove("on");
        var t = (finalText || inp.value).trim();
        if (t && note.textContent.indexOf("⚠️") !== 0) { note.hidden = true; inp.value = t; viaVoice = true; send(); } else if (note.textContent.indexOf("⚠️") !== 0) note.hidden = true;
      };
      note.textContent = ""; try { rec.start(); } catch (e) { listening = false; }
    };
  }
  function send() {
    var inp = document.getElementById("tIn"), text = inp.value.trim();
    if (!text || busy) return;
    busy = true; inp.value = "";
    var h = hist(); h.push({ role: "user", content: text }); if (h.length > 24) h.splice(0, h.length - 24); save();
    var log = document.getElementById("tLog"); log.appendChild(bubble("user", text));
    var wait = bubble("assistant", "… در حال نوشتن"); wait.classList.add("wait"); log.appendChild(wait); log.scrollTop = log.scrollHeight;
    document.getElementById("tSend").disabled = true;
    var m = mode;
    fetch("/api/teacher", { method: "POST", headers: hdrs(), body: JSON.stringify({ mode: m, level: level(), messages: h.slice(-12) }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (x) {
        if (!x.ok || !x.j.reply) throw new Error((x.j && x.j.error) || "upstream");
        (S.h[m] = S.h[m] || []).push({ role: "assistant", content: x.j.reply }); save();
        if (viaVoice && m === "chat") speak(x.j.reply);
      })
      .catch(function (e) {
        var msg = ERR[e.message] || "ارتباط با معلم برقرار نشد؛ اینترنت را بررسی کن و دوباره بفرست.";
        var a = S.h[m]; if (a && a.length && a[a.length - 1].role === "user") { a.pop(); save(); }
        if (m === mode) { var inp2 = document.getElementById("tIn"); inp2.value = text; }
        window.__tErr = msg; window.__tNeedKey = (e.message === "no_key" || e.message === "bad_key");
      })
      .then(function () {
        busy = false; viaVoice = false; document.getElementById("tSend").disabled = false;
        if (mode === m) render();
        if (window.__tErr) { var l = document.getElementById("tLog"), d = bubble("assistant", "⚠️ " + window.__tErr); d.classList.add("err"); l.appendChild(d); l.scrollTop = l.scrollHeight; window.__tErr = null; if (window.__tNeedKey && window.__tOpenKey) { window.__tOpenKey(); } }
      });
  }
  window.GMS_TEACHER = {
    mount: function () { load(); if (S.mode && MODES[S.mode]) mode = S.mode; if (!built) build(); render(); }
  };
})();
