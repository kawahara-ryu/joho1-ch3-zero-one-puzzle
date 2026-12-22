/**
 * 0と1の換石パズル 〜ボクバナナのビット迷宮と情報偏差値〜 (main.js)
 */
const sound = new LegoSoundEngine();
const WEIGHTS = [8, 4, 2, 1];
const TARGETS = [13, 10, 6];
let tIdx = 0, bits = [0, 0, 0, 0], moves = 0, keys = 0;
let sw = { A: 0, B: 0, D: 1 };
const s3Ok = { 1: false, 2: false };
const clearedStages = { 1: false, 2: false, 3: false, 4: false };

function showScreen(id) { document.querySelectorAll('.screen').forEach(s => s.classList.remove('active')); document.getElementById(id)?.classList.add('active'); }
function toggleAudio() { const btn = document.getElementById('btn-audio'); if (btn) sound.toggleMute(btn, 'main'); }
function startApp() { sound.playClick(); showScreen('screen-play'); switchStage(1); }
function startAtStage(n) { sound.playClick(); showScreen('screen-play'); switchStage(n); }
function restartApp() { sound.playClick(); showScreen('screen-title'); }

function switchStage(num) {
    sound.playClick();
    document.querySelectorAll('.st-tab').forEach(t => t.classList.toggle('active', Number(t.dataset.st) === num));
    document.querySelectorAll('.stage-pane').forEach(p => p.classList.remove('active'));
    document.getElementById(`stage-${num}`)?.classList.add('active');
    if (num === 1) drawMaze();
}

function calcIdv() {
    const qCnt = Object.keys(quizAnswers).filter(k => quizAnswers[k] === quizData[k].ans).length;
    return Math.min(84, 50 + keys * 6 + (clearedStages[2] ? 5 : 0) + (clearedStages[3] ? 5 : 0) + qCnt * 1);
}

function updateHud() {
    const idv = calcIdv();
    document.getElementById('hud-moves') && (document.getElementById('hud-moves').textContent = String(moves));
    document.getElementById('hud-key') && (document.getElementById('hud-key').textContent = `${keys}/3`);
    document.getElementById('hud-idv') && (document.getElementById('hud-idv').textContent = String(idv));
    document.getElementById('clear-idv') && (document.getElementById('clear-idv').textContent = String(idv));
    document.getElementById('clear-key') && (document.getElementById('clear-key').textContent = `${keys}/3`);
    for (let i = 1; i <= 4; i++) document.querySelector(`.st-tab[data-st="${i}"]`)?.classList.toggle('done', clearedStages[i]);
}

function drawMaze() {
    const cv = document.getElementById('maze-cv'); if (!cv) return;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#0B0516'; ctx.fillRect(0, 0, cv.width, cv.height);
    for (let i = 0; i < 4; i++) {
        const x = 140 + i * 74;
        ctx.fillStyle = bits[i] ? '#F97316' : '#1E293B';
        ctx.fillRect(x, 46, 56, 56);
        ctx.strokeStyle = bits[i] ? '#FACC15' : '#475569';
        ctx.lineWidth = 3; ctx.strokeRect(x, 46, 56, 56);
        ctx.fillStyle = bits[i] ? '#FEF08A' : '#94A3B8';
        ctx.font = 'bold 24px Consolas'; ctx.textAlign = 'center';
        ctx.fillText(String(bits[i]), x + 28, 82);
    }
    if (window.LegoPixelWorld) {
        window.LegoPixelWorld.drawSprite(ctx, 'banana', 44, 58, 2.8, 0, { mood: keys === 3 ? 'doya' : 'kyomu' });
    }
    ctx.fillStyle = keys === 3 ? '#34D399' : '#FACC15';
    ctx.font = 'bold 14px Consolas'; ctx.textAlign = 'center';
    ctx.fillText(keys === 3 ? '🚪 OPEN!' : '🔑 LOCK', 494, 80);
}

function renderBits() {
    const cur = bits.reduce((a, b, i) => a + b * WEIGHTS[i], 0);
    const tgt = TARGETS[tIdx] ?? null;
    const tEl = document.getElementById('s1-target');
    if (tEl) {
        tEl.innerHTML = tgt !== null
            ? `目標の10進数：<strong>${tgt}</strong>（現在値：<span>${cur}</span>）`
            : `🏆 全3つの換石キーをGETして出口扉が開いたバナ！`;
    }
    const wrap = document.getElementById('s1-bits'); if (!wrap) return;
    wrap.innerHTML = bits.map((b, i) => `<button type="button" class="bit-btn ${b ? 'on' : ''}" onclick="flipBit(${i})"><span>重み ${WEIGHTS[i]}</span><strong>${b}</strong></button>`).join('');
}

