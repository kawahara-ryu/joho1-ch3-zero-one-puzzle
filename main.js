/**
 * 0と1の換石パズル 〜ボクバナナのビット迷宮と情報偏差値〜 (main.js)
 */
const sound = new LegoSoundEngine();
const WEIGHTS = [8, 4, 2, 1];
const TARGETS = [13, 10, 6];
let tIdx = 0, bits = [0, 0, 0, 0], moves = 0, keys = 0;
let randModeBits = 0, randTargetVal = null;
let quadBits = [0, 0, 0, 0, 0, 1, 0, 1];
let sw = { A: 0, B: 0, D: 1 };
const triedTruth = new Set(['001']);
const s3Ok = { 1: false, 2: false };
let compTarget = 5, compStep = 0;
let shiftVal = 3;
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

function activeWeights() {
    return randModeBits === 8 ? [128, 64, 32, 16, 8, 4, 2, 1] : WEIGHTS;
}
function startRandomBit(nBits) {
    sound.playClick();
    randModeBits = nBits;
    if (nBits === 8) {
        bits = [0, 0, 0, 0, 0, 0, 0, 0];
        randTargetVal = 16 + Math.floor(Math.random() * 240);
    } else {
        bits = [0, 0, 0, 0];
        randTargetVal = 1 + Math.floor(Math.random() * 15);
    }
    const msgEl = document.getElementById('s1-msg');
    if (msgEl) msgEl.textContent = `🔀 ランダムおかわり(${nBits}bit)！目標の ${randTargetVal} を作ろうバナ！`;
    renderBits(); drawMaze();
}
function renderBits() {
    const ws = activeWeights();
    const cur = bits.reduce((a, b, i) => a + b * (ws[i] || 0), 0);
    const tgt = randTargetVal !== null ? randTargetVal : (TARGETS[tIdx] ?? null);
    const tEl = document.getElementById('s1-target');
    if (tEl) {
        tEl.innerHTML = tgt !== null
            ? `目標の10進数${randTargetVal !== null ? `(${randModeBits}bit)` : ''}：<strong>${tgt}</strong>（現在値：<span>${cur}</span>）`
            : `🏆 全3つの換石キーをGETして出口扉が開いたバナ！`;
    }
    const exEl = document.getElementById('s1-expr');
    if (exEl) {
        const terms = bits.map((b, i) => `<span class="expr-term ${b ? 'on' : ''}">${ws[i]}×${b}</span>`).join(' + ');
        let hint = '🎉 全ステージ解放済み！下のランダムおかわりかS2へ進もうバナ！';
        if (tgt !== null) {
            const diff = tgt - cur;
            if (diff > 0) {
                const suggest = ws.find((w, idx) => w <= diff && bits[idx] === 0);
                hint = `あと <strong>+${diff}</strong> 足りないバナ！${suggest ? `（まず重み ${suggest} を1にしてみよう）` : '（組み合わせを調整しよう）'}`;
            } else if (diff < 0) {
                hint = `<strong>${Math.abs(diff)}</strong> 大きいバナ！余計な1を0へ戻そう！`;
            } else {
                hint = '✨ ピッタリ一致！';
            }
        }
        exEl.innerHTML = `<div class="expr-eq">${terms} = <strong>${cur}</strong></div><div class="expr-hint">${hint}</div>`;
    }
    const wrap = document.getElementById('s1-bits'); if (!wrap) return;
    wrap.classList.toggle('is-8bit', randModeBits === 8);
    wrap.innerHTML = bits.map((b, i) => `<button type="button" class="bit-btn ${b ? 'on' : ''}" onclick="flipBit(${i})"><span>重み ${ws[i]}</span><strong>${b}</strong></button>`).join('');
}

function flipBit(i) {
    if (randTargetVal === null && tIdx >= TARGETS.length) return;
    const ws = activeWeights();
    bits[i] = bits[i] ? 0 : 1;
    moves++;
    sound.playClick();
    if (window.LegoDeepLearn) LegoDeepLearn.markTodo(1, 0);
    const cur = bits.reduce((a, b, idx) => a + b * (ws[idx] || 0), 0);
    if (randTargetVal !== null) {
        if (cur === randTargetVal) {
            sound.playSuccess();
            document.getElementById('s1-msg') && (document.getElementById('s1-msg').textContent = `🎉 ランダム${randModeBits}bit（${randTargetVal}）クリア！もう1問おかわりしてみようバナ！`);
            randTargetVal = null;
        }
    } else if (cur === TARGETS[tIdx]) {
        sound.playSuccess();
        keys++;
        tIdx++;
        bits = [0, 0, 0, 0];
        const b1 = document.getElementById('badge-s1');
        if (b1) { b1.textContent = `鍵 ${keys}/3`; if (keys === 3) { b1.classList.add('ok'); clearedStages[1] = true; if (window.LegoDeepLearn) LegoDeepLearn.markTodo(1, 1); } }
        document.getElementById('s1-msg') && (document.getElementById('s1-msg').textContent = keys < 3 ? `🔑 換石成功！次の目標は ${TARGETS[tIdx]} バナ！` : '🎉 全3つの鍵GET！出口扉が開放されたバナ！');
    }
    renderBits(); drawMaze(); updateHud();
}

