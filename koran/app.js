/* Учусь читать Коран — приложение. © Эльмаза Темиркалиева */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const app = $('#app');
  const LSK = 'tilawat-done';
  let done = {};
  try { done = JSON.parse(localStorage.getItem(LSK) || '{}'); } catch (e) {}
  const save = () => { try { localStorage.setItem(LSK, JSON.stringify(done)); } catch (e) {} };

  /* ---------- звук ---------- */
  const loaded = {};
  function load(name) {
    if (loaded[name]) return loaded[name];
    loaded[name] = new Promise(res => { const s = document.createElement('script'); s.src = 'data/' + name + '.js'; s.onload = res; s.onerror = res; document.head.appendChild(s); });
    return loaded[name];
  }
  const loadAll = () => Promise.all([load('voice'), load('names'), load('songs')]);
  let cur = null, curEl = null;
  function stop() { if (cur) { cur.pause(); cur = null; } if (curEl) { curEl.classList.remove('play'); curEl = null; } }
  function srcFor(key) {
    return (window.VOICE && VOICE[key]) || (window.SONGS && SONGS[key]) || (window.NAMES && NAMES[key]) || null;
  }
  function play(key, el, onend) {
    stop();
    const s = srcFor(key); if (!s) return false;
    const a = new Audio(s); cur = a; curEl = el || null;
    if (el) el.classList.add('play');
    a.onended = () => { if (el) el.classList.remove('play'); if (cur === a) { cur = null; curEl = null; } if (onend) onend(); };
    a.play().catch(() => {});
    return true;
  }
  const norm = t => t.replace(/[ \s]+/g, ' ').trim();
  const has = k => !!srcFor(k);


  /* ---------- звуковые эффекты (Web Audio, общий выключатель с тренажёром письма) ---------- */
  let AC = null, MUTE = false, scr = null;
  try { MUTE = localStorage.getItem('aktubu-mute') === '1'; } catch (e) {}
  function ac() { if (MUTE) return null; try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { return null; } return AC; }
  function tone(f, t0, dur, vol, type) { const c = ac(); if (!c) return; const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + t0;
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + .05); }
  function noise(dur, freq, vol) { const c = ac(); if (!c) return; const n = c.createBufferSource(), b = c.createBuffer(1, c.sampleRate * dur, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); n.buffer = b; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
    const g = c.createGain(); g.gain.value = vol; n.connect(f).connect(g).connect(c.destination); n.start(); }
  const SND = {
    tap() { tone(880, 0, .08, .05, 'triangle'); },
    page() { noise(.18, 2400, .05); },
    next() { tone(659.25, 0, .18, .07); tone(987.77, .1, .3, .07); },
    ok() { [523.25, 659.25, 783.99].forEach((f, i) => tone(f, i * .1, .4, .08)); },
    soft() { tone(392, 0, .25, .07); tone(349.23, .14, .35, .06); },
    done() { [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, i * .11, .7, .08)); },
    erase() { noise(.25, 1800, .12); },
  };
  function scratchStart() { const c = ac(); if (!c) return; try {
    const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const n = c.createBufferSource(); n.buffer = b; n.loop = true; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = .8;
    const g = c.createGain(); g.gain.value = 0; n.connect(f).connect(g).connect(c.destination); n.start(); scr = { n, g }; } catch (e) {} }
  function scratchSpeed(v) { if (scr && AC) scr.g.gain.setTargetAtTime(Math.min(.035, v * .004), AC.currentTime, .03); }
  function scratchStop() { if (scr) { try { scr.g.gain.setTargetAtTime(0, AC.currentTime, .03); const n = scr.n; setTimeout(() => { try { n.stop(); } catch (e) {} }, 150); } catch (e) {} scr = null; } }
  let quiet = false;   // кнопки со своим звуком
  document.addEventListener('click', e => {
    const el = e.target.closest('a, button'); if (!el || quiet) return;
    if (el.closest('.qo') || el.id === 'db' || el.dataset.sfx === 'no') return;
    if (el.closest('.navb') || el.matches('.blk, .main, .it, .tm a')) SND.page(); else SND.tap();
  }, true);

  /* делаем звучащими все арабские надписи, для которых есть запись */
  function wire(root) {
    root.querySelectorAll('.ayh').forEach(el => el.addEventListener('click', e => { e.stopPropagation(); play(el.dataset.a, el); }));
    root.querySelectorAll('.sbism[data-a]').forEach(el => { if (has(el.dataset.a)) { el.classList.add('snd'); el.addEventListener('click', () => play(el.dataset.a, el)); } });
    root.querySelectorAll('.sura[data-w]').forEach(el => {
      const w = el.dataset.w;
      if (!has(w)) return;
      const b = document.createElement('button'); b.className = 'playall'; b.textContent = '▶ Слушать всю суру';
      b.onclick = () => play(w, b);
      el.querySelector('.sh').after(b);
      const h = document.createElement('p'); h.className = 'hint'; h.textContent = 'Нажмите на аят, чтобы послушать его отдельно';
      b.after(h);
    });
    const sel = '.ar, .wgrid span, .sgrid span, .cmp span, .mgrid span, .al, .twl, .ml, .seven span, .ff, .rlet, .cs .ar, .tr span, .qz1 .ar, .frm .ar, .fgi .ar, .smc .ls, .stopt .ar';
    root.querySelectorAll(sel).forEach(el => {
      if (el.closest('.ayh, .sura, header, .saw') || el.dataset.w) return;
      if (el.querySelector('*') && !el.matches('.wgrid span, .sgrid span, .cmp span')) return;
      const txt = norm(el.textContent);
      if (!txt) return;
      if (has(txt)) { el.classList.add('snd'); el.addEventListener('click', e => { e.stopPropagation(); play(txt, el); }); return; }
      const toks = txt.split(' ');
      if (toks.length > 1 && toks.every(has)) {
        el.textContent = '';
        toks.forEach((t, i) => {
          const s = document.createElement('x-t'); s.className = 'tok'; s.textContent = t;
          s.addEventListener('click', e => { e.stopPropagation(); play(t, s); });
          el.appendChild(s); if (i < toks.length - 1) el.appendChild(document.createTextNode(' '));
        });
      }
    });
  }

  /* ---------- данные ---------- */
  const BLOCKS = {
    main: { t: 'Алфавит и таджвид', ar: 'الحُرُوفُ وَالتَّجْوِيد', list: LS.main },
    makh: { t: 'Махраджи', ar: 'مَخَارِجُ الحُرُوف', list: LS.main.filter(l => ['makharij', 'alphabet', 'thick'].includes(l.id)) },
    namaz: { t: 'Намаз', ar: 'الصَّلَاة', list: LS.namaz },
    sur: { t: 'Суры', ar: 'السُّوَر', list: LS.sur },
    check: { t: 'Проверь себя', ar: 'المُرَاجَعَة', list: LS.check },
  };
  const ALL = [].concat(LS.main, LS.namaz, LS.sur, LS.check);
  const byId = Object.fromEntries(ALL.map(l => [l.id, l]));
  const blockOf = id => (LS.main.some(l => l.id === id) ? 'main' : LS.namaz.some(l => l.id === id) ? 'namaz' : LS.sur.some(l => l.id === id) ? 'sur' : 'check');

  function top(title, back) {
    return `<div class="top"><button onclick="location.hash='${back}'">←</button><div class="tt">${title}</div></div>`;
  }

  /* ---------- главная ---------- */
  function home() {
    const m = LS.main, n = m.filter(l => done[l.id]).length;
    app.innerHTML = `
<button class="mute" id="mu" data-sfx="no" aria-label="Звук">${MUTE ? '🔇' : '🔊'}</button><div class="hero"><span class="ar">تِلَاوَة</span><h1>Учусь читать Коран</h1><p>от первой буквы до коротких сур</p></div>
<div class="prog"><i style="width:${Math.round(n / m.length * 100)}%"></i></div>
<div class="progt">Пройдено уроков: ${n} из ${m.length}</div>
<a class="main" href="#b/main"><div class="ar">الحُرُوفُ وَالتَّجْوِيد</div><b>Алфавит и таджвид</b><span>Основной курс: буквы, огласовки, знаки и правила чтения — ${m.length} уроков по порядку</span><em>${n ? 'Продолжить' : 'Начать'}</em></a>
<div class="blocks">
<a class="blk" href="#l/makharij"><span class="ar">مَخَارِج</span><b>Махраджи</b><span>Видео, разрезы и звук каждой буквы</span></a>
<a class="blk" href="#b/sur"><span class="ar">السُّوَر</span><b>Суры</b><span>Слушать и читать с переводом</span></a>
<a class="blk" href="#b/namaz"><span class="ar">الصَّلَاة</span><b>Намаз</b><span>Абдест, порядок намаза и все молитвы</span></a>
<a class="blk" href="#t"><span class="ar">التَّدْرِيب</span><b>Тренажёр</b><span>Проверь себя: буквы, слоги, правила</span></a>
<a class="blk wide" href="pisat/"><span class="ar">أَكْتُبُ بِالْعَرَبِيَّةِ</span><b>Пишу по-арабски</b><span>Тренажёр письма: обводите буквы пальцем</span></a>
</div>
<a class="pdfk" href="../Pishu_po-arabski_propisi.pdf" download="Pishu_po-arabski_propisi.pdf"><i>⬇</i><span><b>Скачать прописи (PDF)</b><small>75 страниц для печати</small></span></a>
<details class="how"><summary>Как пользоваться приложением</summary>
<ol>
<li><b>Откройте ссылку в Safari</b> на iPhone или в Chrome на Android.</li>
<li><b>Поставьте на экран телефона.</b> iPhone: кнопка «Поделиться» внизу → «На экран Домой». Android: меню ⋮ → «Добавить на главный экран». Появится значок, как у обычного приложения.</li>
<li><b>Начните с «Алфавита и таджвида»</b> и проходите уроки по порядку. В конце урока нажмите «Отметить урок пройденным».</li>
<li><b>Нажимайте на арабские буквы и слова</b> — они звучат. Аяты сур можно слушать по одному или всю суру целиком.</li>
<li><b>Пишите буквы пальцем</b> в уроке «Пишем буквы» или в тренажёре «Пишу по-арабски».</li>
<li><b>Скачайте прописи</b> кнопкой выше: PDF сохранится в «Файлы», его можно распечатать.</li>
<li><b>Звук</b> выключается кнопкой 🔊 вверху. Если не слышно ничего, проверьте беззвучный режим телефона.</li>
<li><b>Прогресс хранится в телефоне.</b> Не очищайте данные сайта в браузере, иначе отметки пропадут.</li>
</ol></details>
<div class="foot2">Составитель: Эльмаза Темиркалиева<br>© Все права защищены. Копирование материалов без разрешения автора запрещено.</div>`;
  }

  document.addEventListener('click', e => { if (e.target.id === 'mu') { MUTE = !MUTE; try { localStorage.setItem('aktubu-mute', MUTE ? '1' : '0'); } catch (x) {} e.target.textContent = MUTE ? '🔇' : '🔊'; SND.tap(); } });

  /* ---------- урок «Пишем буквы»: прописи пальцем ---------- */
  const WL = [["ا", "Алиф", 0], ["ب", "Ба", 1], ["ت", "Та", 1], ["ث", "Са", 1], ["ج", "Джим", 1], ["ح", "Ха", 1], ["خ", "Хо", 1], ["د", "Даль", 0], ["ذ", "Заль", 0], ["ر", "Ра", 0], ["ز", "Зайн", 0], ["س", "Син", 1], ["ش", "Шин", 1], ["ص", "Сад", 1], ["ض", "Дад", 1], ["ط", "Та", 1], ["ظ", "За", 1], ["ع", "Айн", 1], ["غ", "Гайн", 1], ["ف", "Фа", 1], ["ق", "Каф", 1], ["ك", "Кяф", 1], ["ل", "Лям", 1], ["م", "Мим", 1], ["ن", "Нун", 1], ["ه", "Ха лёгкая", 1], ["و", "Вав", 0], ["ي", "Йе", 1]];
  function wforms(ch, con) { if (ch === 'ا') return ['ا', 'ـا']; if (!con) return [ch, 'ـ' + ch]; return [ch + 'ـ', 'ـ' + ch + 'ـ', 'ـ' + ch]; }
  function wsvg(items, first, fs) {
    const W = 120, BL = 24, n = 4; let g = `<line x1="0" y1="${BL}" x2="${W}" y2="${BL}" stroke="#BFAF8A" stroke-width=".4"/><line x1="0" y1="${BL - 13}" x2="${W}" y2="${BL - 13}" stroke="#E6DCC6" stroke-width=".35" stroke-dasharray="1.5 1.5"/>`;
    items.forEach((t, i) => { const x = W - (i + .5) * W / n; g += `<text x="${x.toFixed(1)}" y="${BL}" font-family="Q" font-size="${fs || 25}" fill="${first && i === 0 ? '#1E4636' : '#DDD2B8'}" text-anchor="middle" direction="rtl">${t}</text>`; });
    return `<svg viewBox="0 0 120 42">${g}</svg>`;
  }
  let WI = 0; try { WI = +localStorage.getItem('tilawat-wl') || 0; } catch (e) {}
  function keep() { try { localStorage.setItem('tilawat-wl', WI); } catch (e) {} }
  function writeLesson(box) {
    if (!box) return;
    const [ch, nm, con] = WL[WI], f = wforms(ch, con), fr = f.concat(f, f).slice(0, 4), wide = 'سشصضقنيل'.includes(ch);
    box.innerHTML = `<div class="wchips">${WL.map((l, i) => `<button class="${i === WI ? 'on' : ''}" data-i="${i}" data-sfx="no">${l[0]}</button>`).join('')}</div>
<div class="wcard"><div class="wh"><b>${WI + 1}. ${nm}</b><span class="wf">${f.join('  ')}</span><button class="wsn" id="wsn" data-sfx="no">🔊</button></div>
<div class="wr">${wsvg(Array(4).fill(ch), true, wide ? 19 : 23)}<canvas></canvas></div>
<div class="wr">${wsvg(fr, true, wide ? 17 : 21)}<canvas></canvas></div>
<div class="wr">${wsvg([], false)}<canvas></canvas></div>
<div class="wbtn"><button id="wer" data-sfx="no">Стереть</button><button id="wnx" data-sfx="no">${WI < WL.length - 1 ? 'Следующая →' : 'Сначала →'}</button></div></div>
<a class="btn" href="pisat/">Тренажёр письма с проверкой</a>`;
    box.querySelectorAll('.wchips button').forEach(b => b.onclick = () => { WI = +b.dataset.i; keep(); SND.next(); writeLesson(box); });
    const on = box.querySelector('.wchips .on'), cw = box.querySelector('.wchips');
    if (on) cw.scrollLeft = on.offsetLeft - cw.clientWidth / 2 + on.offsetWidth / 2;
    $('#wsn', box).onclick = e => { const el = e.currentTarget; load('names').then(() => play(ch, el)); };
    const cvs = [...box.querySelectorAll('.wr canvas')];
    cvs.forEach(pen);
    $('#wer', box).onclick = () => { SND.erase(); cvs.forEach(c => c.getContext('2d').clearRect(0, 0, c.width, c.height)); };
    $('#wnx', box).onclick = () => { WI = (WI + 1) % WL.length; keep(); SND.next(); writeLesson(box); };
  }
  function pen(c) {
    const r = c.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2.5);
    c.width = Math.round(r.width * d); c.height = Math.round(r.height * d);
    const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.lineCap = x.lineJoin = 'round'; x.strokeStyle = x.fillStyle = '#1E4636'; x.lineWidth = Math.max(3, r.width / 95);
    let last = null, lt = 0;
    const pt = e => { const b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    c.addEventListener('pointerdown', e => { e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch (q) {} last = pt(e); lt = performance.now(); scratchStart(); x.beginPath(); x.arc(last[0], last[1], x.lineWidth / 2, 0, 7); x.fill(); });
    c.addEventListener('pointermove', e => { if (!last) return; e.preventDefault(); const p = pt(e), now = performance.now();
      x.beginPath(); x.moveTo(last[0], last[1]); x.lineTo(p[0], p[1]); x.stroke();
      scratchSpeed(Math.hypot(p[0] - last[0], p[1] - last[1]) / Math.max(1, now - lt) * 16); last = p; lt = now; });
    const end = () => { last = null; scratchStop(); };
    c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end); c.addEventListener('lostpointercapture', end);
  }

  /* ---------- список уроков блока ---------- */
  function block(id) {
    const b = BLOCKS[id];
    let extra = '';
    if (id === 'check') extra = `<a class="it" href="#t"><span class="n">★</span><b>Тренажёр со звуком</b></a>`;
    app.innerHTML = top(b.t, '') + extra + `<div class="list">${b.list.map((l, i) =>
      `<a class="it${done[l.id] ? ' done' : ''}" href="#l/${l.id}"><span class="n">${done[l.id] ? '✓' : i + 1}</span><b>${l.t}</b>${l.ar ? `<span class="ar">${l.ar}</span>` : ''}</a>`).join('')}</div>`;
  }

  /* ---------- урок ---------- */
  function lesson(id) {
    const l = byId[id]; if (!l) return home();
    const bid = blockOf(id), list = BLOCKS[bid].list, i = list.indexOf(l);
    const prev = list[i - 1], next = list[i + 1];
    app.innerHTML = top(l.t, 'b/' + bid) + l.html +
      `<button class="done-b${done[id] ? ' ok' : ''}" id="db">${done[id] ? '✓ Урок пройден' : 'Отметить урок пройденным'}</button>
<div class="navb">${prev ? `<a href="#l/${prev.id}">← Назад</a>` : ''}${next ? `<a href="#l/${next.id}">Дальше →</a>` : `<a href="#">На главную</a>`}</div>`;
    $('#db').onclick = () => { done[id] = !done[id]; save(); if (done[id]) SND.done(); else SND.tap(); lesson(id); };
    if (id === 'write') writeLesson($('#wl'));
    loadAll().then(() => wire(app));
    window.scrollTo(0, 0);
  }

  /* ---------- тренажёр ---------- */
  const SUNM = [['ٱلنَّاسِ', 1], ['ٱلۡفَلَقِ', 0], ['ٱلصَّمَدُ', 1], ['ٱلۡعَصۡرِ', 0], ['ٱلدِّينِ', 1], ['ٱلۡبَيۡتِ', 0], ['ٱلشِّتَآءِ', 1], ['ٱلۡيَتِيمَ', 0], ['ٱلرَّحِيمِ', 1], ['ٱلۡكَوۡثَرَ', 0], ['ٱلصَّيۡفِ', 1], ['ٱلۡفِيلِ', 0], ['ٱلتِّينِ', 1], ['ٱلۡقَدۡرِ', 0], ['ٱلزَّيۡتُونِ', 1], ['ٱلۡحَمۡدُ', 0]];
  const RULES = [['مِّن مَّسَدِۭ', 'идгам с гунной'], ['أَنۡعَمۡتَ', 'изхар'], ['لَيُنۢبَذَنَّ', 'икляб'], ['ٱلۡإِنسَٰنَ', 'ихфа'], ['تَرۡمِيهِم بِحِجَارَةࣲ', 'губной ихфа'],
    ['أَطۡعَمَهُم مِّن', 'губной идгам'], ['يَكُن لَّهُۥ', 'идгам без гунны'], ['جَآءَ', 'слитный мадд'], ['وَلَا ٱلضَّآلِّينَ', 'обязательный мадд'], ['إِنَّآ أَعۡطَيۡنَٰكَ', 'раздельный мадд'], ['ٱلۡفَجۡرِ', 'калькаля'], ['إِنَّ', 'гунна']];
  const MODES = {
    letter: { t: 'Узнай букву', d: 'Слушаете название — выбираете букву' },
    syl: { t: 'Узнай слог', d: 'Слушаете слог — выбираете верный' },
    sun: { t: 'Солнечная или лунная', d: 'Определите букву после артикля' },
    rule: { t: 'Какое правило?', d: 'Правило таджвида в слове' },
  };
  const BEST = 'tilawat-best';
  let best = {}; try { best = JSON.parse(localStorage.getItem(BEST) || '{}'); } catch (e) {}
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function trainer() {
    app.innerHTML = top('Тренажёр', '') + `<div class="tm">${Object.entries(MODES).map(([k, m]) =>
      `<a href="#q/${k}">${m.t}${best[k] != null ? `<em>★ ${best[k]}/10</em>` : ''}<i>${m.d}</i></a>`).join('')}</div>
<div class="sech">Задания из книги</div><div class="list">${LS.check.map(l => `<a class="it" href="#l/${l.id}"><span class="n">✎</span><b>${l.t}</b></a>`).join('')}</div>`;
  }
  function makeQ(mode) {
    if (mode === 'letter') {
      const L = Object.keys(NAMES), a = shuffle(L)[0];
      return { key: a, opts: shuffle([a].concat(shuffle(L.filter(x => x !== a)).slice(0, 3))), ans: a, text: false };
    }
    if (mode === 'syl') {
      const S = Object.keys(VOICE).filter(k => k.length === 2), a = shuffle(S)[0];
      const near = S.filter(k => k !== a && (k[0] === a[0] || k[1] === a[1]));
      return { key: a, opts: shuffle([a].concat(shuffle(near).slice(0, 3))), ans: a, text: false };
    }
    if (mode === 'sun') {
      const [w, s] = shuffle(SUNM)[0];
      return { show: w, opts: ['Солнечная', 'Лунная'], ans: s ? 'Солнечная' : 'Лунная', text: true };
    }
    const [w, r] = shuffle(RULES)[0];
    return { show: w, opts: shuffle([r].concat(shuffle(RULES.map(x => x[1]).filter(x => x !== r)).slice(0, 3))), ans: r, text: true };
  }
  function quiz(mode) {
    loadAll().then(() => {
      let n = 0, score = 0;
      const step = () => {
        if (n === 10) {
          if (best[mode] == null || score > best[mode]) { best[mode] = score; try { localStorage.setItem(BEST, JSON.stringify(best)); } catch (e) {} }
          app.innerHTML = top(MODES[mode].t, 't') + `<div class="qbox"><div class="qq">Результат</div><div class="score">${score} / 10</div>
<p>${(score >= 8 ? SND.done() : SND.next()) || ''}${score >= 8 ? 'Машаллах, отличный результат!' : 'Повторите урок и попробуйте ещё раз.'}</p>
<div class="navb"><a href="#q/${mode}" onclick="setTimeout(()=>dispatchEvent(new HashChangeEvent('hashchange')),0)">Ещё раз</a><a href="#t">К тренажёру</a></div></div>`;
          return;
        }
        const q = makeQ(mode);
        app.innerHTML = top(MODES[mode].t, 't') + `<div class="qbox"><div class="qn">Вопрос ${n + 1} из 10 · верно ${score}</div>
${q.key ? `<div class="qq">Послушайте и выберите</div><button class="qplay" id="qp">▶</button>` : `<div class="qbig">${q.show}</div>`}
<div class="qo">${q.opts.map(o => `<button class="${q.text ? 't' : ''}" data-o="${o}">${o}</button>`).join('')}</div></div>`;
        if (q.key) { const p = $('#qp'); p.onclick = () => play(q.key, p); setTimeout(() => play(q.key, p), 250); }
        app.querySelectorAll('.qo button').forEach(b => b.onclick = () => {
          const ok = b.dataset.o === q.ans; if (ok) score++;
          b.classList.add(ok ? 'right' : 'wrong'); if (ok) SND.ok(); else SND.soft();
          if (!ok) app.querySelector(`.qo button[data-o="${q.ans}"]`).classList.add('right');
          app.querySelectorAll('.qo button').forEach(x => x.disabled = true);
          n++; setTimeout(step, ok ? 700 : 1500);
        });
      };
      step();
    });
  }

  /* ---------- маршруты ---------- */
  function route() {
    stop();
    const h = location.hash.slice(1);
    if (h.startsWith('b/')) block(h.slice(2));
    else if (h.startsWith('l/')) lesson(h.slice(2));
    else if (h === 't') trainer();
    else if (h.startsWith('q/')) quiz(h.slice(2));
    else home();
    window.scrollTo(0, 0);
  }
  addEventListener('hashchange', route);
  route();
  load('names');
})();
