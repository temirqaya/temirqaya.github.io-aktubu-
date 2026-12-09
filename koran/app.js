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
<div class="hero"><span class="ar">تِلَاوَة</span><h1>Учусь читать Коран</h1><p>от первой буквы до коротких сур</p></div>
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
<a class="pdfk" href="../Pishu_po-arabski_propisi.pdf" target="_blank" rel="noopener"><i>⬇</i><span><b>Скачать прописи (PDF)</b><small>75 страниц для печати</small></span></a>
<div class="foot2">Составитель: Эльмаза Темиркалиева<br>© Все права защищены. Копирование материалов без разрешения автора запрещено.</div>`;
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
    $('#db').onclick = () => { done[id] = !done[id]; save(); lesson(id); };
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
<p>${score >= 8 ? 'Машаллах, отличный результат!' : 'Повторите урок и попробуйте ещё раз.'}</p>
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
          b.classList.add(ok ? 'right' : 'wrong');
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
