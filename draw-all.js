/* ===== 🎨 다 같이 그리기: 모두 같은 단어를 자기 폰에 그리고, TV에 모인 그림에 투표 =====
   그리는 동안에는 아무것도 보내지 않고, 다 그리면 작은 사진 한 장만 진행자에게 보냄 (40명이어도 가볍게).
   폰에는 그림 대신 번호만 보내고, 누가 그렸는지는 투표가 끝난 뒤에 TV에 나옴. 진행자는 dr(dh 대신), 폰은 dp를 같이 씀. */
(function () {
    const $ = id => document.getElementById(id), esc = t => escapeHtml(String(t === undefined || t === null ? '' : t));
    const P = () => (latestRoomData && latestRoomData.players) || {};
    const PTS = { draw: 20, vote: 20, top: [100, 80, 60] }, VOTE_MS = 30000, SHOW_MS = 11000, WAIT_MS = 6000, MAX_PIC = 90000;
    window.drawAllOn = () => drawCfg.mode === 'all';
    window.drawDesc = () => `${drawCfg.rounds}그림 · 모두 ${drawCfg.time}초 동안 그리고 투표 · 표 1개에 ${PTS.vote}점`;

    // ==================== 진행자(TV) ====================
    let dr = null;
    const later = (fn, ms) => { const me = dr; if (me) me.timers.push(setTimeout(() => { if (dr === me) fn(); }, ms)); };
    const clearT = () => { if (dr) { dr.timers.forEach(clearTimeout); dr.timers = []; } };
    const live = id => P()[id] && P()[id].connected !== false;
    const maxPick = n => n <= 3 ? 1 : n <= 6 ? 2 : 3; // 몇 개까지 고를 수 있는지
    const origStop = window.drawStop;
    window.drawStop = function () { if (dr) { clearT(); clearInterval(dr.tick); dr = null; dh = null; $('da-stage').classList.add('hidden'); document.body.classList.remove('da-on'); } return origStop.apply(this, arguments); };
    const skipB = $('view-host-draw').querySelector('button[onclick="drawHostSkip()"]'), SKIP = skipB.textContent;
    const badge = $('view-host-draw').querySelector('span'), BADGE = badge.textContent;
    const origStart = window.startDrawGame;
    window.startDrawGame = function () {
        badge.textContent = window.drawAllOn() ? '🎨 다 같이 그리기 · 모두 그리고 투표!' : BADGE;
        if (!window.drawAllOn()) skipB.textContent = SKIP;
        if (!window.drawAllOn()) return origStart.apply(this, arguments);
        rxStop(); activeQuestions = [];
        Object.values(P()).forEach(p => { p.score = 0; p.progress = 0; p.total = drawCfg.rounds; p.finished = false; });
        Object.assign(latestRoomData, { category: 'draw', difficulty: 'easy', status: 'playing', questions: [], roundWinners: {}, drawLog: [] });
        dh = { used: new Set(), timers: [], log: [] }; drawThumbs = []; // 단어 고르기(dPickWord)가 같이 씀
        dr = { r: 0, total: drawCfg.rounds, phase: 'wait', word: '', endAt: Date.now() + 3500, pics: {}, done: {}, list: [], votes: {}, hide: {}, res: [], log: [], timers: [], tick: null, sentAt: 0 };
        $('dh-code').textContent = currentRoomCode || '----'; $('host-movie-live-panel').classList.add('hidden');
        switchView('view-host-draw'); document.body.classList.add('da-on'); $('da-stage').classList.remove('hidden');
        broadcastRoomState(); send(); render(); later(next, 3500);
        dr.tick = setInterval(tick, 250);
    };
    function payload() {
        const m = { type: 'DRAW_ALL', r: dr.r, total: dr.total, phase: dr.phase, word: dr.word, left: Math.max(0, dr.endAt - Date.now()), scores: drawScores() };
        if (dr.phase === 'draw' || dr.phase === 'wait4') m.got = Object.keys(dr.pics);
        if (dr.phase === 'vote') { m.list = dr.list.map((id, i) => dr.hide[id] ? 0 : i + 1).filter(Boolean); m.own = {}; dr.list.forEach((id, i) => { m.own[id] = i + 1; }); m.max = dr.max; m.voted = Object.keys(dr.votes); }
        if (dr.phase === 'show') m.res = dr.res.map(x => ({ id: x.id, n: x.n, rank: x.rank, pts: x.pts }));
        return m;
    }
    function send() { dr.sentAt = Date.now(); broadcastCustomPayload(payload()); }
    function next() {
        if (!dr || latestRoomData.status !== 'playing') return; clearT();
        if (dr.r >= dr.total) { window.drawHostFinish(); return; }
        Object.assign(dr, { r: dr.r + 1, phase: 'draw', word: dPickWord()[0], endAt: Date.now() + drawCfg.time * 1000, pics: {}, done: {}, list: [], votes: {}, hide: {}, res: [] });
        Object.values(P()).forEach(p => { p.progress = dr.r; });
        send(); render(); fxSound('tick');
        Object.keys(P()).filter(id => P()[id].isBot).forEach((id, i) => later(() => setPic(id, botPic(i), true), 4000 + Math.random() * 9000));
    }
    function tick() {
        if (!dr) return; const now = Date.now(), t = $('dh-timer'), left = Math.max(0, Math.ceil((dr.endAt - now) / 1000)), on = dr.phase === 'draw' || dr.phase === 'vote';
        t.textContent = on ? left + '초' : '--'; t.classList.toggle('fx-urgent-tv', on && left <= 10);
        if (now < dr.endAt) { checkAll(); if (now - dr.sentAt > 4000) send(); return; } // 소식을 놓친 폰도 곧 따라오게
        if (dr.phase === 'draw') { dr.phase = 'wait4'; dr.endAt = now + WAIT_MS; send(); render(); checkAll(); }
        else if (dr.phase === 'wait4') startVote();
        else if (dr.phase === 'vote') finish();
    }
    function checkAll() { // 모두 냈으면 기다리지 않음
        const ids = Object.keys(P()).filter(live); if (!ids.length) return;
        if (dr.phase === 'draw' && ids.every(id => dr.pics[id] && dr.done[id])) { clearT(); startVote(); }
        else if (dr.phase === 'wait4' && ids.every(id => dr.pics[id])) { clearT(); startVote(); }
        else if (dr.phase === 'vote' && ids.filter(id => dr.canVote(id)).every(id => dr.votes[id])) dr.endAt = Math.min(dr.endAt, Date.now() + 700);
    }
    function setPic(id, src, done) { dr.pics[id] = src; if (done) dr.done[id] = 1; render(); checkAll(); }
    function startVote() {
        if (!dr || dr.phase === 'vote') return; clearT();
        dr.list = dShuffle(Object.keys(dr.pics).filter(id => P()[id] && dr.pics[id] !== 'none')); dr.max = maxPick(dr.list.length);
        if (dr.list.length < 2) { finish(); return; } // 그림이 하나뿐이면 투표할 것이 없음
        dr.canVote = id => dr.list.some(x => x !== id && !dr.hide[x]);
        dr.phase = 'vote'; dr.endAt = Date.now() + VOTE_MS; send(); render(); fxSound('tick');
        Object.keys(P()).filter(id => P()[id].isBot).forEach(id => later(() => vote(id, dShuffle(dr.list.map((x, i) => x === id ? 0 : i + 1).filter(Boolean)).slice(0, dr.max)), 3000 + Math.random() * 7000));
    }
    function vote(id, ns) {
        if (dr.phase !== 'vote' || !Array.isArray(ns)) return;
        const v = [...new Set(ns.map(Number))].filter(n => dr.list[n - 1] && dr.list[n - 1] !== id && !dr.hide[dr.list[n - 1]]).slice(0, dr.max); if (!v.length) return;
        dr.votes[id] = v; render(); checkAll();
    }
    function finish() {
        if (!dr || dr.phase === 'show') return; clearT();
        const cnt = {}; Object.values(dr.votes).forEach(v => v.forEach(n => { const id = dr.list[n - 1]; if (id) cnt[id] = (cnt[id] || 0) + 1; }));
        const L = dr.list.filter(id => P()[id]).map(id => ({ id, n: dr.hide[id] ? 0 : cnt[id] || 0, no: dr.list.indexOf(id) + 1, name: P()[id].name })).sort((a, b) => b.n - a.n || a.no - b.no);
        L.forEach((x, i) => { x.rank = i && L[i - 1].n === x.n ? L[i - 1].rank : i + 1; x.pts = PTS.draw + x.n * PTS.vote + (x.n ? PTS.top[x.rank - 1] || 0 : 0); P()[x.id].score = (P()[x.id].score || 0) + x.pts; });
        dr.res = L; const w = L.filter(x => x.n && x.rank === 1);
        dr.log.push({ word: dr.word, drawer: w.slice(0, 3).map(x => x.name).join(', '), winner: '', all: L.length, n: w.length ? w[0].n : 0 }); if (w[0]) { drawThumbs[dr.r - 1] = dr.pics[w[0].id]; recordRoundWinner(dr.r - 1, w[0].id, w[0].name); }
        latestRoomData.drawLog = dr.log.slice();
        dr.phase = 'show'; dr.endAt = Date.now() + SHOW_MS; send(); render(); broadcastRoomState();
        if (w.length && typeof fxCelebrate === 'function') fxSound('win'); else fxSound('no');
        later(next, SHOW_MS);
    }
    const origReveal = window.drawHostReveal, origSkip = window.drawHostSkip, origFin = window.drawHostFinish, origRender = window.drawHostRender, origFit = window.drawHostFit;
    window.drawHostReveal = function () { if (!dr) return origReveal.apply(this, arguments); window.drawHostSkip(); };
    window.drawHostSkip = function () { // 지금 단계를 바로 넘김
        if (!dr) return origSkip.apply(this, arguments);
        if (dr.phase === 'wait' || dr.phase === 'show') next(); else if (dr.phase === 'draw') { dr.endAt = Date.now(); tick(); } else if (dr.phase === 'wait4') startVote(); else finish();
    };
    window.drawHostFinish = function () {
        if (!dr) return origFin.apply(this, arguments);
        if (dr.phase === 'vote' && Object.keys(dr.votes).length) finish();
        Object.values(P()).forEach(p => { p.finished = true; }); latestRoomData.drawLog = dr.log.slice();
        window.drawStop(); forceFinishQuiz();
    };
    const origBroad = window.drawBroadcastState; window.drawBroadcastState = function () { if (!dr) return origBroad.apply(this, arguments); send(); };
    window.drawHostRender = function () { if (!dr) return origRender.apply(this, arguments); render(); };
    window.drawHostFit = function () { if (!dr) return origFit.apply(this, arguments); render(); };
    window.daHide = function (id) { if (!dr || (dr.phase !== 'vote' && dr.phase !== 'show')) return; dr.hide[id] = !dr.hide[id]; if (dr.phase === 'vote') send(); render(); }; // 보기 안 좋은 그림 가리기
    const isPic = s => typeof s === 'string' && s.length < MAX_PIC && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(s);
    const origMsg = window.drawHostMsg;
    window.drawHostMsg = function (id, m) {
        if (!dr) return origMsg.apply(this, arguments);
        if (latestRoomData.status !== 'playing' || Number(m.r) !== dr.r || !P()[id]) return;
        if (m.type === 'DRAW_PIC' && (dr.phase === 'draw' || dr.phase === 'wait4')) { if (m.pic === 'none' || isPic(m.pic)) setPic(id, m.pic, !!m.done); }
        else if (m.type === 'DRAW_MORE' && dr.phase === 'draw') { delete dr.done[id]; delete dr.pics[id]; render(); }
        else if (m.type === 'DRAW_VOTE') vote(id, m.v);
    };
    const origJoin = window.drawOnJoin;
    window.drawOnJoin = function (conn, id) { if (!dr) return origJoin.apply(this, arguments); try { conn.send(payload()); } catch (e) {} render(); };
    const origRename = window.bellRename; // 같은 이름으로 다시 들어와 번호가 바뀐 사람
    window.bellRename = function (a, z) {
        if (dr) { [dr.pics, dr.done, dr.votes, dr.hide].forEach(o => { if (o[a] !== undefined) { o[z] = o[a]; delete o[a]; } }); dr.list = dr.list.map(x => x === a ? z : x); dr.res.forEach(x => { if (x.id === a) x.id = z; }); }
        return origRename.apply(this, arguments);
    };
    let lastH = '';
    function grid(L, cell) { // 화면에 꽉 차게 칸 수 정하기
        const st = $('da-grid'), W = st.clientWidth || 1200, H = st.clientHeight || 600; let c = 1, best = 0;
        for (let k = 1; k <= L.length; k++) { const v = Math.min(W / k / 4, H / Math.ceil(L.length / k) / 3.5); if (v > best) { best = v; c = k; } }
        const r = Math.ceil(L.length / c); st.style.gridTemplateColumns = `repeat(${c}, minmax(0, 1fr))`; st.style.gridTemplateRows = `repeat(${r}, minmax(0, 1fr))`;
        st.className = L.length > 14 ? 'many' : ''; const h = L.map(cell).join(''); if (lastH !== h) { lastH = h; st.innerHTML = h; }
    }
    function render() {
        if (!dr || !latestRoomData) return; const ids = Object.keys(P()), st = $('da-stage'), top = st.getBoundingClientRect().top;
        st.style.height = Math.max(320, window.innerHeight - Math.max(0, top) - 24) + 'px';
        $('dh-title').innerHTML = dr.r ? `그림 ${dr.r} / ${dr.total} · <span class="text-amber-300">${esc(dr.word)}</span>` : '🎨 곧 시작해요! 폰을 준비하세요';
        skipB.textContent = { wait: '시작 ▶', draw: '그만 그리기 ▶', wait4: '투표로 ▶', vote: '투표 끝내기 ▶', show: dr.r >= dr.total ? '최종 결과 ▶' : SKIP }[dr.phase];
        const sub = $('da-sub'), n = Object.keys(dr.done).filter(live).length, conn = ids.filter(live).length;
        if (dr.phase === 'wait') { sub.textContent = '모두 같은 것을 그리고, 제일 잘 그린 그림에 투표해요!'; grid([0], () => '<div class="da-big">🎨<b>다 같이 그리기</b></div>'); }
        else if (dr.phase === 'draw' || dr.phase === 'wait4') {
            sub.textContent = dr.phase === 'draw' ? `폰에 그려 주세요! 다 그린 사람 ${n} / ${conn}명` : '그림을 모으는 중…';
            grid([0], () => `<div class="da-big">✏️<b>${esc(dr.word)}</b><p>${ids.map(id => `<span class="${dr.done[id] || (dr.phase === 'wait4' && dr.pics[id]) ? 'ok' : ''}">${esc(P()[id].name)}</span>`).join('')}</p></div>`);
        } else if (dr.phase === 'vote') {
            sub.textContent = `마음에 드는 그림을 폰에서 ${dr.max}개${dr.max > 1 ? '까지' : ''} 고르세요! · ${Object.keys(dr.votes).filter(id => P()[id]).length} / ${conn}명 투표`;
            grid(dr.list, (id, i) => `<figure class="${dr.hide[id] ? 'off' : ''}"><img src="${dr.pics[id]}" alt=""><strong>${i + 1}</strong><button type="button" onclick="daHide('${esc(id)}')">${dr.hide[id] ? '보이기' : '가리기'}</button></figure>`);
        } else {
            const w = dr.res.filter(x => x.n && x.rank === 1);
            sub.textContent = w.length ? `🏆 ${w.slice(0, 3).map(x => x.name).join(', ')}${w.length > 3 ? ` 외 ${w.length - 3}명` : ''} · ${w[0].n}표!` : dr.res.length ? '이번엔 표가 없어요. 그린 사람 모두 +20점!' : '그림이 없어요';
            if (!dr.res.length) { grid([0], () => '<div class="da-big">😅<b>그림이 없어요</b></div>'); return; }
            grid(dr.res, x => `<figure class="${dr.hide[x.id] ? 'off' : ''} ${x.n && x.rank === 1 ? 'top' : ''}"><img src="${dr.pics[x.id]}" alt=""><figcaption>${x.n && x.rank <= 3 ? ['🥇', '🥈', '🥉'][x.rank - 1] + ' ' : ''}<span>${esc(x.name)}</span> <i>❤️${x.n}</i> <b>+${x.pts}</b></figcaption><button type="button" onclick="daHide('${esc(x.id)}')">${dr.hide[x.id] ? '보이기' : '가리기'}</button></figure>`);
        }
    }
    function botPic(i) { const c = document.createElement('canvas'); c.width = 400; c.height = 300; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 400, 300); x.lineWidth = 8; x.strokeStyle = `hsl(${i * 47 % 360},80%,45%)`; x.beginPath(); for (let k = 0; k < 9; k++) x.lineTo(40 + Math.random() * 320, 30 + Math.random() * 240); x.stroke(); return c.toDataURL('image/jpeg', .6); }

    // ==================== 폰 ====================
    const da = { on: false, r: 0, phase: '', word: '', done: false, sent: false, list: [], own: 0, max: 1, pick: [], voted: false, res: null, t: null };
    const KEY = () => `da-${currentRoomCode || ''}-${playerId}`;
    const keep = () => { try { sessionStorage.setItem(KEY(), JSON.stringify({ r: da.r, word: da.word, s: dp.strokes, done: da.done, pick: da.pick, voted: da.voted })); } catch (e) {} };
    // 다 같이 그리기에서는 선을 하나하나 보내지 않음
    const origSend = window.dSendHost;
    window.dSendHost = function (m) { if (da.on && dp.active) { clearTimeout(da.k); da.k = setTimeout(() => { if (da.on && da.phase === 'draw') keep(); }, 400); return; } return origSend.apply(this, arguments); };
    function myPic() {
        if (!dp.strokes.some(s => s.c !== '#ffffff' && s.p.length)) return 'none'; // 빈 종이는 내지 않음
        const c = document.createElement('canvas'); c.width = 400; c.height = 300; dRedraw(c, dp.strokes);
        const o = document.createElement('canvas'); o.width = 400; o.height = 300; const x = o.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 400, 300); x.drawImage(c, 0, 0);
        let u = ''; for (const q of [.7, .5, .3, .12]) { u = o.toDataURL('image/jpeg', q); if (u.length < MAX_PIC * .8) break; } return u; // 아주 빽빽한 그림은 더 줄여서
    }
    const toHost = m => { try { if (hostConn && hostConn.open) { hostConn.send(Object.assign({ r: da.r }, m)); return true; } } catch (e) {} return false; };
    const sendPic = () => { toHost({ type: 'DRAW_PIC', pic: myPic(), done: da.done ? 1 : 0 }); };
    window.daDone = function () { if (da.phase !== 'draw') return; if (!da.done && myPic() === 'none') { showToast('아직 아무것도 안 그렸어요!'); return; } da.done = !da.done; dp.cur = null; keep(); if (da.done) sendPic(); else toHost({ type: 'DRAW_MORE' }); paint(); };
    window.daPick = function (n) { if (da.phase !== 'vote' || da.voted || n === da.own) return; const i = da.pick.indexOf(n); if (i >= 0) da.pick.splice(i, 1); else { if (da.pick.length >= da.max) da.pick.shift(); da.pick.push(n); } keep(); paint(); };
    window.daVote = function () { if (da.voted || !da.pick.length) return; if (!toHost({ type: 'DRAW_VOTE', v: da.pick })) { showToast('연결이 끊겼어요. 잠시만요!'); return; } da.voted = true; keep(); paint(); };
    const origPMsg = window.drawPlayerMsg;
    window.drawPlayerMsg = function (m) {
        if (m.type !== 'DRAW_ALL') { if (da.on && m.type === 'DRAW_STATE') off(); return origPMsg.apply(this, arguments); }
        if (!latestRoomData || latestRoomData.category !== 'draw' || latestRoomData.status !== 'playing') return;
        da.on = true; if (!dp.active) drawPlayerEnter();
        if (m.r < da.r && da.r - m.r < 50 && m.phase !== 'wait') return;
        const newR = m.r !== da.r || (m.phase === 'draw' && m.word !== da.word), was = newR ? '' : da.phase;
        if (newR) {
            Object.assign(da, { r: m.r, word: m.word, done: false, pick: [], voted: false }); Object.assign(dp, { strokes: [], cur: null, queue: {} });
            let k = null; try { k = JSON.parse(sessionStorage.getItem(KEY())); } catch (e) {}
            if (k && k.r === m.r && k.word === m.word && m.r) { dp.strokes = k.s || []; da.done = !!k.done; da.pick = k.pick || []; da.voted = !!k.voted; } // 새로고침해도 그리던 그림 그대로
            dRedraw($('dp-canvas'), dp.strokes);
        }
        Object.assign(da, { phase: m.phase, list: m.list || [], own: (m.own || {})[playerId] || 0, max: m.max || 1, res: m.res || null });
        Object.assign(dp, { r: m.r, total: m.total, word: m.word, rerolled: true, endLocal: Date.now() + (Number(m.left) || 0), drawerId: playerId, phase: m.phase === 'draw' ? 'drawing' : m.phase === 'vote' ? 'vote' : 'wait' });
        if (m.scores) Object.entries(m.scores).forEach(([id, s]) => { if (P()[id]) P()[id].score = s; });
        if (m.phase === 'draw' && da.done && m.got && !m.got.includes(playerId)) sendPic();
        if (m.phase === 'wait4' && !(m.got || []).includes(playerId)) { dp.cur = null; clearTimeout(da.t); da.t = setTimeout(sendPic, was === 'wait4' ? 0 : Math.random() * 1500); } // 40명이 한꺼번에 보내지 않게
        if (m.phase === 'vote') { da.pick = da.pick.filter(n => da.list.includes(n)); if (da.voted && m.voted && !m.voted.includes(playerId)) { if (da.pick.length) toHost({ type: 'DRAW_VOTE', v: da.pick }); else da.voted = false; } }
        if (m.phase === 'show' && was !== 'show') { const x = (m.res || []).find(y => y.id === playerId); if (x && typeof fxFlash === 'function') fxFlash(true, `+${x.pts}`); }
        paint(); if (newR || was !== m.phase) drawPlayerFit();
    };
    const wordHead = () => $('dp-word-box').firstElementChild, HEAD = wordHead().textContent;
    function off() { da.on = false; wordHead().textContent = HEAD; da.r = 0; da.phase = ''; document.body.classList.remove('da-phone'); $('da-vote').classList.add('hidden'); $('da-done').classList.add('hidden'); }
    const origLeave = window.drawPlayerLeave;
    window.drawPlayerLeave = function () { off(); return origLeave.apply(this, arguments); };
    const origPRender = window.drawPlayerRender;
    window.drawPlayerRender = function () { if (!da.on) return origPRender.apply(this, arguments); paint(); };
    const origTick = window.dPlayerTick;
    window.dPlayerTick = function () { if (da.on && dp.phase === 'vote') { const l = Math.max(0, Math.ceil((dp.endLocal - Date.now()) / 1000)); $('dp-timer').textContent = `⏱ ${l}초`; return; } return origTick.apply(this, arguments); };
    function paint() {
        if (!dp.active) return; dp.drawerId = da.done ? '' : playerId; // 다 그렸다고 하면 손이 닿아도 안 그려짐
        const me = P()[playerId] || {}, draw = da.phase === 'draw', vote = da.phase === 'vote'; document.body.classList.add('da-phone');
        $('dp-round').textContent = da.r ? `🎨 그림 ${da.r} / ${dp.total}` : '🎨 다 같이 그리기'; $('dp-score').textContent = `내 점수 ${me.score || 0}점`;
        $('dp-word-box').classList.toggle('hidden', !draw); $('dp-word').textContent = da.word; wordHead().textContent = '✏️ 모두 이것을 그려요! (글자는 안 돼요)';
        $('dp-guess').classList.add('hidden'); $('dp-tools').classList.toggle('hidden', !draw || da.done); $('dp-board').classList.toggle('hidden', vote);
        const b = $('da-done'); b.classList.toggle('hidden', !draw); b.textContent = da.done ? '✏️ 더 그릴래요' : '✅ 다 그렸어요!';
        $('dp-status').textContent = vote ? '' : draw && da.done ? '보냈어요! 친구들을 기다려요' : '';
        const c = $('dp-cover'), x = (da.res || []).find(y => y.id === playerId), cov = da.phase === 'wait' ? ['🎨', '곧 시작해요!'] : da.phase === 'wait4' ? ['⏰', '시간 끝! 그림을 보내는 중…'] : da.phase === 'show' ? (x ? [x.n && x.rank <= 3 ? ['🥇', '🥈', '🥉'][x.rank - 1] : '👏', `❤️ ${x.n}표 · +${x.pts}점`] : ['📺', 'TV에서 결과를 보세요!']) : null;
        c.classList.toggle('hidden', !cov); if (cov) c.innerHTML = `<div class="big">${cov[0]}</div><div class="small">${cov[1]}</div>`;
        const v = $('da-vote'); v.classList.toggle('hidden', !vote); if (!vote) return;
        v.innerHTML = da.voted ? `<div class="da-ok">💌<b>${da.pick.slice().sort((a, b) => a - b).join('번, ')}번</b>투표했어요! TV를 보세요</div>` : `<p>📺 TV를 보고 마음에 드는 그림 번호를<br><b>${da.max}개${da.max > 1 ? '까지' : ''}</b> 누르세요</p><div>${da.list.map(n => `<button type="button" class="${da.pick.includes(n) ? 'on' : ''}" ${n === da.own ? 'disabled' : ''} onclick="daPick(${n})">${n === da.own ? '내 그림' : n}</button>`).join('')}</div><button type="button" class="go" ${da.pick.length ? '' : 'disabled'} onclick="daVote()">💌 투표하기</button>`;
    }

    // ==================== 화면 조각 ====================
    const host = $('view-host-draw'), stage = document.createElement('div'); stage.id = 'da-stage'; stage.className = 'hidden'; stage.innerHTML = '<p id="da-sub"></p><div id="da-grid"></div>'; host.appendChild(stage);
    const done = document.createElement('button'); done.type = 'button'; done.id = 'da-done'; done.className = 'hidden'; done.onclick = () => daDone(); $('dp-tools').insertAdjacentElement('afterend', done);
    const vb = document.createElement('div'); vb.id = 'da-vote'; vb.className = 'hidden'; done.insertAdjacentElement('afterend', vb);
    const css = document.createElement('style'); css.textContent = `
        body.da-on #view-host-draw > .grid, body.da-on #view-host-draw button[onclick="drawHostReveal()"] { display: none; } body.da-phone #dp-reroll, body.da-on #fit-btn, body.da-phone > header { display: none !important; } body.da-phone #dp-tools button { white-space: nowrap; font-size: .7rem; padding-left: 0; padding-right: 0; }
        #da-stage { display: flex; flex-direction: column; gap: .6rem; } #da-stage.hidden, #da-done.hidden, #da-vote.hidden { display: none; }
        #da-sub { text-align: center; font-size: clamp(1.1rem, 2.2vw, 2rem); font-weight: 900; color: #fff; word-break: keep-all; } #da-grid { flex: 1; min-height: 0; display: grid; gap: .6rem; } #da-grid.many { gap: .35rem; }
        #da-grid figure { position: relative; margin: 0; min-width: 0; min-height: 0; display: flex; flex-direction: column; align-items: center; border-radius: .8rem; background: #0f172a; border: 3px solid #334155; overflow: hidden; } #da-grid figure.top { border-color: #fbbf24; box-shadow: 0 0 24px rgba(251,191,36,.6); }
        #da-grid img { flex: 1; min-height: 0; width: 100%; object-fit: contain; background: #fff; } #da-grid figcaption { flex: none; max-width: 100%; display: flex; gap: .35rem; padding: .1rem .5rem; font-weight: 900; font-size: 1.5rem; color: #fde68a; white-space: nowrap; } #da-grid figcaption span { min-width: 0; overflow: hidden; text-overflow: ellipsis; } #da-grid strong { position: absolute; left: .35rem; top: .35rem; min-width: 1.5em; padding: 0 .3em; border-radius: .6rem; background: #0f172a; color: #fde68a; font-size: 2.6rem; line-height: 1.35; font-weight: 900; text-align: center; } #da-grid.many strong { font-size: 1.7rem; } #da-grid.many figcaption { font-size: .95rem; gap: .2rem; padding: .1rem .25rem; } #da-grid figcaption i { font-style: normal; color: #fecaca; } #da-grid figcaption b { color: #6ee7b7; }
        #da-grid figure button { position: absolute; right: .3rem; top: .3rem; padding: .1rem .5rem; border-radius: .5rem; background: rgba(15,23,42,.75); color: #e2e8f0; font-size: .75rem; font-weight: 800; opacity: .45; } #da-grid figure button:hover { opacity: 1; } #da-grid figure.off img { filter: brightness(0) opacity(.35); }
        .da-big { display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; font-size: clamp(4rem, 14vh, 9rem); font-weight: 900; line-height: 1.1; } .da-big b { font-size: .8em; color: #fde68a; word-break: keep-all; } .da-big p { display: flex; flex-wrap: wrap; justify-content: center; gap: .4rem; font-size: 1.1rem; margin-top: 1.2rem; } .da-big span { padding: .25rem .8rem; border-radius: 9999px; background: #334155; color: #cbd5e1; } .da-big span.ok { background: #15803d; color: #fff; }
        #da-done { width: 100%; padding: .9rem; border-radius: 1rem; background: #10b981; color: #022c22; font-weight: 900; font-size: 1.15rem; }
        #da-vote { text-align: center; font-weight: 900; color: #fff; } #da-vote p { font-size: 1.1rem; margin-bottom: .6rem; word-break: keep-all; } #da-vote p b { color: #fde68a; } #da-vote > div:not(.da-ok) { display: grid; grid-template-columns: repeat(auto-fill, minmax(3.9rem, 1fr)); gap: .5rem; } #da-vote div button { padding: .8rem 0; border-radius: .9rem; background: #1e293b; border: 3px solid #475569; font-size: 1.35rem; } #da-vote div button.on { background: #e11d48; border-color: #fecdd3; } #da-vote div button:disabled { opacity: .45; font-size: .8rem; }
        #da-vote .go { width: 100%; margin-top: .8rem; padding: 1rem; border-radius: 1rem; background: #f59e0b; color: #0f172a; font-size: 1.25rem; position: sticky; bottom: .5rem; } #da-vote .go:disabled { opacity: .4; } .da-ok { padding: 2rem 1rem; font-size: 1.2rem; border-radius: 1rem; background: #1e293b; } .da-ok b { display: block; font-size: 1.8rem; color: #fde68a; }`;
    document.head.appendChild(css);
    window.__da = { get h() { return dr; }, p: da };
})();