function flipBit(i) {
    if (tIdx >= TARGETS.length) return;
    bits[i] = bits[i] ? 0 : 1;
    moves++;
    sound.playClick();
    const cur = bits.reduce((a, b, idx) => a + b * WEIGHTS[idx], 0);
    if (cur === TARGETS[tIdx]) {
        sound.playSuccess();
        keys++;
        tIdx++;
        bits = [0, 0, 0, 0];
        const b1 = document.getElementById('badge-s1');
        if (b1) { b1.textContent = `鍵 ${keys}/3`; if (keys === 3) { b1.classList.add('ok'); clearedStages[1] = true; } }
        document.getElementById('s1-msg') && (document.getElementById('s1-msg').textContent = keys < 3 ? `🔑 換石成功！次の目標は ${TARGETS[tIdx]} バナ！` : '🎉 全3つの鍵GET！出口扉が開放されたバナ！');
    }
    renderBits(); drawMaze(); updateHud();
}

function toggleSw(k) {
    sw[k] = sw[k] ? 0 : 1;
    sound.playClick();
    renderGate();
}

function renderGate() {
    ['A', 'B', 'D'].forEach(k => {
        const el = document.getElementById(`sw-${k.toLowerCase()}`);
        if (!el) return;
        const lbl = k === 'A' ? '準備OK' : k === 'B' ? 'スタッフ有' : '満席フラグ';
        el.textContent = `${k}（${lbl}）= ${sw[k]}`;
        el.classList.toggle('on', sw[k] === 1);
    });
    const y = (sw.A && sw.B && !sw.D) ? 1 : 0;
    const out = document.getElementById('gate-out');
    if (out) {
        out.classList.toggle('lit', y === 1);
        out.innerHTML = y === 1
            ? '出力 Y = (A AND B) AND (NOT D) = <strong>1</strong>（営業中＆空席あり！大成功バナ！）'
            : '出力 Y = (A AND B) AND (NOT D) = <strong>0</strong>（まだ閉まっているか満席バナ…）';
    }
    if (y === 1) {
        sound.playSuccess();
        clearedStages[2] = true;
        const b2 = document.getElementById('badge-s2');
        if (b2) { b2.textContent = '点灯 ✓'; b2.classList.add('ok'); }
        updateHud();
    }
}

function renderS3() {
    const w = document.getElementById('s3-checks'); if (!w) return;
    w.innerHTML = `
        <div class="chk-card ${s3Ok[1] ? 'ok' : ''}"><strong>問1：</strong>2進数で負の数を表す「2の補数」の作り方は？
            <div class="opts-row"><button type="button" class="opt-btn" onclick="chkS3(1,true,this)">全ビット反転して+1</button><button type="button" class="opt-btn" onclick="chkS3(1,false,this)">先頭を消して-1</button></div></div>
        <div class="chk-card ${s3Ok[2] ? 'ok' : ''}"><strong>問2：</strong>符号なし2進数を左に1ビットシフトすると値は？
            <div class="opts-row"><button type="button" class="opt-btn" onclick="chkS3(2,true,this)">2倍になる</button><button type="button" class="opt-btn" onclick="chkS3(2,false,this)">半分になる</button></div></div>`;
}
function chkS3(id, ok, btn) {
    btn.classList.add(ok ? 'correct' : 'wrong');
    if (ok) { sound.playSuccess(); s3Ok[id] = true; if (s3Ok[1] && s3Ok[2]) { clearedStages[3] = true; const b = document.getElementById('badge-s3'); if (b) { b.textContent = 'クリア済 ✓'; b.classList.add('ok'); } } updateHud(); }
    else sound.playAlert();
}

const toraModal = LegoUI.createToraModal({
    modalId: 'modal-tora', title: '📘 虎の巻：2進数・論理回路・2の補数', soundEngine: sound,
    tabs: [
        { label: '1. 重み', html: '<p>2進数4bitの重みは <code>8 | 4 | 2 | 1</code>。1が立っている桁の重みを足すだけ！</p>' },
        { label: '2. 論理ゲート', html: '<p><code>AND</code>=両方1なら1 / <code>OR</code>=どちらか1なら1 / <code>XOR</code>=異なれば1 / <code>NOT</code>=反転。</p>' },
        { label: '3. 補数＆シフト', html: '<p>2の補数＝全ビット反転＋1。左1bitシフト＝×2、右1bitシフト＝÷2（切り捨て）。</p>' },
    ]
});

