/* ===== 🎮 미니게임: 10초 맞히기 · 풍선 불기 · 양 세기 · 다수결 · 전체 가위바위보 · 색깔 찾기 =====
   진행자(TV)가 라운드를 이끌고(MINI), 폰은 답만 보냄(MINI_ANS). 점수는 진행자 쪽에서만 계산.
   시각은 진행자 시계 기준으로 보내고, 폰은 RX_PING/PONG으로 맞춘 시계로 바꿔서 씀. */
(function () {
    const $ = id => document.getElementById(id);
    const esc = s => escapeHtml(String(s === undefined || s === null ? '' : s));
    const rnd = n => Math.floor(Math.random() * n);
    const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} return null; };

    // ---------- 게임 목록 ----------
    const GAMES = {
        ten:     { e: '⏱', n: '10초 맞히기', rule: '마음속으로 세다가<br><b>딱 10초</b>에 누르세요!', sec: 28 },
        balloon: { e: '🎈', n: '풍선 불기', rule: '빨리 두드려 크게 불기!<br><b>너무 불면 펑!</b> 터지면 0점', sec: 28 },
        sheep:   { e: '🐑', n: '양 세기', rule: 'TV에 지나가는 <b>양만</b> 세세요!<br>다른 동물은 빼기', sec: 34 },
        vote:    { e: '🙋', n: '다수결 맞히기', rule: '<b>더 많은 사람</b>이 고를 것 같은<br>쪽을 고르세요!', sec: 20 },
        rps:     { e: '✊', n: '전체 가위바위보', rule: '<b>TV를 이긴 사람만</b> 살아남아요!<br>비기거나 지면 탈락', sec: 45 },
        color:   { e: '🎨', n: '색깔 찾기', rule: 'TV와 <b>비슷한 색</b>을 찾아<br>폰 카메라로 찍으세요!', sec: 53 },
        box:     { e: '🎁', n: '역전 상자', rule: '점수가 <b>낮은 절반</b>이<br>상자를 하나 골라요!', sec: 24 }
    };
    const KEYS = Object.keys(GAMES);
    const MAX_EACH = 10;
    const PTS = [100, 80, 60, 40], PTS_REST = 20;
    const HANDS = ['✌️', '✊', '🖐️'], HAND_NAMES = ['가위', '바위', '보'];
    const RPS_MAX_STEPS = 8;
    const TEN_SHOW = 3000, TEN_TARGET = 10000;

    const COLORS = [['빨간색', 214, 40, 40], ['주황색', 245, 130, 32], ['노란색', 250, 208, 44], ['연두색', 150, 200, 60], ['초록색', 34, 130, 66],
                    ['하늘색', 120, 190, 235], ['파란색', 35, 80, 185], ['보라색', 120, 70, 165], ['분홍색', 240, 130, 170], ['갈색', 120, 75, 45], ['하얀색', 240, 240, 238], ['검은색', 28, 28, 30]];
    const VOTES = [['🍗 치킨', '🍕 피자'], ['🍜 라면', '🍚 밥'], ['🐶 강아지', '🐱 고양이'], ['🏖 바다', '⛰ 산'], ['☀️ 여름', '❄️ 겨울'], ['🌸 봄', '🍁 가을'], ['🍦 아이스크림', '🎂 케이크'],
        ['🥤 콜라', '🧃 주스'], ['🍔 햄버거', '🌭 핫도그'], ['🍎 사과', '🍌 바나나'], ['🍓 딸기', '🍉 수박'], ['🌅 아침', '🌙 밤'], ['⚽ 축구', '🏀 농구'], ['🎮 게임', '📺 유튜브'], ['📚 책 읽기', '🎬 영화 보기'],
        ['🚗 자동차', '🚲 자전거'], ['✈️ 비행기', '🚢 배'], ['🦁 사자', '🐯 호랑이'], ['🐰 토끼', '🐹 햄스터'], ['🍫 초콜릿', '🍬 사탕'], ['🍟 감자튀김', '🧀 치즈볼'], ['🥟 만두', '🍢 떡볶이'], ['🍣 초밥', '🥩 고기'],
        ['🖤 짜장면', '🌶 짬뽕'], ['🫗 부먹', '🥢 찍먹'], ['🍞 식빵', '🥐 크루아상'], ['🥛 우유', '🍵 차'], ['🎤 노래하기', '💃 춤추기'], ['🎹 피아노', '🥁 드럼'], ['🎸 기타', '🎻 바이올린'], ['🧢 모자', '👟 신발'],
        ['🎄 성탄절', '🌷 부활절'], ['🎁 선물 받기', '🎉 선물 주기'], ['📱 휴대폰', '💻 컴퓨터'], ['🛁 목욕', '🚿 샤워'], ['🛌 늦잠', '🌄 일찍 일어나기'], ['🏠 집에서 놀기', '🏃 밖에서 놀기'],
        ['🎢 놀이공원', '🏊 수영장'], ['🐘 코끼리', '🦒 기린'], ['🦖 공룡', '🤖 로봇'], ['🚀 우주 여행', '🌊 바닷속 여행'], ['🦅 하늘 날기', '🫥 투명 인간'], ['⏪ 과거로 가기', '⏩ 미래로 가기'], ['🌽 옥수수', '🍠 고구마'],
        ['🍿 팝콘', '🥔 감자칩'], ['🍙 김밥', '🥪 샌드위치'], ['🧦 양말 신기', '🦶 맨발'], ['☔ 비 오는 날', '☃️ 눈 오는 날'], ['📖 다윗', '🦁 다니엘'], ['🚢 노아의 방주', '🐋 요나의 큰 물고기'], ['💪 삼손', '👑 솔로몬'],
        ['🎵 찬양', '🙏 기도'], ['🍪 쿠키', '🍩 도넛'], ['🍇 포도', '🍊 귤'], ['🐼 판다', '🐨 코알라'], ['🧩 퍼즐', '🎲 보드게임'], ['✏️ 연필', '🖊 볼펜'], ['🏕 캠핑', '🏨 호텔']];

    // ---------- 색 비교 (밝기 차이는 조금만 반영: 조명이 다 다르니까) ----------
    function lab(c) {
        const f = c.map(v => { v /= 255; return v > 0.04045 ? Math.pow((v + 0.055) / 1.055, 2.4) : v / 12.92; });
        const x = (f[0] * 0.4124 + f[1] * 0.3576 + f[2] * 0.1805) / 0.95047, y = f[0] * 0.2126 + f[1] * 0.7152 + f[2] * 0.0722, z = (f[0] * 0.0193 + f[1] * 0.1192 + f[2] * 0.9505) / 1.08883;
        const g = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
        return [116 * g(y) - 16, 500 * (g(x) - g(y)), 200 * (g(y) - g(z))];
    }
    function colorPct(a, b) {
        const p = lab(a), q = lab(b), d = Math.hypot((p[0] - q[0]) * 0.6, p[1] - q[1], p[2] - q[2]);
        return Math.round(100 * Math.exp(-Math.pow(d / 45, 2)));
    }
    const css = c => `rgb(${c[0]},${c[1]},${c[2]})`;

    // ==================== 대기실 설정 ====================
    let cfg = (() => {
        const v = store('mini-cfg');
        return v && v.counts ? { counts: Object.assign({ box: 1 }, v.counts), ordered: !!v.ordered } : { counts: { ten: 2, balloon: 2, sheep: 2, vote: 3, rps: 1, color: 1, box: 1 }, ordered: false };
    })();
    const count = k => Math.max(0, Math.min(MAX_EACH, Math.floor(Number(cfg.counts[k])) || 0));
    window.miniTotal = () => KEYS.reduce((a, k) => a + count(k), 0);
    window.miniMinutes = () => Math.max(1, Math.round(KEYS.reduce((a, k) => a + count(k) * GAMES[k].sec, 0) / 60));
    function cfgChanged() { store('mini-cfg', cfg); miniRenderCfg(); updateStartButtonText(); }
    window.setMiniCount = (k, n) => { cfg.counts[k] = Math.max(0, Math.min(MAX_EACH, Math.floor(Number(n)) || 0)); cfgChanged(); };
    window.setMiniAll = n => { KEYS.forEach(k => { cfg.counts[k] = n; }); cfgChanged(); };
    window.setMiniOnly = k => { const n = count(k) || 3; KEYS.forEach(x => { cfg.counts[x] = x === k ? n : 0; }); cfgChanged(); };
    window.setMiniOrder = on => { cfg.ordered = !!on; cfgChanged(); };
    window.miniRenderCfg = function () {
        const box = $('mini-rows'); if (!box) return;
        box.innerHTML = KEYS.map(k => {
            const n = count(k), g = GAMES[k];
            return `<div class="mini-row ${n ? 'on' : ''}">
                <button type="button" class="mini-name" title="누르면 이 게임만" onclick="setMiniOnly('${k}')">${g.e} ${g.n}</button>
                <div class="flex items-center gap-1">
                    <button type="button" aria-label="${g.n} 줄이기" onclick="setMiniCount('${k}', ${n - 1})" class="w-7 h-7 rounded-lg bg-slate-700 text-white font-black">−</button>
                    <input id="mini-n-${k}" type="number" inputmode="numeric" min="0" max="${MAX_EACH}" value="${n}" onchange="setMiniCount('${k}', this.value)" class="w-11 py-0.5 rounded-lg bg-slate-950 border border-slate-600 text-center text-base font-black text-white">
                    <button type="button" aria-label="${g.n} 늘리기" onclick="setMiniCount('${k}', ${n + 1})" class="w-7 h-7 rounded-lg bg-slate-700 text-white font-black">+</button>
                </div></div>`;
        }).join('');
        $('mini-desc').textContent = miniTotal() ? `모두 ${miniTotal()}번 · 약 ${miniMinutes()}분` : '할 게임을 1번 이상 골라 주세요';
        $('mini-order-input').checked = cfg.ordered;
    };

    // ==================== 진행자(TV) ====================
    let mh = null;
    const later = (fn, ms) => { if (mh) { const me = mh; mh.timers.push(setTimeout(() => { if (mh === me) fn(); }, ms)); } };
    const clearT = () => { if (mh) { mh.timers.forEach(clearTimeout); mh.timers = []; } };
    window.miniStop = function () { if (mh) { clearT(); clearInterval(mh.tick); dropPics(); } mh = null; };
    // ----- 색깔 찾기 사진: 폰에서 암호로 잠가 보내고, 이 방의 진행자만 열 수 있음 (중계 서버는 못 봄 · 저장 안 함) -----
    const b64 = u => { let t = ''; for (let i = 0; i < u.length; i += 8192) t += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(t); };
    const unb64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
    const subtle = () => (window.crypto && window.crypto.subtle) || null;
    const EC = { name: 'ECDH', namedCurve: 'P-256' };
    const picKey = (mine, other) => subtle().deriveKey({ name: 'ECDH', public: other }, mine, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    async function makeKey(g) { // g: 이번 판(mh)
        if (!subtle()) return;
        try { const k = await subtle().generateKey(EC, false, ['deriveKey']); g.pub = b64(new Uint8Array(await subtle().exportKey('raw', k.publicKey))); g.priv = k.privateKey; } catch (e) {}
    }
    function dropPics() { Object.values(mh.pics).forEach(p => URL.revokeObjectURL(p.url)); mh.pics = {}; }
    const sameColor = (a, b) => !!a && !!b && a.join() === b.join();
    function setPic(id, v, blob) {
        if (mh.pics[id]) URL.revokeObjectURL(mh.pics[id].url);
        mh.pics[id] = { url: URL.createObjectURL(blob), v }; fillPics();
    }
    window.miniHostPic = async function (id, m) {
        const g = mh, r = Number(m.r), v = Array.isArray(m.v) ? m.v.slice(0, 3).map(Number) : null;
        const ok = () => g && mh === g && mh.r === r && mh.g === 'color' && (mh.phase === 'play' || mh.phase === 'result') && P()[id] && mh.ans[id] && sameColor(mh.ans[id].v, v);
        if (!ok() || !g.priv || [m.k, m.iv, m.d].some(x => typeof x !== 'string') || m.d.length > 200000) return;
        try {
            const key = await picKey(g.priv, await subtle().importKey('raw', unb64(m.k), EC, false, []));
            const u = new Uint8Array(await subtle().decrypt({ name: 'AES-GCM', iv: unb64(m.iv) }, key, unb64(m.d)));
            if (u[0] === 0xFF && u[1] === 0xD8 && ok()) setPic(id, v, new Blob([u], { type: 'image/jpeg' }));
        } catch (e) {}
    };
    function fillPics() { // 결과 화면에 사진 넣기 (늦게 온 사진도 도착하는 대로)
        if (!mh || mh.phase !== 'result' || mh.g !== 'color') return;
        document.querySelectorAll('#mh-stage [data-pic]').forEach(el => {
            const p = mh.pics[el.dataset.pic]; if (!p || el.dataset.u === p.url) return;
            el.dataset.u = p.url; const im = new Image(); im.alt = ''; im.src = p.url; el.replaceChildren(im);
        });
    }
    const P = () => (latestRoomData && latestRoomData.players) || {};
    const activeIds = () => Object.keys(P()).filter(id => P()[id].connected !== false);

    const BOX = [50, 100, 200]; // 상자 세 개에 섞어서 들어 있음
    function buildList() { // 역전 상자는 처음에 나오면 뜻이 없어서, 다른 게임들 사이에 고르게 (마지막 상자는 마지막 게임 바로 앞)
        const list = buildGames(), n = count('box'), L = list.length; if (!n) return list;
        const out = list.slice(); for (let i = n; i >= 1; i--) out.splice(L < 2 ? L : Math.max(1, Math.round(i * (L - 1) / n)), 0, 'box');
        return out;
    }
    function boxWho() { // 점수가 낮은 절반 (점수가 모두 같으면 모두)
        const ids = Object.keys(P()), sc = ids.map(id => P()[id].score || 0).sort((a, b) => a - b), cut = sc[Math.ceil(ids.length / 2) - 1];
        return sc[0] === sc[sc.length - 1] ? ids : ids.filter(id => (P()[id].score || 0) <= cut && (P()[id].score || 0) < sc[sc.length - 1]);
    }
    function buildGames() {
        const list = []; KEYS.filter(k => k !== 'box').forEach(k => { for (let i = 0; i < count(k); i++) list.push(k); });
        if (cfg.ordered) return list;
        // 같은 게임이 되도록 연달아 안 나오게 섞음
        let best = null, bestDup = 1e9;
        for (let t = 0; t < 40 && bestDup > 0; t++) { const a = mix(list); let d = 0; for (let i = 1; i < a.length; i++) if (a[i] === a[i - 1]) d++; if (d < bestDup) { bestDup = d; best = a; } }
        return best || list;
    }
    // 최근에 나온 것은 되도록 다시 안 나오게
    function fresh(key, n) {
        let recent = store('mini-recent-' + key); if (!Array.isArray(recent)) recent = [];
        const keep = Math.floor(n * 0.7); recent = recent.slice(-keep);
        const pool = Array.from({ length: n }, (_, i) => i).filter(i => !recent.includes(i));
        const p = pool[rnd(pool.length)]; store('mini-recent-' + key, recent.concat([p])); return p;
    }

    window.startMiniGame = function () {
        if (!miniTotal()) { showToast('미니게임을 1번 이상 골라 주세요!'); return; }
        rxStop();
        activeQuestions = [];
        const list = buildList();
        Object.values(P()).forEach(p => { p.score = 0; p.progress = 0; p.total = list.length; p.finished = false; });
        Object.assign(latestRoomData, { category: 'mini', difficulty: 'easy', status: 'playing', questions: [], roundWinners: {}, miniTotal: list.length });
        mh = { list, total: list.length, r: 0, step: 0, g: '', phase: 'wait', at: 0, endAt: Date.now() + 5000, data: {}, secret: {}, ans: {}, alive: {}, wins: {}, res: [], names: {}, timers: [], key: '', sentAt: 0, tick: null, pics: {}, pub: '', priv: null };
        if (count('color')) makeKey(mh);
        $('host-movie-live-panel').classList.add('hidden');
        $('mh-code').textContent = currentRoomCode || '----';
        switchView('view-host-mini');
        broadcastRoomState();
        send(); renderHost();
        later(nextRound, 5000);
        mh.tick = setInterval(hostTick, 100);
    };
    function scores() { const s = {}; Object.entries(P()).forEach(([id, p]) => { s[id] = p.score || 0; }); return s; }
    function payload() {
        const m = { type: 'MINI', now: Date.now(), r: mh.r, s: mh.step, total: mh.total, g: mh.g, phase: mh.phase, at: mh.at, endAt: mh.endAt, data: mh.data };
        if (mh.g === 'color' && mh.pub) m.pk = mh.pub;
        if (mh.g === 'rps' && mh.phase !== 'intro' && mh.phase !== 'result') m.alive = Object.keys(mh.alive);
        if (mh.phase === 'result') { m.res = mh.res.map(x => ({ id: x.id, v: x.v, rank: x.rank, pts: x.pts })); m.scores = scores(); }
        return m;
    }
    function send() { mh.sentAt = Date.now(); broadcastCustomPayload(payload()); }

    function nextRound() {
        if (!mh || latestRoomData.status !== 'playing') return;
        clearT();
        if (mh.r >= mh.total) { miniHostFinish(); return; }
        mh.r++; mh.step = 1; mh.g = mh.list[mh.r - 1];
        Object.assign(mh, { phase: 'intro', ans: {}, alive: {}, wins: {}, res: [], data: {}, secret: {} });
        dropPics();
        if (mh.g === 'balloon') mh.data.limit = 45 + rnd(46);
        if (mh.g === 'vote') { const v = VOTES[fresh('vote', VOTES.length)]; mh.data.opts = Math.random() < 0.5 ? v : [v[1], v[0]]; }
        if (mh.g === 'box') { mh.data.who = boxWho(); mh.secret = { box: {} }; }
        if (mh.g === 'color') { const c = COLORS[fresh('color', COLORS.length)]; mh.data.name = c[0]; mh.data.rgb = c.slice(1); }
        if (mh.g === 'sheep') {
            const n = 7 + rnd(14), others = mh.r > 1 || Math.random() < 0.5 ? 2 + rnd(5) : 1 + rnd(3), run = 8000 + n * 120;
            const herd = mix(Array(n).fill('🐑').concat(Array.from({ length: others }, () => ['🐷', '🐶', '🐮', '🐰'][rnd(4)])));
            mh.secret = { n, herd: herd.map((e, i) => ({ e, y: 4 + rnd(74), at: Math.round(run * 0.72 * i / herd.length + rnd(250)), dur: 2100 + rnd(900), rev: Math.random() < 0.35 })) };
            mh.data.run = run;
        }
        const intro = mh.g === 'color' ? 8000 : 5000;
        mh.endAt = Date.now() + intro;
        send(); renderHost(); sound('tick');
        later(beginPlay, intro);
    }
    function beginPlay() {
        clearT();
        const now = Date.now();
        mh.phase = 'play'; mh.ans = {};
        const T = { ten: [3000, 20000], balloon: [3000, 12000], sheep: [1000, (mh.data.run || 0) + 13000], vote: [0, 12000], rps: [0, 7000], color: [300, 30000], box: [0, 10000] }[mh.g];
        mh.at = now + T[0]; mh.endAt = mh.at + T[1];
        if (mh.g === 'rps' && mh.step === 1) Object.keys(P()).forEach(id => { mh.alive[id] = 1; });
        send(); renderHost(); bots();
    }
    const GRACE = 1300; // 인터넷이 느린 폰을 조금 더 기다림
    function waiting() { // 아직 답을 안 낸, 연결된 사람
        return activeIds().filter(id => !mh.ans[id] && (mh.g !== 'rps' || mh.alive[id]) && (mh.g !== 'box' || mh.data.who.includes(id)));
    }
    function hostTick() {
        if (!mh) return;
        const now = Date.now();
        if (mh.phase === 'play') {
            if (now >= mh.endAt + GRACE) { endPlay(); return; }
            // 모두 답했으면 기다리지 않음 (풍선·색깔은 끝까지)
            const opened = mh.g === 'sheep' ? mh.at + mh.data.run : mh.at;
            if (mh.g !== 'balloon' && mh.g !== 'color' && now > opened + 600 && Object.keys(mh.ans).length && !waiting().length) { endPlay(); return; }
        }
        if (now - mh.sentAt > 4000) send(); // 놓친 폰이 있어도 곧 따라오게
        hostLive(now);
    }
    function endPlay() { if (mh.g === 'rps') rpsReveal(); else finishRound(); }

    // ----- 전체 가위바위보 -----
    function rpsReveal() {
        const tv = rnd(3), before = Object.keys(mh.alive).filter(id => P()[id]);
        const win = before.filter(id => mh.ans[id] && (mh.ans[id].v - tv + 3) % 3 === 1);
        const none = !win.length;
        win.forEach(id => { mh.wins[id] = (mh.wins[id] || 0) + 1; });
        mh.alive = {}; (none ? before : win).forEach(id => { mh.alive[id] = 1; });
        mh.secret.idle = Object.keys(mh.ans).length ? 0 : (mh.secret.idle || 0) + 1;
        mh.phase = 'reveal'; mh.data = { tv, none, win, before: before.length };
        const done = (!none && win.length <= 1) || mh.step >= RPS_MAX_STEPS || mh.secret.idle >= 2 || !before.length;
        mh.data.done = done; mh.endAt = Date.now() + 4500;
        clearT(); send(); renderHost(); sound(none ? 'no' : 'ok');
        later(() => { if (done) finishRound(); else { mh.step++; mh.data = {}; beginPlay(); } }, 4500);
    }

    // ----- 점수 -----
    function rankPts(rows) { // rows: [{id, k(작을수록 좋음), v}] → 같은 기록은 같은 등수
        rows.sort((a, b) => a.k - b.k);
        rows.forEach((x, i) => { x.rank = i && rows[i - 1].k === x.k ? rows[i - 1].rank : i + 1; x.pts = x.rank <= PTS.length ? PTS[x.rank - 1] : PTS_REST; });
        return rows;
    }
    function finishRound() {
        clearT();
        const ids = Object.keys(P()), A = mh.ans, g = mh.g; let rows = [], zero = [];
        if (g === 'ten') rows = rankPts(ids.filter(id => A[id]).map(id => ({ id, k: Math.abs(A[id].v - TEN_TARGET), v: (A[id].v / 1000).toFixed(2) + '초' })));
        if (g === 'balloon') {
            rows = rankPts(ids.filter(id => A[id] && !A[id].pop && A[id].v > 0).map(id => ({ id, k: -A[id].v, v: A[id].v + '번' })));
            zero = ids.filter(id => A[id] && A[id].pop).map(id => ({ id, v: '💥 펑!' }));
        }
        if (g === 'sheep') {
            const n = mh.secret.n; mh.data.answer = n; mh.data.others = mh.secret.herd.length - n;
            rows = rankPts(ids.filter(id => A[id]).map(id => ({ id, k: Math.abs(A[id].v - n), v: A[id].v + '마리' })));
            rows.forEach(x => { x.pts = x.k === 0 ? 100 : x.k === 1 ? 50 : x.k === 2 ? 20 : 0; });
        }
        if (g === 'vote') {
            const c = [0, 1].map(i => ids.filter(id => A[id] && A[id].v === i).length); mh.data.c = c;
            rows = ids.filter(id => A[id]).map(id => { const o = A[id].v, me = c[o], ot = c[1 - o]; return { id, k: -me, v: mh.data.opts[o], rank: me >= ot ? 1 : 2, pts: me > ot ? 100 : me === ot ? 50 : 0 }; }).sort((a, b) => b.pts - a.pts);
        }
        if (g === 'rps') {
            const last = Object.keys(mh.alive).filter(id => P()[id] && mh.wins[id]);
            mh.data = { last };
            rows = rankPts(ids.filter(id => mh.wins[id]).map(id => ({ id, k: -(mh.wins[id] + (last.includes(id) ? 100 : 0)), v: `${mh.wins[id]}번 이김` })));
            rows.forEach(x => { const l = last.includes(x.id); x.pts = mh.wins[x.id] * 20 + (l ? 100 : 0); if (l) x.v = `👑 ${x.v}`; });
        }
        if (g === 'color') {
            const all = ids.filter(id => A[id]).map(id => ({ id, k: -A[id].pct, v: A[id].pct + '%', rgb: A[id].v }));
            rows = rankPts(all.filter(x => -x.k >= 15)); zero = all.filter(x => -x.k < 15).sort((a, b) => a.k - b.k);
        }
        if (g === 'box') {
            const got = ids.filter(id => A[id]).map(id => ({ id, n: A[id].pts })).sort((a, b) => b.n - a.n);
            rows = got.map(x => ({ id: x.id, v: '🎁 열었어요', rank: 1 + got.filter(y => y.n > x.n).length, pts: x.n }));
            zero = ids.filter(id => !mh.data.who.includes(id)).map(id => ({ id, v: '앞서가는 중' }));
        }
        const used = new Set(rows.concat(zero).map(x => x.id));
        ids.filter(id => !used.has(id)).forEach(id => zero.push({ id, v: g === 'rps' ? '탈락' : '—' }));
        zero.forEach(x => { x.rank = 0; x.pts = 0; });
        mh.res = rows.concat(zero);
        mh.res.forEach(x => { const p = P()[x.id]; p.score = (p.score || 0) + x.pts; x.name = p.name; });
        Object.values(P()).forEach(p => { p.progress = mh.r; });
        if (rows[0] && rows[0].pts) recordRoundWinner(mh.r - 1, rows[0].id, P()[rows[0].id].name);
        mh.phase = 'result';
        const wait = g === 'color' && mh.res.some(x => x.rgb) ? 15000 : 9000; mh.endAt = Date.now() + wait; // 사진은 천천히 구경하게
        send(); renderHost(); sound(rows.some(x => x.pts) ? 'win' : 'no');
        later(nextRound, wait);
    }
    window.miniHostNext = function () { // '다음' 버튼: 지금 단계를 바로 넘김
        if (!mh) return;
        if (mh.phase === 'intro') beginPlay();
        else if (mh.phase === 'play') endPlay();
        else if (mh.phase === 'reveal') { if (mh.data.done) finishRound(); else { mh.step++; mh.data = {}; beginPlay(); } }
        else nextRound();
    };
    window.miniHostFinish = function () {
        if (!latestRoomData || latestRoomData.category !== 'mini' || latestRoomData.status !== 'playing') return;
        miniStop();
        Object.values(P()).forEach(p => { p.finished = true; });
        forceFinishQuiz();
    };

    // ----- 폰이 보낸 답 -----
    window.miniHostMsg = function (id, m) {
        if (!mh || m.type !== 'MINI_ANS' || mh.phase !== 'play' || Number(m.r) !== mh.r || Number(m.s) !== mh.step || !P()[id]) return;
        const g = mh.g, old = mh.ans[id], v = Number(m.v), now = Date.now();
        if (g === 'balloon') {
            const n = Math.max(old ? old.v : 0, Math.min(400, Math.floor(v) || 0));
            mh.ans[id] = { v: n, pop: !!(m.pop || (old && old.pop) || n >= mh.data.limit) };
        } else if (g === 'color') {
            const c = Array.isArray(m.v) ? m.v.slice(0, 3).map(x => Math.max(0, Math.min(255, Math.round(Number(x)) || 0))) : null;
            if (!c || c.length !== 3) return;
            const pct = colorPct(c, mh.data.rgb); if (!old || pct > old.pct) mh.ans[id] = { v: c, pct };
        } else {
            if (old || !Number.isFinite(v)) return; // 답은 한 번만
            if (g === 'ten') { if (v < TEN_SHOW || v > 30000) return; mh.ans[id] = { v: Math.round(v) }; }
            if (g === 'sheep') { if (now < mh.at + mh.data.run - 1500) return; mh.ans[id] = { v: Math.max(0, Math.min(99, Math.floor(v))) }; }
            if (g === 'vote') { if (v !== 0 && v !== 1) return; mh.ans[id] = { v }; }
            if (g === 'rps') { if (![0, 1, 2].includes(v) || !mh.alive[id]) return; mh.ans[id] = { v }; }
            if (g === 'box') { if (![0, 1, 2].includes(v) || !mh.data.who.includes(id)) return; const b = mix(BOX); mh.ans[id] = { v, pts: b[v], all: b }; renderHost(); }
        }
        hostLive(now);
    };
    window.miniOnJoin = function (conn, id) {
        if (!mh) return;
        // 같은 이름으로 다시 들어와 번호(id)가 바뀐 사람은 답·생존을 이어 줌
        const name = P()[id] && P()[id].name;
        const oldId = Object.keys(mh.names).find(x => x !== id && mh.names[x] === name && !P()[x]);
        if (mh.g === 'box' && mh.data.who) { const w = mh.data.who, i = oldId ? w.indexOf(oldId) : -1; if (i >= 0) w[i] = id; else if (!oldId && !mh.names[id] && !w.includes(id)) w.push(id); }
        if (oldId) [mh.ans, mh.alive, mh.wins, mh.pics].forEach(o => { if (o[oldId] !== undefined && o[id] === undefined) { o[id] = o[oldId]; delete o[oldId]; } });
        else if (!mh.names[id] && mh.g === 'rps' && mh.step === 1 && mh.phase === 'play') mh.alive[id] = 1;
        if (P()[id]) P()[id].total = mh.total;
        noteNames();
        try { conn.send(Object.assign(payload(), { mine: mh.ans[id] || null, joined: 1 })); } catch (e) {}
        renderHost();
    };
    function noteNames() { Object.entries(P()).forEach(([id, p]) => { mh.names[id] = p.name; }); }

    function bots() { // 테스트 참가자
        const r = mh.r, s = mh.step;
        Object.keys(P()).filter(id => P()[id].isBot).forEach(id => {
            const go = (ms, v, x) => later(() => { if (mh.r === r && mh.step === s) miniHostMsg(id, Object.assign({ type: 'MINI_ANS', r, s, v }, x)); }, ms);
            if (mh.g === 'ten') { const t = 8500 + rnd(3000); go(3000 + t, t); }
            if (mh.g === 'balloon') { const n = 30 + rnd(45); for (let i = 1; i <= 8; i++) go(3000 + i * 1300, Math.round(n * i / 8)); }
            if (mh.g === 'sheep') go(1000 + mh.data.run + 1500 + rnd(4000), mh.secret.n + rnd(5) - 2);
            if (mh.g === 'vote') go(1500 + rnd(5000), rnd(2));
            if (mh.g === 'box') go(800 + rnd(4000), rnd(3));
            if (mh.g === 'rps') go(800 + rnd(3000), rnd(3));
            if (mh.g === 'color') { const t = 4000 + rnd(9000); go(t, mh.data.rgb.map(c => c + rnd(90) - 45)); later(() => { if (mh.r === r && mh.ans[id]) botPic(id, mh.ans[id].v); }, t + 50); }
        });
    }
    function botPic(id, v) { // 테스트 참가자는 색만 칠한 연습용 사진
        const c = document.createElement('canvas'); c.width = c.height = 200; const x = c.getContext('2d');
        x.fillStyle = '#94a3b8'; x.fillRect(0, 0, 200, 200); x.fillStyle = css(v); x.beginPath(); x.arc(100, 100, 70, 0, 7); x.fill();
        c.toBlob(b => { if (b && mh && mh.ans[id] && sameColor(mh.ans[id].v, v)) setPic(id, v, b); }, 'image/jpeg', .7);
    }
    function sound(k) { if (typeof fxSound === 'function') fxSound(k); }

    // ----- TV 화면 -----
    const nm = id => esc((P()[id] || {}).name || '');
    function renderHost() {
        if (!mh || !latestRoomData) return;
        noteNames();
        const g = GAMES[mh.g];
        $('mh-title').innerHTML = mh.r ? `${mh.r} / ${mh.total} · ${g.e} ${g.n}` : `🎮 미니게임 ${mh.total}번`;
        $('mh-next').textContent = mh.phase === 'result' ? (mh.r >= mh.total ? '최종 결과 보기 🏆' : '다음 게임 ▶') : mh.phase === 'wait' || mh.phase === 'intro' ? '바로 시작 ▶' : '넘기기 ▶';
        const key = [mh.r, mh.step, mh.phase].join();
        if (key !== mh.key) { mh.key = key; $('mh-stage').innerHTML = stageHtml(); mh.beep = 0; if (mh.g === 'sheep' && mh.phase === 'play') startHerd(); fillPics(); }
        renderSide(); hostLive(Date.now());
    }
    function bigText(e, t, s) { return `<div class="mg-c"><div class="mg-e">${e}</div><div class="mg-t">${t}</div><div class="mg-s">${s || ''}</div></div>`; }
    function stageHtml() {
        const g = GAMES[mh.g], d = mh.data;
        if (mh.phase === 'wait') return bigText('🎮', '미니게임', '곧 시작해요! 폰을 손에 들고 준비하세요');
        if (mh.phase === 'intro') return bigText(g.e, g.n, g.rule + (mh.g === 'color' ? '<br><span class="mg-tip">📱 카메라를 써도 되냐고 물으면 "허용"을 누르세요<br>📺 찍은 사진은 끝나면 여기에 나와요</span>' : ''));
        if (mh.phase === 'play') {
            if (mh.g === 'ten') return `<div class="mg-c"><div id="mh-clock" class="mg-clock">3</div><div id="mh-sub" class="mg-s"></div></div>`;
            if (mh.g === 'balloon') return `<div id="mh-count" class="mg-count"></div><div id="mh-balloons" class="mg-balloons"></div>`;
            if (mh.g === 'sheep') return `<div class="mg-field"><div id="mh-herd"></div><div id="mh-field-msg" class="mg-c"></div></div>`;
            if (mh.g === 'vote') return `<div class="mg-vote"><div class="a">${esc(d.opts[0])}</div><i>VS</i><div class="b">${esc(d.opts[1])}</div></div><div id="mh-sub" class="mg-foot"></div>`;
            if (mh.g === 'rps') return `<div class="mg-c"><div id="mh-hand" class="mg-hand shake">✊</div><div class="mg-t">${mh.step}번째 판 · ${Object.keys(mh.alive).length}명 도전!</div><div id="mh-sub" class="mg-s"></div></div>`;
            if (mh.g === 'box') return `<div class="mg-c"><div class="mg-e mg-box">🎁🎁🎁</div><div class="mg-t">상자를 골라요!</div><div id="mh-sub" class="mg-s"></div><div id="mh-box" class="mg-names"></div></div>`;
            return `<div class="mg-color" style="background:${css(d.rgb)}"><b>${esc(d.name)}</b><span id="mh-sub"></span></div>`;
        }
        if (mh.phase === 'reveal') {
            const names = d.win.slice(0, 24).map(id => `<span>${nm(id)}</span>`).join('');
            return `<div class="mg-c"><div class="mg-hand">${HANDS[d.tv]}</div><div class="mg-t">TV는 ${HAND_NAMES[d.tv]}!</div><div class="mg-s">${d.none ? '아무도 못 이겼어요! 그대로 한 번 더 😆' : `${d.win.length}명 생존!`}</div><div class="mg-names">${names}</div></div>`;
        }
        // 결과
        const top = mh.res.filter(x => x.pts > 0), w = top.filter(x => x.rank === 1);
        const who = w.length ? (w.length <= 3 ? w.map(x => nm(x.id)).join(', ') : `${nm(w[0].id)} 외 ${w.length - 1}명`) : '';
        if (!mh.res.length) return bigText('😅', '이번엔 점수가 없어요', '다음 게임에서 만나요');
        if (mh.g === 'color') return photoHtml(d);
        if (mh.g === 'vote') {
            const [a, b] = d.c, t = Math.max(1, a + b);
            return `<div class="mg-res"><div class="mg-vote res"><div class="a ${a >= b ? 'win' : ''}">${esc(d.opts[0])}<b>${a}명</b><u style="width:${a / t * 100}%"></u></div><i>${a === b ? '무승부' : ''}</i><div class="b ${b >= a ? 'win' : ''}">${esc(d.opts[1])}<b>${b}명</b><u style="width:${b / t * 100}%"></u></div></div>
                <div class="mg-rh"><span>${a + b ? (a === b ? '똑같아요! 모두 +50점' : `더 많은 쪽 ${Math.max(a, b)}명 +100점`) : '아무도 안 골랐어요'}</span></div>${rankHtml()}</div>`;
        }
        const head = (t, sub) => `<div class="mg-res"><div class="mg-rh"><b>${t}</b><span>${sub}</span></div>${rankHtml()}</div>`;
        if (mh.g === 'sheep') return head(`🐑 정답은 ${d.answer}마리!`, `다른 동물 ${d.others}마리는 빼기 · ${mh.res.some(x => x.pts === 100) ? `딱 맞힌 사람 ${w.length}명` : '딱 맞힌 사람이 없어요'}`);
        if (mh.g === 'box') return head(top.length ? '🎁 상자를 열었어요!' : '😅 아무도 안 열었어요', top.length ? `가장 큰 선물 +${Math.max(...top.map(x => x.pts))}점! 이제 따라잡을 수 있어요` : '다음 기회에 만나요');
        if (!w.length) return head('😅 이번엔 점수가 없어요', mh.g === 'balloon' ? '모두 터졌거나 안 불었어요!' : '다음 게임에서 만나요');
        return head(`🏆 ${who}`, mh.g === 'ten' ? `${w[0].v} · 10초와 ${(w[0].k / 1000).toFixed(2)}초 차이!` : mh.g === 'balloon' ? `${w[0].v} 불었어요! (이번 풍선은 ${d.limit}번에 터져요)` : w[0].v.replace('👑 ', '끝까지 생존 · '));
    }
    const medal = x => !x.pts ? '·' : x.rank === 1 ? '🥇' : x.rank === 2 ? '🥈' : x.rank === 3 ? '🥉' : x.rank + '위';
    const who1 = x => nm(x.id) || esc(x.name);
    function rankHtml() { // 이번 게임 결과: 모든 사람을 점수 순서대로 (위에서 아래로, 왼쪽 줄부터)
        const n = mh.res.length, W = $('mh-stage').clientWidth || 1200;
        const c = Math.max(1, Math.min(n <= 6 ? 1 : n <= 14 ? 2 : n <= 30 ? 3 : 4, Math.floor(W / 230))), r = Math.ceil(n / c);
        return `<div class="mg-rank" style="--c:${c};--r:${Math.max(r, 5)};grid-template-rows:repeat(${Math.max(r, 5)},minmax(0,1fr))">${mh.res.map((x, i) => `<div class="${x.pts && x.rank === 1 ? 'top' : x.pts ? '' : 'zero'}" style="animation-delay:${Math.min(i * 50, 1200)}ms"><i>${medal(x)}</i><span>${who1(x)}</span><em>${esc(x.v)}</em><b>+${x.pts}</b></div>`).join('')}</div>`;
    }
    // 진행자: 사진 한 장을 누르면 그 사진만, 버튼을 누르면 모두 숨김 (끄면 다음 판에도 계속 숨김)
    let picsOff = false; const picHide = {};
    document.addEventListener('click', e => {
        const b = e.target.closest('.mg-pichide');
        if (b) { picsOff = !picsOff; b.textContent = picsOff ? '👁 사진 보이기' : '🙈 사진 숨기기'; b.closest('.mg-res').classList.toggle('pics-off', picsOff); return; }
        const el = e.target.closest('#mh-stage [data-pic]'); if (el) { const k = mh.key + el.dataset.pic; picHide[k] = !picHide[k]; el.classList.toggle('off', picHide[k]); }
    });
    function photoHtml(d) { // 색깔 찾기: 찍은 사진을 비슷한 순서대로 쫙
        const L = mh.res.filter(x => x.rgb), no = mh.res.filter(x => !x.rgb), st = $('mh-stage'), W = st.clientWidth || 1200, H = (st.clientHeight || 700) * .78;
        let c = 1, best = 0; for (let k = 1; k <= Math.max(1, L.length); k++) { const v = Math.min(W / k, H / Math.ceil(L.length / k) * .84); if (v > best) { best = v; c = k; } }
        const r = Math.max(1, Math.ceil(L.length / c));
        return `<div class="mg-res ${picsOff ? 'pics-off' : ''}"><div class="mg-rh"><b><i style="background:${css(d.rgb)}"></i>${esc(d.name)} 찾기 결과!</b><span>${L.length ? '비슷한 색을 찍은 순서예요' : '아무도 못 찍었어요'}</span>${L.length ? `<button type="button" class="mg-pichide">${picsOff ? '👁 사진 보이기' : '🙈 사진 숨기기'}</button>` : ''}</div>
            <div class="mg-pics ${L.length > 14 ? 'many' : ''}" style="--c:${c};--r:${r};grid-template-rows:repeat(${r},minmax(0,1fr))">${L.map((x, i) => `<div class="${x.pts && x.rank === 1 ? 'top' : ''}" style="animation-delay:${Math.min(i * 90, 1800)}ms"><div class="ph" data-pic="${esc(x.id)}" style="background:${css(x.rgb)}"></div><p><i>${medal(x)}</i><span>${who1(x)}</span><em>${x.v}</em><b>+${x.pts}</b></p></div>`).join('')}</div>
            ${no.length ? `<div class="mg-no">못 찍은 사람: ${no.slice(0, 12).map(who1).join(', ')}${no.length > 12 ? ` 외 ${no.length - 12}명` : ''}</div>` : ''}</div>`;
    }
    function startHerd() {
        const box = $('mh-herd'), shift = Math.max(0, mh.at - Date.now());
        box.innerHTML = mh.secret.herd.map(a => `<span class="${a.rev ? 'rev' : ''}" style="top:${a.y}%;animation-duration:${a.dur}ms;animation-delay:${shift + a.at}ms"><i>${a.e}</i></span>`).join('');
    }
    function hostLive(now) { // 자주 바뀌는 숫자들
        if (!mh) return;
        const left = Math.max(0, Math.ceil((mh.endAt - now) / 1000)), tm = $('mh-timer');
        const showLeft = mh.phase === 'play' && mh.g !== 'ten' && now >= mh.at && !(mh.g === 'sheep' && now < mh.at + mh.data.run);
        tm.textContent = showLeft ? left + '초' : '--'; tm.classList.toggle('fx-urgent-tv', showLeft && left <= 5);
        if (mh.phase !== 'play') return;
        const total = mh.g === 'rps' ? Object.keys(mh.alive).filter(id => P()[id] && P()[id].connected !== false).length : activeIds().length, done = Object.keys(mh.ans).filter(id => P()[id]).length;
        const sub = $('mh-sub'), cd = Math.ceil((mh.at - now) / 1000);
        if (cd > 0 && mh.beep !== cd && (mh.g === 'ten' || mh.g === 'balloon')) { mh.beep = cd; sound('tick'); }
        if (mh.g === 'ten') {
            const c = $('mh-clock'), t = now - mh.at; if (!c) return;
            c.textContent = t < 0 ? cd : t < TEN_SHOW ? (t / 1000).toFixed(1) : '?.?'; c.classList.toggle('hide', t >= TEN_SHOW);
            sub.innerHTML = t < 0 ? '곧 시계가 움직여요!' : `10초가 됐다 싶으면 누르세요!<br>${done} / ${total}명 눌렀어요`;
        } else if (mh.g === 'balloon') {
            $('mh-count').textContent = cd > 0 ? cd : now < mh.at + 1200 ? '시작!' : '';
            const ids = Object.keys(P()), box = $('mh-balloons'), k = ids.join() + '|' + ids.map(id => P()[id].name).join();
            if (box.dataset.k !== k) { box.dataset.k = k; const n = Math.ceil(Math.sqrt(Math.max(1, ids.length) * 1.9)); box.style.setProperty('--n', n); box.style.setProperty('--r', Math.max(1, Math.ceil(ids.length / n))); box.innerHTML = ids.map(id => `<div data-id="${esc(id)}"><span>🎈</span><b>${nm(id)}</b></div>`).join(''); }
            [...box.children].forEach(el => { const a = mh.ans[el.dataset.id] || { v: 0 }, s = el.firstChild; s.textContent = a.pop ? '💥' : '🎈'; s.style.transform = `scale(${a.pop ? 1 : 0.35 + 0.75 * Math.min(1, a.v / mh.data.limit)})`; el.classList.toggle('hot', !a.pop && a.v > mh.data.limit * 0.8); });
        } else if (mh.g === 'sheep') {
            const m = $('mh-field-msg'), t = now - mh.at, html = t < 0 ? '<div class="mg-t">양이 몇 마리일까요?</div>' : t < mh.data.run ? '' : `<div class="mg-t">양은 몇 마리였나요?</div><div class="mg-s">폰에 숫자를 적어 보내세요<br>${done} / ${total}명 보냈어요</div>`;
            if (m.innerHTML !== html) m.innerHTML = html;
        } else if (mh.g === 'rps') { const h = $('mh-hand'); if (h) h.textContent = HANDS[Math.floor(now / 160) % 3]; sub.textContent = `폰에서 가위·바위·보를 고르세요! (${done} / ${total}명)`; }
        else if (mh.g === 'box') {
            const who = mh.data.who.filter(id => P()[id]), h = who.slice(0, 40).map(id => `<span class="${mh.ans[id] ? '' : 'wait'}">${mh.ans[id] ? '🎁 ' : ''}${nm(id)}</span>`).join(''), b = $('mh-box'); sub.textContent = `점수가 낮은 ${who.length}명만 열 수 있어요 · ${done}명 골랐어요`; if (b.dataset.h !== h) { b.dataset.h = h; b.innerHTML = h; }
        } else if (mh.g === 'vote') sub.textContent = `${done} / ${total}명 골랐어요`;
        else if (mh.g === 'color') { const b = Object.entries(mh.ans).sort((x, y) => y[1].pct - x[1].pct)[0]; sub.innerHTML = b ? `지금 1등 ${nm(b[0])} ${b[1].pct}% · ${done}명 찍음` : '이 색을 찾아서 찍으세요!'; }
    }
    function renderSide() {
        $('mh-total').classList.toggle('many', Object.keys(P()).length > 14); // 사람이 많으면 두 줄로
        $('mh-total').innerHTML = Object.entries(P()).sort((a, b) => (b[1].score || 0) - (a[1].score || 0)).map(([id, p], i, all) => `<div class="mg-li"><i>${1 + all.filter(x => (x[1].score || 0) > (p.score || 0)).length}</i><span>${esc(p.name)}${p.connected === false ? ' <small>(끊김)</small>' : ''}</span><b>${p.score || 0}점</b></div>`).join('');
    }

    // ==================== 참가자(폰) ====================
    const mp = { active: false, r: 0, s: 0, phase: 'wait', g: '', total: 0, at: 0, endAt: 0, data: {}, mine: null, res: null, alive: null, key: '', tick: null, n: 0, sentN: -1, sentAt: 0, num: '', fall: 0, pic: null, pk: '' };
    let cam = null, camState = '';
    const off = () => rxP.bestRtt < 1e6 ? rxP.offset : mp.fall;   // 진행자 시계 - 내 시계
    const hnow = () => Date.now() + off();
    const toHost = m => { try { if (hostConn && hostConn.open) { hostConn.send(m); return true; } } catch (e) {} return false; };
    function ping(n) { for (let i = 0; i < n; i++) setTimeout(() => { if (mp.active) toHost({ type: 'RX_PING', t0: Date.now() }); }, i * 300); }
    window.miniPlayerEnter = function () {
        if (!mp.active) {
            Object.assign(mp, { active: true, r: 0, s: 0, phase: 'wait', g: '', mine: null, res: null, alive: null, key: '', data: {} });
            rxP.bestRtt = Infinity; rxP.offset = 0;
            switchView('view-player-mini');
            clearInterval(mp.tick); mp.tick = setInterval(playerTick, 50); ping(5);
        }
        renderPlayer();
    };
    window.miniPlayerLeave = function () { if (!mp.active) return; mp.active = false; clearInterval(mp.tick); camOff(); };
    window.miniPlayerMsg = function (m) {
        if (!latestRoomData || latestRoomData.category !== 'mini' || latestRoomData.status !== 'playing') return;
        if (!mp.active) miniPlayerEnter();
        if (Number(m.now)) mp.fall = Number(m.now) - Date.now();
        const same = m.r === mp.r && m.s === mp.s, was = mp.phase;
        if (m.r < mp.r) return; // 늦게 온 옛 소식
        if (!same) { mp.mine = null; mp.n = 0; mp.sentN = -1; mp.num = ''; mp.pic = null; }
        Object.assign(mp, { r: m.r, s: m.s, phase: m.phase, g: m.g, total: m.total, at: m.at, endAt: m.endAt, data: m.data || {}, alive: m.alive || null, res: m.res || null, pk: m.pk || '' });
        if (m.mine && !mp.mine) { mp.mine = m.mine; if (mp.g === 'balloon') mp.n = Math.max(mp.n, m.mine.v); }
        if (m.scores && latestRoomData.players) Object.entries(m.scores).forEach(([id, s]) => { if (latestRoomData.players[id]) latestRoomData.players[id].score = s; });
        if (m.joined && mp.phase === 'play' && mp.mine) sendMine(); // 끊긴 사이 낸 답을 다시 보냄
        if (m.joined && mp.pic) mp.pic.sent = false;
        if (mp.pic && !mp.pic.sent && (m.joined || mp.phase === 'result')) sendPic();
        if (mp.phase === 'result' && was !== 'result') {
            const me = mp.res && mp.res.find(x => x.id === playerId); ping(2); camOff();
            if (me && me.pts && typeof fxFlash === 'function') fxFlash(true, `+${me.pts}`);
        }
        if (mp.g === 'color' && (mp.phase === 'intro' || mp.phase === 'play')) camOn();
        renderPlayer();
    };
    function sendMine() { const a = mp.mine; if (a) toHost(Object.assign({ type: 'MINI_ANS', r: mp.r, s: mp.s, v: a.v }, a.pop ? { pop: 1 } : {})); }
    function answer(v) { if (mp.mine || mp.phase !== 'play') return; mp.mine = { v }; sendMine(); try { navigator.vibrate && navigator.vibrate(40); } catch (e) {} mp.key = ''; renderPlayer(); }

    function renderPlayer() {
        if (!mp.active) return;
        const ps = (latestRoomData && latestRoomData.players) || {}, me = ps[playerId] || {}, sc = me.score || 0;
        $('mp-round').textContent = mp.r ? `🎮 ${mp.r} / ${mp.total}` : '🎮 미니게임';
        $('mp-score').textContent = sc > 0 ? `${1 + Object.values(ps).filter(p => (p.score || 0) > sc).length}등 · ${sc}점` : `${sc}점`;
        const key = [mp.r, mp.s, mp.phase, mp.mine ? 1 : 0].join();
        // 색깔·풍선은 하는 도중에 화면을 새로 그리지 않음 (카메라·두드리기가 끊기지 않게)
        if ((mp.g === 'color' || mp.g === 'balloon') && mp.phase === 'play' ? mp.key.indexOf([mp.r, mp.s, 'play'].join()) === 0 : key === mp.key) return;
        mp.key = key;
        const st = $('mp-stage'); st.className = 'mp-stage'; st.innerHTML = playerHtml(me); bindPlayer(); playerTick();
    }
    const center = (e, t, s) => `<div class="mp-c"><div class="mp-e">${e}</div><div class="mp-t">${t}</div><div class="mp-s">${s || ''}</div></div>`;
    function playerHtml() {
        const g = GAMES[mp.g], d = mp.data, m = mp.mine;
        if (mp.phase === 'wait' || !g) return center('🎮', '곧 시작해요!', 'TV를 보면서 준비하세요 📺');
        if (mp.phase === 'intro') return center(g.e, g.n, g.rule + (mp.g === 'color' ? '<br><small>카메라를 써도 되냐고 물으면 <b>허용</b>을 눌러 주세요.<br>찍은 사진은 끝나면 <b>TV에 나와요!</b> (저장은 안 해요)</small>' : ''));
        if (mp.phase === 'reveal') {
            const inn = mp.alive && mp.alive.includes(playerId), won = d.win.includes(playerId);
            return center(HANDS[d.tv], `TV는 ${HAND_NAMES[d.tv]}!`, `${m ? `나는 ${HANDS[m.v]} ${HAND_NAMES[m.v]}<br>` : ''}<b>${won ? '이겼어요! 살아남았어요 🎉' : inn ? '아무도 못 이겨서 한 번 더! 😆' : '탈락… 다른 사람을 응원해요 📣'}</b>`);
        }
        if (mp.phase === 'result') {
            const x = (mp.res || []).find(y => y.id === playerId);
            const tail = mp.r >= mp.total ? '잠시 후 최종 결과!' : '다음 게임을 기다려요…';
            const extra = mp.g === 'sheep' ? `정답 ${d.answer}마리 · ` : '';
            if (!x) return center('👋', '다음 게임부터 같이 해요', tail);
            const head = mp.g === 'box' ? (x.pts ? (x.pts === 200 ? '대박!' : '선물 도착!') : x.v === '—' ? '상자를 안 골랐어요' : '친구들이 상자를 열었어요') : x.pts ? (mp.g === 'vote' ? '많은 쪽!' : mp.g === 'sheep' ? (x.pts === 100 ? '정답!' : '아깝다!') : x.rank + '등!') : x.v === '—' ? '답을 안 냈어요' : '아쉬워요!';
            return center(mp.g === 'box' ? (x.pts ? '🎁' : '📣') : x.pts ? (x.rank === 1 ? '🥇' : x.rank === 2 ? '🥈' : x.rank === 3 ? '🥉' : '👏') : '😅', head, `${extra}${x.v === '—' ? '' : esc(x.v)}<br><b>+${x.pts}점</b><br><small>${tail}</small>`);
        }
        // 하는 중
        if (mp.g === 'ten') return m ? center('⏱', '눌렀어요!', '기록은 결과에서 공개돼요 🤫') : `<button type="button" id="mp-ten" class="mp-pad"><span id="mp-ten-t" class="mp-clock">3</span><span id="mp-ten-s" class="mp-s"></span></button>`;
        if (mp.g === 'balloon') return `<button type="button" id="mp-bal" class="mp-pad"><span id="mp-bal-e" class="mp-bal">🎈</span><span id="mp-bal-t" class="mp-t"></span><span id="mp-bal-s" class="mp-s"></span></button>`;
        if (mp.g === 'sheep') return m ? center('🐑', `${m.v}마리로 보냈어요!`, '정답은 TV에서 곧 공개돼요') : `<div id="mp-watch">${center('📺', 'TV를 보세요!', '<b>양만</b> 세세요. 몇 마리일까요?')}</div>
            <div id="mp-keys" class="hidden mp-keys"><div class="mp-t">🐑 양은 몇 마리?</div><div id="mp-num" class="mp-num">?</div><div class="mp-grid">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0].map(k => `<button type="button" data-k="${k}">${k}</button>`).join('')}<button type="button" data-k="ok" class="ok">보내기</button></div></div>`;
        if (mp.g === 'vote') return m ? center('🙋', esc(d.opts[m.v]), '골랐어요! 많은 쪽이면 +100점') : `<div class="mp-two">${d.opts.map((o, i) => `<button type="button" data-v="${i}" class="v${i}">${esc(o)}</button>`).join('')}</div>`;
        if (mp.g === 'box') {
            if (!(d.who || []).includes(playerId)) return center('📣', '앞서가는 중!', '이번엔 쉬어요. 친구들이 상자를 열어요<br><b>따라잡힐 수도 있어요!</b>');
            return m ? center('🎁', `${m.v + 1}번 상자!`, '두근두근… TV를 보세요 📺') : `<div class="mp-three"><div class="mp-t">🎁 역전 기회! 하나만 골라요</div>${[1, 2, 3].map((n, i) => `<button type="button" data-v="${i}"><b>🎁</b>${n}번</button>`).join('')}</div>`;
        }
        if (mp.g === 'rps') {
            if (mp.alive && !mp.alive.includes(playerId)) return center('📣', '탈락했어요', '남은 사람을 응원해요!');
            return m ? center(HANDS[m.v], `${HAND_NAMES[m.v]}!`, '두근두근… TV를 보세요 📺') : `<div class="mp-three"><div class="mp-t">${mp.s}번째 판! 무엇을 낼까요?</div>${HANDS.map((h, i) => `<button type="button" data-v="${i}"><b>${h}</b>${HAND_NAMES[i]}</button>`).join('')}</div>`;
        }
        return `<div class="mp-cam"><div class="mp-target" style="background:${css(d.rgb)}"><b>${esc(d.name)}</b></div>
            <div class="mp-view"><video id="mp-video" playsinline muted autoplay></video><div class="ring"></div><div id="mp-cam-msg" class="mp-cam-msg"></div></div>
            <div id="mp-shot" class="mp-shot">동그라미 안의 색이 찍혀요 · 사진은 TV에 나와요</div>
            <button type="button" id="mp-snap" class="mp-snap">📸 찍기</button>
            <label id="mp-file-l" class="mp-file">카메라가 안 보이면 여기를 누르세요<input type="file" id="mp-file" accept="image/*" capture="environment"></label></div>`;
    }
    function bindPlayer() {
        const on = (el, fn) => el && el.addEventListener('pointerdown', e => { e.preventDefault(); fn(e); });
        on($('mp-ten'), () => { const t = hnow() - mp.at; if (t >= TEN_SHOW) answer(Math.round(t)); });
        on($('mp-bal'), () => {
            const t = hnow(); if (mp.phase !== 'play' || t < mp.at || t > mp.endAt || (mp.mine && mp.mine.pop)) return;
            mp.n++; const pop = mp.n >= mp.data.limit; mp.mine = { v: mp.n, pop };
            if (pop) { sendMine(); mp.sentN = mp.n; try { navigator.vibrate && navigator.vibrate(200); } catch (e) {} if (typeof fxSound === 'function') fxSound('no'); }
            balloonDraw();
        });
        document.querySelectorAll('#mp-stage [data-v]').forEach(b => b.addEventListener('click', () => answer(Number(b.dataset.v))));
        document.querySelectorAll('#mp-keys [data-k]').forEach(b => b.addEventListener('click', () => {
            const k = b.dataset.k;
            if (k === 'ok') { if (mp.num !== '') answer(Number(mp.num)); return; }
            mp.num = k === '⌫' ? mp.num.slice(0, -1) : (mp.num + k).slice(0, 2).replace(/^0(\d)/, '$1');
            $('mp-num').textContent = mp.num === '' ? '?' : mp.num;
        }));
        if (mp.g === 'color' && mp.phase === 'play') {
            camAttach();
            $('mp-snap').addEventListener('click', snapVideo);
            $('mp-file').addEventListener('change', e => { const f = e.target.files && e.target.files[0]; if (f) snapFile(f); e.target.value = ''; });
        }
        if (mp.g === 'balloon' && mp.phase === 'play') balloonDraw();
        if (mp.g === 'sheep' && $('mp-num')) $('mp-num').textContent = mp.num === '' ? '?' : mp.num;
    }
    function balloonDraw() {
        const e = $('mp-bal-e'); if (!e) return;
        const pop = mp.mine && mp.mine.pop, f = Math.min(1, mp.n / mp.data.limit);
        e.textContent = pop ? '💥' : '🎈'; e.style.transform = `scale(${pop ? 1.4 : 0.5 + 1.3 * f})`; e.classList.toggle('hot', !pop && f > 0.8);
        $('mp-bal-t').textContent = pop ? '펑! 터졌어요 😱' : mp.n ? `${mp.n}번` : '두드리세요!';
        $('mp-bal').classList.toggle('danger', !pop && f > 0.8);
    }
    function playerTick() {
        if (!mp.active) return;
        const now = hnow(), left = Math.max(0, Math.ceil((mp.endAt - now) / 1000)), tm = $('mp-timer');
        const show = mp.phase === 'play' && mp.g !== 'ten' && now >= mp.at && !(mp.g === 'sheep' && now < mp.at + mp.data.run);
        tm.textContent = show ? `⏱ ${left}초` : ''; tm.classList.toggle('fx-urgent-tv', show && left <= 5);
        if (mp.phase !== 'play') return;
        const cd = Math.ceil((mp.at - now) / 1000);
        if (mp.g === 'ten' && $('mp-ten')) {
            const t = now - mp.at;
            $('mp-ten-t').textContent = t < 0 ? cd : t < TEN_SHOW ? (t / 1000).toFixed(1) : '10초?';
            $('mp-ten-s').textContent = t < 0 ? '곧 시계가 움직여요' : t < TEN_SHOW ? '마음속으로 같이 세세요…' : '10초가 되면 누르세요!';
            $('mp-ten').classList.toggle('go', t >= TEN_SHOW);
        } else if (mp.g === 'balloon' && $('mp-bal')) {
            const pop = mp.mine && mp.mine.pop;
            $('mp-bal-s').textContent = cd > 0 ? `${cd}초 뒤 시작!` : pop ? '이번 게임은 0점' : now > mp.endAt ? '끝! 손을 떼세요' : '위험하다 싶으면 멈추세요!';
            if (mp.n !== mp.sentN && mp.mine && (Date.now() - mp.sentAt > 900 || now > mp.endAt)) { mp.sentN = mp.n; mp.sentAt = Date.now(); sendMine(); }
        } else if (mp.g === 'sheep' && $('mp-keys')) {
            const open = now >= mp.at + mp.data.run; $('mp-watch').classList.toggle('hidden', open); $('mp-keys').classList.toggle('hidden', !open);
        }
    }

    // ----- 카메라: 가운데 동그라미의 평균 색으로 점수를 매기고, 가장 비슷한 사진 1장만 TV로 보냄 -----
    async function camOn() {
        if (cam || camState === 'asking') { camAttach(); return; }
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { camState = 'no'; camAttach(); return; }
        camState = 'asking'; camAttach();
        try {
            const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
            camState = 'on'; cam = s;
            if (!mp.active || mp.g !== 'color' || mp.phase === 'result') { camOff(); return; }
        } catch (e) { camState = 'no'; }
        camAttach();
    }
    function camOff() { if (cam) cam.getTracks().forEach(t => t.stop()); cam = null; if (camState === 'on') camState = ''; }
    function camAttach() {
        const v = $('mp-video'); if (!v) return;
        if (cam && v.srcObject !== cam) { v.srcObject = cam; const p = v.play(); if (p && p.catch) p.catch(() => {}); }
        const msg = $('mp-cam-msg');
        msg.innerHTML = camState === 'asking' ? '<div>카메라를 켜는 중…<br>물어보면 <b>허용</b>을 눌러 주세요</div>' : camState === 'no' ? '<div>아래 <b>사진 찍기</b>를 눌러<br>찾은 물건이 <b>사진 가운데</b> 오게<br>찍어 주세요</div>' : '';
        if (camState === 'no' && !mp.mine) $('mp-shot').textContent = '사진 가운데의 색이 찍혀요 · 사진은 TV에 나와요';
        msg.classList.toggle('hidden', !msg.innerHTML);
        $('mp-snap').classList.toggle('hidden', camState === 'no'); $('mp-file-l').classList.toggle('main', camState === 'no');
        $('mp-file-l').firstChild.textContent = camState === 'no' ? '📸 사진 찍기' : '카메라가 안 보이면 여기를 누르세요';
    }
    function avgColor(src, w, h) {
        const c = document.createElement('canvas'), N = 40; c.width = c.height = N;
        const x = c.getContext('2d', { willReadFrequently: true }), s = Math.min(w, h) * 0.26;
        x.drawImage(src, (w - s) / 2, (h - s) / 2, s, s, 0, 0, N, N);
        const d = x.getImageData(0, 0, N, N).data, t = [0, 0, 0]; let n = 0;
        for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (Math.hypot(i - N / 2, j - N / 2) <= N / 2) { const k = (i * N + j) * 4; t[0] += d[k]; t[1] += d[k + 1]; t[2] += d[k + 2]; n++; }
        return t.map(v => Math.round(v / n));
    }
    function square(src, w, h) { // TV에 보여 줄 작은 사진 (가운데 네모 + 색을 잰 동그라미)
        const N = 360, c = document.createElement('canvas'), x = c.getContext('2d'), s = Math.min(w, h); c.width = c.height = N;
        x.drawImage(src, (w - s) / 2, (h - s) / 2, s, s, 0, 0, N, N);
        [['#000', 7], ['#fff', 4]].forEach(([k, lw]) => { x.strokeStyle = k; x.lineWidth = lw; x.beginPath(); x.arc(N / 2, N / 2, N * .13, 0, 7); x.stroke(); });
        return c;
    }
    async function sendPic() {
        const p = mp.pic; if (!p || p.sent || !mp.pk || !subtle()) return;
        p.sent = true;
        try {
            const u = await new Promise((ok, no) => p.cv.toBlob(b => b ? b.arrayBuffer().then(ok, no) : no(), 'image/jpeg', .65));
            const k = await subtle().generateKey(EC, false, ['deriveKey']), iv = window.crypto.getRandomValues(new Uint8Array(12));
            const key = await picKey(k.privateKey, await subtle().importKey('raw', unb64(mp.pk), EC, false, []));
            const d = b64(new Uint8Array(await subtle().encrypt({ name: 'AES-GCM', iv }, key, u))), pub = b64(new Uint8Array(await subtle().exportKey('raw', k.publicKey)));
            if (mp.pic !== p) return; // 그사이 더 비슷한 사진을 찍음
            if (!toHost({ type: 'MINI_PIC', r: p.r, v: p.v, k: pub, iv: b64(iv), d })) p.sent = false;
        } catch (e) { p.sent = false; }
    }
    function shot(rgb, pic) {
        if (mp.g !== 'color' || mp.phase !== 'play') return;
        const pct = colorPct(rgb, mp.data.rgb), best = !mp.mine || pct > mp.mine.pct;
        if (best) {
            mp.mine = { v: rgb, pct }; sendMine();
            mp.pic = { r: mp.r, v: rgb, cv: pic, sent: false }; clearTimeout(mp.picT); mp.picT = setTimeout(sendPic, 500); // 연달아 찍으면 마지막 것만
        }
        $('mp-shot').innerHTML = `<i style="background:${css(rgb)}"></i> <b>${pct}%</b> 비슷해요${best ? '' : ` (최고 ${mp.mine.pct}%)`} · 또 찍어도 돼요!`;
        if (typeof fxSound === 'function') fxSound(pct >= 60 ? 'ok' : 'tick');
    }
    function snapVideo() {
        const v = $('mp-video'); if (!v || !v.videoWidth) { showToast('카메라가 아직 안 켜졌어요. 잠깐만요!'); return; }
        shot(avgColor(v, v.videoWidth, v.videoHeight), square(v, v.videoWidth, v.videoHeight));
    }
    function snapFile(f) {
        const u = URL.createObjectURL(f), im = new Image();
        im.onload = () => { try { shot(avgColor(im, im.naturalWidth, im.naturalHeight), square(im, im.naturalWidth, im.naturalHeight)); } finally { URL.revokeObjectURL(u); } };
        im.onerror = () => { URL.revokeObjectURL(u); showToast('사진을 읽지 못했어요. 다시 찍어 주세요'); };
        im.src = u;
    }

    // ==================== 기존 화면에 연결 ====================
    const origMsg = window.handlePlayerIncomingMessage;
    window.handlePlayerIncomingMessage = function (msg) {
        if (msg && msg.type === 'MINI') { if (currentRole === 'player') miniPlayerMsg(msg); return; }
        return origMsg.apply(this, arguments);
    };
    const origStop = window.rxStop; window.rxStop = function () { miniStop(); return origStop.apply(this, arguments); };
    const origLeave = window.rxPlayerLeave; window.rxPlayerLeave = function () { miniPlayerLeave(); return origLeave.apply(this, arguments); };
    const origScore = window.renderHostScoreboard;
    window.renderHostScoreboard = function () {
        if (mh && latestRoomData && latestRoomData.category === 'mini' && latestRoomData.status === 'playing') { renderHost(); return; }
        return origScore.apply(this, arguments);
    };
    const origFinal = window.renderFinalResults;
    window.renderFinalResults = function (rd) {
        origFinal.apply(this, arguments);
        if (!rd || rd.category !== 'mini') return;
        $('results-title').textContent = '🎮 미니게임 최종 순위! 🎉';
        $('results-subtitle').textContent = `🎮 미니게임 · ${rd.miniTotal || 0}번 최종 결과입니다.`;
        $('results-review').classList.add('hidden'); $('view-results').classList.add('rx-only');
    };
    const origSwitch = window.switchView;
    window.switchView = function (v) {
        origSwitch.apply(this, arguments);
        document.body.classList.toggle('mini-host', v === 'view-host-mini');
        document.body.classList.toggle('mini-phone', v === 'view-player-mini');
    };
    window.__mini = { get h() { return mh; }, p: mp, colorPct, GAMES, VOTES, COLORS, buildList, boxWho };
    const bx = document.createElement('style'); bx.textContent = '.mg-names span.wait { background: #334155; color: #cbd5e1; } .mg-box { animation: mgPop .6s both; letter-spacing: .15em; }'; document.head.appendChild(bx);
})();