function toggleSw(k) {
    sw[k] = sw[k] ? 0 : 1;
    sound.playClick();
    if (window.LegoDeepLearn) LegoDeepLearn.markTodo(2, 0);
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
    const ab = (sw.A && sw.B) ? 1 : 0;
    const nd = sw.D ? 0 : 1;
    const y = (ab && nd) ? 1 : 0;
    triedTruth.add(`${sw.A}${sw.B}${sw.D}`);

    const cSvg = document.getElementById('s2-circuit-svg');
    if (cSvg) {
        const wCol = (v) => v ? '#FACC15' : '#475569';
        const nFill = (v) => v ? '#854D0E' : '#1E293B';
        cSvg.innerHTML = `<svg viewBox="0 0 460 148" width="100%" style="max-width:460px;display:block;margin:0 auto;">
            <line x1="68" y1="30" x2="152" y2="30" stroke="${wCol(sw.A)}" stroke-width="${sw.A ? 4 : 2.5}"/>
            <line x1="68" y1="68" x2="152" y2="68" stroke="${wCol(sw.B)}" stroke-width="${sw.B ? 4 : 2.5}"/>
            <line x1="68" y1="112" x2="152" y2="112" stroke="${wCol(sw.D)}" stroke-width="${sw.D ? 4 : 2.5}"/>
            <line x1="226" y1="49" x2="294" y2="66" stroke="${wCol(ab)}" stroke-width="${ab ? 4 : 2.5}"/>
            <line x1="226" y1="112" x2="294" y2="90" stroke="${wCol(nd)}" stroke-width="${nd ? 4 : 2.5}"/>
            <line x1="366" y1="78" x2="404" y2="78" stroke="${wCol(y)}" stroke-width="${y ? 5 : 2.5}"/>
            <rect x="12" y="16" width="56" height="28" rx="6" fill="${nFill(sw.A)}" stroke="${wCol(sw.A)}" stroke-width="2"/><text x="40" y="34" fill="#FFF" font-size="11" font-family="Consolas" text-anchor="middle">A=${sw.A}</text>
            <rect x="12" y="54" width="56" height="28" rx="6" fill="${nFill(sw.B)}" stroke="${wCol(sw.B)}" stroke-width="2"/><text x="40" y="72" fill="#FFF" font-size="11" font-family="Consolas" text-anchor="middle">B=${sw.B}</text>
            <rect x="12" y="98" width="56" height="28" rx="6" fill="${nFill(sw.D)}" stroke="${wCol(sw.D)}" stroke-width="2"/><text x="40" y="116" fill="#FFF" font-size="11" font-family="Consolas" text-anchor="middle">D=${sw.D}</text>
            <rect x="152" y="22" width="74" height="54" rx="10" fill="${nFill(ab)}" stroke="${wCol(ab)}" stroke-width="2.5"/><text x="189" y="45" fill="#FEF08A" font-size="12" font-weight="bold" text-anchor="middle">AND</text><text x="189" y="62" fill="#FFF" font-size="10" font-family="Consolas" text-anchor="middle">出力:${ab}</text>
            <rect x="152" y="92" width="74" height="40" rx="10" fill="${nFill(nd)}" stroke="${wCol(nd)}" stroke-width="2.5"/><text x="189" y="110" fill="#7DD3FC" font-size="11" font-weight="bold" text-anchor="middle">NOT D</text><text x="189" y="124" fill="#FFF" font-size="10" font-family="Consolas" text-anchor="middle">出力:${nd}</text>
            <rect x="294" y="52" width="72" height="52" rx="10" fill="${nFill(y)}" stroke="${wCol(y)}" stroke-width="2.5"/><text x="330" y="74" fill="#FEF08A" font-size="12" font-weight="bold" text-anchor="middle">AND</text><text x="330" y="91" fill="#FFF" font-size="10" font-family="Consolas" text-anchor="middle">最終:${y}</text>
            <circle cx="426" cy="78" r="21" fill="${y ? '#FACC15' : '#1E293B'}" stroke="${y ? '#FEF08A' : '#475569'}" stroke-width="3"/><text x="426" y="83" fill="${y ? '#0F172A' : '#94A3B8'}" font-size="13" font-weight="bold" font-family="Consolas" text-anchor="middle">Y=${y}</text>
        </svg>`;
    }

    const tTbl = document.getElementById('s2-truth-tbl');
    if (tTbl) {
        let rows = '<thead><tr><th>A</th><th>B</th><th>D</th><th>A AND B</th><th>NOT D</th><th>出力 Y</th></tr></thead><tbody>';
        for (let a = 0; a <= 1; a++) {
            for (let b = 0; b <= 1; b++) {
                for (let d = 0; d <= 1; d++) {
                    const key = `${a}${b}${d}`;
                    const cab = (a && b) ? 1 : 0;
                    const cnd = d ? 0 : 1;
                    const cy = (cab && cnd) ? 1 : 0;
                    const curCls = (a === sw.A && b === sw.B && d === sw.D) ? 'is-cur' : '';
                    const trCls = triedTruth.has(key) ? 'is-tried' : '';
                    rows += `<tr class="${curCls} ${trCls} ${cy ? 'is-y1' : ''}"><td>${a}</td><td>${b}</td><td>${d}</td><td>${cab}</td><td>${cnd}</td><td><strong>${cy}</strong></td></tr>`;
                }
            }
        }
        rows += '</tbody>';
        tTbl.innerHTML = rows;
    }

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
        if (window.LegoDeepLearn) LegoDeepLearn.markTodo(2, 1);
        const b2 = document.getElementById('badge-s2');
        if (b2) { b2.textContent = '点灯 ✓'; b2.classList.add('ok'); }
        updateHud();
    }
}