/* S4: 共通テスト実戦演習（6問・中立SVG・バイアス0/6） */
const quizDataRaw = [
    {
        title: 'Q1. 2進数から10進数への変換',
        text: '図の2進数 <code>1011</code> を10進数で表した値はどれか。',
        svg: '<svg viewBox="0 0 380 54" width="100%" style="max-width:380px;"><text x="190" y="32" fill="#FEF08A" font-size="14" font-family="Consolas" text-anchor="middle">重み(8|4|2|1) ： 1 0 1 1</text></svg>',
        opts: ['9', '11', '13', '14'],
        ans: 1, exp: '8 + 0 + 2 + 1 = 11 です。右下の「忍術公式 → 01 2進数」でも即検算できます。',
        elimReasons: { '9': '8+1であり、重み2のビットを見落としています。', '13': '8+4+1であり、重み4と2を取り違えています。', '14': '8+4+2であり、重み1のビットがずれています。' }
    },
    {
        title: 'Q2. 基本論理ゲートの真理値',
        text: '図のように入力が <code>A=1, B=1</code> のとき、出力が <code>0</code> になるゲートはどれか。',
        svg: '<svg viewBox="0 0 380 52" width="100%" style="max-width:380px;"><text x="190" y="30" fill="#93C5FD" font-size="13" font-family="Consolas" text-anchor="middle">A = 1, B = 1  →  出力 [ 0 ]</text></svg>',
        opts: ['AND ゲート', 'OR ゲート', 'XOR ゲート', 'BUF ゲート'],
        ans: 2, exp: 'XOR（排他的論理和）は「2つの入力が異なれば1、同じなら0」を出力します。',
        elimReasons: { 'AND ゲート': '両方1のときANDは1を出力します。', 'OR ゲート': 'どちらか1のときORは1を出力します。', 'BUF ゲート': '入力をそのまま通すため1になります。' }
    },
    {
        title: 'Q3. 複合論理回路の判定（2025プレ共テ模試型）',
        text: '図のように <code>A=営業準備</code>、<code>B=店員あり</code>、<code>D=満席</code>（空席なら0）のとき、入店OKを表す式はどれか。',
        svg: '<svg viewBox="0 0 380 54" width="100%" style="max-width:380px;"><text x="190" y="30" fill="#FEF08A" font-size="11" font-family="Consolas" text-anchor="middle">営業中 = A AND B ／ 空席あり = NOT D</text></svg>',
        opts: ['(A OR B) AND D', 'A AND B AND (NOT D)', 'A AND (NOT B) AND D', '(NOT A) OR (NOT B)'],
        ans: 1, exp: '営業中（A AND B）かつ空席あり（NOT D）の両方を満たすとき入店OKになります。',
        elimReasons: { '(A OR B) AND D': '満席(D=1)のときに入店OKになってしまいます。', 'A AND (NOT B) AND D': '店員不在かつ満席という逆の条件です。', '(NOT A) OR (NOT B)': '準備未完了または店員不在の条件です。' }
    },
    {
        title: 'Q4. 2の補数による負の数表現',
        text: '図の8ビット2進数 <code>00000101</code> (+5) の2の補数（-5）はどれか。',
        svg: '<svg viewBox="0 0 380 54" width="100%" style="max-width:380px;"><text x="190" y="30" fill="#FDBA74" font-size="12" font-family="Consolas" text-anchor="middle">00000101 → 反転 → +1</text></svg>',
        opts: ['11111010', '11111011', '10000101', '00001010'],
        ans: 1, exp: '全ビット反転すると 11111010（1の補数）、さらに +1 すると 11111011（2の補数）になります。',
        elimReasons: { '11111010': '反転しただけの1の補数で、+1が抜けています。', '10000101': '最上位ビットを変えただけの符号付き絶対値表現です。', '00001010': '左に1ビットシフトした +10 です。' }
    },
    {
        title: 'Q5. 左ビットシフトの計算',
        text: '図のように <code>0011</code>（10進の3）を左へ2ビットシフトすると10進数でいくつになるか。',
        svg: '<svg viewBox="0 0 380 52" width="100%" style="max-width:380px;"><text x="190" y="30" fill="#6EE7B7" font-size="13" font-family="Consolas" text-anchor="middle">0011 (3)  ≪ 2  →  1100</text></svg>',
        opts: ['6', '9', '12', '15'],
        ans: 2, exp: '左へ1bitで2倍、2bitで4倍になります。3 × 4 = 12（1100）です。',
        elimReasons: { '6': '左へ1ビットシフトした2倍の値です。', '9': '2の2乗は4倍であり、3倍ではありません。', '15': '1111（8+4+2+1）の値です。' }
    },
    {
        title: 'Q6. 4ビットと16進数の対応',
        text: '図の2進数 <code>1110</code> を16進数1桁で表したものはどれか。',
        svg: '<svg viewBox="0 0 380 52" width="100%" style="max-width:380px;"><text x="190" y="30" fill="#C4B5FD" font-size="13" font-family="Consolas" text-anchor="middle">1110 = 14 → 16進 [ ? ]</text></svg>',
        opts: ['B', 'C', 'E', 'F'],
        ans: 2, exp: '10進数の10=A, 11=B, 12=C, 13=D, 14=E, 15=F です。',
        elimReasons: { 'B': 'Bは10進数の11（1011）です。', 'C': 'Cは10進数の12（1100）です。', 'F': 'Fは10進数の15（1111）です。' }
    },
];

