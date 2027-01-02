// ===== 🔔 골든벨: 틀리면 탈락, 끝까지 남은 사람이 우승. 중간에 패자부활전 =====
// 문제는 "내 문제" 모양({mine:1, kind:'ox'|'mc'|'text', ...})으로 바꿔서 같은 화면을 씀.
// 팀전이면(bell.team) 끝까지 한 명이라도 남은 팀이 우승. 규칙은 개인전과 같고 끝나는 때만 다름
// 상태는 latestRoomData.bell = { alive:[id], at:{id: 탈락한 문제 번호}, late:{id:1}, miss:{id:1}, mode:'play'|'revive', start, res, win, max: 목숨 수, hp:{id: 남은 목숨} }
(function () {
    const $ = id => document.getElementById(id), esc = t => escapeHtml(t), on = () => selectedCategory === 'bell';
    const SRC = { bible: '✝️ 성경 구절 OX', verse: '📖 구절 빈칸', mine: '✏️ 내 문제' };
    let src = { bible: true, verse: false, mine: false }, lv = 'all', lives = 1; // lv: 난이도 all | up(점점 어렵게) | easy | medium | hard (내 문제는 난이도 없음)
    const LV = [...MIX_DIFFS.slice(0, 1), ['up', '📈 점점 어렵게'], ...MIX_DIFFS.slice(1)], LIVES = [1, 2, 3, 4, 5];
    try { const n = Number(localStorage.getItem('bell-lives')); if (LIVES.includes(n)) lives = n; } catch (e) {}
    try { const v = JSON.parse(localStorage.getItem('bell-src') || 'null'); if (v) Object.keys(src).forEach(k => { src[k] = !!v[k]; }); } catch (e) {}
    if (!Object.values(src).some(Boolean)) src.bible = true;
    try { const d = localStorage.getItem('bell-lv'); if (LV.some(x => x[0] === d)) lv = d; } catch (e) {}
    const B = () => (latestRoomData && latestRoomData.category === 'bell' && latestRoomData.bell) || null;
    window.bellOn = () => !!B();

    // ---------- 문제 ----------
    const byLv = (bank, f) => (lv === 'all' || lv === 'up' ? ['easy', 'medium', 'hard'] : [lv]).flatMap(d => ((QUESTION_BANK[bank] || {})[d] || []).map(q => Object.assign(f(q), { lv: d })));
    const hasLv = () => src.bible || src.verse;
    const conv = {
        bible: () => byLv('bible', q => ({ mine: 1, kind: 'ox', text: `“${q.text}”\n진짜 성경 구절일까요?`, isBible: q.isBible, explanation: [q.reference, q.explanation].filter(Boolean).join(' · '), sk: questionKey(q) })),
        verse: () => byLv('verse', q => ({ mine: 1, kind: 'text', text: `${q.verseParts[0]}${'□'.repeat(q.title.replace(/\s/g, '').length)}${q.verseParts[1]}\n(${q.verseRef} · 빈칸에 들어갈 말은?)`, title: q.title, aliases: q.aliases, explanation: q.explanation, sk: questionKey(q) })),
        mine: () => myReady()
    };
    const pool = k => conv[k]();
    window.bellPool = () => Object.keys(SRC).filter(k => src[k]).flatMap(pool);
    window.pickBellQuestions = function () {
        if (lv === 'up' && hasLv()) { // 점점 어렵게: 쉬움 → 중간 → 어려움을 1/3씩 (내 문제는 중간에), 모자란 만큼은 다른 난이도에서 채움
            const all = window.bellPool(), G = ['easy', 'medium', 'hard'].map(d => all.filter(q => (q.lv || 'medium') === d)), n = qCountFor('bell'), c = [0, 0, 0];
            for (let k = 0, i = 0; k < n && i < 3000; i++) if (c[i % 3] < G[i % 3].length) { c[i % 3]++; k++; }
            return G.flatMap((g, i) => c[i] ? pickFreshQuestions(g, c[i]) : []);
        }
        const all = window.bellPool(), got = pickFreshQuestions(all, qCountFor('bell'));
        return src.mine && !hasLv() && __my.data.order ? all.filter(q => got.includes(q)) : got; // 내 문제만이면 적은 순서 지키기
    };
    window.bellLabel = () => Object.keys(SRC).filter(k => src[k]).map(k => SRC[k].replace(/^\S+ /, '')).join(' + ') + (hasLv() && lv !== 'all' ? ` (${LV.find(x => x[0] === lv)[1].replace(/^\S+ /, '')})` : '');
    window.bellRule = () => lives > 1 ? `목숨 ${lives}개` : '틀리면 탈락';
    window.bellLives = function (n) { lives = n; try { localStorage.setItem('bell-lives', n); } catch (e) {} updateStartButtonText(); };
    window.bellLevel = function (d) { lv = d; try { localStorage.setItem('bell-lv', d); } catch (e) {} updateStartButtonText(); };
    window.bellSrc = function (k) {
        if (k === 'mine' && !src.mine && !myReady().length) { showToast('아직 만든 문제가 없어요. 문제를 먼저 적어 주세요!'); myOpen(); return; }
        src[k] = !src[k]; if (!Object.values(src).some(Boolean)) { src[k] = true; showToast('문제 종류를 하나는 골라야 해요.'); }
        try { localStorage.setItem('bell-src', JSON.stringify(src)); } catch (e) {}
        updateStartButtonText();
    };
    window.renderBellRow = function () {
        const el = $('bell-row'); if (!el) return;
        const show = currentRole === 'host' && on(); el.classList.toggle('hidden', !show); if (!show) return;
        el.innerHTML = `<div class="flex flex-wrap items-center justify-between gap-2"><span class="text-sm font-black text-amber-400">2. 문제 고르기</span>
            <span class="flex flex-wrap gap-1.5">${Object.entries(SRC).map(([k, t]) => `<button type="button" class="dopt text-sm ${src[k] ? 'on' : ''}" onclick="bellSrc('${k}')">${src[k] ? '✓ ' : ''}${t} (${pool(k).length})</button>`).join('')}</span>
            <span id="bell-lives" class="flex flex-wrap items-center gap-1.5"><span class="text-sm font-black text-rose-300">❤️ 목숨</span>${LIVES.map(n => `<button type="button" class="dopt text-sm ${lives === n ? 'on' : ''}" onclick="bellLives(${n})">${n}개</button>`).join('')}</span></div>
            <div class="flex flex-wrap items-center justify-between gap-2">
            <span id="bell-lv" class="flex flex-wrap items-center gap-1.5"><span class="text-sm font-black text-emerald-300">난이도</span>${hasLv() ? LV.map(([d, t]) => `<button type="button" class="dopt text-sm ${lv === d ? 'on' : ''}" onclick="bellLevel('${d}')">${t}</button>`).join('') : '<span class="text-xs font-bold text-slate-400">내 문제는 난이도가 없어요</span>'}</span>
            <p class="text-xs font-bold text-slate-300 break-keep flex-1" style="min-width:15rem">🔔 ${lives > 1 ? `<b class="text-rose-300">${lives}번 틀리면 탈락!</b>` : '틀리면 탈락!'} 모두 틀리면 모두 생존 · <b class="text-violet-300">💫 패자부활전</b>에서 맞히면 ${lives > 1 ? '목숨 1개로 ' : ''}부활</p></div>`;
    };

    // ---------- 진행자: 규칙 ----------
    const has = id => !!(latestRoomData.players || {})[id];
    const outs = b => Object.keys(latestRoomData.players || {}).filter(id => !b.alive.includes(id));
    // 팀전
    const teamOf = id => latestRoomData.teams && latestRoomData.teams.map ? latestRoomData.teams.map[id] : undefined;
    const teamIds = (b, t) => b.alive.filter(id => has(id) && teamOf(id) === t);
    const usedTeams = ids => [...new Set(ids.map(teamOf).filter(t => t !== undefined))].sort();
    const TN = t => `${teamInfo.T[t].e} ${teamInfo.T[t].n}`;
    const hp = (b, id) => b.hp && b.hp[id] !== undefined ? b.hp[id] : b.max || 1; // 남은 목숨 (적혀 있지 않으면 하나도 안 잃음)
    window.bellStart = function () {
        delete latestRoomData.bell; if (!on()) return;
        const ids = Object.keys(latestRoomData.players); latestRoomData.bell = { alive: ids, at: {}, late: {}, miss: {}, mode: 'play', team: teamInfo.on(latestRoomData) && usedTeams(ids).length > 1, start: ids.length, res: null, win: false, max: lives, hp: {}, pick: {}, bonus: {} };
    };
    // 이번 문제에서 꼭 답해야 하는 사람 (평소엔 살아 있는 사람, 패자부활전엔 탈락한 사람)
    window.bellMust = id => { const b = B(); return !b || b.alive.includes(id) === (b.mode === 'play'); };
    window.bellRest = id => { const b = B(); return !!b && b.mode === 'revive' && b.alive.includes(id); }; // 부활전 때 쉬는 사람
    window.bellJoin = function (id) { // 도중에 처음 들어온 사람: 첫 문제가 끝나기 전이면 같이, 아니면 부활전부터
        const b = B(); if (!b || latestRoomData.status !== 'playing' || b.alive.includes(id) || b.at[id] !== undefined) return;
        if (live && live.idx === 0 && !live.over) { b.alive.push(id); b.start++; } else { b.at[id] = 0; b.late[id] = 1; }
    };
    // 🔮 우승자 맞히기: 탈락한 사람이 끝까지 남을 사람을 찍음. 남은 사람이 많을 때 찍을수록 점수가 큼 (30~90점 → 우승자를 넘지 못함)
    const pickPts = n => Math.max(30, Math.min(90, n * 10)), canPick = (b, id) => !b.alive.includes(id) && !b.win && b.alive.length > 1;
    window.bellPick = function (id, m) {
        const b = B(), to = String(m.to || ''); if (!b || latestRoomData.status !== 'playing' || !has(id) || !canPick(b, id) || !b.alive.includes(to) || !has(to)) return;
        b.pick = b.pick || {}; const old = b.pick[id]; if (old && b.alive.includes(old.to)) return; // 찍은 사람이 살아 있으면 못 바꿈
        b.pick[id] = { to, pts: pickPts(b.alive.length) }; window.sbNow = true; window.renderHostScoreboard(); broadcastCustomPayload(movieRoundPayload());
    };
    function payPicks(b) { // 게임이 끝날 때 한 번만
        if (b.paid) return; b.paid = true; b.bonus = {};
        Object.entries(b.pick || {}).forEach(([id, k]) => { if (has(id) && !b.alive.includes(id) && b.alive.includes(k.to)) { b.bonus[id] = k.pts; latestRoomData.players[id].score = (latestRoomData.players[id].score || 0) + k.pts; } });
    }
    window.bellRename = function (a, z) {
        const b = B(); if (!b) return; const f = L => (L || []).map(x => x === a ? z : x);
        b.alive = f(b.alive); if (b.res) { b.res.out = f(b.res.out); b.res.back = f(b.res.back); b.res.safe = f(b.res.safe); b.res.hurt = f(b.res.hurt); }
        Object.values(b.pick || {}).forEach(k => { if (k.to === a) k.to = z; });
        [b.at, b.late, b.miss, b.hp || {}, b.pick || {}, b.bonus || {}].forEach(o => { if (o[a] !== undefined) { o[z] = o[a]; delete o[a]; } });
    };
    window.bellClose = function (L) { // 문제 하나가 끝남
        const b = B(); if (!b) return; const P = latestRoomData.players, hit = id => !!L.hits[id];
        b.alive = b.alive.filter(has);
        window.sbNow = true; // 점수판도 바로
        const before = b.team ? usedTeams(b.alive) : [];
        const res = { idx: L.idx, mode: b.mode, out: [], back: [], safe: [], hurt: [], all: false }; b.hp = b.hp || {};
        if (b.mode === 'revive') {
            res.back = outs(b).filter(hit); res.back.forEach(id => { b.alive.push(id); delete b.at[id]; delete b.late[id]; delete b.miss[id]; b.hp[id] = 1; }); // 부활하면 목숨 1개
        } else if (!b.alive.some(hit)) res.all = b.alive.length > 0; // 모두 틀림 → 아무도 탈락 안 함
        else {
            b.alive.filter(id => !hit(id)).forEach(id => { // 폰이 끊겨서 못 낸 사람은 한 번 봐줌
                if (P[id].connected === false && !P[id].isBot && L.picks[id] === undefined && !b.miss[id]) { b.miss[id] = 1; res.safe.push(id); } else { const n = hp(b, id) - 1; b.hp[id] = n; (n > 0 ? res.hurt : res.out).push(id); }
            });
            b.alive.forEach(id => { if (hit(id)) delete b.miss[id]; });
            b.alive = b.alive.filter(id => !res.out.includes(id)); res.out.forEach(id => { b.at[id] = L.idx; delete b.miss[id]; });
        }
        if (b.team) { const now = usedTeams(b.alive); res.gone = before.filter(t => !now.includes(t)); res.again = now.filter(t => !before.includes(t)); }
        b.alive.forEach(id => { if (b.pick) delete b.pick[id]; }); // 부활한 사람은 다시 도전자
        b.res = res; b.win = b.mode === 'play' && (b.team ? usedTeams(b.alive).length === 1 : b.alive.length === 1 && b.start > 1);
        Object.entries(P).forEach(([id, p]) => { p.score = 100 * (b.alive.includes(id) ? L.idx + 1 : b.at[id] || 0); }); // 한 문제 버틸 때마다 100점
    };
    const origKick = window.kickPlayer;
    window.kickPlayer = function (id) { const b = B(); if (b) { b.alive = b.alive.filter(x => x !== id); window.sbNow = true; } const r = origKick.apply(this, arguments); if (b && live) renderHostMoviePanel(); return r; };
    const names = (ids, n) => ids.slice(0, n).map(id => (latestRoomData.players[id] || {}).name).filter(Boolean).join(', ') + (ids.length > n ? ` 외 ${ids.length - n}명` : '');
    window.bellCelebrate = function () {
        const b = B(), r = b && b.res; if (!r) return;
        if (b.win) { showWin(); return; }
        const [t0, s0] = r.mode === 'revive' ? (r.back.length ? [`${r.back.length}명 부활!`, names(r.back, 5)] : ['아무도 못 살아났어요', '다음 기회에!'])
            : r.all ? ['모두 생존!', '다 같이 틀려서 아무도 탈락하지 않아요'] : r.out.length ? [`${b.alive.length}명 생존!`, `탈락: ${names(r.out, 5)}${r.hurt.length ? `\n💔 목숨 잃음: ${r.hurt.length}명` : ''}`] : ['전원 생존!', r.hurt.length ? `💔 목숨 잃음: ${names(r.hurt, 5)}` : '한 명도 탈락하지 않았어요'];
        let t = t0, s = s0;
        if (b.team) { // 어느 팀이 모두 떨어졌거나 다시 살아났으면 크게, 아래에는 팀마다 남은 사람 수
            const cnt = usedTeams(Object.keys(latestRoomData.players)).map(x => `${teamInfo.T[x].e} ${teamIds(b, x).length}명`).join('  ');
            if (r.gone.length) t = `${r.gone.map(x => teamInfo.T[x].n).join(', ')} 모두 탈락!`; else if (r.again.length) t = `${r.again.map(x => teamInfo.T[x].n).join(', ')} 부활!`;
            s = `${cnt}${r.out.length || r.back.length || r.hurt.length ? '\n' + s0 : ''}`;
        }
        const old = $('bell-pop'); if (old) old.remove();
        const el = document.createElement('div'); el.id = 'bell-pop'; el.className = r.mode === 'revive' ? 'rv' : r.out.length ? 'cut' : ''; el.innerHTML = `<b>${r.mode === 'revive' ? '💫' : r.out.length ? '🔔' : r.hurt.length ? '💔' : '😮'} ${esc(t)}</b><p>${esc(s)}</p>`;
        document.body.appendChild(el); fxSound(r.mode === 'revive' && !r.back.length || r.out.length ? 'no' : 'ok'); setTimeout(() => el.remove(), 3200);
    };
    function showWin() {
        const b = B(); if (!b || $('bell-win')) return;
        const el = document.createElement('div'); el.id = 'bell-win'; el.innerHTML = `<div><i>🔔</i><p>골든벨을 울렸어요!</p><h2>${b.team ? esc(TN(usedTeams(b.alive)[0])) : esc(names(b.alive, 6))}</h2>${b.team ? `<p>끝까지 남은 사람: ${esc(names(b.alive, 8))}</p>` : ''}<small>화면을 누르면 닫혀요</small></div>`;
        el.onclick = () => el.remove(); document.body.appendChild(el); fxSound('win'); setTimeout(() => el.remove(), 9000);
        [0, 700, 1500].forEach(d => setTimeout(() => { if (typeof confetti === 'function') confetti({ particleCount: 140, spread: 100, origin: { y: .6 }, zIndex: 9999 }); }, d));
    }
    const popOff = () => ['bell-pop', 'bell-win'].forEach(id => { const e = $(id); if (e) e.remove(); });
    const left = () => activeQuestions.length - 1 - movieCurrentIndex;
    window.bellRevive = function () {
        const b = B(); if (!b || !live || !live.over || latestRoomData.status !== 'playing') return;
        if (!outs(b).length) { showToast('아직 탈락한 사람이 없어요.'); return; }
        if (left() < 1) { showToast('남은 문제가 없어요.'); return; }
        b.next = 'revive'; origNext();
    };
    const origNext = window.hostNextMovieQuestion;
    window.hostNextMovieQuestion = function () {
        const b = B(); if (!b) return origNext.apply(this, arguments);
        if (live && !live.over) { liveFinish(); return; } // 답을 아직 못 낸 사람이 그냥 탈락하지 않게, 먼저 정답부터 보여 줌
        popOff(); if (b.win) { forceFinishQuiz(); return; }
        b.next = 'play'; origNext();
    };
    const origBegin = window.liveBegin;
    window.liveBegin = function () { const b = B(); if (b) { b.mode = b.next || 'play'; delete b.next; b.res = null; b.win = false; popOff(); } return origBegin.apply(this, arguments); };
    const origForce = window.forceFinishQuiz;
    window.forceFinishQuiz = function () {
        const b = B(), rd = latestRoomData;
        if (b && rd.status === 'playing' && live) {
            const open = !live.over, played = live.idx + (open ? 0 : 1); live.over = true; popOff(); // 풀고 있던 문제는 없던 것으로 (못 낸 사람 억울하지 않게)
            const rest = activeQuestions.slice(played); rd.questions = activeQuestions = activeQuestions.slice(0, played);
            if (rest.length) { const seen = loadSeen(); rest.forEach(q => { delete seen[questionKey(q)]; }); saveSeen(seen); } // 안 나온 문제는 다음에 나오게
            if (open) Object.values(rd.players).forEach(p => { p.marks = (p.marks || '').slice(0, played); });
            if (played) payPicks(b);
        }
        return origForce.apply(this, arguments);
    };

    window.bellIntro = n => B().mode === 'revive' ? '<span class="bell-in">💫 패자부활전!<br><b>탈락한 친구들 다시 도전</b></span>' : `<span>🔔 문제 ${n}</span>`;

    // ---------- 진행자 화면 ----------
    const origPanel = window.renderHostMoviePanel;
    window.renderHostMoviePanel = function () {
        const r = origPanel.apply(this, arguments), b = B(), row = $('btn-bell-revive');
        row.classList.toggle('hidden', !(b && live && live.over && left() > 0 && outs(b).length));
        document.body.classList.toggle('bell-mode', !!b); document.body.classList.toggle('bell-revive', !!(b && b.mode === 'revive'));
        if (!b || !live || !activeQuestions[movieCurrentIndex]) return r;
        const must = Object.keys(latestRoomData.players).filter(id => latestRoomData.players[id].connected !== false && window.bellMust(id)), typed = liveTyped(live.idx), did = typed ? live.hits : live.picks;
        $('btn-host-next').textContent = !live.over ? '정답 보기 📢' : b.win || left() < 1 ? '결과 보기 🏁' : '다음 문제 →';
        $('host-movie-winner-status').textContent = live.over ? '' : `${must.filter(id => did[id] !== undefined).length} / ${must.length}명 ${typed ? '맞힘' : '답함'}`;
        $('host-chat-title').textContent = b.mode === 'revive' ? '💫 패자부활전' : '🔔 골든벨';
        if (!typed) {
            const q = activeQuestions[live.idx], L = Object.entries(live.picks).filter(([id]) => live.over ? (b.res && (b.res.mode === 'revive' ? !b.alive.includes(id) || b.res.back.includes(id) : b.alive.includes(id) || b.res.out.includes(id))) : window.bellMust(id));
            $('host-movie-chat-log').innerHTML = L.length ? `<div class="flex flex-wrap gap-1.5">${L.map(([id, v]) => `<span class="px-2.5 py-1 rounded-lg font-black ${!live.over ? 'bg-slate-800 text-slate-100' : v === rightPick(q) ? 'bg-emerald-500/25 text-emerald-200' : 'bg-rose-500/20 text-rose-300'}">${!live.over ? '✅' : v === rightPick(q) ? '⭕' : '❌'} ${esc((latestRoomData.players[id] || {}).name || '')}</span>`).join('')}</div>` : `<p class="text-sm text-slate-400 text-center py-4">${b.mode === 'revive' ? '탈락한 친구들만 풀어요!<br>맞히면 다시 살아나요' : b.max > 1 ? '틀리면 목숨이 하나 줄어요!<br>신중하게 고르세요' : '틀리면 탈락이에요!<br>신중하게 고르세요'}</p>`;
        }
        return r;
    };
    const origSB = window.renderHostScoreboard;
    window.renderHostScoreboard = function () {
        const b = B(); if (!(b && currentRole === 'host' && latestRoomData.status === 'playing')) return origSB.apply(this, arguments);
        const P = latestRoomData.players, r = b.res || { out: [], back: [], safe: [], hurt: [] }, a = b.alive.filter(has), o = outs(b).sort((x, y) => (b.at[y] || 0) - (b.at[x] || 0));
        const fans = {}; Object.values(b.pick || {}).forEach(k => { fans[k.to] = (fans[k.to] || 0) + 1; });
        const chip = (id, c) => `<span data-pid="${esc(id)}" class="${c} ${P[id].connected === false ? 'off' : ''} ${r.out.includes(id) ? 'now' : r.back.includes(id) ? 'up' : r.hurt.includes(id) ? 'hurt' : ''}">${r.back.includes(id) ? '💫 ' : ''}${esc(P[id].name)}${r.safe.includes(id) ? ' 📶' : ''}${c === 'a' && b.max > 1 ? `<i>❤️${hp(b, id)}</i>` : ''}${c === 'a' && fans[id] ? `<i class="fan">🔮${fans[id]}</i>` : ''}<button type="button" onclick="kickPlayer('${esc(id)}')" aria-label="내보내기">✕</button></span>`;
        const tm = teamInfo.on(latestRoomData), eye = $('btn-team-eye'); eye.classList.toggle('hidden', !tm); eye.textContent = teamInfo.hidden() ? '👁 점수 보이기' : '🙈 점수 숨기기'; if (tm) teamInfo.push();
        $('host-finished-summary').innerHTML = `🔔 생존 <span class="text-amber-300 font-black">${a.length}</span> / ${Object.keys(P).length}명`;
        if (tm) { // 팀마다 한 칸: 남은 사람(밝게) → 탈락한 사람(흐리게)
            const all = Object.keys(P), ts = usedTeams(all), sum = i => ((latestRoomData.teamScores || [])[i] || 0) + teamInfo.base(latestRoomData, i);
            $('host-live-scoreboard-list').innerHTML = `<div class="bell-board bell-teams ${all.length > 16 ? 'many' : ''} ${a.length > 24 ? 'lots' : ''}" style="--n:${ts.length}">${ts.map(t => { const A = a.filter(id => teamOf(id) === t), O = o.filter(id => teamOf(id) === t), big = all.length > 16, V = big ? O.filter(id => r.out.includes(id)) : O, rest = O.length - V.length; return `<section class="${A.length ? '' : 'gone'}" style="--tc:${teamInfo.T[t].c}"><h4><span>${TN(t)}</span><em>${A.length ? `${A.length}명 생존` : '모두 탈락'}</em><b>${latestRoomData.teamHide ? '???' : sum(t).toLocaleString() + '점'}</b></h4><div>${A.map(id => chip(id, 'a')).join('')}${V.map(id => chip(id, 'o')).join('')}${rest ? `<span class="o">💤 ${V.length ? '그 전에 ' : ''}${rest}명 탈락</span>` : ''}</div></section>`; }).join('')}</div>`;
            return;
        }
        $('host-live-scoreboard-list').innerHTML = `<div class="bell-board ${a.length + o.length > 16 ? 'many' : ''} ${a.length > 24 ? 'lots' : ''}"><div class="lv"><b>🔔 생존 <em>${a.length}</em>명</b><div>${a.map(id => chip(id, 'a')).join('')}</div></div>${o.length ? `<div class="ot"><b>💤 탈락 ${o.length}명</b><div>${o.map(id => chip(id, 'o')).join('')}</div></div>` : ''}</div>`;
    };

    // ---------- 폰 ----------
    let gOpen = false, gKey = '';
    function guessBox(b) { // 탈락한 사람 폰: 누가 끝까지 남을지 찍기
        const el = $('bell-guess'), k = b && (b.pick || {})[playerId], P = latestRoomData && latestRoomData.players || {}, mine = k && b.alive.includes(k.to) ? k : null;
        const show = !!b && latestRoomData.status === 'playing' && !b.alive.includes(playerId) && (mine || canPick(b, playerId));
        el.classList.toggle('hidden', !show); if (!show) { gKey = ''; gOpen = false; return; }
        const L = b.alive.filter(has), key = [mine ? mine.to : '', k ? 1 : 0, gOpen, L.join()].join('|'); if (key === gKey) return; gKey = key;
        if (mine) { el.innerHTML = `<p>🔮 내가 찍은 사람: <b>${esc(P[mine.to].name)}</b> <small>끝까지 남으면 +${mine.pts}점!</small></p>`; return; }
        el.innerHTML = `<button type="button" class="gb">🔮 ${k ? '찍은 사람이 탈락했어요! 다시 찍기' : '누가 끝까지 남을까요?'} <small>맞히면 +${pickPts(b.alive.length)}점</small></button>${gOpen ? `<div>${L.map(id => `<button type="button" data-to="${esc(id)}">${esc(P[id].name)}</button>`).join('')}</div>` : ''}`;
        el.querySelector('.gb').onclick = () => { gOpen = !gOpen; guessBox(B()); };
        el.querySelectorAll('[data-to]').forEach(x => { x.onclick = () => { if (!hostConn || !hostConn.open) { showToast('연결이 끊겼어요. 잠시만요!'); return; } hostConn.send({ type: 'BELL_PICK', to: x.dataset.to }); gOpen = false; guessBox(B()); }; });
    }
    const origPhone = window.renderPlayerCurrentQuestion;
    window.renderPlayerCurrentQuestion = function () {
        const r = origPhone.apply(this, arguments), b = currentRole === 'player' ? B() : null, s = $('bell-strip');
        s.classList.toggle('hidden', !b); document.body.classList.toggle('bell-phone', !!b); guessBox(b); if (!b) return r;
        const alive = b.alive.includes(playerId), rv = b.mode === 'revive', rest = window.bellRest(playerId), over = movieAnswerRevealedIndex === movieCurrentIndex, res = b.res, w = liveP && liveP.idx === movieCurrentIndex ? liveP : null, n = b.alive.length;
        const hearts = alive && b.max > 1 ? ' ' + '❤️'.repeat(hp(b, playerId)) + '🖤'.repeat(Math.max(0, b.max - hp(b, playerId))) : '';
        const [c, t] = !over && rest ? ['rest', `😌 이번엔 쉬어요! 친구들의 패자부활전이에요`] : !over && rv ? ['rv', '💫 패자부활전! 맞히면 다시 살아나요'] : alive ? ['live', `🔔 생존!${hearts} 남은 사람 ${n}명`] : b.late[playerId] ? ['dead', '👀 연습으로 풀어요 · 패자부활전 때 들어와요'] : ['dead', `💤 탈락 · 연습으로 풀며 부활전을 기다려요 (남은 사람 ${n}명)`];
        const my = b.team ? teamOf(playerId) : undefined, mates = my === undefined ? 0 : teamIds(b, my).length;
        s.className = 'bell-' + c; s.textContent = my === undefined || (!over && rv) ? t : alive ? `🔔 생존!${hearts} 우리 팀 ${mates}명 · 모두 ${n}명 남음` : mates ? `💤 탈락 · 우리 팀 ${mates}명이 버티고 있어요. 응원해요!` : '💤 우리 팀 모두 탈락 · 부활전을 기다려요!';
        if (!over && rest) {
            [...document.querySelectorAll('#king-mc-controls [data-n]'), $('ox-btn-o'), $('ox-btn-x')].forEach(x => { x.disabled = true; x.classList.add('live-dim'); });
            const i = $('input-movie-chat'); i.disabled = true; i.placeholder = '이번 문제는 쉬어요';
            $('mix-status').className = 'p-3 rounded-2xl bg-slate-900 border border-slate-700 text-center text-base font-black text-slate-200'; $('mix-status').textContent = '친구들을 응원해 주세요! 📣';
        } else if (!over && w && w.picked.includes(playerId)) {
            const P = latestRoomData.players, m = Object.keys(P).filter(id => P[id].connected !== false && window.bellMust(id));
            $('mix-status').textContent = `답을 냈어요! 두근두근… (${m.filter(id => w.picked.includes(id)).length} / ${m.length}명)`;
        }
        if (over && res && res.idx === movieCurrentIndex) {
            const hit = !!(w && w.hits[playerId]);
            $('answer-overlay-head').textContent = b.win && (b.team ? mates > 0 : alive) ? (b.team ? '🔔 우리 팀 우승! 🎉' : '🔔 골든벨 우승! 🎉') : res.back.includes(playerId) ? '💫 부활했어요!' : res.out.includes(playerId) ? '💤 아쉽게 탈락… 부활전을 기다려요!' : res.safe.includes(playerId) ? '📶 연결이 끊겨서 이번 한 번은 봐줄게요!'
                : (res.hurt || []).includes(playerId) ? `💔 틀렸어요! 목숨 ${hp(b, playerId)}개 남았어요`
                : rv ? (alive ? '📢 정답 공개!' : '아쉬워요! 다음 부활전을 기다려요') : alive ? (res.all ? '😮 모두 틀려서 모두 생존!' : `⭕ 생존! 남은 사람 ${n}명`) : hit ? '⭕ 맞혔어요! (연습)' : '📢 정답 공개!';
        }
        return r;
    };

    // ---------- 결과 ----------
    const origFinal = window.renderFinalResults;
    window.renderFinalResults = function (rd) {
        const r = origFinal.apply(this, arguments); document.body.classList.remove('bell-mode', 'bell-revive', 'bell-phone'); popOff();
        if (rd && rd.category === 'bell' && rd.bell) {
            const w = rd.bell.alive.filter(id => rd.players[id]), me = currentRole === 'player' && w.includes(playerId), nq = (rd.questions || []).length;
            $('results-title').textContent = !nq || !w.length ? '🔔 골든벨 결과' : w.length === 1 ? `🔔 골든벨 우승: ${rd.players[w[0]].name}! 🎉` : w.length <= 4 ? `🔔 끝까지 생존: ${w.map(id => rd.players[id].name).join(', ')}! 🎉` : `🔔 ${w.length}명이 끝까지 살아남았어요! 🎉`;
            $('results-subtitle').textContent = `${me ? '축하해요! 끝까지 살아남았어요 · ' : ''}${nq}문제 진행 · 한 문제 버틸 때마다 100점`;
            const bo = rd.bell.bonus || {}, hitP = Object.keys(bo).filter(id => rd.players[id]);
            if (hitP.length) $('results-subtitle').textContent += ` · 🔮 우승자 맞힘: ${hitP.slice(0, 5).map(id => `${rd.players[id].name} +${bo[id]}`).join(', ')}${hitP.length > 5 ? ` 외 ${hitP.length - 5}명` : ''}`;
            if (rd.bell.team && teamInfo.on(rd)) {
                const sc = {}; Object.keys(rd.players).forEach(id => { const t = rd.teams.map[id]; if (t !== undefined) sc[t] = Math.max(sc[t] || 0, (rd.players[id].score || 0) - (bo[id] || 0)); }); // 이번 판에서 가장 오래 버틴 팀, 같으면 남은 사람이 많은 팀
                Object.keys(sc).forEach(t => { if (sc[t]) sc[t] += 10 * w.filter(id => rd.teams.map[id] === +t).length; });
                const top = Math.max(0, ...Object.values(sc)), win = Object.keys(sc).filter(t => top && sc[t] === top), mine = currentRole === 'player' && win.includes(String(rd.teams.map[playerId]));
                $('results-title').textContent = !win.length ? '🔔 골든벨 결과' : `🔔 골든벨 ${win.length > 1 ? '공동 ' : ''}우승: ${win.map(TN).join(', ')}! 🎉`;
                $('results-subtitle').textContent = `${mine ? '축하해요! 우리 팀이 이겼어요 · ' : ''}${nq}문제 진행 · 팀이 한 문제 버틸 때마다 100점, 남은 사람 1명에 10점${(rd.teamBase || []).some(v => v > 0) ? ' · 앞 게임 점수에 이어서' : ''}`;
            }
        }
        return r;
    };
    const origBack = window.hostBackToLobby;
    window.hostBackToLobby = function () { popOff(); document.body.classList.remove('bell-mode', 'bell-revive'); if (latestRoomData) delete latestRoomData.bell; return origBack.apply(this, arguments); };

    const css = document.createElement('style'); css.textContent = `
        body.bell-phone #player-rank-badge, body.bell-phone #player-quiz-diff-badge { display: none !important; }
        #bell-strip { padding: .6rem .9rem; border-radius: 1rem; text-align: center; font-weight: 900; font-size: 1.05rem; color: #fff; word-break: keep-all; border: 2px solid; } #bell-strip.hidden { display: none; }
        #bell-strip.bell-live { background: rgba(245,158,11,.22); border-color: #fbbf24; color: #fde68a; } #bell-strip.bell-dead { background: #1e293b; border-color: #64748b; color: #cbd5e1; } #bell-strip.bell-rv { background: #7c3aed; border-color: #c4b5fd; } #bell-strip.bell-rest { background: rgba(16,185,129,.2); border-color: #34d399; color: #a7f3d0; }
        #bell-guess { padding: .5rem; border-radius: 1rem; background: rgba(124,58,237,.22); border: 2px solid #8b5cf6; text-align: center; font-weight: 900; color: #ede9fe; } #bell-guess.hidden { display: none; } #bell-guess p b { color: #fde68a; font-size: 1.15em; } #bell-guess small { color: #c4b5fd; } #bell-guess .gb { width: 100%; padding: .35rem; } #bell-guess > div { display: flex; flex-wrap: wrap; justify-content: center; gap: .4rem; max-height: 11rem; overflow-y: auto; padding-top: .4rem; } #bell-guess [data-to] { padding: .5rem .9rem; border-radius: 9999px; background: #1e1b4b; border: 2px solid #a78bfa; color: #fff; } .bell-board .a i.fan { color: #ddd6fe; }
        .bell-board { grid-column: 1 / -1; display: flex; flex-direction: column; gap: .6rem; } .bell-board > div { display: flex; align-items: flex-start; gap: .8rem; } .bell-board > div > b { flex: none; min-width: 8rem; font-size: 1.15rem; color: #fbbf24; padding-top: .2rem; } .bell-board em { font-style: normal; font-size: 1.6rem; } .bell-board .ot > b { color: #94a3b8; }
        .bell-board > div > div { flex: 1; display: flex; flex-wrap: wrap; gap: .4rem; } .bell-board span { display: inline-flex; align-items: center; gap: .3rem; padding: .3rem .8rem; border-radius: 9999px; font-weight: 900; font-size: 1.15rem; white-space: nowrap; } .bell-board .a { background: rgba(245,158,11,.22); border: 2px solid #fbbf24; color: #fff; } .bell-board .o { background: #1e293b; border: 2px solid #475569; color: #94a3b8; font-size: .95rem; } .bell-board .a i { font-style: normal; font-size: .8em; color: #fecaca; } .bell-board .a.hurt { background: #7f1d1d; animation: mgPop .4s both; } .bell-board .off { opacity: .5; } .bell-board .now { background: #9f1239; border-color: #fb7185; color: #fff; animation: mgPop .4s both; } .bell-board .up { background: #6d28d9; border-color: #c4b5fd; animation: mgPop .4s both; }
        #host-live-scoreboard-list > .bell-board { border: 0; padding: 0; background: none; } .bell-board.many { gap: .35rem; } .bell-board.many > div > div { gap: .25rem; } .bell-board.many .a { font-size: .95rem; padding: .1rem .55rem; } .bell-board.many .o { font-size: .75rem; padding: .05rem .4rem; border-width: 1px; } .bell-in { text-align: center; } .bell-in b { font-size: .45em; color: #ddd6fe; }
        html.tv-host .bell-board.lots .a { font-size: .78rem; padding: 0 .4rem; border-width: 1px; gap: .15rem; } html.tv-host .bell-board.lots span:not(:hover) > button { display: none; } html.tv-host .bell-board.lots.bell-teams { gap: .35rem; } html.tv-host .bell-board.lots.bell-teams section { padding: .2rem .4rem .3rem; } html.tv-host .bell-board.lots.bell-teams section > div { gap: .15rem; }
        .bell-board button { opacity: .35; font-size: .75em; padding: 0 .2rem; } .bell-board button:hover { opacity: 1; }
        .bell-board.bell-teams { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: .6rem; } .bell-teams section { border: 3px solid var(--tc); border-radius: 1rem; background: rgba(15,23,42,.9); padding: .4rem .7rem .5rem; min-width: 0; } .bell-teams section.gone { opacity: .55; } .bell-teams h4 { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 .6rem; font-weight: 900; font-size: 1.2rem; color: #fff; margin-bottom: .3rem; white-space: nowrap; } .bell-teams h4 span { all: unset; color: var(--tc); } .bell-teams h4 em { flex: 1; font-size: 1rem; color: #fde68a; } .bell-teams h4 b { color: #fbbf24; font-size: 1.35rem; } .bell-teams section > div { display: flex; flex-wrap: wrap; gap: .3rem; } .bell-teams .a { border-color: var(--tc); font-size: 1rem; padding: .15rem .65rem; } .bell-teams .o { font-size: .85rem; padding: .1rem .5rem; } @media (max-width: 1023px) { .bell-board.bell-teams { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        #bell-pop p { white-space: pre-line; } #bell-win h2 + p { font-size: 1.5rem; margin: .6rem; }
        #btn-bell-revive { background: #7c3aed; color: #fff; } body.bell-revive #host-movie-live-panel { border-color: #a78bfa; box-shadow: 0 0 0 3px #7c3aed; }
        #bell-pop { position: fixed; left: 50%; top: 42%; z-index: 55; transform: translate(-50%,-50%); padding: 1.6rem 3rem; border-radius: 2rem; background: #0f172a; border: 5px solid #fbbf24; text-align: center; color: #fff; font-weight: 900; pointer-events: none; box-shadow: 0 20px 80px #000; animation: bellPop 3.2s both; max-width: 86vw; } #bell-pop b { font-size: clamp(2.2rem, 5vw, 5rem); color: #fde68a; white-space: nowrap; } #bell-pop p { font-size: clamp(1.2rem, 2.2vw, 2.2rem); word-break: keep-all; } #bell-pop.cut { border-color: #fb7185; } #bell-pop.rv { border-color: #a78bfa; } #bell-pop.rv b { color: #ddd6fe; }
        @keyframes bellPop { 0% { opacity: 0; } 8% { opacity: 1; } 85% { opacity: 1; } 100% { opacity: 0; } }
        #bell-win { position: fixed; inset: 0; z-index: 70; background: radial-gradient(circle, #92610a, #020617 72%); display: flex; align-items: center; justify-content: center; text-align: center; color: #fff; font-weight: 900; padding: 2rem; cursor: pointer; } #bell-win i { display: block; font-style: normal; font-size: min(26vh, 13rem); transform-origin: 50% 8%; animation: bellRing .5s ease-in-out 8 alternate; } #bell-win p { font-size: 2rem; color: #fde68a; } #bell-win h2 { font-size: clamp(2.8rem, 10vw, 8rem); line-height: 1.15; word-break: keep-all; } #bell-win small { font-size: 1rem; color: #cbd5e1; }
        @keyframes bellRing { from { transform: rotate(-18deg); } to { transform: rotate(18deg); } }`;
    document.head.appendChild(css);
})();