function setCompTarget(n) { compTarget = n; compStep = 0; sound.playClick(); renderCompLab(); }
function advanceCompStep(st) { compStep = st; sound.playClick(); renderCompLab(); }
function renderCompLab() {
    const el = document.getElementById('s3-comp-lab'); if (!el) return;
    const pos = compTarget.toString(2).padStart(8, '0');
    const inv = (255 - compTarget).toString(2).padStart(8, '0');
    const neg = (256 - compTarget).toString(2).padStart(8, '0');
    const shown = compStep === 0 ? pos : (compStep === 1 ? inv : neg);
    const label = compStep === 0 ? `元の数 +${compTarget}` : (compStep === 1 ? '① 全ビット反転（1の補数）' : `② +1 完了！（2の補数 = -${compTarget}）`);
    el.innerHTML = `<div class="lab-mini-title">🧪 2の補数・手作り工房</div>
        <div class="lab-pills">${[5, 6, 10].map(v => `<button type="button" class="lab-pill ${compTarget === v ? 'on' : ''}" onclick="setCompTarget(${v})">+${v}</button>`).join('')}</div>
        <div class="lab-code-big">${shown.slice(0, 4)} ${shown.slice(4)}</div>
        <div class="lab-note">${label}</div>
        <div class="lab-pills">
            <button type="button" class="lab-act-btn ${compStep >= 1 ? 'done' : ''}" onclick="advanceCompStep(1)">① 全反転</button>
            <button type="button" class="lab-act-btn ${compStep >= 2 ? 'done' : ''}" onclick="advanceCompStep(2)">② +1する</button>
            <button type="button" class="lab-act-btn ghost" onclick="advanceCompStep(0)">戻す</button>
        </div>`;
}
function doShift(dir) {
    if (dir === 'L' && shiftVal <= 63) shiftVal = shiftVal * 2;
    else if (dir === 'R' && shiftVal >= 1) shiftVal = Math.floor(shiftVal / 2);
    sound.playClick(); renderShiftLab();
}
function resetShift() { shiftVal = 3; sound.playClick(); renderShiftLab(); }
function renderShiftLab() {
    const el = document.getElementById('s3-shift-lab'); if (!el) return;
    const b = shiftVal.toString(2).padStart(8, '0');
    el.innerHTML = `<div class="lab-mini-title">↔ ビットシフト体感マシン</div>
        <div class="lab-code-big">${b.slice(0, 4)} ${b.slice(4)}</div>
        <div class="lab-note">10進数：<strong>${shiftVal}</strong>（左で×2・右で÷2切捨て）</div>
        <div class="lab-pills">
            <button type="button" class="lab-act-btn" onclick="doShift('L')">≪ 左1bit (×2)</button>
            <button type="button" class="lab-act-btn" onclick="doShift('R')">≫ 右1bit (÷2)</button>
            <button type="button" class="lab-act-btn ghost" onclick="resetShift()">3へ戻す</button>
        </div>`;
}

function flipQuadBit(i) {
    quadBits[i] = quadBits[i] ? 0 : 1;
    sound.playClick();
    if (window.LegoDeepLearn) LegoDeepLearn.markTodo(3, 0);
    renderQuadBoard();
}
function renderQuadBoard() {
    const el = document.getElementById('s3-quad-board'); if (!el) return;
    const binStr = quadBits.join('');
    const unsignedVal = parseInt(binStr, 2);
    const hexStr = unsignedVal.toString(16).toUpperCase().padStart(2, '0');
    const signedVal = unsignedVal >= 128 ? unsignedVal - 256 : unsignedVal;
    const ws = [128, 64, 32, 16, 8, 4, 2, 1];
    el.innerHTML = `<div class="lab-mini-title">🎛️ 2進・10進・16進・2の補数 4同時変換ボード（8石を押してみよう！）</div>
        <div class="quad-bits">${quadBits.map((b, i) => `<button type="button" class="quad-bit ${b ? 'on' : ''} ${i === 0 ? 'sign' : ''}" onclick="flipQuadBit(${i})"><span>${i === 0 ? '符号' : ws[i]}</span><strong>${b}</strong></button>`).join('')}</div>
        <div class="quad-outs">
            <div class="quad-out"><span>2進(8bit)</span><strong>${binStr.slice(0, 4)} ${binStr.slice(4)}</strong></div>
            <div class="quad-out"><span>符号なし10進</span><strong>${unsignedVal}</strong></div>
            <div class="quad-out"><span>16進(2桁)</span><strong>0x${hexStr}</strong></div>
            <div class="quad-out"><span>符号付(2の補数)</span><strong>${signedVal >= 0 ? '+' + signedVal : signedVal}</strong></div>
        </div>`;
}

