// ===== ✏️ 내 문제 만들기 + 🏆 종합 점수 =====
// 문제는 이 기기(브라우저)에만 저장됨. 다른 컴퓨터로 옮길 때는 "글로 옮기기"를 씀.
(function () {
    const $ = id => document.getElementById(id), esc = t => escapeHtml(t);
    const KEY = 'my-quiz', MAX_Q = 50, MAX_SET = 30;
    const KINDS = { ox: '⭕ OX', mc: '🔢 객관식', text: '✍️ 글로 답하기' };
    const str = (v, n) => String(v == null ? '' : v).slice(0, n);
    const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

    // ---------- 저장 ----------
    function cleanQ(q) {
        q = q || {};
        const k = KINDS[q.k] ? q.k : 'ox', c = Array.isArray(q.c) ? q.c.slice(0, 6).map(x => str(x, 60)) : [];
        while (c.length < 4) c.push('');
        return { k, t: str(q.t, 300), e: str(q.e, 300), ox: q.ox === true || q.ox === false ? q.ox : null, c, a: Number.isInteger(q.a) && q.a >= 0 && q.a < c.length ? q.a : -1, w: str(q.w, 120) };
    }
    const cleanSet = s => ({ id: str(s && s.id, 20) || uid(), name: str(s && s.name, 24) || '내 문제', qs: (Array.isArray(s && s.qs) ? s.qs : []).slice(0, MAX_Q).map(cleanQ) });
    let D = { sets: [], cur: '', order: true };
    function load() {
        try {
            const v = JSON.parse(localStorage.getItem(KEY) || 'null');
            if (v && Array.isArray(v.sets)) D = { sets: v.sets.slice(0, MAX_SET).map(cleanSet), cur: v.cur, order: v.order !== false };
        } catch (e) {}
        if (!D.sets.length) D.sets.push(cleanSet({ name: '내 문제 1' }));
        if (!D.sets.some(s => s.id === D.cur)) D.cur = D.sets[0].id;
    }
    load();
    window.addEventListener('storage', e => { if (e.key === KEY) { load(); if (isOpen()) draw(); refresh(); } }); // 다른 창에서 고침
    let warned = false;
    function save() {
        try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { if (!warned) { warned = true; showToast('⚠️ 이 브라우저에는 저장이 안 돼요. "글로 옮기기"로 복사해 두세요!'); } }
    }
    const cur = () => D.sets.find(s => s.id === D.cur) || D.sets[0];

    // ---------- 게임에 쓸 문제 ----------
    const words = w => String(w || '').split('/').map(x => x.trim()).filter(x => normalizeTitle(x));
    function missing(q) { // 아직 덜 적은 것 (다 적었으면 빈 글)
        if (!q.t.trim()) return '문제를 적어 주세요';
        if (q.k === 'ox') return q.ox === null ? 'O인지 X인지 골라 주세요' : '';
        if (q.k === 'text') return words(q.w).length ? '' : '정답을 적어 주세요';
        if (q.c.filter(x => x.trim()).length < 2) return '보기를 2개 넘게 적어 주세요';
        return q.a >= 0 && q.c[q.a].trim() ? '' : '정답 보기를 골라 주세요';
    }
    function toGame(q) {
        const o = { mine: 1, kind: q.k, text: q.t.trim(), explanation: q.e.trim() };
        if (q.k === 'ox') o.isBible = q.ox;
        else if (q.k === 'text') { const w = words(q.w); o.title = w[0]; o.aliases = w.slice(1); }
        else { o.choices = q.c.map(x => x.trim()).filter(Boolean); o.answer = q.c.slice(0, q.a).filter(x => x.trim()).length; }
        return o;
    }
    window.myReady = () => cur().qs.filter(q => !missing(q)).map(toGame);
    window.mySetName = () => cur().name;
    window.pickMyQuestions = function () {
        const all = window.myReady(), n = qCountFor('mine'), got = pickFreshQuestions(all, n);
        return D.order ? all.filter(q => got.includes(q)) : got;
    };
    window.myAnswerText = q => q.kind === 'mc' ? `${q.answer + 1}번 ${q.choices[q.answer]}` : q.kind === 'ox' ? (q.isBible ? 'O (맞아요)' : 'X (틀려요)') : q.title;

    // ---------- TV 화면·결과 ----------
    window.myTvHtml = function (q, rev) {
        const picks = Object.values((live && live.picks) || {}), n = v => rev ? `<em>${picks.filter(x => x === v).length}명</em>` : '';
        const cls = v => rev ? (rightPick(q) === v ? 'win' : 'lose') : '';
        const body = q.kind === 'ox' ? `<div class="two"><div class="o ${cls(true)}"><b>O</b><span>맞아요</span>${n(true)}</div><div class="x ${cls(false)}"><b>X</b><span>틀려요</span>${n(false)}</div></div>`
            : q.kind === 'mc' ? `<div class="my-four ${q.choices.length > 4 ? 'six' : ''}">${q.choices.map((c, i) => `<div class="${cls(i)}"><b>${i + 1}</b><span>${esc(c)}</span>${n(i)}</div>`).join('')}</div>`
            : '<div class="my-type">✍️ 폰에 정답을 적어 보내세요</div>';
        return `<div class="live-ox-in my-q"><p class="${q.text.length > 60 ? 'long' : ''}">${esc(q.text)}</p>${body}</div>`;
    };
    window.myReviewHtml = function (q, idx, marks, cardClass, badge) {
        const st = marks === null ? '' : marks[idx] === '1' ? 'right' : 'wrong';
        return `<div class="p-4 rounded-2xl ${cardClass(st)} space-y-2">
            <div class="flex items-center justify-between flex-wrap gap-2"><div class="flex items-center gap-2 flex-wrap"><span class="text-xs font-black text-slate-300">문제 ${idx + 1}</span>${st ? badge(st, st === 'right' ? '내가 맞힘 ⭕' : '못 맞힘 ❌') : ''}</div>
                <span class="px-2.5 py-0.5 rounded-full text-xs font-black bg-amber-500/20 text-amber-300">정답: ${esc(window.myAnswerText(q))}</span></div>
            <p class="text-sm text-white font-bold">${esc(q.text)}</p>
            ${q.kind === 'mc' ? `<p class="text-xs text-slate-300">${q.choices.map((c, i) => `${i + 1}) ${esc(c)}`).join(' · ')}</p>` : ''}
            ${q.explanation ? `<div class="text-xs text-slate-300 pt-1 border-t border-white/10">${esc(q.explanation)}</div>` : ''}</div>`;
    };

    // ---------- 대기실: 묶음 고르기 ----------
    window.renderMyRow = function () {
        const el = $('my-row'); if (!el) return;
        const on = currentRole === 'host' && selectedCategory === 'mine'; el.classList.toggle('hidden', !on); if (!on) return;
        const s = cur(), ok = window.myReady().length, bad = s.qs.length - ok;
        el.innerHTML = `<div class="flex items-center justify-between flex-wrap gap-2"><span class="text-sm font-black text-amber-400">2. 어떤 문제로 할까요? <span class="text-xs font-medium text-slate-400">${ok ? `쓸 수 있는 문제 ${ok}개` : '아직 만든 문제가 없어요'}${bad ? ` · 덜 적은 문제 ${bad}개는 안 나와요` : ''}</span></span>
                <button type="button" onclick="myOpen()" class="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm">✏️ 문제 만들기 · 고치기</button></div>
            <div class="flex flex-wrap items-center gap-1.5">${D.sets.map(x => `<button type="button" class="dopt text-sm ${x.id === s.id ? 'on' : ''}" onclick="myPick('${esc(x.id)}')">${esc(x.name)} (${x.qs.filter(q => !missing(q)).length})</button>`).join('')}
                <span class="ml-auto flex gap-1"><button type="button" class="dopt text-xs ${D.order ? 'on' : ''}" onclick="myOrder(true)">적은 순서대로</button><button type="button" class="dopt text-xs ${D.order ? '' : 'on'}" onclick="myOrder(false)">섞어서</button></span></div>`;
    };
    function refresh() { if (currentRole === 'host' && latestRoomData && latestRoomData.status === 'lobby') updateStartButtonText(); }
    window.myPick = id => { D.cur = id; delete qCounts.mine; save(); if (isOpen()) draw(); refresh(); };
    window.myOrder = v => { D.order = v; save(); refresh(); };

    // ---------- 만들기 창 ----------
    const isOpen = () => !!$('my-modal') && !$('my-modal').classList.contains('hidden');
    let undo = null, delAsk = false, textMode = false;
    window.myOpen = function () {
        let m = $('my-modal');
        if (!m) { m = document.createElement('div'); m.id = 'my-modal'; document.body.appendChild(m); wire(m); }
        undo = null; delAsk = false; textMode = false; m.classList.remove('hidden'); draw();
        // 참가자가 들어와 있으면 TV에 정답이 보일 수 있으니 한 번 가림
        const cover = m.querySelector('.my-cover'); cover.classList.toggle('hidden', !(currentRole === 'host' && latestRoomData && Object.keys(latestRoomData.players || {}).length));
        m.scrollTop = 0;
    };
    window.myClose = function () { $('my-modal').classList.add('hidden'); delete qCounts.mine; save(); refresh(); };
    function card(q, i, n) {
        const miss = missing(q);
        const body = q.k === 'ox' ? `<div class="flex gap-2"><button type="button" data-ox="1" class="my-pick ${q.ox === true ? 'on' : ''}">⭕ 맞아요 (O)</button><button type="button" data-ox="0" class="my-pick ${q.ox === false ? 'on' : ''}">❌ 틀려요 (X)</button></div>`
            : q.k === 'mc' ? `<div class="my-cs">${q.c.map((c, j) => `<div class="${q.a === j ? 'on' : ''}"><button type="button" data-a="${j}" title="이 보기가 정답">${q.a === j ? '✓ 정답' : j + 1 + '번'}</button><input data-c="${j}" maxlength="60" value="${esc(c)}" placeholder="보기 ${j + 1}${j > 1 ? ' (없어도 돼요)' : ''}"></div>`).join('')}</div><p class="text-xs font-bold text-slate-400">맞는 보기의 번호를 눌러 정답으로 정하세요</p>`
            : `<input data-f="w" maxlength="120" value="${esc(q.w)}" placeholder="정답 (다른 답도 되면 / 로 나눠요. 예: 예수님/예수)">`;
        return `<div class="my-card ${miss ? 'bad' : ''}" data-i="${i}">
            <div class="flex items-center gap-2 flex-wrap"><b class="text-amber-300 text-lg">${i + 1}</b>${Object.entries(KINDS).map(([k, t]) => `<button type="button" data-k="${k}" class="dopt text-xs ${q.k === k ? 'on' : ''}">${t}</button>`).join('')}
                <span class="ml-auto flex gap-1"><button type="button" data-mv="-1" class="dopt text-xs" aria-label="위로" ${i ? '' : 'disabled'}>▲</button><button type="button" data-mv="1" class="dopt text-xs" aria-label="아래로" ${i < n - 1 ? '' : 'disabled'}>▼</button><button type="button" data-del class="dopt text-xs" aria-label="지우기">🗑</button></span></div>
            <textarea data-f="t" rows="2" maxlength="300" placeholder="문제를 적으세요. 예: 요나는 큰 물고기 배 속에 사흘 동안 있었다">${esc(q.t)}</textarea>
            ${body}
            <input data-f="e" maxlength="300" value="${esc(q.e)}" placeholder="설명 (정답과 함께 나와요. 없어도 돼요)">
            <p class="my-miss">${miss ? '✋ ' + miss : ''}</p></div>`;
    }
    function draw() {
        const m = $('my-modal'), s = cur(), ok = s.qs.filter(q => !missing(q)).length, cov = m.querySelector('.my-cover'), covered = cov && !cov.classList.contains('hidden');
        m.innerHTML = `<div class="my-box">
            <div class="my-head"><h3>✏️ 내 문제 만들기</h3><span id="my-count">${ok}개 완성</span><button type="button" onclick="myClose()" class="my-done">다 했어요</button></div>
            <div class="flex flex-wrap gap-1.5">${D.sets.map(x => `<button type="button" class="dopt text-sm ${x.id === s.id ? 'on' : ''}" onclick="myPick('${esc(x.id)}')">${esc(x.name)}</button>`).join('')}<button type="button" class="dopt text-sm" data-act="new">＋ 새 묶음</button></div>
            <div class="flex flex-wrap items-center gap-2"><label class="text-sm font-black text-slate-300">묶음 이름</label><input id="my-name" maxlength="24" value="${esc(s.name)}" class="flex-1 min-w-[9rem]"><button type="button" class="dopt text-sm" data-act="text">📋 글로 옮기기</button><button type="button" class="dopt text-sm ${delAsk ? 'on' : ''}" data-act="delset">${delAsk ? '정말 지울까요?' : '묶음 지우기'}</button></div>
            ${textMode ? textBox(s) : `<div id="my-list">${s.qs.map((q, i) => card(q, i, s.qs.length)).join('') || '<p class="text-center py-8 text-slate-400 font-bold">아래 버튼을 눌러 첫 문제를 만들어 보세요!</p>'}</div>
            ${undo ? '<button type="button" class="dopt w-full" data-act="undo">↩️ 방금 지운 문제 되돌리기</button>' : ''}
            <div class="my-add">${Object.entries(KINDS).map(([k, t]) => `<button type="button" data-add="${k}">＋ ${t}</button>`).join('')}</div>`}
            <p class="text-xs font-bold text-slate-400 text-center">적는 대로 저장돼요. 이 컴퓨터(브라우저)에만 저장되니, 중요한 문제는 "글로 옮기기"로 복사해 두세요.</p>
        </div><div class="my-cover ${covered ? '' : 'hidden'}"><div><p class="text-2xl font-black text-white">⚠️ TV에 정답이 보여요!</p><p class="font-bold text-slate-300">참가자가 들어와 있어요. TV를 잠깐 가리고 여세요.</p><button type="button" data-act="uncover" class="my-done">열기</button> <button type="button" onclick="myClose()" class="dopt">닫기</button></div></div>`;
    }

    // ---------- 글로 옮기기 (복사·붙여넣기) ----------
    function toText(s) {
        return s.qs.filter(q => q.t.trim()).map(q => [`문제: ${q.t.trim().replace(/\s*\n\s*/g, ' ')}`,
            q.k === 'mc' ? `보기: ${q.c.map((c, j) => c.trim() ? c.trim().replace(/\//g, '／') + (q.a === j ? '*' : '') : '').filter(Boolean).join(' / ')}` : `정답: ${q.k === 'ox' ? (q.ox === null ? '' : q.ox ? 'O' : 'X') : q.w.trim()}`,
            q.e.trim() ? `설명: ${q.e.trim().replace(/\s*\n\s*/g, ' ')}` : ''].filter(Boolean).join('\n')).join('\n\n');
    }
    function fromText(text) {
        const out = []; let q = null;
        const end = () => {
            if (!q) return;
            const a = (q.ans || '').trim(), ch = q.ch;
            const o = { t: q.t, e: q.e };
            if (ch.length > 1) {
                let i = ch.findIndex(c => /\*\s*$/.test(c)); const c = ch.map(x => x.replace(/\*\s*$/, '').trim()).slice(0, 6);
                if (i < 0 && a) { const num = a.match(/^[①-⑥]|^\d/); i = c.findIndex(x => normalizeKey(x) === normalizeKey(a)); if (i < 0 && num) { const k = '①②③④⑤⑥'.indexOf(num[0]); i = k >= 0 ? k : Number(num[0]) - 1; } }
                Object.assign(o, { k: 'mc', c, a: i });
            } else if (/^(o|x|ㅇ|○|⭕|❌|×|맞아요|틀려요|맞음|틀림)$/i.test(a)) Object.assign(o, { k: 'ox', ox: /^(o|ㅇ|○|⭕|맞)/i.test(a) });
            else Object.assign(o, { k: 'text', w: a });
            out.push(cleanQ(o)); q = null;
        };
        String(text || '').split(/\r?\n/).forEach(line => {
            const l = line.replace(/\*\*/g, '').trim(); if (!l) return;
            let m;
            if ((m = l.match(/^(?:문제|질문|Q)\s*\d*\s*[:：.)]\s*(.*)$/i))) { end(); q = { t: m[1], ch: [], ans: '', e: '' }; }
            else if (!q) return;
            else if ((m = l.match(/^보기\s*[:：]\s*(.*)$/))) { if (m[1]) q.ch = m[1].split(m[1].includes('/') ? '/' : ',').map(x => x.replace(/^\s*(?:[①-⑥]|\d\s*[.)번])\s*/, '').trim()).filter(Boolean); }
            else if ((m = l.match(/^(?:정답|답|A)\s*[:：]\s*(.*)$/i))) q.ans = m[1];
            else if ((m = l.match(/^(?:설명|해설)\s*[:：]\s*(.*)$/))) q.e = m[1];
            else if ((m = l.match(/^(?:[①-⑥]|\d\s*[.)번])\s*(.+)$/))) q.ch.push(m[1].trim());
            else if (!q.t) q.t = l;
        });
        end(); return out.filter(x => x.t.trim());
    }
    const textBox = s => `<div class="space-y-2"><p class="text-sm font-bold text-slate-300 break-keep">이 글을 복사해서 카톡이나 메모에 두면, 다른 컴퓨터에서 여기에 붙여넣어 쓸 수 있어요. 한꺼번에 적어 넣어도 돼요.</p>
        <pre class="my-ex">문제: 요나는 큰 물고기 배 속에 있었다\n정답: O\n\n문제: 노아가 만든 것은?\n보기: 성전 / 방주* / 우물\n(정답 보기 뒤에 * 를 붙여요)\n\n문제: 다윗이 이긴 거인의 이름은?\n정답: 골리앗\n설명: 물맷돌 하나로 이겼어요</pre>
        <textarea id="my-text" rows="10" spellcheck="false">${esc(toText(s))}</textarea>
        <div class="flex flex-wrap gap-2"><button type="button" class="my-done" data-act="copy">📋 복사하기</button><button type="button" class="dopt" data-act="put">이 글로 바꾸기</button><button type="button" class="dopt" data-act="text">돌아가기</button></div></div>`;
    window.__my = { toText, fromText, get data() { return D; } }; // 시험용

    function wire(m) {
        const q = el => { const c = el.closest('.my-card'); return c ? cur().qs[Number(c.dataset.i)] : null; };
        const redraw = el => { const c = el.closest('.my-card'), i = Number(c.dataset.i), t = document.createElement('div'); t.innerHTML = card(cur().qs[i], i, cur().qs.length); c.replaceWith(t.firstElementChild); count(); };
        const count = () => { $('my-count').textContent = `${cur().qs.filter(x => !missing(x)).length}개 완성`; };
        m.addEventListener('input', e => {
            const el = e.target;
            if (el.id === 'my-name') { cur().name = el.value.trim() || '내 문제'; save(); const b = m.querySelector('.dopt.on'); if (b) b.textContent = cur().name; return; }
            const x = q(el); if (!x) return;
            if (el.dataset.f) x[el.dataset.f] = el.value; else if (el.dataset.c) x.c[Number(el.dataset.c)] = el.value;
            save(); count();
            const c = el.closest('.my-card'), miss = missing(x); c.classList.toggle('bad', !!miss); c.querySelector('.my-miss').textContent = miss ? '✋ ' + miss : '';
        });
        m.addEventListener('click', async e => {
            const b = e.target.closest('button'); if (!b) return;
            const s = cur(), d = b.dataset, x = q(b);
            if (d.act !== 'delset') delAsk = false;
            if (x) {
                const i = s.qs.indexOf(x);
                if (d.k) { x.k = d.k; save(); redraw(b); }
                else if (d.ox) { x.ox = d.ox === '1'; save(); redraw(b); }
                else if (d.a) { x.a = Number(d.a); save(); redraw(b); }
                else if (d.mv) { const j = i + Number(d.mv); if (j < 0 || j >= s.qs.length) return; [s.qs[i], s.qs[j]] = [s.qs[j], s.qs[i]]; save(); draw(); }
                else if (d.del !== undefined) { undo = { set: s.id, i, q: x }; s.qs.splice(i, 1); save(); draw(); }
                return;
            }
            if (d.add) {
                if (s.qs.length >= MAX_Q) { showToast(`한 묶음에 ${MAX_Q}문제까지예요. 새 묶음을 만들어 주세요.`); return; }
                s.qs.push(cleanQ({ k: d.add })); save(); draw();
                const c = m.querySelector('.my-card:last-of-type'); if (c) { c.scrollIntoView({ block: 'center' }); c.querySelector('textarea').focus({ preventScroll: true }); }
            } else if (d.act === 'uncover') m.querySelector('.my-cover').classList.add('hidden');
            else if (d.act === 'new') {
                if (D.sets.length >= MAX_SET) { showToast(`묶음은 ${MAX_SET}개까지예요.`); return; }
                let n = D.sets.length + 1; while (D.sets.some(y => y.name === '내 문제 ' + n)) n++;
                const t = cleanSet({ name: '내 문제 ' + n }); D.sets.push(t); D.cur = t.id; undo = null; textMode = false; save(); draw(); $('my-name').select();
            } else if (d.act === 'delset') {
                if (s.qs.length && !delAsk) { delAsk = true; draw(); return; }
                delAsk = false; undo = null; D.sets = D.sets.filter(y => y !== s); if (!D.sets.length) D.sets.push(cleanSet({ name: '내 문제 1' })); D.cur = D.sets[D.sets.length - 1].id; save(); draw();
            } else if (d.act === 'undo' && undo) {
                const t = D.sets.find(y => y.id === undo.set); if (t) { t.qs.splice(undo.i, 0, undo.q); D.cur = t.id; } undo = null; save(); draw();
            } else if (d.act === 'text') { textMode = !textMode; draw(); }
            else if (d.act === 'copy') {
                const t = $('my-text'); let ok = false;
                try { await navigator.clipboard.writeText(t.value); ok = true; } catch (err) { t.select(); try { ok = document.execCommand('copy'); } catch (e2) {} }
                showToast(ok ? '📋 복사했어요! 카톡이나 메모에 붙여넣어 두세요.' : '복사가 안 됐어요. 글을 길게 눌러 직접 복사해 주세요.');
            } else if (d.act === 'put') {
                const L = fromText($('my-text').value);
                if (!L.length) { showToast('문제를 찾지 못했어요. "문제:"로 시작하게 적어 주세요.'); return; }
                s.qs = L.slice(0, MAX_Q); undo = null; textMode = false; save(); draw();
                const bad = s.qs.filter(missing).length;
                showToast(`${s.qs.length}문제를 넣었어요!${L.length > MAX_Q ? ` (한 묶음에 ${MAX_Q}개까지)` : ''}${bad ? ` 덜 적은 문제 ${bad}개를 확인해 주세요.` : ''}`);
            }
        });
    }

    // ===== 🏆 종합 점수: 이 방에서 한 게임 점수를 모두 모음 =====
    // 게임마다 점수 크기가 달라서, 기본은 게임마다 1등을 100점으로 맞춰 더함 (그대로 더하기로 바꿀 수 있음)
    const TM = [['🔴 빨강팀', '#ef4444'], ['🔵 파랑팀', '#3b82f6'], ['🟢 초록팀', '#22c55e'], ['🟡 노랑팀', '#eab308']];
    window.totalRecord = function () {
        const rd = latestRoomData; if (currentRole !== 'host' || !rd || rd.status !== 'results') return;
        teamBankAdd(); // 팀 점수는 따로 이어서 모음
        const gid = currentGameId(); if (hostTotal.games.some(g => g.gid === gid)) return;
        const s = {}; Object.entries(rd.players || {}).forEach(([id, p]) => { s[id] = p.score || 0; });
        const teams = rd.teams && rd.teams.on && Array.isArray(rd.teamScores) ? rd.teamScores.slice() : null;
        if (!Object.values(s).some(v => v > 0) && !(teams || []).some(v => v > 0)) return; // 아무도 점수가 없는 판은 안 셈
        hostTotal.games.push({ gid, cat: rd.category, s }); if (hostTotal.games.length > 50) hostTotal.games.shift();
    };
    window.totalRename = (from, to) => hostTotal.games.forEach(g => { if (g.s[from] !== undefined && g.s[to] === undefined) { g.s[to] = g.s[from]; delete g.s[from]; } });
    const part = (v, max) => hostTotal.raw ? v : max > 0 ? Math.round(v / max * 100) : 0;
    window.totalSum = function () {
        const s = {}, per = {}, bank = hostTotal.team, t = bank ? Array.from({ length: bank.n }, (_, i) => bank.g.reduce((a, x) => a + (x.s[i] || 0), 0)) : [], ids = Object.keys((latestRoomData && latestRoomData.players) || {});
        ids.forEach(id => { s[id] = 0; per[id] = []; });
        hostTotal.games.forEach(g => {
            const max = Math.max(0, ...Object.values(g.s)); ids.forEach(id => { const v = g.s[id] === undefined ? null : part(g.s[id], max); per[id].push(v); s[id] += v || 0; });
        });
        return { s, per, t };
    };
    window.totalWire = () => { if (!hostTotal.games.length) return null; const x = window.totalSum(); return { n: hostTotal.games.length, s: x.s }; };
    const rankOf = (s, id) => 1 + Object.values(s).filter(v => v > s[id]).length;

    let resetAsk = false;
    window.totalRow = function () { // 대기실 맨 위 한 줄
        const el = $('total-row'); if (!el) return; const n = hostTotal.games.length; el.classList.toggle('hidden', !n || currentRole !== 'host'); if (!n || !latestRoomData) return;
        const { s } = window.totalSum(), top = Object.entries(s).sort((a, b) => b[1] - a[1])[0];
        el.innerHTML = `<div class="px-3 py-1 rounded-xl bg-violet-500/15 border border-violet-400/60 flex items-center justify-between flex-wrap gap-2"><span class="text-sm font-black text-white">🏆 지금까지 ${n}게임${top && top[1] ? ` · 1위 ${esc(latestRoomData.players[top[0]].name)} <b class="text-amber-300">${top[1].toLocaleString()}점</b>` : ''}</span><button type="button" class="px-3 py-1 rounded-lg bg-violet-600 text-white text-sm font-black" onclick="totalOpen()">종합 순위 보기</button></div>`;
    };
    window.totalOpen = function () {
        let m = $('total-modal'); if (!m) { m = document.createElement('div'); m.id = 'total-modal'; document.body.appendChild(m); }
        resetAsk = false; m.classList.remove('hidden'); drawTotal();
    };
    window.totalClose = () => $('total-modal').classList.add('hidden');
    window.totalMode = raw => { hostTotal.raw = raw; drawTotal(); window.totalRow(); broadcastRoomState(); };
    window.totalReset = () => { if (!resetAsk) { resetAsk = true; drawTotal(); return; } hostTotal.games = []; hostTotal.team = null; if (latestRoomData) latestRoomData.teamBase = []; if (latestRoomData.status === 'lobby') renderHostLobbyPlayers(latestRoomData.players); window.totalClose(); window.totalRow(); totalButton(); broadcastRoomState(); showToast('종합 점수를 0부터 다시 시작해요!'); };
    window.totalWin = function () { // 종합 우승 발표
        const { s, t } = window.totalSum(), P = latestRoomData.players, max = Math.max(0, ...Object.values(s)), tm = Math.max(0, ...t);
        const names = Object.keys(s).filter(id => max && s[id] === max).map(id => P[id].name), tn = latestRoomData.teamHide ? [] : t.map((v, i) => v === tm && tm ? TM[i][0] : '').filter(Boolean);
        const el = document.createElement('div'); el.id = 'total-win'; el.innerHTML = `<div><i>👑</i><p>오늘의 종합 우승</p><h2>${esc(names.slice(0, 4).join(', '))}${names.length > 4 ? ` 외 ${names.length - 4}명` : ''}</h2><b>${max.toLocaleString()}점</b>${tn.length ? `<p>우승 팀 ${tn.join(', ')} · ${tm.toLocaleString()}점</p>` : ''}</div>`;
        el.onclick = () => el.remove(); document.body.appendChild(el);
        fxSound('win'); [0, 700, 1500].forEach(d => setTimeout(() => { if (typeof confetti === 'function') confetti({ particleCount: 140, spread: 100, origin: { y: .6 }, zIndex: 9999 }); }, d));
    };
    function drawTotal() {
        const { s, per, t } = window.totalSum(), P = latestRoomData.players, L = Object.keys(s).sort((a, b) => s[b] - s[a]), G = hostTotal.games, show = G.slice(-6), off = G.length - show.length;
        const cols = L.length > 24 ? 3 : L.length > 10 ? 2 : 1;
        const icon = g => (CATEGORY_CONFIG[g.cat] || {}).icon || '🎯';
        $('total-modal').innerHTML = `<div class="tt-box"><div class="my-head"><h3>🏆 종합 순위 <small>${G.length}게임 합계</small></h3>
                <div class="flex gap-1"><button type="button" class="dopt text-sm ${hostTotal.raw ? '' : 'on'}" onclick="totalMode(false)">게임마다 1등 100점</button><button type="button" class="dopt text-sm ${hostTotal.raw ? 'on' : ''}" onclick="totalMode(true)">점수 그대로</button></div></div>
            ${t.length && !latestRoomData.teamHide ? `<div class="tt-teams">${t.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).map(([v, i]) => `<div style="border-color:${TM[i][1]}"><span>${TM[i][0]}</span><b>${v.toLocaleString()}점</b></div>`).join('')}</div>` : ''}
            <div class="tt-list" style="--c:${cols}">${L.map(id => { const r = rankOf(s, id); return `<div class="${r === 1 && s[id] ? 'top' : ''}"><i>${s[id] ? ['🥇', '🥈', '🥉'][r - 1] || r + '위' : '-'}</i><span>${esc(P[id].name)}</span>${cols === 1 ? `<em>${show.map((g, k) => { const v = per[id][k + off]; return `<u>${icon(g)} ${v === null ? '-' : v.toLocaleString()}</u>`; }).join('')}</em>` : ''}<b>${s[id].toLocaleString()}점</b></div>`; }).join('')}</div>
            <div class="flex flex-wrap justify-center gap-2"><button type="button" class="my-done" onclick="totalWin()">👑 종합 우승 발표!</button><button type="button" class="dopt" onclick="totalClose()">닫기</button><button type="button" class="dopt ${resetAsk ? 'on' : ''}" onclick="totalReset()">${resetAsk ? '정말 0부터 할까요?' : '0부터 다시'}</button></div></div>`;
    }
    function totalButton() {
        const b = $('btn-total'); if (!b) return; const n = hostTotal.games.length;
        b.classList.toggle('hidden', currentRole !== 'host' || !n); b.textContent = `🏆 종합 순위 (${n}게임)`;
    }
    const origFinal = window.renderFinalResults;
    window.renderFinalResults = function (rd) {
        if (currentRole === 'host') window.totalRecord();
        origFinal.apply(this, arguments); totalButton();
        const old = $('my-total'); if (old) old.remove();
        const T = rd && rd.total; // 폰: 내 종합 등수
        if (currentRole === 'player' && T && T.n > 1 && T.s && T.s[playerId] !== undefined) {
            const d = document.createElement('div'); d.id = 'my-total'; d.innerHTML = `🏆 ${T.n}게임 종합 <b>${rankOf(T.s, playerId)}등</b> · ${T.s[playerId].toLocaleString()}점`;
            $('results-board').prepend(d);
        }
    };
    const origLobby = window.renderHostLobbyPlayers;
    window.renderHostLobbyPlayers = function () { const r = origLobby.apply(this, arguments); window.totalRow(); return r; };

    const css = document.createElement('style'); css.textContent = `
        #my-modal, #total-modal { position: fixed; inset: 0; z-index: 60; background: rgba(2,6,23,.92); overflow-y: auto; padding: 1rem; } #my-modal.hidden, #total-modal.hidden { display: none; }
        .my-box { max-width: 46rem; margin: 0 auto; display: flex; flex-direction: column; gap: .8rem; padding: 1rem; border-radius: 1.5rem; background: #0f172a; border: 2px solid rgba(245,158,11,.6); }
        .my-head { display: flex; align-items: center; gap: .7rem; flex-wrap: wrap; } .my-head h3 { font-size: 1.4rem; font-weight: 900; color: #fff; margin-right: auto; } .my-head small { font-size: .7em; color: #94a3b8; } #my-count { font-weight: 900; color: #fbbf24; }
        .my-box > .my-head { position: sticky; top: -1rem; z-index: 2; background: #0f172a; padding: .5rem 0; }
        .my-done { padding: .7rem 1.3rem; border-radius: .9rem; background: #f59e0b; color: #0f172a; font-weight: 900; }
        #my-modal .dopt { color: #e2e8f0; min-height: 2.25rem; } #my-modal .dopt.on, #total-modal .dopt.on { color: #0f172a; } #total-modal .dopt { color: #e2e8f0; min-height: 2.5rem; } #my-modal .dopt:disabled { opacity: .3; }
        #my-modal input, #my-modal textarea { width: 100%; padding: .6rem .8rem; border-radius: .8rem; background: #020617; border: 2px solid #475569; color: #fff; font-weight: 700; font-size: 1rem; outline: none; } #my-modal #my-name { width: auto; } #my-modal input:focus, #my-modal textarea:focus { border-color: #fbbf24; } #my-modal ::placeholder { color: #64748b; font-weight: 500; }
        #my-list { display: flex; flex-direction: column; gap: .8rem; } .my-card { display: flex; flex-direction: column; gap: .5rem; padding: .8rem; border-radius: 1.1rem; background: #1e293b; border: 2px solid #334155; } .my-card.bad { border-color: #fb7185; } .my-miss { font-size: .85rem; font-weight: 800; color: #fda4af; } .my-miss:empty { display: none; }
        .my-pick { flex: 1; padding: .7rem; border-radius: .8rem; background: #0f172a; border: 2px solid #475569; color: #cbd5e1; font-weight: 900; } .my-pick.on { background: #059669; border-color: #34d399; color: #fff; }
        .my-cs { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: .5rem; } @media (max-width: 639px) { .my-cs { grid-template-columns: minmax(0,1fr); } } .my-cs > div { display: flex; gap: .4rem; } .my-cs button { flex: none; width: 4.2rem; border-radius: .8rem; background: #0f172a; border: 2px solid #475569; color: #cbd5e1; font-weight: 900; font-size: .85rem; } .my-cs .on button { background: #059669; border-color: #34d399; color: #fff; }
        .my-add { display: grid; grid-template-columns: repeat(3, minmax(0,1fr)); gap: .5rem; } .my-add button { padding: .9rem .3rem; border-radius: 1rem; background: #334155; border: 2px dashed #94a3b8; color: #fff; font-weight: 900; word-break: keep-all; }
        .my-ex { white-space: pre-wrap; padding: .7rem 1rem; border-radius: .8rem; background: #1e293b; color: #cbd5e1; font-size: .85rem; font-family: inherit; line-height: 1.5; }
        .my-cover { position: fixed; inset: 0; z-index: 3; background: #020617; display: flex; align-items: center; justify-content: center; text-align: center; padding: 1.5rem; } .my-cover.hidden { display: none; } .my-cover > div > * { margin: .4rem; }
        .live-ox-in.my-q p { font-family: inherit; white-space: pre-line; } .my-type { font-size: 1.6rem; font-weight: 900; color: #fcd34d; }
        .my-four { display: grid; grid-template-columns: 1fr 1fr; gap: .8rem; } .my-four > div { display: flex; align-items: center; gap: .9rem; padding: .7rem 1rem; border-radius: 1.1rem; background: rgba(245,158,11,.14); border: 3px solid rgba(245,158,11,.6); color: #fff; font-weight: 900; text-align: left; min-width: 0; } .my-four b { flex: none; width: 2.6rem; height: 2.6rem; border-radius: 50%; background: #f59e0b; color: #0f172a; font-size: 1.5rem; display: flex; align-items: center; justify-content: center; } .my-four span { flex: 1; font-size: clamp(1.1rem, 1.7vw, 1.9rem); line-height: 1.25; word-break: keep-all; overflow-wrap: anywhere; } .my-four em { font-style: normal; color: #fcd34d; font-size: 1.3rem; } .my-four .lose { opacity: .3; } .my-four .win { background: rgba(5,150,105,.4); border-color: #34d399; box-shadow: 0 0 0 4px #fbbf24; } .my-four.six > div { padding: .4rem .8rem; }
        #king-mc-controls.my-tight { gap: .5rem; } #king-mc-controls.my-tight button { padding: .6rem .8rem; } #king-mc-controls.my-tight.my-short { grid-template-columns: 1fr 1fr; }
        #king-mc-controls .live-picked { border-color: #fbbf24; } #king-mc-controls .live-dim { opacity: .35; }
        .tt-box { min-height: calc(100dvh - 2rem); max-width: 80rem; margin: 0 auto; display: flex; flex-direction: column; gap: .9rem; padding: 1.2rem; border-radius: 1.5rem; background: #0f172a; border: 2px solid #8b5cf6; } .tt-box h3 { font-size: 2rem; }
        .tt-list { flex: 1; display: grid; grid-template-columns: repeat(var(--c), minmax(0,1fr)); gap: .5rem; align-content: start; } .tt-list > div { display: flex; align-items: center; gap: .7rem; padding: .5rem 1rem; border-radius: .9rem; background: #1e293b; color: #fff; font-weight: 900; font-size: 1.25rem; min-width: 0; } .tt-list .top { background: #78530f; box-shadow: 0 0 0 3px #fbbf24; } .tt-list i { font-style: normal; min-width: 2.4rem; } .tt-list span { flex: 1 1 0; min-width: 4em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .tt-list em { display: flex; gap: .4rem; font-style: normal; } .tt-list u { text-decoration: none; font-size: .9rem; padding: .15rem .5rem; border-radius: .5rem; background: #0f172a; color: #cbd5e1; white-space: nowrap; } .tt-list b { color: #fbbf24; white-space: nowrap; } @media (max-width: 899px) { .tt-list em { display: none; } }
        .tt-teams { display: flex; flex-wrap: wrap; gap: .6rem; } .tt-teams > div { flex: 1; display: flex; justify-content: space-between; gap: .6rem; padding: .7rem 1rem; border-radius: 1rem; border: 3px solid; color: #fff; font-weight: 900; font-size: 1.3rem; white-space: nowrap; }
        #total-win { position: fixed; inset: 0; z-index: 70; background: radial-gradient(circle, #78530f, #020617 70%); display: flex; align-items: center; justify-content: center; text-align: center; color: #fff; font-weight: 900; padding: 2rem; } #total-win i { font-style: normal; font-size: min(22vh, 10rem); display: block; animation: fxRise .8s both; } #total-win p { font-size: 1.8rem; color: #fde68a; margin: .5rem; } #total-win h2 { font-size: clamp(2.6rem, 9vw, 7rem); line-height: 1.15; word-break: keep-all; animation: fxRise 1s .5s both; } #total-win b { font-size: 2.6rem; color: #fbbf24; }
        #my-total { padding: .8rem; border-radius: 1rem; background: rgba(139,92,246,.2); border: 2px solid #8b5cf6; color: #fff; font-weight: 900; text-align: center; font-size: 1.1rem; } #my-total b { color: #fbbf24; font-size: 1.4rem; }`;
    document.head.appendChild(css);
})();