let quizData = [], quizAnswers = {};
function prepareQuiz() { quizData = quizDataRaw.map(q => { const ord = [0, 1, 2, 3].sort(() => Math.random() - 0.5); return { ...q, opts: ord.map(i => q.opts[i]), ans: ord.indexOf(q.ans) }; }); }
function renderQuiz() {
    const wrap = document.getElementById('quiz-list'); if (!wrap) return;
    wrap.innerHTML = quizData.map((q, qi) => `<div class="quiz-card" id="qcard-${qi}">
        <div class="q-head"><span>${q.title}</span><span>未解答</span></div>
        <div class="q-text">${q.text}</div>
        <div class="quiz-visual">${q.svg}</div>
        <button type="button" class="guide-cut-btn" onclick="applyGuideCut(${qi})">💡 絞込ガイド（誤答カット＆理由）</button>
        <div class="guide-cut-box" id="qguide-${qi}"></div>
        <div class="quiz-opts">${q.opts.map((o, oi) => `<div class="quiz-opt-row" id="qrow-${qi}-${oi}">
            <button type="button" class="opt-btn" onclick="answerQuiz(${qi},${oi},this)">${oi + 1}. ${o}</button>
            <button type="button" class="quiz-elim-btn" onclick="toggleElim(${qi},${oi},this)">✂️</button>
        </div>`).join('')}</div>
        <div class="quiz-exp" id="qexp-${qi}"></div></div>`).join('');
}
function applyGuideCut(qi) {
    const q = quizData[qi]; if (!q) return;
    const cuts = []; q.opts.forEach((o, oi) => { if (oi !== q.ans && cuts.length < 2) cuts.push({ o, oi }); });
    cuts.forEach(c => document.getElementById(`qrow-${qi}-${c.oi}`)?.classList.add('elim'));
    const box = document.getElementById(`qguide-${qi}`);
    if (box) { box.innerHTML = cuts.map(c => `<div>✂️ 「${c.o}」→ ${(q.elimReasons && q.elimReasons[c.o]) || '条件と不一致のため除外！'}</div>`).join(''); box.classList.add('show'); }
    sound.playClick();
}
function toggleElim(qi, oi, btn) { document.getElementById(`qrow-${qi}-${oi}`)?.classList.toggle('elim'); btn.classList.toggle('active'); sound.playClick(); }
function answerQuiz(qi, oi, btn) {
    const q = quizData[qi], card = document.getElementById(`qcard-${qi}`); if (!card) return;
    quizAnswers[qi] = oi;
    card.querySelectorAll('.opt-btn').forEach(b => b.classList.remove('correct', 'wrong'));
    btn.classList.add(oi === q.ans ? 'correct' : 'wrong');
    if (oi === q.ans) sound.playSuccess(); else sound.playAlert();
    const expEl = document.getElementById(`qexp-${qi}`);
    if (expEl) { expEl.innerHTML = `${oi === q.ans ? '✅ <strong>正解バナ！</strong>' : '❌ <strong>不正解バナ！</strong>'} ${q.exp}`; expEl.classList.add('show'); }
    const answered = Object.keys(quizAnswers).length;
    const correct = Object.keys(quizAnswers).filter(k => quizAnswers[k] === quizData[k].ans).length;
    const b4 = document.getElementById('badge-s4');
    if (b4) { b4.textContent = `${correct} / 6 問`; if (answered === 6) { b4.classList.add('ok'); clearedStages[4] = true; updateHud(); } }
    document.getElementById('clear-quiz') && (document.getElementById('clear-quiz').textContent = `${correct}/6`);
    updateHud();
}
function showClear() {
    sound.playFanfare(); showScreen('screen-clear');
    const qCnt = Object.keys(quizAnswers).filter(k => quizAnswers[k] === quizData[k].ans).length;
    document.getElementById('clear-quiz') && (document.getElementById('clear-quiz').textContent = `${qCnt}/6`);
    updateHud();
    LegoUI.mountPasscodeBox('passcode-slot', '0と1の換石と論理回路で情報偏差値をぶち上げるバナ', sound, {
        badges: qCnt === 6 ? ['★', '👑'] : qCnt >= 4 ? ['★'] : [],
        badgeDefs: [{ icon: '★', label: '共テ演習4問以上', earned: qCnt >= 4 }, { icon: '👑', label: 'ビット迷宮制覇', earned: qCnt === 6 }]
    });
}

prepareQuiz(); renderQuiz(); renderBits(); renderGate(); renderS3(); drawMaze(); updateHud();