function renderS3() {
    renderQuadBoard();
    renderCompLab();
    renderShiftLab();
    const w = document.getElementById('s3-checks'); if (!w) return;
    w.innerHTML = `
        <div class="chk-card ${s3Ok[1] ? 'ok' : ''}" id="chk-s3-1"><strong>問1：</strong>2進数で負の数を表す「2の補数」の作り方は？
            <div class="opts-row"><button type="button" class="opt-btn" onclick="chkS3(1,true,this)">全ビット反転して+1</button><button type="button" class="opt-btn" onclick="chkS3(1,false,this)">先頭を消して-1</button></div>
            <div class="chk-fb" id="chk-s3-fb-1"></div></div>
        <div class="chk-card ${s3Ok[2] ? 'ok' : ''}" id="chk-s3-2"><strong>問2：</strong>符号なし2進数を左に1ビットシフトすると値は？
            <div class="opts-row"><button type="button" class="opt-btn" onclick="chkS3(2,true,this)">2倍になる</button><button type="button" class="opt-btn" onclick="chkS3(2,false,this)">半分になる</button></div>
            <div class="chk-fb" id="chk-s3-fb-2"></div></div>`;
}
function chkS3(id, ok, btn) {
    const card = document.getElementById(`chk-s3-${id}`);
    card?.querySelectorAll('.opt-btn').forEach(b => b.classList.remove('correct', 'wrong'));
    btn.classList.add(ok ? 'correct' : 'wrong');
    const fb = document.getElementById(`chk-s3-fb-${id}`);
    const msgs = {
        1: ok ? '⭕ 正解！上の「①全反転 → ②+1」のとおり、0101→1010→1011で負数になるよ！' : '❌ 惜しい！反転しただけだと1の補数。最後に「+1」するのが2の補数の鉄則！',
        2: ok ? '⭕ 正解！全桁が左に1つずれて重みが2倍になるから値も2倍になるよ（右シフトは÷2）！' : '❌ 逆だよ！半分になるのは「右」に1ビットシフトしたときだよ。'
    };
    if (fb) { fb.textContent = msgs[id]; fb.className = `chk-fb show ${ok ? 'ok' : 'ng'}`; }
    if (ok) { sound.playSuccess(); s3Ok[id] = true; card?.classList.add('ok'); if (s3Ok[1] && s3Ok[2]) { clearedStages[3] = true; if (window.LegoDeepLearn) LegoDeepLearn.markTodo(3, 1); const b = document.getElementById('badge-s3'); if (b) { b.textContent = 'クリア済 ✓'; b.classList.add('ok'); } } updateHud(); }
    else sound.playAlert();
}

const toraModal = LegoUI.createToraModal({
    modalId: 'modal-tora', title: '📘 虎の巻：2進数・論理回路・2の補数', soundEngine: sound,
    tabs: [
        { label: '1. 重み＆16進', html: '<p>2進数4bitの重みは右から <code>1, 2, 4, 8</code>。1が立つ桁だけ足す！</p><table class="tora-tbl"><thead><tr><th>2進(4bit)</th><th>10進</th><th>16進</th></tr></thead><tbody><tr><td><code>1010</code></td><td>10</td><td><strong>A</strong></td></tr><tr><td><code>1011</code></td><td>11</td><td><strong>B</strong></td></tr><tr><td><code>1100</code></td><td>12</td><td><strong>C</strong></td></tr><tr><td><code>1101</code></td><td>13</td><td><strong>D</strong></td></tr><tr><td><code>1110</code></td><td>14</td><td><strong>E</strong></td></tr><tr><td><code>1111</code></td><td>15</td><td><strong>F</strong></td></tr></tbody></table>' },
        { label: '2. 論理ゲート', html: '<table class="tora-tbl"><thead><tr><th>A</th><th>B</th><th>AND</th><th>OR</th><th>XOR</th></tr></thead><tbody><tr><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td></tr><tr><td>0</td><td>1</td><td>0</td><td>1</td><td>1</td></tr><tr><td>1</td><td>0</td><td>0</td><td>1</td><td>1</td></tr><tr><td>1</td><td>1</td><td><strong>1</strong></td><td><strong>1</strong></td><td><strong>0</strong></td></tr></tbody></table><p><strong>NOT</strong> は 0↔1 を反転！XORは「同じなら0・異なれば1」。</p>' },
        { label: '3. 補数＆シフト', html: '<p><strong>2の補数</strong>：<code>元 → 全ビット反転 → +1</code>（+5の<code>00000101</code>は <code>11111011</code>）。</p><p><strong>ビットシフト</strong>：左1bit(<code>&lt;&lt;1</code>)＝<strong>×2</strong>、右1bit(<code>&gt;&gt;1</code>)＝<strong>÷2（切り捨て）</strong>。</p>' },
    ]
});

/* S4: 共通テスト実戦演習（6問・中立SVG・バイアス0/6） */
const quizDataRaw = [
    {
        title: 'Q1. 2進数から10進数への変換',
        text: '図の2進数 <code>1011</code> を10進数で表した値はどれか。',
        guideHint: 'ビットが「1」になっている桁の重み（8, 2, 1）だけを全部足し算してみよう！',
        svg: `<div class="mock-vis-wrap">
        <div class="mock-vis-cap">📋 表1：2進数 <code>1011</code> の重み付け展開表</div>
        <table class="mock-tbl">
            <thead><tr><th>桁の重み</th><th>2³ ＝ 8</th><th>2² ＝ 4</th><th>2¹ ＝ 2</th><th>2⁰ ＝ 1</th><th>合計（10進）</th></tr></thead>
            <tbody>
                <tr><th>ビット</th><td class="ok-mark"><strong>1</strong></td><td>0</td><td class="ok-mark"><strong>1</strong></td><td class="ok-mark"><strong>1</strong></td><td rowspan="2" class="q-blank" data-reveal="11">［ ？ ］</td></tr>
                <tr><th>加算する値</th><td>8</td><td>0</td><td>2</td><td>1</td></tr>
            </tbody>
        </table>
    </div>`,
        opts: ['9', '11', '13', '14'],
        ans: 1, exp: '8 + 0 + 2 + 1 = 11 です。右下の「忍術公式 → 01 2進数」でも即検算できます。',
        elimReasons: { '9': '8+1であり、重み2のビットを見落としています。', '13': '8+4+1であり、重み4と2を取り違えています。', '14': '8+4+2であり、重み1のビットがずれています。' }
    },
    {
        title: 'Q2. 基本論理ゲートの真理値',
        text: '図のように入力が <code>A=1, B=1</code> のとき、出力が <code>0</code> になるゲートはどれか。',
        guideHint: '「入力が両方1のときだけ0（同じ入力なら0、異なれば1）」になるゲート名を選ぼう！',
        svg: `<div class="mock-vis-wrap">
        <div class="mock-vis-cap">📊 図2：論理ゲートと 表2：真理値比較（入力 A=1, B=1）</div>
        <div class="mock-vis-dual">
            <div class="mock-vis-svg-box">
                <svg viewBox="0 0 320 120" role="img" aria-label="入力A=1, B=1で出力0の論理ゲート">
                    <rect x="0" y="0" width="320" height="120" rx="6" fill="#0B152B"/>
                    <rect x="16" y="24" width="60" height="28" rx="6" fill="#78350F" stroke="#FACC15" stroke-width="1.8"/>
                    <text x="46" y="42" fill="#FEF08A" font-size="12" font-weight="bold" text-anchor="middle">A = 1</text>
                    <rect x="16" y="68" width="60" height="28" rx="6" fill="#78350F" stroke="#FACC15" stroke-width="1.8"/>
                    <text x="46" y="86" fill="#FEF08A" font-size="12" font-weight="bold" text-anchor="middle">B = 1</text>
                    <line x1="76" y1="38" x2="122" y2="50" stroke="#FACC15" stroke-width="2.5"/>
                    <line x1="76" y1="82" x2="122" y2="70" stroke="#FACC15" stroke-width="2.5"/>
                    <rect x="122" y="34" width="88" height="52" rx="10" fill="#1E293B" stroke="#38BDF8" stroke-width="2.2"/>
                    <text x="166" y="65" fill="#7DD3FC" font-size="15" font-weight="bold" text-anchor="middle">？ ゲート</text>
                    <line x1="210" y1="60" x2="244" y2="60" stroke="#FB7185" stroke-width="2.5"/>
                    <circle cx="272" cy="60" r="24" fill="#2A1215" stroke="#FB7185" stroke-width="2.2"/>
                    <text x="272" y="65" fill="#FDA4AF" font-size="12.5" font-weight="bold" text-anchor="middle">OUT=0</text>
                </svg>
            </div>
            <div class="mock-tbl-box">
                <div class="mock-tbl-head">表2：A=1, B=1 のとき</div>
                <table class="mock-tbl">
                    <thead><tr><th>ゲート</th><th>出力</th></tr></thead>
                    <tbody>
                        <tr><td>AND（両方1）</td><td>1</td></tr>
                        <tr><td>OR（片方以上1）</td><td>1</td></tr>
                        <tr><td>同じなら0・違えば1</td><td class="q-blank" data-reveal="XOR">［ ？ ］</td></tr>
                    </tbody>
                </table>
            </div>
        </div>
    </div>`,
        opts: ['AND ゲート', 'OR ゲート', 'XOR ゲート', 'BUF ゲート'],
        ans: 2, exp: 'XOR（排他的論理和）は「2つの入力が異なれば1、同じなら0」を出力します。',
        elimReasons: { 'AND ゲート': '両方1のときANDは1を出力します。', 'OR ゲート': 'どちらか1のときORは1を出力します。', 'BUF ゲート': '入力をそのまま通すため1になります。' }
    },
    {
        title: 'Q3. 複合論理回路の判定（2025プレ共テ模試型）',
        text: '図のように <code>A=営業準備</code>、<code>B=店員あり</code>、<code>D=満席</code>（空席なら0）のとき、入店OKを表す式はどれか。',
        guideHint: '「満席(D=1)」のときは入店NGにしたい！Dを反転させる論理演算子（NOT）が入っている式を探そう。',
        svg: `<div class="mock-vis-wrap">
        <div class="mock-vis-cap">📊 図3：入店OK判定の複合論理回路（A=準備, B=店員, D=満席）</div>
        <div class="mock-vis-svg-box">
            <svg viewBox="0 0 560 132" role="img" aria-label="営業中かつ空席ありの複合論理回路">
                <rect x="0" y="0" width="560" height="132" rx="6" fill="#0B152B"/>
                <rect x="18" y="16" width="110" height="28" rx="5" fill="#0F172A" stroke="#38BDF8" stroke-width="1.6"/>
                <text x="73" y="34" fill="#E0F2FE" font-size="11" font-weight="bold" text-anchor="middle">A：営業準備=1</text>
                <rect x="18" y="52" width="110" height="28" rx="5" fill="#0F172A" stroke="#38BDF8" stroke-width="1.6"/>
                <text x="73" y="70" fill="#E0F2FE" font-size="11" font-weight="bold" text-anchor="middle">B：店員あり=1</text>
                <rect x="18" y="90" width="110" height="28" rx="5" fill="#0F172A" stroke="#FB7185" stroke-width="1.6"/>
                <text x="73" y="108" fill="#FFE4E6" font-size="11" font-weight="bold" text-anchor="middle">D：満席=1</text>
                <line x1="128" y1="30" x2="188" y2="40" stroke="#38BDF8" stroke-width="2"/>
                <line x1="128" y1="66" x2="188" y2="56" stroke="#38BDF8" stroke-width="2"/>
                <rect x="188" y="24" width="112" height="46" rx="8" fill="#1E293B" stroke="#38BDF8" stroke-width="2"/>
                <text x="244" y="45" fill="#FEF08A" font-size="11" font-weight="bold" text-anchor="middle">営業中判定</text>
                <text x="244" y="61" fill="#93C5FD" font-size="9.5" text-anchor="middle">両方そろうと1</text>
                <line x1="128" y1="104" x2="188" y2="104" stroke="#FB7185" stroke-width="2"/>
                <rect x="188" y="84" width="112" height="36" rx="8" fill="#1E293B" stroke="#FB7185" stroke-width="2"/>
                <text x="244" y="106" fill="#FDA4AF" font-size="11" font-weight="bold" text-anchor="middle">空席あり (反転?)</text>
                <line x1="300" y1="47" x2="366" y2="62" stroke="#FACC15" stroke-width="2.2"/>
                <line x1="300" y1="102" x2="366" y2="80" stroke="#FACC15" stroke-width="2.2"/>
                <rect x="366" y="44" width="96" height="54" rx="10" fill="#1E293B" stroke="#FACC15" stroke-width="2"/>
                <text x="414" y="68" fill="#FEF08A" font-size="11.5" font-weight="bold" text-anchor="middle">最終判定</text>
                <text x="414" y="86" fill="#CBD5E1" font-size="9.5" text-anchor="middle">どちらも必要</text>
                <line x1="462" y1="71" x2="492" y2="71" stroke="#34D399" stroke-width="2.5"/>
                <circle cx="518" cy="71" r="24" fill="#064E3B" stroke="#34D399" stroke-width="2"/>
                <text x="518" y="76" fill="#DCFCE7" font-size="11.5" font-weight="bold" text-anchor="middle">入店OK</text>
            </svg>
        </div>
    </div>`,
        opts: ['(A OR B) AND D', 'A AND B AND (NOT D)', 'A AND (NOT B) AND D', '(NOT A) OR (NOT B)'],
        ans: 1, exp: '営業中（A AND B）かつ空席あり（NOT D）の両方を満たすとき入店OKになります。',
        elimReasons: { '(A OR B) AND D': '満席(D=1)のときに入店OKになってしまいます。', 'A AND (NOT B) AND D': '店員不在かつ満席という逆の条件です。', '(NOT A) OR (NOT B)': '準備未完了または店員不在の条件です。' }
    },
    {
        title: 'Q4. 2の補数による負の数表現',
        conceptCard: {"img": "./card_overflow_round.svg", "title": "🧮 1コマ図解：桁あふれ（オーバーフロー）に要注意！", "caption": "箱のビット数に入りきらない先頭の「1」はこぼれ落ちてしまうよ！"},
        text: '図の8ビット2進数 <code>00000101</code> (+5) の2の補数（-5）はどれか。',
        guideHint: '手順1の「全ビット反転」だけで止めないように注意！最後に +1 を足した結果が答えだよ。',
        svg: `<div class="mock-vis-wrap">
        <div class="mock-vis-cap">📋 表4：8bit「2の補数」作成の2ステップ手順（+5 → -5）</div>
        <table class="mock-tbl">
            <thead><tr><th>手順</th><th>操作内容</th><th>8bit 2進数列</th></tr></thead>
            <tbody>
                <tr><td>元データ</td><td>+5 を8bitで表す</td><td><code>0000 0101</code></td></tr>
                <tr><td><strong>手順1</strong></td><td>0と1をすべて反転（1の補数）</td><td class="q-blank" data-reveal="1111 1010">［ ？ ］</td></tr>
                <tr><td><strong>手順2</strong></td><td>さらに <strong>+1</strong> を加算（2の補数）</td><td class="q-blank" data-reveal="1111 1011">［ ？ ］</td></tr>
            </tbody>
        </table>
    </div>`,
        opts: ['11111010', '11111011', '10000101', '00001010'],
        ans: 1, exp: '全ビット反転すると 11111010（1の補数）、さらに +1 すると 11111011（2の補数）になります。',
        elimReasons: { '11111010': '反転しただけの1の補数で、+1が抜けています。', '10000101': '最上位ビットを変えただけの符号付き絶対値表現です。', '00001010': '左に1ビットシフトした +10 です。' }
    },
    {
        title: 'Q5. 左ビットシフトの計算',
        conceptCard: {"img": "./card_bit_tone.jpg", "title": "🍌 1コマ図解：ビットシフトで重みが倍々ジャンプ！", "caption": "左へ1bitずらすと×2倍、2bitずらすと×4倍！下のスイッチをポチポチ試してみよう。"},
        miniLab: {"type": "binary-shift"},
        text: '図のように <code>0011</code>（10進の3）を左へ2ビットシフトすると10進数でいくつになるか。',
        guideHint: 'シフト後の「1100」を重み 8・4・2・1 で足し算しても、3 × 4 で計算しても同じ値になるよ！',
        svg: `<div class="mock-vis-wrap">
        <div class="mock-vis-cap">📊 図5：左2ビットシフトによる重みの変化（<code>0011</code> ≪ 2）</div>
        <div class="mock-vis-svg-box">
            <svg viewBox="0 0 560 116" role="img" aria-label="0011を左へ2ビットシフトして1100になる図">
                <rect x="0" y="0" width="560" height="116" rx="6" fill="#0B152B"/>
                <text x="120" y="22" fill="#BAE6FD" font-size="11" font-weight="bold" text-anchor="middle">シフト前（重み 8|4|2|1）＝ 3</text>
                <rect x="34" y="32" width="172" height="44" rx="7" fill="#1E293B" stroke="#38BDF8" stroke-width="2"/>
                <text x="120" y="61" fill="#FEF08A" font-size="22" font-family="Consolas" font-weight="bold" letter-spacing="12" text-anchor="middle">0011</text>
                <text x="280" y="59" fill="#6EE7B7" font-size="14" font-weight="bold" text-anchor="middle">左2bit ≪（×4）</text>
                <text x="440" y="22" fill="#86EFAC" font-size="11" font-weight="bold" text-anchor="middle">シフト後（重み 8|4|2|1）＝ ？</text>
                <rect x="354" y="32" width="172" height="44" rx="7" fill="#064E3B" stroke="#34D399" stroke-width="2"/>
                <text x="440" y="61" fill="#ECFDF5" font-size="22" font-family="Consolas" font-weight="bold" letter-spacing="12" text-anchor="middle">1100</text>
                <text x="280" y="100" fill="#CBD5E1" font-size="10.5" text-anchor="middle">左1bitシフトで2倍、左2bitシフトで 2²＝4倍（空いた右端には 0 が入る）</text>
            </svg>
        </div>
    </div>`,
        opts: ['6', '9', '12', '15'],
        ans: 2, exp: '左へ1bitで2倍、2bitで4倍になります。3 × 4 = 12（1100）です。',
        elimReasons: { '6': '左へ1ビットシフトした2倍の値です。', '9': '2の2乗は4倍であり、3倍ではありません。', '15': '1111（8+4+2+1）の値です。' }
    },
    {
        title: 'Q6. 4ビットと16進数の対応',
        text: '図の2進数 <code>1110</code> を16進数1桁で表したものはどれか。',
        guideHint: 'まず 1110 を重み 8+4+2+0 で10進数に直し、10=A から順番に数えて確認しよう！',
        svg: `<div class="mock-vis-wrap">
        <div class="mock-vis-cap">📋 表6：2進数・10進数・16進数の対応早見表（10〜15）</div>
        <table class="mock-tbl">
            <thead><tr><th>10進数</th><th>10</th><th>11</th><th>12</th><th>13</th><th>14（今回 1110）</th><th>15</th></tr></thead>
            <tbody>
                <tr><th>16進数</th><td>A</td><td>B</td><td>C</td><td>D</td><td class="q-blank" data-reveal="E">［ ？ ］</td><td>F</td></tr>
            </tbody>
        </table>
    </div>`,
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
    if (expEl) {
        const anatId = `qanat-${qi}`;
        const rows = q.opts.map((o) => {
            const isOk = o === q.opts[q.ans];
            const reason = isOk ? q.exp : ((q.elimReasons && q.elimReasons[o]) || '条件と合わないため除外できます。');
            return `<div class="anat-row ${isOk ? 'ok' : 'ng'}"><strong>${isOk ? '⭕ 正解' : '❌ ×'}「${o}」</strong><span>${reason}</span></div>`;
        }).join('');
        expEl.innerHTML = `${oi === q.ans ? '✅ <strong>正解バナ！</strong>' : '❌ <strong>不正解バナ！</strong>'} ${q.exp}<div class="anat-wrap"><button type="button" class="btn-anat-all" onclick="toggleAnat(${qi})">📋 全4選択肢の○×解剖を見る</button><div class="anat-all-box" id="${anatId}">${rows}</div></div>`;
        expEl.classList.add('show');
    }
    const answered = Object.keys(quizAnswers).length;
    const correct = Object.keys(quizAnswers).filter(k => quizAnswers[k] === quizData[k].ans).length;
    const b4 = document.getElementById('badge-s4');
    if (b4) { b4.textContent = `${correct} / 6 問`; if (answered === 6) { b4.classList.add('ok'); clearedStages[4] = true; updateHud(); } }
    document.getElementById('clear-quiz') && (document.getElementById('clear-quiz').textContent = `${correct}/6`);
    if (window.LegoDeepLearn) LegoDeepLearn.onAnswer(qi, oi === q.ans);
    updateHud();
}
function toggleAnat(qi) {
    document.getElementById(`qanat-${qi}`)?.classList.toggle('show');
    sound.playClick();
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
if (window.LegoDeepLearn) {
    LegoDeepLearn.init({
        charName: 'ボクバナナ',
        sound,
        stageTodos: {
            1: ['石ブロックを1回換石', '鍵を3つ集める'],
            2: ['スイッチを切替', '出力 Y=1 を点灯'],
            3: ['4同時ボードを操作', '確認2問を正解']
        },
        hintsByTitle: {
            'Q1. 2進数から10進数への変換': '1が立っている桁の重み（8・2・1）だけを足し算しよう！',
            'Q2. 基本論理ゲートの真理値': 'AとBが「同じ値(1,1)」のときに0になる特別なゲートに注目！',
            'Q3. 複合論理回路の判定（2025プレ共テ模試型）': '満席フラグD=1のとき入店NGにするには NOT D が必要！',
            'Q4. 2の補数による負の数表現': '「全ビット反転（1の補数）」したあとに忘れず「+1」するよ！',
            'Q5. 左ビットシフトの計算': '左に1bitずれるごとに2倍！2bitなら何倍？',
            'Q6. 4ビットと16進数の対応': '10=A, 11=B, 12=C, 13=D, 14=E, 15=F を順番に指で数えよう！'
        },
        analogyByTitle: {
            'Q1. 2進数から10進数への変換': { story: '8円・4円・2円・1円の特別なコインをON/OFFして合計金額を作るイメージバナ！', trap: '重み2と重み4を数え飛ばすミスが多いよ！' },
            'Q2. 基本論理ゲートの真理値': { story: 'XORは「2人とも同じ服かぶったらNG(0)、違う服ならOK(1)」のルール！', trap: 'ORも両方1なら1を出すからXORと混同しないこと！' },
            'Q3. 複合論理回路の判定（2025プレ共テ模試型）': { story: 'お店の入店条件：「準備OK」と「店員あり」が両方そろって、さらに「満席じゃない」！', trap: '満席フラグは1が満席だから必ずNOTでひっくり返すよ！' },
            'Q4. 2の補数による負の数表現': { story: '反対側にひっくり返したあと、もう1歩だけ前に進むのが2の補数バナ！', trap: '反転しただけの1の補数を選んでしまうのが超定番ミス！' },
            'Q5. 左ビットシフトの計算': { story: '10進で1桁左にずらすと10倍になるのと同じで、2進なら1桁ごとに2倍になるよ！', trap: '左2bitを「×2」ではなく「×2×2=×4」で計算しよう！' },
            'Q6. 4ビットと16進数の対応': { story: '9の次に10と書くと2桁になっちゃうからA〜Fのあだ名で1桁にまとめたんだ！', trap: '14をF(15)やD(13)と1つずらしがち。10=Aから順に確認！' }
        },
        weapons: [
            { title: '4bit重み変換', formula: '8 | 4 | 2 | 1', tip: '1が立っている桁の重みだけ足す！10〜15はA〜F。' },
            { title: '複合論理回路', formula: 'AND / OR / NOT / XOR', tip: 'フラグの意味（1が満席など）を先に確認してから式へ！' },
            { title: '2の補数＆シフト', formula: '反転+1 ／ ≪n＝×2^n', tip: '反転止めは1の補数！+1を忘れず左1bitは2倍。' }
        ],
        okawariGen() {
            const pick = Math.floor(Math.random() * 3);
            if (pick === 0) {
                const v = 1 + Math.floor(Math.random() * 15);
                const bin = v.toString(2).padStart(4, '0');
                const set = new Set([String(v)]);
                [v + 1, v - 1, v + 2, v - 2, v ^ 4, v ^ 2].forEach(x => { if (x >= 0 && x <= 15) set.add(String(x)); });
                const opts = Array.from(set).slice(0, 4).sort(() => Math.random() - 0.5);
                return { qHtml: `2進数 <code>${bin}</code>（重み 8|4|2|1）を10進数で表すと？`, opts, ansIdx: opts.indexOf(String(v)), exp: `${bin} = <strong>${v}</strong> だよ！` };
            }
            if (pick === 1) {
                const v = 2 + Math.floor(Math.random() * 20);
                const ans = (256 - v).toString(2).padStart(8, '0');
                const inv = (255 - v).toString(2).padStart(8, '0');
                const sm = (128 + v).toString(2).padStart(8, '0');
                const p1 = (256 - v + 1).toString(2).padStart(8, '0');
                const opts = Array.from(new Set([ans, inv, sm, p1, (254 - v).toString(2).padStart(8, '0')])).slice(0, 4).sort(() => Math.random() - 0.5);
                return { qHtml: `8bitの <strong>+${v}</strong>（<code>${v.toString(2).padStart(8, '0')}</code>）の「2の補数（−${v}）」は？`, opts, ansIdx: opts.indexOf(ans), exp: `反転 <code>${inv}</code> に +1 して <strong><code>${ans}</code></strong>！` };
            }
            const base = 1 + Math.floor(Math.random() * 7);
            const sh = Math.random() < 0.5 ? 1 : 2;
            const ansN = base * Math.pow(2, sh);
            const ans = String(ansN);
            const opts = Array.from(new Set([ans, String(base + sh), String(base * 2), String(base * 3), String(base * 4), String(base * 8), String(ansN + 2), String(ansN + 4)])).slice(0, 4).sort(() => Math.random() - 0.5);
            return { qHtml: `符号なし2進数で10進の <strong>${base}</strong> を左に <strong>${sh} bitシフト</strong> すると？`, opts, ansIdx: opts.indexOf(ans), exp: `${base} × 2^${sh} = <strong>${ans}</strong> だよ！` };
        }
    });
}
