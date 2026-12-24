/* =========================================================
   追加職業（本編とは別管理：ブランチ next-jobs だけで読み込む）
   index.html の JX（差し込み口）を使って、職業ごとに登録する。
   ========================================================= */
(function(){
'use strict';
const mine = job => () => curMemberJob() === job;

/* 職業をひとつ登録する */
function addJob(o){
  JOBS[o.key] = o.job;
  BASIC_ATK.push(o.job.basic);
  for (const [k, l] of Object.entries(o.lines)) {
    LINE_LABEL[k] = l.label; LINE_JOB[k] = o.key;
    if (l.style) STYLES[k] = l.style;
    if (l.fx) FX_LINE[k] = l.fx;
  }
  if (o.fxJob) FX_JOB[o.key] = o.fxJob;
  if (o.art && o.artPoses) ART[o.art] = o.artPoses;
  JOB_ART[o.key] = o.art && ART[o.art] ? o.art : (o.artFallback || 'hero_kensi');
  for (const [id, c] of Object.entries(o.cards)) {
    if (!c.job && !c.line) c.job = o.key;
    CARDS[id] = c;
    if (['flash','upper','key'].includes(c.cls)) FLASH_IDS.push(id);
  }
  for (const [id, u] of Object.entries(o.upg || {})) {
    const b = CARDS[id];
    CARDS[id + '+'] = Object.assign({}, b, {name: b.name + '＋', up:true, base:id},
      typeof u === 'string' ? {desc:u} : {cost:u.cost, desc: b.desc + '（コスト' + b.cost + '→' + u.cost + '）'});
    UPG[id] = u;
  }
  Object.assign(COND, o.cond || {});
  Object.assign(FX, o.fx || {});
  Object.assign(JX.pay, o.pay || {});
  (o.gloss || []).forEach(([k, v]) => { GLOSSARY.push([k, v]); GL[k] = v; });
  (o.grow || []).forEach(r => JX.grow.push(r));
  if (o.chip) JX.chips.push(o.chip);
  if (o.row) JX.rows.push(o.row);
  if (o.snap) JX.snaps.push(o.snap);
  for (const [n, f] of Object.entries(o.hooks || {})) JX.on(n, f);
}
window.addJob = addJob;

/* ---- 共通のちょっとした道具 ---- */
// ブロック無視で e に d ダメージ（ブロックは残る）
function pierceHit(d, e){ e = e || tgt(); if (!e || e.hp <= 0) return 0; const b = e.block; e.block = 0; const h = rawEnemy(d, e); e.block = b; return h; }
const allEnemies = (d, opt = {}) => { lunge(sealEl()); alive().forEach(e => opt.pierce ? pierceHit(d, e) : rawEnemy(d, e)); };
const bonusAtk = () => (S.P.taka || 0) + (S.P.mai || 0) + (hasRelic('kusanagi') ? 2 : 0);

/* =========================================================
   弓取（ゆみとり）：狙いを溜め、ブロックを貫いて射抜く
   ========================================================= */
const NERAI_MAX = 6;
const nerai = n => { S.P.nerai = Math.min(NERAI_MAX, (S.P.nerai || 0) + n); };
// 弓取の攻撃は、狙い3以上ならブロック無視
const _attack = attack;
attack = function(base, hits = 1, opt = {}){
  if (curMemberJob() === 'yumi' && ((S.P.nerai || 0) >= 3 || opt.pierce)) {
    const e = tgt(); if (e) { const b = e.block; e.block = 0; const r = _attack(base, hits, opt); e.block = b; return r; }
  }
  return _attack(base, hits, opt);
};

addJob({
  key: 'yumi',
  job: {name:'弓取', novice:'見習い弓取', seal:'弓', color:['#6E8B2E','#A3BC5C','#4E6420'], hp:57, basic:'yIru',
        desc:'射術・番え・風読の3系統。狙いを溜めて、ブロックを貫く一矢で仕留める。狙い3以上で攻撃がブロック無視になる。'},
  art: 'ally_yumi',
  artPoses: ['attack','down','flash','guard','hit','idle'],
  fxJob: 'wind',
  lines: {
    shajutsu: {label:'射術', fx:'slash', style:{name:'射手',   passive:'戦闘開始時に狙い+2。射術の要（天穿ち・那須の一矢）の閃き率×1.5', icon:'🎯'}},
    tsugae:   {label:'番え', fx:'wind',  style:{name:'矢師',   passive:'戦闘開始時、敵全体に3ダメージ。番えの要（千本矢・焙烙矢）の閃き率×1.5', icon:'🏹'}},
    kazayomi: {label:'風読', fx:'wind',  style:{name:'風読み', passive:'戦闘開始時にブロック+6 狙い+1。風読の要（無音の弦・神風）の閃き率×1.5', icon:'🍃'}},
  },
  cards: {
    yIru:      {name:'射る',     cost:1, type:'atk',   cls:'basic', job:'yumi', desc:'6ダメージ 狙い+1'},
    // 射術
    yShibori:  {name:'引き絞り', cost:1, type:'skill', cls:'sup', line:'shajutsu', desc:'狙い+2'},
    ySeisha:   {name:'正射',     cost:1, type:'atk',   cls:'sup', line:'shajutsu', desc:'8ダメージ 狙い3以上なら狙い+1'},
    yTsuranuki:{name:'貫き',     cost:2, type:'atk',   cls:'sup', line:'shajutsu', desc:'狙いを全て使い、6+狙い×4のダメージ（ブロック無視）'},
    yNerauchi: {name:'狙い撃ち', cost:1, type:'atk',   cls:'sup', line:'shajutsu', desc:'6ダメージ 狙いがあれば1枚引く'},
    // 番え
    yHiya:     {name:'火矢',     cost:1, type:'atk',   cls:'sup', line:'tsugae', desc:'敵全体に5ダメージ'},
    yDokuya:   {name:'毒矢',     cost:1, type:'atk',   cls:'sup', line:'tsugae', desc:'4ダメージ 毒3'},
    yNinoya:   {name:'二の矢',   cost:1, type:'atk',   cls:'sup', line:'tsugae', desc:'5ダメージ×2'},
    yYatsugi:  {name:'矢継ぎ',   cost:0, type:'skill', cls:'sup', line:'tsugae', desc:'1枚引く 狙い+1'},
    // 風読
    yKazayomi: {name:'風読み',   cost:1, type:'def',   cls:'sup', line:'kazayomi', desc:'ブロック+7 狙い+1'},
    yJinmaku:  {name:'陣幕',     cost:1, type:'def',   cls:'sup', line:'kazayomi', desc:'ブロック+8'},
    yMikiri:   {name:'見切り',   cost:1, type:'def',   cls:'sup', line:'kazayomi', desc:'ブロック+5 1枚引く'},
    yOikaze:   {name:'追い風',   cost:1, type:'skill', cls:'sup', line:'kazayomi', desc:'狙い+1 次のターンマナ+1'},
    // 閃き（基本技から）
    yNidan:    {name:'二段射ち', cost:1, type:'atk',  cls:'flash', job:'yumi', from:'yIru', desc:'5ダメージ×2 狙い+1', hint:'同じターンに2枚目以降の射るを使う'},
    yHicchu:   {name:'必中の矢', cost:1, type:'atk',  cls:'flash', job:'yumi', from:'yIru', desc:'12ダメージ（ブロック無視）', hint:'狙い3以上で射るを使う'},
    ySamidare: {name:'五月雨撃ち', cost:2, type:'atk', cls:'upper', job:'yumi', from:'yNidan', desc:'4ダメージ×5', hint:'強敵・ボス戦で二段射ちを使う'},
    // 要の技
    yTenugachi:{name:'天穿ち',   cost:2, type:'atk',   cls:'key', line:'shajutsu', from:'yTsuranuki', desc:'狙いを全て使い、狙い×10のダメージ（ブロック無視）', hint:'狙い4以上で貫きを使う'},
    yMeikyo:   {name:'明鏡の弦', cost:0, type:'skill', cls:'key', line:'shajutsu', from:'yShibori', exhaust:true, desc:'狙いを2倍（最大6）', hint:'狙い3以上で引き絞りを使う'},
    ySenbonya: {name:'千本矢',   cost:2, type:'atk',   cls:'key', line:'tsugae', from:'yHiya', desc:'敵全体に5ダメージ×3', hint:'敵が2体以上のときに火矢を使う'},
    yHorokuya: {name:'焙烙矢',   cost:1, type:'atk',   cls:'key', line:'tsugae', from:'yDokuya', desc:'敵全体に毒5', hint:'毒3以上の敵に毒矢を使う'},
    yMuon:     {name:'無音の弦', cost:1, type:'def',   cls:'key', line:'kazayomi', from:'yKazayomi', desc:'ブロック+狙い×4（狙いは減らない）', hint:'狙い3以上で風読みを使う'},
    yShinpu:   {name:'神風',     cost:1, type:'skill', cls:'key', line:'kazayomi', from:'yOikaze', exhaust:true, desc:'マナ+2 狙い+2', hint:'狙い2以上で追い風を使う'},
    // 段位6から
    yYabusame: {name:'流鏑馬',   cost:1, type:'atk',  cls:'flash', job:'yumi', from:'yIru', minDan:6, desc:'6ダメージ×2 ブロック+4', hint:'このターン3枚目以降に射るを使う'},
    yKaburaya: {name:'鏑矢',     cost:1, type:'atk',  cls:'flash', job:'yumi', from:'yIru', minDan:6, desc:'8ダメージ 狙い+2', hint:'敵が力を溜めているときに射るを使う'},
    yRaiden:   {name:'雷電の一矢', cost:2, type:'atk', cls:'upper', job:'yumi', from:'yKaburaya', minDan:6, desc:'20ダメージ（ブロック無視） 狙い+2', hint:'強敵・ボス戦で鏑矢を使う'},
    yNasu:     {name:'那須の一矢', cost:1, type:'atk', cls:'key', line:'shajutsu', from:'yNerauchi', minDan:6, desc:'狙い×5のダメージ（ブロック無視）（狙いは減らない）', hint:'狙い4以上で狙い撃ちを使う'},
    yHidaruma: {name:'火達磨',   cost:1, type:'atk',   cls:'key', line:'tsugae', from:'yNinoya', minDan:6, desc:'4ダメージ×（狙い+2）', hint:'狙い3以上で二の矢を使う'},
    yKasumi:   {name:'霞隠れ',   cost:1, type:'def',   cls:'key', line:'kazayomi', from:'yJinmaku', minDan:6, desc:'ブロック+12 狙い+2', hint:'HPが半分以下のときに陣幕を使う'},
    // 解放で増えるカード
    yTooya:    {name:'遠矢',     cost:1, type:'atk',   cls:'sup', line:'shajutsu', lock:1, desc:'9ダメージ 狙い+1'},
    yKazaori:  {name:'風折り',   cost:1, type:'skill', cls:'sup', line:'kazayomi', lock:2, desc:'狙い+1 2枚引く'},
    yYagura:   {name:'矢倉',     cost:1, type:'def',   cls:'sup', line:'kazayomi', lock:3, desc:'ブロック+10'},
    yOoyumi:   {name:'大弓',     cost:2, type:'atk',   cls:'sup', job:'yumi',      lock:4, desc:'18ダメージ'},
    yRensha:   {name:'連射',     cost:2, type:'atk',   cls:'sup', line:'tsugae',   lock:5, desc:'5ダメージ×4'},
    // 協力プレイ
    yEngo:     {name:'援護射撃', cost:1, type:'atk',   cls:'sup', job:'yumi', coop:true, desc:'敵全体に3ダメージ 全員にブロック+3'},
    yAizu:     {name:'鏑の合図', cost:1, type:'skill', cls:'sup', job:'yumi', coop:true, desc:'全員にブロック+4 狙い+1'},
  },
  upg: {
    yIru:'9ダメージ 狙い+1', yShibori:'狙い+3', ySeisha:'11ダメージ 狙い3以上なら狙い+1', yTsuranuki:'狙いを全て使い、8+狙い×5のダメージ（ブロック無視）',
    yNerauchi:'9ダメージ 狙いがあれば1枚引く', yHiya:'敵全体に7ダメージ', yDokuya:'5ダメージ 毒4', yNinoya:'7ダメージ×2', yYatsugi:'2枚引く 狙い+1',
    yKazayomi:'ブロック+10 狙い+1', yJinmaku:'ブロック+11', yMikiri:'ブロック+8 1枚引く', yOikaze:'狙い+2 次のターンマナ+1',
    yNidan:'7ダメージ×2 狙い+1', yHicchu:'16ダメージ（ブロック無視）', ySamidare:'5ダメージ×5', yTenugachi:'狙いを全て使い、狙い×12のダメージ（ブロック無視）',
    yMeikyo:{cost:0}, ySenbonya:'敵全体に7ダメージ×3', yHorokuya:'敵全体に毒7', yMuon:'ブロック+狙い×5（狙いは減らない）', yShinpu:'マナ+3 狙い+2',
    yYabusame:'8ダメージ×2 ブロック+6', yKaburaya:'11ダメージ 狙い+2', yRaiden:'27ダメージ（ブロック無視） 狙い+2', yNasu:'狙い×6のダメージ（ブロック無視）（狙いは減らない）',
    yHidaruma:'5ダメージ×（狙い+2）', yKasumi:'ブロック+16 狙い+2',
    yTooya:'12ダメージ 狙い+1', yKazaori:'狙い+2 2枚引く', yYagura:'ブロック+14', yOoyumi:'25ダメージ', yRensha:'6ダメージ×4',
    yEngo:'敵全体に5ダメージ 全員にブロック+4', yAizu:'全員にブロック+6 狙い+1',
  },
  cond: {
    yNidan:     pre => S.t.slash >= 2,
    yHicchu:    pre => (pre.nerai || 0) >= 3,
    ySamidare:  pre => S.rank !== 'zako',
    yTenugachi: pre => (pre.nerai || 0) >= 4,
    yMeikyo:    pre => (pre.nerai || 0) >= 3,
    ySenbonya:  pre => pre.alive >= 2,
    yHorokuya:  pre => pre.ePoison >= 3,
    yMuon:      pre => (pre.nerai || 0) >= 3,
    yShinpu:    pre => (pre.nerai || 0) >= 2,
    yYabusame:  pre => pre.played >= 2,
    yKaburaya:  pre => aura(),
    yRaiden:    pre => S.rank !== 'zako',
    yNasu:      pre => (pre.nerai || 0) >= 4,
    yHidaruma:  pre => (pre.nerai || 0) >= 3,
    yKasumi:    pre => pre.hp <= S.P.max * 0.5,
  },
  fx: {
    yIru:      u => { attack(u ? 9 : 6); nerai(1); },
    yShibori:  u => nerai(u ? 3 : 2),
    ySeisha:   u => { const hi = (S.P.nerai || 0) >= 3; attack(u ? 11 : 8); if (hi) nerai(1); },
    yTsuranuki:u => { const n = S.P.nerai || 0; S.P.nerai = 0; attack((u ? 8 : 6) + n * (u ? 5 : 4), 1, {pierce:true}); },
    yNerauchi: u => { const had = (S.P.nerai || 0) > 0; attack(u ? 9 : 6); if (had) drawN(1); },
    yHiya:     u => allEnemies((u ? 7 : 5) + bonusAtk(), {pierce: (S.P.nerai || 0) >= 3}),
    yDokuya:   u => { attack(u ? 5 : 4); poison(u ? 4 : 3); },
    yNinoya:   u => attack(u ? 7 : 5, 2),
    yYatsugi:  u => { drawN(u ? 2 : 1); nerai(1); },
    yKazayomi: u => { gainBlock(u ? 10 : 7); nerai(1); },
    yJinmaku:  u => gainBlock(u ? 11 : 8),
    yMikiri:   u => { gainBlock(u ? 8 : 5); drawN(1); },
    yOikaze:   u => { nerai(u ? 2 : 1); S.nextMana = (S.nextMana || 0) + 1; },
    yNidan:    u => { attack(u ? 7 : 5, 2); nerai(1); },
    yHicchu:   u => attack(u ? 16 : 12, 1, {pierce:true}),
    ySamidare: u => attack(u ? 5 : 4, 5),
    yTenugachi:u => { const n = S.P.nerai || 0; S.P.nerai = 0; attack(n * (u ? 12 : 10), 1, {pierce:true}); quake(); },
    yMeikyo:   () => { S.P.nerai = Math.min(NERAI_MAX, (S.P.nerai || 0) * 2); },
    ySenbonya: u => { for (let k = 0; k < 3; k++) allEnemies((u ? 7 : 5) + bonusAtk(), {pierce: (S.P.nerai || 0) >= 3}); },
    yHorokuya: u => alive().forEach(e => poison(u ? 7 : 5, e)),
    yMuon:     u => gainBlock((S.P.nerai || 0) * (u ? 5 : 4)),
    yShinpu:   u => { S.mana += u ? 3 : 2; nerai(2); },
    yYabusame: u => { attack(u ? 8 : 6, 2); gainBlock(u ? 6 : 4); },
    yKaburaya: u => { attack(u ? 11 : 8); nerai(2); },
    yRaiden:   u => { attack(u ? 27 : 20, 1, {pierce:true}); nerai(2); quake(); },
    yNasu:     u => attack((S.P.nerai || 0) * (u ? 6 : 5), 1, {pierce:true}),
    yHidaruma: u => attack(u ? 5 : 4, (S.P.nerai || 0) + 2),
    yKasumi:   u => { gainBlock(u ? 16 : 12); nerai(2); },
    yTooya:    u => { attack(u ? 12 : 9); nerai(1); },
    yKazaori:  u => { nerai(u ? 2 : 1); drawN(2); },
    yYagura:   u => gainBlock(u ? 14 : 10),
    yOoyumi:   u => attack(u ? 25 : 18),
    yRensha:   u => attack(u ? 6 : 5, 4),
    yEngo:     u => { allEnemies((u ? 5 : 3) + bonusAtk()); eachMember(P => { P.block += u ? 4 : 3; }, '盾+' + (u ? 4 : 3)); },
    yAizu:     u => { eachMember(P => { P.block += u ? 6 : 4; }, '盾+' + (u ? 6 : 4)); nerai(1); },
  },
  // 自動で戦う仲間（CPU）が、溜めた狙いを使う技の価値を見積もる
  pay: {
    yTsuranuki: (P, d) => (d.up ? 8 : 6) + (P.nerai || 0) * (d.up ? 5 : 4) - ((P.nerai || 0) < 2 ? 6 : 0),
    yTenugachi: (P, d) => (P.nerai || 0) * (d.up ? 12 : 10),
    yNasu:      (P, d) => (P.nerai || 0) * (d.up ? 6 : 5),
    yHidaruma:  (P, d) => (d.up ? 5 : 4) * ((P.nerai || 0) + 2),
    yMuon:      (P, d, ctx) => Math.min((P.nerai || 0) * (d.up ? 5 : 4), ctx.need + 4),
  },
  grow: [/狙い/],
  gloss: [['狙い', '弓取が溜める集中。狙い3以上のあいだ、弓取の攻撃は敵のブロックを無視する。貫き・天穿ちなどで使う。最大6。戦闘が終わると0に戻る。']],
  chip: P => P.nerai ? `<span class="chip kamae">狙い ${P.nerai}</span>` : '',
  row: (P, row) => P.nerai ? row('狙い', P.nerai, GL['狙い']) : '',
  snap: () => ({nerai: S.P.nerai || 0}),
  hooks: {
    battleStart: () => {
      if (S.style === 'shajutsu') { nerai(2); addLog('射手：狙い+2'); }
      if (S.style === 'tsugae') { alive().forEach(e => rawEnemy(3, e)); addLog('矢師：敵全体に3ダメージ'); }
      if (S.style === 'kazayomi') { S.P.block += 6; nerai(1); addLog('風読み：ブロック+6 狙い+1'); }
    },
  },
});

/* =========================================================
   鍛冶師（かじし）：余熱でブロックを生み、戦闘中にカードを鍛え上げる盾役
   ========================================================= */
const NETSU_MAX = 10;
const netsu = n => { S.P.netsu = Math.max(0, Math.min(NETSU_MAX, (S.P.netsu || 0) + n)); };
const canUp = c => c && !CARDS[c.id].up && UPG[baseOf(c.id)] !== undefined && CARDS[c.id + '+'];
// 手札のカードを、この戦闘のあいだだけ強化する（デッキはそのまま）
function temperHand(n, filter){
  const cs = S.hand.filter(c => canUp(c) && (!filter || filter(CARDS[c.id])));
  // 高いカードから優先して鍛える
  cs.sort((a, b) => CARDS[b.id].cost - CARDS[a.id].cost || Math.random() - .5);
  let k = 0;
  for (const c of cs.slice(0, n)) { c.id = c.id + '+'; k++; }
  if (k) { floatAt(areaEl(), `焼き入れ×${k}`, '#E8833A'); if (S.style === 'yakiire') netsu(k); }
  return k;
}
const upCount = () => [...S.hand, ...S.discard, ...S.draw].filter(c => CARDS[c.id] && CARDS[c.id].up).length;
// いちばん要らないカードを1枚、炉にくべる（呪い・状態異常 → 基本カード → 安いカード）
function burnOne(){
  if (!S.hand.length) return false;
  const score = c => { const d = CARDS[c.id]; return (['curse','status'].includes(d.cls) ? -100 : 0) + (d.cls === 'basic' || baseOf(c.id) === 'guard' ? -10 : 0) + d.cost + (d.up ? 3 : 0); };
  const c = S.hand.slice().sort((a, b) => score(a) - score(b))[0];
  S.hand.splice(S.hand.indexOf(c), 1); S.exhausted.push(c);
  addLog(`${CARDS[c.id].name}を炉にくべた`); return true;
}

addJob({
  key: 'kaji',
  job: {name:'鍛冶師', novice:'見習い鍛冶師', seal:'鍛', color:['#9A4E25','#D08552','#6A3115'], hp:60, basic:'kUtsu',
        desc:'打鍵・焼入・炉心の3系統。余熱が毎ターンのブロックになる。戦闘中に手札を焼き入れして強くする、打たれ強い盾役。'},
  art: 'ally_kaji',
  artPoses: ['attack','down','flash','guard','hit','idle'],
  fxJob: 'slash',
  lines: {
    daken:   {label:'打鍵', fx:'slash', style:{name:'打ち手', passive:'戦闘開始時にブロック+8。打鍵の要（天鉄の金床・不壊の鎧）の閃き率×1.5', icon:'🔨'}},
    yakiire: {label:'焼入', fx:'seal',  style:{name:'刀匠',   passive:'カードを焼き入れするたび、1枚につき余熱+1。焼入の要（銘刀・嵯峨打ち・千錬）の閃き率×1.5', icon:'🗡️'}},
    roshin:  {label:'炉心', fx:'light', style:{name:'火守',   passive:'戦闘開始時に余熱+3。炉心の要（業火の鞴・溶解）の閃き率×1.5', icon:'🔥'}},
  },
  cards: {
    kUtsu:     {name:'打つ',     cost:1, type:'atk',   cls:'basic', job:'kaji', desc:'5ダメージ ブロック+3'},
    // 打鍵
    kOotsuchi: {name:'大槌',     cost:2, type:'atk',   cls:'sup', line:'daken', desc:'14ダメージ'},
    kKanadoko: {name:'金床',     cost:1, type:'def',   cls:'sup', line:'daken', desc:'ブロック+8'},
    kTettsui:  {name:'鉄槌',     cost:1, type:'atk',   cls:'sup', line:'daken', desc:'6+ブロックの半分のダメージ（ブロックは減らない）'},
    kUrauchi:  {name:'裏打ち',   cost:1, type:'def',   cls:'sup', line:'daken', desc:'ブロック+5 次のターンにブロック+5'},
    // 焼入
    kYakiire:  {name:'焼き入れ', cost:1, type:'skill', cls:'sup', line:'yakiire', desc:'手札のカード1枚をこの戦闘中強化 余熱+1 1枚引く'},
    kTogi:     {name:'研ぎ',     cost:0, type:'skill', cls:'sup', line:'yakiire', desc:'手札の攻撃カード1枚をこの戦闘中強化'},
    kMeiuchi:  {name:'銘打ち',   cost:1, type:'atk',   cls:'sup', line:'yakiire', desc:'7ダメージ 手札の強化済みカード1枚につき+3'},
    kTanren:   {name:'鍛錬',     cost:1, type:'skill', cls:'sup', line:'yakiire', desc:'余熱+2 1枚引く'},
    // 炉心
    kFuigo:    {name:'鞴',       cost:1, type:'skill', cls:'sup', line:'roshin', desc:'余熱+3'},
    kRokube:   {name:'炉くべ',   cost:0, type:'skill', cls:'sup', line:'roshin', desc:'手札のいちばん弱いカード1枚を廃棄し、余熱+2'},
    kHibana:   {name:'火花',     cost:1, type:'atk',   cls:'sup', line:'roshin', desc:'敵全体に4ダメージ 余熱+1'},
    kNettetsu: {name:'熱鉄',     cost:1, type:'def',   cls:'sup', line:'roshin', desc:'ブロック+余熱×2 余熱を半分にする'},
    // 閃き（基本技から）
    kNidouchi: {name:'二度打ち', cost:1, type:'atk',  cls:'flash', job:'kaji', from:'kUtsu', desc:'5ダメージ×2 ブロック+3', hint:'同じターンに2枚目以降の打つを使う'},
    kYakiba:   {name:'焼刃打ち', cost:1, type:'atk',  cls:'flash', job:'kaji', from:'kUtsu', desc:'10ダメージ 余熱+2', hint:'余熱3以上で打つを使う'},
    kKyoutan:  {name:'強鍛',     cost:2, type:'atk',  cls:'upper', job:'kaji', from:'kNidouchi', desc:'8ダメージ×3 ブロック+6', hint:'強敵・ボス戦で二度打ちを使う'},
    // 要の技
    kTengane:  {name:'天鉄の金床', cost:1, type:'atk', cls:'key', line:'daken', from:'kTettsui', desc:'ブロックと同じダメージ（ブロックは減らない）', hint:'ブロック15以上で鉄槌を使う'},
    kFueki:    {name:'不壊の鎧', cost:2, type:'def',   cls:'key', line:'daken', from:'kKanadoko', desc:'ブロック+20 余熱+2', hint:'敵が力を溜めているときに金床を使う'},
    kMeitou:   {name:'銘刀・嵯峨打ち', cost:1, type:'skill', cls:'key', line:'yakiire', from:'kYakiire', exhaust:true, desc:'手札のカードを全てこの戦闘中強化 余熱+2', hint:'手札が4枚以上のときに焼き入れを使う'},
    kSenren:   {name:'千錬',     cost:2, type:'atk',   cls:'key', line:'yakiire', from:'kMeiuchi', desc:'強化済みのカード1枚につき5ダメージ（手札・山札・捨て札）', hint:'強化済みカードが4枚以上あるときに銘打ちを使う'},
    kGouka:    {name:'業火の鞴', cost:1, type:'def',   cls:'key', line:'roshin', from:'kFuigo', desc:'全員にブロック+余熱×2', hint:'余熱5以上で鞴を使う'},
    kYoukai:   {name:'溶解',     cost:2, type:'atk',   cls:'key', line:'roshin', from:'kNettetsu', desc:'余熱×4のダメージ 余熱を全て使う', hint:'余熱6以上で熱鉄を使う'},
    // 段位6から
    kHagane:   {name:'鋼の守り', cost:1, type:'def',  cls:'flash', job:'kaji', from:'kUtsu', minDan:6, desc:'ブロック+10 余熱+1', hint:'敵が力を溜めているときに打つを使う'},
    kKitae:    {name:'鍛え打ち', cost:1, type:'atk',  cls:'flash', job:'kaji', from:'kUtsu', minDan:6, desc:'7ダメージ 手札のカード1枚をこの戦闘中強化', hint:'このターン3枚目以降に打つを使う'},
    kMasamune: {name:'名刀',     cost:2, type:'atk',  cls:'upper', job:'kaji', from:'kKitae', minDan:6, desc:'22ダメージ 手札を全てこの戦闘中強化', hint:'強敵・ボス戦で鍛え打ちを使う'},
    kNijuu:    {name:'二重鍛え', cost:1, type:'def',   cls:'key', line:'daken', from:'kUrauchi', minDan:6, desc:'ブロック+8 次のターンにブロック+12', hint:'ブロック10以上で裏打ちを使う'},
    kHamon:    {name:'刃紋',     cost:0, type:'skill', cls:'key', line:'yakiire', from:'kTogi', minDan:6, desc:'手札の攻撃カードを全てこの戦闘中強化 1枚引く', hint:'このターン3枚目以降に研ぎを使う'},
    kRoban:    {name:'炉の番',   cost:1, type:'skill', cls:'key', line:'roshin', from:'kRokube', minDan:6, exhaust:true, desc:'余熱+5 マナ+1', hint:'余熱4以上で炉くべを使う'},
    // 解放で増えるカード
    kKanabou:  {name:'金砕棒',   cost:2, type:'atk',   cls:'sup', line:'daken',   lock:1, desc:'12ダメージ ブロック+6'},
    kAburi:    {name:'炙り',     cost:1, type:'skill', cls:'sup', line:'roshin',  lock:2, desc:'余熱+2 2枚引く'},
    kYoroiuchi:{name:'鎧打ち',   cost:2, type:'def',   cls:'sup', line:'daken',   lock:3, desc:'ブロック+16'},
    kTamahagane:{name:'玉鋼',    cost:1, type:'skill', cls:'sup', line:'yakiire', lock:4, exhaust:true, desc:'手札のカードを全てこの戦闘中強化'},
    kHiuchi:   {name:'火打ち',   cost:1, type:'atk',   cls:'sup', line:'roshin',  lock:5, desc:'8ダメージ 余熱+2'},
    // 協力プレイ
    kTeire:    {name:'手入れ',   cost:1, type:'def',   cls:'sup', job:'kaji', coop:true, desc:'全員にブロック+4 余熱+1'},
    kTateuchi: {name:'盾打ち',   cost:1, type:'def',   cls:'sup', job:'kaji', coop:true, ally:true, desc:'選んだ味方にブロック+10'},
  },
  upg: {
    kUtsu:'8ダメージ ブロック+4', kOotsuchi:'19ダメージ', kKanadoko:'ブロック+11', kTettsui:'8+ブロックの半分のダメージ（ブロックは減らない）', kUrauchi:'ブロック+7 次のターンにブロック+7',
    kYakiire:'手札のカード2枚をこの戦闘中強化 余熱+1 1枚引く', kTogi:'手札の攻撃カード1枚をこの戦闘中強化 1枚引く', kMeiuchi:'10ダメージ 手札の強化済みカード1枚につき+3', kTanren:'余熱+3 1枚引く',
    kFuigo:'余熱+4', kRokube:'手札のいちばん弱いカード1枚を廃棄し、余熱+3', kHibana:'敵全体に6ダメージ 余熱+1', kNettetsu:'ブロック+余熱×3 余熱を半分にする',
    kNidouchi:'7ダメージ×2 ブロック+4', kYakiba:'14ダメージ 余熱+2', kKyoutan:'10ダメージ×3 ブロック+8', kTengane:{cost:0}, kFueki:'ブロック+26 余熱+3',
    kMeitou:{cost:0}, kSenren:'強化済みのカード1枚につき7ダメージ（手札・山札・捨て札）', kGouka:'全員にブロック+余熱×3', kYoukai:'余熱×5のダメージ 余熱を全て使う',
    kHagane:'ブロック+14 余熱+1', kKitae:'10ダメージ 手札のカード1枚をこの戦闘中強化', kMasamune:'30ダメージ 手札を全てこの戦闘中強化', kNijuu:'ブロック+11 次のターンにブロック+16',
    kHamon:'手札の攻撃カードを全てこの戦闘中強化 2枚引く', kRoban:'余熱+7 マナ+1',
    kKanabou:'16ダメージ ブロック+8', kAburi:'余熱+3 2枚引く', kYoroiuchi:'ブロック+22', kTamahagane:{cost:0}, kHiuchi:'11ダメージ 余熱+2',
    kTeire:'全員にブロック+6 余熱+1', kTateuchi:'選んだ味方にブロック+14',
  },
  cond: {
    kNidouchi: pre => S.t.slash >= 2,
    kYakiba:   pre => (pre.netsu || 0) >= 3,
    kKyoutan:  pre => S.rank !== 'zako',
    kTengane:  pre => pre.block >= 15,
    kFueki:    pre => aura(),
    kMeitou:   pre => S.hand.length >= 4,
    kSenren:   pre => upCount() >= 4,
    kGouka:    pre => (pre.netsu || 0) >= 5,
    kYoukai:   pre => (pre.netsu || 0) >= 6,
    kHagane:   pre => aura(),
    kKitae:    pre => pre.played >= 2,
    kMasamune: pre => S.rank !== 'zako',
    kNijuu:    pre => pre.block >= 10,
    kHamon:    pre => pre.played >= 2,
    kRoban:    pre => (pre.netsu || 0) >= 4,
  },
  fx: {
    kUtsu:     u => { attack(u ? 8 : 5); gainBlock(u ? 4 : 3); },
    kOotsuchi: u => attack(u ? 19 : 14),
    kKanadoko: u => gainBlock(u ? 11 : 8),
    kTettsui:  u => attack((u ? 8 : 6) + Math.floor(S.P.block / 2)),
    kUrauchi:  u => { gainBlock(u ? 7 : 5); S.nextBlock = (S.nextBlock || 0) + (u ? 7 : 5); },
    kYakiire:  u => { temperHand(u ? 2 : 1); netsu(1); drawN(1); },
    kTogi:     u => { temperHand(1, d => d.type === 'atk'); if (u) drawN(1); },
    kMeiuchi:  u => attack((u ? 10 : 7) + 3 * S.hand.filter(c => CARDS[c.id].up).length),
    kTanren:   u => { netsu(u ? 3 : 2); drawN(1); },
    kFuigo:    u => netsu(u ? 4 : 3),
    kRokube:   u => { if (burnOne()) netsu(u ? 3 : 2); },
    kHibana:   u => { allEnemies((u ? 6 : 4) + bonusAtk()); netsu(1); },
    kNettetsu: u => { gainBlock((S.P.netsu || 0) * (u ? 3 : 2)); S.P.netsu = Math.floor((S.P.netsu || 0) / 2); },
    kNidouchi: u => { attack(u ? 7 : 5, 2); gainBlock(u ? 4 : 3); },
    kYakiba:   u => { attack(u ? 14 : 10); netsu(2); },
    kKyoutan:  u => { attack(u ? 10 : 8, 3); gainBlock(u ? 8 : 6); },
    kTengane:  () => { attack(S.P.block, 1, {noKamae:true}); quake(); },
    kFueki:    u => { gainBlock(u ? 26 : 20); netsu(u ? 3 : 2); },
    kMeitou:   () => { temperHand(99); netsu(2); quake(); },
    kSenren:   u => attack((u ? 7 : 5) * upCount()),
    kGouka:    u => { const v = (S.P.netsu || 0) * (u ? 3 : 2); eachMember(P => { P.block += v; }, '盾+' + v); },
    kYoukai:   u => { const v = (S.P.netsu || 0) * (u ? 5 : 4); S.P.netsu = 0; attack(v); quake(); },
    kHagane:   u => { gainBlock(u ? 14 : 10); netsu(1); },
    kKitae:    u => { attack(u ? 10 : 7); temperHand(1); },
    kMasamune: u => { attack(u ? 30 : 22); temperHand(99); quake(); },
    kNijuu:    u => { gainBlock(u ? 11 : 8); S.nextBlock = (S.nextBlock || 0) + (u ? 16 : 12); },
    kHamon:    u => { temperHand(99, d => d.type === 'atk'); drawN(u ? 2 : 1); },
    kRoban:    u => { netsu(u ? 7 : 5); S.mana += 1; },
    kKanabou:  u => { attack(u ? 16 : 12); gainBlock(u ? 8 : 6); },
    kAburi:    u => { netsu(u ? 3 : 2); drawN(2); },
    kYoroiuchi:u => gainBlock(u ? 22 : 16),
    kTamahagane:() => temperHand(99),
    kHiuchi:   u => { attack(u ? 11 : 8); netsu(2); },
    kTeire:    u => { eachMember(P => { P.block += u ? 6 : 4; }, '盾+' + (u ? 6 : 4)); netsu(1); },
    kTateuchi: u => blockAlly(u ? 14 : 10),
  },
  pay: {
    kTettsui: (P, d) => (d.up ? 8 : 6) + Math.floor(P.block / 2),
    kTengane: (P) => P.block,
    kYoukai:  (P, d) => (P.netsu || 0) * (d.up ? 5 : 4) - ((P.netsu || 0) < 4 ? 8 : 0),
    kSenren:  (P, d) => (d.up ? 7 : 5) * upCount(),
    kNettetsu:(P, d, ctx) => Math.min((P.netsu || 0) * (d.up ? 3 : 2), ctx.need + 3) * 1.1,
    kMeiuchi: (P, d) => (d.up ? 10 : 7) + 3 * S.hand.filter(c => CARDS[c.id].up).length,
  },
  grow: [/余熱|強化/],
  gloss: [['余熱', '鍛冶師の炉の熱。自分のターン開始時に、余熱と同じだけブロックを得て、余熱が1下がる（1ターン目は除く）。最大10。'],
          ['焼き入れ', '手札のカードを、この戦闘のあいだだけ強化版（＋）にする。デッキのカードは変わらない。']],
  chip: P => P.netsu ? `<span class="chip kamae">余熱 ${P.netsu}</span>` : '',
  row: (P, row) => P.netsu ? row('余熱', P.netsu, GL['余熱']) : '',
  snap: () => ({netsu: S.P.netsu || 0}),
  hooks: {
    battleStart: () => {
      if (S.style === 'daken') { S.P.block += 8; addLog('打ち手：ブロック+8'); }
      if (S.style === 'roshin') { netsu(3); addLog('火守：余熱+3'); }
    },
    turnStart: () => {
      if (S.P.netsu && S.turnNo > 1) { S.P.block += S.P.netsu; addLog(`余熱：ブロック+${S.P.netsu}`); S.P.netsu--; }
    },
  },
});

/* =========================================================
   博徒（ばくと）：丁半の当たりで跳ね、運を溜め、ツケで踏み倒す
   ========================================================= */
const UN_MAX = 5;
const un = n => { S.P.un = Math.max(0, Math.min(UN_MAX, (S.P.un || 0) + n)); };
const tsuke = n => { S.P.tsuke = Math.max(0, (S.P.tsuke || 0) + n); };
// 丁半：当たりの確率は60%＋運×10%（最大90%）
function roll(){
  let p = 0.6 + 0.1 * (S.P.un || 0) + (S.style === 'chouhan' ? 0.1 : 0);
  const hit = (S.t && S.t.ikasama) || Math.random() < Math.min(0.9, p);
  floatAt(areaEl(), hit ? '🎲 丁！ 当たり' : '🎲 半… 外れ', hit ? '#F7B500' : '#8fb7e6');
  if (hit) { S.t.hits = (S.t.hits || 0) + 1; se('coin', .4); }
  return hit;
}

addJob({
  key: 'bakuto',
  job: {name:'博徒', novice:'見習い博徒', seal:'博', color:['#7B3FA0','#B37AD0','#55267A'], hp:62, basic:'bHaru',
        desc:'丁半・役作・ツケの3系統。カードの多くは丁半で当たると強くなる。運を溜めるほど当たりやすく、ツケで今の力を前借りする。'},
  art: 'ally_bakuto',
  artPoses: ['attack','down','flash','guard','hit','idle'],
  fxJob: 'slash',
  lines: {
    chouhan: {label:'丁半', fx:'slash', style:{name:'丁半博打', passive:'丁半の当たる確率+10%。丁半の要（ピンゾロ・イカサマ）の閃き率×1.5', icon:'🎲'}},
    yaku:    {label:'役作', fx:'light', style:{name:'縁起者',   passive:'戦闘開始時に運+2。役作の要（役満・開運）の閃き率×1.5', icon:'🀄'}},
    tsukeL:  {label:'ツケ', fx:'shadow', style:{name:'踏み倒し屋', passive:'ツケで失うHPがさらに半分になる。ツケの要（大踏み倒し・徳政令）の閃き率×1.5', icon:'📜'}},
  },
  cards: {
    bHaru:     {name:'張る',     cost:1, type:'atk',   cls:'basic', job:'bakuto', desc:'5ダメージ 丁半：当たりならさらに5ダメージ'},
    // 丁半
    bChouhan:  {name:'丁半博打', cost:1, type:'atk',   cls:'sup', line:'chouhan', desc:'8ダメージ 当たりならもう1回'},
    bSaifuri:  {name:'賽振り',   cost:0, type:'skill', cls:'sup', line:'chouhan', desc:'当たりならマナ+1、外れなら1枚引く'},
    bTsubo:    {name:'壺振り',   cost:1, type:'def',   cls:'sup', line:'chouhan', desc:'ブロック+7 当たりならさらにブロック+6'},
    bKakekin:  {name:'掛け金',   cost:2, type:'atk',   cls:'sup', line:'chouhan', desc:'当たりなら22ダメージ、外れなら8ダメージ'},
    // 役作
    bEngi:     {name:'縁起担ぎ', cost:1, type:'skill', cls:'sup', line:'yaku', desc:'運+2'},
    bManekite: {name:'招き手',   cost:1, type:'skill', cls:'sup', line:'yaku', desc:'運+1 1枚引く'},
    bZorome:   {name:'ゾロ目狙い', cost:1, type:'atk', cls:'sup', line:'yaku', desc:'6ダメージ 運+1'},
    bGankake:  {name:'願掛け',   cost:1, type:'def',   cls:'sup', line:'yaku', desc:'ブロック+7 運+1'},
    // ツケ
    bFumitaoshi:{name:'踏み倒し', cost:0, type:'skill', cls:'sup', line:'tsukeL', desc:'マナ+2 ツケ+3'},
    bKariire:  {name:'借り入れ', cost:0, type:'skill', cls:'sup', line:'tsukeL', desc:'2枚引く ツケ+2'},
    bHensai:   {name:'返済',     cost:1, type:'def',   cls:'sup', line:'tsukeL', desc:'ツケを全て返し、返したツケ×2のブロック（最低ブロック+4）'},
    bOshitsuke:{name:'押し付け', cost:1, type:'atk',   cls:'sup', line:'tsukeL', desc:'5ダメージ 敵に呪+ツケ ツケを0にする'},
    // 閃き（基本技から）
    bNidanbari:{name:'二段張り', cost:1, type:'atk',  cls:'flash', job:'bakuto', from:'bHaru', desc:'4ダメージ×2 当たりなら×3', hint:'同じターンに2枚目以降の張るを使う'},
    bOome:     {name:'大目',     cost:1, type:'atk',  cls:'flash', job:'bakuto', from:'bHaru', desc:'10ダメージ 当たりなら運+2', hint:'運2以上で張るを使う'},
    bOobakuchi:{name:'大博打',   cost:2, type:'atk',  cls:'upper', job:'bakuto', from:'bNidanbari', desc:'18ダメージ 当たりなら2倍', hint:'強敵・ボス戦で二段張りを使う'},
    // 要の技
    bPinzoro:  {name:'ピンゾロ', cost:2, type:'atk',   cls:'key', line:'chouhan', from:'bChouhan', desc:'必ず当たり。12ダメージ×2 運+1', hint:'運3以上で丁半博打を使う'},
    bIkasama:  {name:'イカサマ', cost:0, type:'skill', cls:'key', line:'chouhan', from:'bSaifuri', exhaust:true, desc:'このターン、丁半は必ず当たる 1枚引く', hint:'運2以上で賽振りを使う'},
    bYakuman:  {name:'役満',     cost:2, type:'atk',   cls:'key', line:'yaku', from:'bZorome', desc:'運×7のダメージ 運を全て使う', hint:'運4以上でゾロ目狙いを使う'},
    bKaiun:    {name:'開運',     cost:1, type:'skill', cls:'key', line:'yaku', from:'bEngi', exhaust:true, desc:'運+4 2枚引く', hint:'運2以上で縁起担ぎを使う'},
    bOotaoshi: {name:'大踏み倒し', cost:2, type:'atk', cls:'key', line:'tsukeL', from:'bOshitsuke', desc:'ツケ×5のダメージ ツケを0にする', hint:'ツケ4以上で押し付けを使う'},
    bTokusei:  {name:'徳政令',   cost:1, type:'skill', cls:'key', line:'tsukeL', from:'bHensai', exhaust:true, desc:'ツケを0にし、消したツケと同じだけHP回復', hint:'ツケ5以上で返済を使う'},
    // 段位6から
    bTekkaba:  {name:'鉄火場',   cost:1, type:'def',  cls:'flash', job:'bakuto', from:'bHaru', minDan:6, desc:'ブロック+8 当たりならマナ+1', hint:'敵が力を溜めているときに張るを使う'},
    bDeme:     {name:'出目読み', cost:1, type:'atk',  cls:'flash', job:'bakuto', from:'bHaru', minDan:6, desc:'7ダメージ 運+1 1枚引く', hint:'このターン3枚目以降に張るを使う'},
    bTenka:    {name:'天下の大勝負', cost:2, type:'atk', cls:'upper', job:'bakuto', from:'bDeme', minDan:6, desc:'当たりなら40ダメージ、外れなら15ダメージ', hint:'強敵・ボス戦で出目読みを使う'},
    bDoban:    {name:'土壇場',   cost:1, type:'def',   cls:'key', line:'chouhan', from:'bTsubo', minDan:6, desc:'ブロック+12 当たりなら全員にブロック+6', hint:'HPが半分以下のときに壺振りを使う'},
    bFukunokami:{name:'福の神',  cost:1, type:'skill', cls:'key', line:'yaku', from:'bGankake', minDan:6, desc:'運+3 HP+5', hint:'運3以上で願掛けを使う'},
    bShakkin:  {name:'借金王',   cost:0, type:'skill', cls:'key', line:'tsukeL', from:'bKariire', minDan:6, exhaust:true, desc:'3枚引く マナ+2 ツケ+4', hint:'ツケ3以上で借り入れを使う'},
    // 解放で増えるカード
    bKobannage:{name:'小判投げ', cost:1, type:'atk',   cls:'sup', job:'bakuto',   lock:1, desc:'9ダメージ'},
    bHanafuda: {name:'花札',     cost:1, type:'skill', cls:'sup', line:'yaku',    lock:2, desc:'運+1 2枚引く'},
    bSugoroku: {name:'双六',     cost:1, type:'atk',   cls:'sup', line:'chouhan', lock:3, desc:'5ダメージ 当たりならあと2回'},
    bShichiya: {name:'質屋',     cost:1, type:'skill', cls:'sup', line:'tsukeL',  lock:4, desc:'ツケ-3 2枚引く'},
    bOoyama:   {name:'大山張り', cost:2, type:'atk',   cls:'sup', line:'chouhan', lock:5, desc:'当たりなら敵全体に15ダメージ、外れなら敵全体に5ダメージ'},
    // 協力プレイ
    bFurumai:  {name:'大盤振る舞い', cost:1, type:'def', cls:'sup', job:'bakuto', coop:true, desc:'全員にブロック+5 ツケ+1'},
    bKakegoe:  {name:'掛け声',   cost:1, type:'skill', cls:'sup', job:'bakuto', coop:true, desc:'当たりなら全員のHP+4、外れなら全員にブロック+4'},
  },
  upg: {
    bHaru:'8ダメージ 丁半：当たりならさらに8ダメージ', bChouhan:'11ダメージ 当たりならもう1回', bSaifuri:'当たりならマナ+1 1枚引く、外れなら2枚引く',
    bTsubo:'ブロック+10 当たりならさらにブロック+8', bKakekin:'当たりなら28ダメージ、外れなら11ダメージ',
    bEngi:'運+3', bManekite:'運+1 2枚引く', bZorome:'9ダメージ 運+1', bGankake:'ブロック+10 運+1',
    bFumitaoshi:'マナ+2 ツケ+2', bKariire:'3枚引く ツケ+2', bHensai:'ツケを全て返し、返したツケ×3のブロック（最低ブロック+6）', bOshitsuke:'8ダメージ 敵に呪+ツケ ツケを0にする',
    bNidanbari:'6ダメージ×2 当たりなら×3', bOome:'14ダメージ 当たりなら運+2', bOobakuchi:'24ダメージ 当たりなら2倍',
    bPinzoro:'必ず当たり。16ダメージ×2 運+1', bIkasama:'このターン、丁半は必ず当たる 2枚引く', bYakuman:'運×9のダメージ 運を全て使う', bKaiun:'運+5 2枚引く',
    bOotaoshi:'ツケ×6のダメージ ツケを0にする', bTokusei:{cost:0},
    bTekkaba:'ブロック+11 当たりならマナ+1', bDeme:'10ダメージ 運+1 1枚引く', bTenka:'当たりなら54ダメージ、外れなら20ダメージ',
    bDoban:'ブロック+16 当たりなら全員にブロック+8', bFukunokami:'運+4 HP+7', bShakkin:'4枚引く マナ+2 ツケ+4',
    bKobannage:'13ダメージ', bHanafuda:'運+2 2枚引く', bSugoroku:'7ダメージ 当たりならあと2回', bShichiya:'ツケ-5 2枚引く', bOoyama:'当たりなら敵全体に20ダメージ、外れなら敵全体に7ダメージ',
    bFurumai:'全員にブロック+7 ツケ+1', bKakegoe:'当たりなら全員のHP+6、外れなら全員にブロック+6',
  },
  cond: {
    bNidanbari: pre => S.t.slash >= 2,
    bOome:      pre => (pre.un || 0) >= 2,
    bOobakuchi: pre => S.rank !== 'zako',
    bPinzoro:   pre => (pre.un || 0) >= 3,
    bIkasama:   pre => (pre.un || 0) >= 2,
    bYakuman:   pre => (pre.un || 0) >= 4,
    bKaiun:     pre => (pre.un || 0) >= 2,
    bOotaoshi:  pre => (pre.tsuke || 0) >= 4,
    bTokusei:   pre => (pre.tsuke || 0) >= 5,
    bTekkaba:   pre => aura(),
    bDeme:      pre => pre.played >= 2,
    bTenka:     pre => S.rank !== 'zako',
    bDoban:     pre => pre.hp <= S.P.max * 0.5,
    bFukunokami:pre => (pre.un || 0) >= 3,
    bShakkin:   pre => (pre.tsuke || 0) >= 3,
  },
  fx: {
    bHaru:     u => { attack(u ? 8 : 5); if (roll()) attack(u ? 8 : 5); },
    bChouhan:  u => { attack(u ? 11 : 8); if (roll()) attack(u ? 11 : 8); },
    bSaifuri:  u => { if (roll()) { S.mana += 1; if (u) drawN(1); } else drawN(u ? 2 : 1); },
    bTsubo:    u => { gainBlock(u ? 10 : 7); if (roll()) gainBlock(u ? 8 : 6); },
    bKakekin:  u => attack(roll() ? (u ? 28 : 22) : (u ? 11 : 8)),
    bEngi:     u => un(u ? 3 : 2),
    bManekite: u => { un(1); drawN(u ? 2 : 1); },
    bZorome:   u => { attack(u ? 9 : 6); un(1); },
    bGankake:  u => { gainBlock(u ? 10 : 7); un(1); },
    bFumitaoshi:u => { S.mana += 2; tsuke(u ? 2 : 3); },
    bKariire:  u => { drawN(u ? 3 : 2); tsuke(2); },
    bHensai:   u => { const t = S.P.tsuke || 0; S.P.tsuke = 0; gainBlock(Math.max(u ? 6 : 4, t * (u ? 3 : 2))); },
    bOshitsuke:u => { attack(u ? 8 : 5); const t = S.P.tsuke || 0; if (t) curse(t); S.P.tsuke = 0; },
    bNidanbari:u => attack(u ? 6 : 4, roll() ? 3 : 2),
    bOome:     u => { attack(u ? 14 : 10); if (roll()) un(2); },
    bOobakuchi:u => { const v = u ? 24 : 18; attack(roll() ? v * 2 : v); quake(); },
    bPinzoro:  u => { floatAt(areaEl(), '🎲 ピンゾロ！', '#F7B500'); attack(u ? 16 : 12, 2); un(1); quake(); },
    bIkasama:  u => { S.t.ikasama = true; drawN(u ? 2 : 1); addLog('イカサマ：このターンの丁半は必ず当たる'); },
    bYakuman:  u => { const v = (S.P.un || 0) * (u ? 9 : 7); S.P.un = 0; attack(v); quake(); },
    bKaiun:    u => { un(u ? 5 : 4); drawN(2); },
    bOotaoshi: u => { const v = (S.P.tsuke || 0) * (u ? 6 : 5); S.P.tsuke = 0; attack(v); quake(); },
    bTokusei:  () => { const t = S.P.tsuke || 0; S.P.tsuke = 0; heal(t); },
    bTekkaba:  u => { gainBlock(u ? 11 : 8); if (roll()) S.mana += 1; },
    bDeme:     u => { attack(u ? 10 : 7); un(1); drawN(1); },
    bTenka:    u => { attack(roll() ? (u ? 54 : 40) : (u ? 20 : 15)); quake(); },
    bDoban:    u => { gainBlock(u ? 16 : 12); if (roll()) eachMember(P => { P.block += u ? 8 : 6; }, '盾+' + (u ? 8 : 6)); },
    bFukunokami:u => { un(u ? 4 : 3); heal(u ? 7 : 5); },
    bShakkin:  u => { drawN(u ? 4 : 3); S.mana += 2; tsuke(4); },
    bKobannage:u => attack(u ? 13 : 9),
    bHanafuda: u => { un(u ? 2 : 1); drawN(2); },
    bSugoroku: u => attack(u ? 7 : 5, roll() ? 3 : 1),
    bShichiya: u => { tsuke(u ? -5 : -3); drawN(2); },
    bOoyama:   u => { const h = roll(); allEnemies((h ? (u ? 20 : 15) : (u ? 7 : 5)) + bonusAtk()); },
    bFurumai:  u => { eachMember(P => { P.block += u ? 7 : 5; }, '盾+' + (u ? 7 : 5)); tsuke(1); },
    bKakegoe:  u => { if (roll()) eachMember(P => { P.hp = Math.min(P.max, P.hp + (u ? 6 : 4)); }, '+' + (u ? 6 : 4)); else eachMember(P => { P.block += u ? 6 : 4; }, '盾+' + (u ? 6 : 4)); },
  },
  pay: {
    bYakuman:  (P, d) => (P.un || 0) * (d.up ? 9 : 7) - ((P.un || 0) < 3 ? 8 : 0),
    bOotaoshi: (P, d) => (P.tsuke || 0) * (d.up ? 6 : 5),
    bHensai:   (P, d, ctx) => Math.min(Math.max(d.up ? 6 : 4, (P.tsuke || 0) * (d.up ? 3 : 2)), ctx.need + 4) + (P.tsuke || 0),
    bTokusei:  (P) => (P.tsuke || 0) * (P.hp < P.max * 0.6 ? 1.5 : 0.6),
    bKakekin:  (P, d) => ((d.up ? 28 : 22) + (d.up ? 11 : 8)) / 2 + (P.un || 0) * 2,
    bFumitaoshi:(P) => (P.tsuke || 0) >= 6 || P.hp < P.max * 0.3 ? 0 : 5,
  },
  grow: [/運/],
  gloss: [['丁半', '博徒のカードの多くは、使うと丁半を振る。当たる確率は60%で、運1につき+10%（最大90%）。'],
          ['運', '博徒の縁起。丁半が当たりやすくなる。役満などで使う。最大5。'],
          ['ツケ', '前借りした分の払い。自分のターン終了時、ツケの半分だけHPを失い（ブロック無視・HP1で止まる）、ツケが半分になる。']],
  chip: P => (P.un ? `<span class="chip kamae">運 ${P.un}</span>` : '') + (P.tsuke ? `<span class="chip cnt">ツケ ${P.tsuke}</span>` : ''),
  row: (P, row) => (P.un ? row('運', P.un, GL['運']) : '') + (P.tsuke ? row('ツケ', P.tsuke, GL['ツケ']) : ''),
  snap: () => ({un: S.P.un || 0, tsuke: S.P.tsuke || 0}),
  hooks: {
    battleStart: () => { if (S.style === 'yaku') { un(2); addLog('縁起者：運+2'); } },
    turnEnd: async () => {
      const t = S.P.tsuke || 0; if (!t) return;
      const lose = S.style === 'tsukeL' ? Math.ceil(t / 4) : Math.ceil(t / 2);
      loseHp(lose); addLog(`ツケの取り立て：HP-${lose}`); S.P.tsuke = Math.floor(t / 2);
      render(); await sleep(160);
    },
  },
});

/* =========================================================
   からくり師：人形と仕掛けを置き、改造で育てて自動で戦わせる
   ========================================================= */
const KR = {gear:10, deku:4, tekko:3, wana:8, kaizo:5};
const kr = (k, n) => { S.P[k] = Math.max(0, Math.min(KR[k], (S.P[k] || 0) + n)); };
const dekuDmg = () => 5 + 2 * (S.P.kaizo || 0);
const tekkoBlk = () => 5 + 2 * (S.P.kaizo || 0);
const wanaDmg = () => 6 + 2 * (S.P.kaizo || 0);
async function dekuAttack(times = 1){
  for (let r = 0; r < times; r++) for (let k = 0; k < (S.P.deku || 0); k++) { if (!S || S.over || !tgt()) return; rawEnemy(dekuDmg()); render(); await sleep(120); if (!S || S.over) return; }
}
// 仕掛け：敵が攻撃してきたら、その敵に先にダメージを与える（1回で1つ使う）
const _enemyAct = enemyAct;
enemyAct = async function(e, opt = {}){
  const it = intentOf(e);
  if (it.k === 'atk' && (S.P.wana || 0) > 0 && e.hp > 0) {
    S.P.wana--; rawEnemy(wanaDmg(), e); addLog(`仕掛けが作動！ ${eName(e)}に${wanaDmg()}ダメージ`, 'flashTxt'); render(); await sleep(200);
    if (e.hp <= 0) return;
  }
  return _enemyAct(e, opt);
};

addJob({
  key: 'karakuri',
  job: {name:'からくり師', novice:'見習いからくり師', seal:'機', color:['#2F7F86','#62B5BA','#1E5A60'], hp:58, basic:'rHari',
        desc:'人形・仕掛け・改造の3系統。戦闘開始時に木偶を1体連れている。木偶はターン終了時に攻撃し、鉄甲は毎ターンブロックをくれる。仕掛けは敵の攻撃に反撃する。改造で全部が強くなる。'},
  art: 'ally_karakuri',
  artPoses: ['attack','down','flash','guard','hit','idle'],
  fxJob: 'seal',
  lines: {
    ningyo:  {label:'人形',   fx:'paper', style:{name:'人形遣い', passive:'戦闘開始時に木偶+1。人形の要（百鬼夜行・鉄甲兵団）の閃き率×1.5', icon:'🎎'}},
    shikake: {label:'仕掛け', fx:'seal',  style:{name:'罠師',     passive:'戦闘開始時に仕掛け+2。仕掛けの要（千手落とし・連動機構）の閃き率×1.5', icon:'🪤'}},
    kaizo:   {label:'改造',   fx:'light', style:{name:'機巧師',   passive:'戦闘開始時に歯車+3。改造の要（極ノ型・大絡繰）の閃き率×1.5', icon:'⚙️'}},
  },
  cards: {
    rHari:     {name:'仕込み針', cost:1, type:'atk',   cls:'basic', job:'karakuri', desc:'6ダメージ 歯車+1'},
    // 人形
    rDeku:     {name:'木偶作り', cost:1, type:'skill', cls:'sup', line:'ningyo', desc:'木偶+1（ターン終了時に攻撃）'},
    rTekko:    {name:'鉄甲人形', cost:1, type:'skill', cls:'sup', line:'ningyo', desc:'鉄甲+1（ターン開始時にブロック）'},
    rKarasu:   {name:'鴉人形',   cost:1, type:'atk',   cls:'sup', line:'ningyo', desc:'6ダメージ 木偶がいれば1枚引く'},
    rKumite:   {name:'組手',     cost:1, type:'def',   cls:'sup', line:'ningyo', desc:'ブロック+5 人形1体につきブロック+2'},
    // 仕掛け
    rOtoshi:   {name:'落とし穴', cost:1, type:'skill', cls:'sup', line:'shikake', desc:'仕掛け+2'},
    rAmi:      {name:'絡繰網',   cost:1, type:'def',   cls:'sup', line:'shikake', desc:'ブロック+6 仕掛け+1'},
    rBakuha:   {name:'爆破',     cost:1, type:'atk',   cls:'sup', line:'shikake', desc:'仕掛けを全て起動し、1つにつき敵全体に4ダメージ（最低1回）'},
    rNaruko:   {name:'鳴子',     cost:0, type:'skill', cls:'sup', line:'shikake', desc:'仕掛け+1 1枚引く'},
    // 改造
    rAtsume:   {name:'歯車集め', cost:0, type:'skill', cls:'sup', line:'kaizo', desc:'歯車+2'},
    rKaizo:    {name:'改造',     cost:1, type:'skill', cls:'sup', line:'kaizo', desc:'歯車を3使い、改造+1（足りなければ歯車+2）'},
    rNijuu:    {name:'二重歯車', cost:1, type:'skill', cls:'sup', line:'kaizo', desc:'このターン終了時、木偶がもう一度攻撃する 歯車+1'},
    rSeibi:    {name:'整備',     cost:1, type:'def',   cls:'sup', line:'kaizo', desc:'ブロック+6 歯車+1'},
    // 閃き（基本技から）
    rRenbari:  {name:'連射針',   cost:1, type:'atk',  cls:'flash', job:'karakuri', from:'rHari', desc:'4ダメージ×2 歯車+1', hint:'同じターンに2枚目以降の仕込み針を使う'},
    rDokubari: {name:'毒針',     cost:1, type:'atk',  cls:'flash', job:'karakuri', from:'rHari', desc:'6ダメージ 毒3 歯車+1', hint:'歯車3以上で仕込み針を使う'},
    rSenbon:   {name:'千本針',   cost:2, type:'atk',  cls:'upper', job:'karakuri', from:'rRenbari', desc:'3ダメージ×6 歯車+2', hint:'強敵・ボス戦で連射針を使う'},
    // 要の技
    rHyakki:   {name:'絡繰・百鬼夜行', cost:1, type:'atk', cls:'key', line:'ningyo', from:'rDeku', desc:'木偶+1 すべての木偶が今すぐ2回攻撃', hint:'木偶2体以上で木偶作りを使う'},
    rHeidan:   {name:'鉄甲兵団', cost:1, type:'def',   cls:'key', line:'ningyo', from:'rTekko', desc:'鉄甲1体につきブロック+8', hint:'鉄甲2体以上で鉄甲人形を使う'},
    rSenju:    {name:'千手落とし', cost:2, type:'atk', cls:'key', line:'shikake', from:'rBakuha', desc:'仕掛けを全て起動し、1つにつき敵全体に8ダメージ', hint:'仕掛け3以上で爆破を使う'},
    rRendou:   {name:'連動機構', cost:1, type:'skill', cls:'key', line:'shikake', from:'rOtoshi', desc:'仕掛けを2倍（最大8）', hint:'仕掛け2以上で落とし穴を使う'},
    rKiwame:   {name:'極ノ型',   cost:1, type:'skill', cls:'key', line:'kaizo', from:'rKaizo', exhaust:true, desc:'改造+2', hint:'歯車5以上で改造を使う'},
    rOokarakuri:{name:'大絡繰',  cost:2, type:'atk',   cls:'key', line:'kaizo', from:'rAtsume', desc:'歯車×4のダメージ 歯車を全て使う', hint:'歯車6以上で歯車集めを使う'},
    // 段位6から
    rKasa:     {name:'仕込み傘', cost:1, type:'def',  cls:'flash', job:'karakuri', from:'rHari', minDan:6, desc:'ブロック+8 仕掛け+1', hint:'敵が力を溜めているときに仕込み針を使う'},
    rKuroko:   {name:'黒子',     cost:1, type:'atk',  cls:'flash', job:'karakuri', from:'rHari', minDan:6, desc:'6ダメージ 木偶+1', hint:'このターン3枚目以降に仕込み針を使う'},
    rTaishou:  {name:'機巧大将', cost:2, type:'skill', cls:'upper', job:'karakuri', from:'rKuroko', minDan:6, desc:'木偶+2 鉄甲+1', hint:'強敵・ボス戦で黒子を使う'},
    rMamori:   {name:'守り人形', cost:1, type:'def',   cls:'key', line:'ningyo', from:'rKumite', minDan:6, desc:'人形1体につきブロック+5', hint:'人形3体以上で組手を使う'},
    rAmiage:   {name:'網掛け',   cost:1, type:'def',   cls:'key', line:'shikake', from:'rAmi', minDan:6, desc:'ブロック+10 仕掛け+3', hint:'HPが半分以下のときに絡繰網を使う'},
    rTensai:   {name:'天才機巧', cost:0, type:'skill', cls:'key', line:'kaizo', from:'rSeibi', minDan:6, exhaust:true, desc:'歯車+5 改造+1', hint:'歯車4以上で整備を使う'},
    // 解放で増えるカード
    rSanpou:   {name:'三方砲',   cost:1, type:'atk',   cls:'sup', job:'karakuri', lock:1, desc:'敵全体に5ダメージ'},
    rZenmai:   {name:'ぜんまい', cost:1, type:'skill', cls:'sup', line:'kaizo',   lock:2, desc:'歯車+2 2枚引く'},
    rYashiki:  {name:'からくり屋敷', cost:1, type:'def', cls:'sup', line:'shikake', lock:3, desc:'ブロック+8 仕掛け+2'},
    rOoningyo: {name:'大人形',   cost:2, type:'skill', cls:'sup', line:'ningyo',  lock:4, desc:'木偶+2'},
    rTanegashima:{name:'種子島', cost:2, type:'atk',   cls:'sup', job:'karakuri', lock:5, desc:'20ダメージ 歯車+1'},
    // 協力プレイ
    rGoei:     {name:'護衛人形', cost:1, type:'def',   cls:'sup', job:'karakuri', coop:true, desc:'全員にブロック+4 鉄甲+1'},
    rKyoudou:  {name:'協同機構', cost:1, type:'def',   cls:'sup', job:'karakuri', coop:true, desc:'全員にブロック+3 仕掛け+2'},
  },
  upg: {
    rHari:'9ダメージ 歯車+1', rDeku:'木偶+1 歯車+1（ターン終了時に攻撃）', rTekko:'鉄甲+1 ブロック+4（ターン開始時にブロック）', rKarasu:'9ダメージ 木偶がいれば1枚引く', rKumite:'ブロック+7 人形1体につきブロック+3',
    rOtoshi:'仕掛け+3', rAmi:'ブロック+9 仕掛け+1', rBakuha:'仕掛けを全て起動し、1つにつき敵全体に6ダメージ（最低1回）', rNaruko:'仕掛け+1 2枚引く',
    rAtsume:'歯車+3', rKaizo:{cost:0}, rNijuu:'このターン終了時、木偶がもう一度攻撃する 歯車+2', rSeibi:'ブロック+9 歯車+1',
    rRenbari:'6ダメージ×2 歯車+1', rDokubari:'9ダメージ 毒4 歯車+1', rSenbon:'4ダメージ×6 歯車+2', rHyakki:{cost:0}, rHeidan:'鉄甲1体につきブロック+11',
    rSenju:'仕掛けを全て起動し、1つにつき敵全体に11ダメージ', rRendou:{cost:0}, rKiwame:'改造+3', rOokarakuri:'歯車×5のダメージ 歯車を全て使う',
    rKasa:'ブロック+11 仕掛け+1', rKuroko:'9ダメージ 木偶+1', rTaishou:'木偶+2 鉄甲+2', rMamori:'人形1体につきブロック+7', rAmiage:'ブロック+14 仕掛け+3', rTensai:'歯車+7 改造+1',
    rSanpou:'敵全体に7ダメージ', rZenmai:'歯車+3 2枚引く', rYashiki:'ブロック+11 仕掛け+2', rOoningyo:{cost:1}, rTanegashima:'27ダメージ 歯車+1',
    rGoei:'全員にブロック+6 鉄甲+1', rKyoudou:'全員にブロック+5 仕掛け+2',
  },
  cond: {
    rRenbari:  pre => S.t.slash >= 2,
    rDokubari: pre => (pre.gear || 0) >= 3,
    rSenbon:   pre => S.rank !== 'zako',
    rHyakki:   pre => (pre.deku || 0) >= 2,
    rHeidan:   pre => (pre.tekko || 0) >= 2,
    rSenju:    pre => (pre.wana || 0) >= 3,
    rRendou:   pre => (pre.wana || 0) >= 2,
    rKiwame:   pre => (pre.gear || 0) >= 5,
    rOokarakuri:pre => (pre.gear || 0) >= 6,
    rKasa:     pre => aura(),
    rKuroko:   pre => pre.played >= 2,
    rTaishou:  pre => S.rank !== 'zako',
    rMamori:   pre => (pre.deku || 0) + (pre.tekko || 0) >= 3,
    rAmiage:   pre => pre.hp <= S.P.max * 0.5,
    rTensai:   pre => (pre.gear || 0) >= 4,
  },
  fx: {
    rHari:     u => { attack(u ? 9 : 6); kr('gear', 1); },
    rDeku:     u => { kr('deku', 1); if (u) kr('gear', 1); },
    rTekko:    u => { kr('tekko', 1); if (u) gainBlock(4); },
    rKarasu:   u => { attack(u ? 9 : 6); if (S.P.deku) drawN(1); },
    rKumite:   u => gainBlock((u ? 7 : 5) + ((S.P.deku || 0) + (S.P.tekko || 0)) * (u ? 3 : 2)),
    rOtoshi:   u => kr('wana', u ? 3 : 2),
    rAmi:      u => { gainBlock(u ? 9 : 6); kr('wana', 1); },
    rBakuha:   u => { const n = Math.max(1, S.P.wana || 0); S.P.wana = 0; for (let k = 0; k < n; k++) allEnemies((u ? 6 : 4) + 2 * (S.P.kaizo || 0)); },
    rNaruko:   u => { kr('wana', 1); drawN(u ? 2 : 1); },
    rAtsume:   u => kr('gear', u ? 3 : 2),
    rKaizo:    () => { if ((S.P.gear || 0) >= 3) { S.P.gear -= 3; kr('kaizo', 1); floatAt(areaEl(), '改造+1', '#62B5BA'); } else kr('gear', 2); },
    rNijuu:    u => { S.t.dekuTwice = true; kr('gear', u ? 2 : 1); },
    rSeibi:    u => { gainBlock(u ? 9 : 6); kr('gear', 1); },
    rRenbari:  u => { attack(u ? 6 : 4, 2); kr('gear', 1); },
    rDokubari: u => { attack(u ? 9 : 6); poison(u ? 4 : 3); kr('gear', 1); },
    rSenbon:   u => { attack(u ? 4 : 3, 6); kr('gear', 2); },
    rHyakki:   () => { kr('deku', 1); for (let r = 0; r < 2; r++) for (let k = 0; k < S.P.deku; k++) if (tgt()) rawEnemy(dekuDmg()); quake(); },
    rHeidan:   u => gainBlock((S.P.tekko || 0) * (u ? 11 : 8)),
    rSenju:    u => { const n = S.P.wana || 0; S.P.wana = 0; for (let k = 0; k < n; k++) allEnemies((u ? 11 : 8) + 2 * (S.P.kaizo || 0)); quake(); },
    rRendou:   () => { S.P.wana = Math.min(KR.wana, (S.P.wana || 0) * 2); },
    rKiwame:   u => kr('kaizo', u ? 3 : 2),
    rOokarakuri:u => { const v = (S.P.gear || 0) * (u ? 5 : 4); S.P.gear = 0; attack(v); quake(); },
    rKasa:     u => { gainBlock(u ? 11 : 8); kr('wana', 1); },
    rKuroko:   u => { attack(u ? 9 : 6); kr('deku', 1); },
    rTaishou:  u => { kr('deku', 2); kr('tekko', u ? 2 : 1); },
    rMamori:   u => gainBlock(((S.P.deku || 0) + (S.P.tekko || 0)) * (u ? 7 : 5)),
    rAmiage:   u => { gainBlock(u ? 14 : 10); kr('wana', 3); },
    rTensai:   u => { kr('gear', u ? 7 : 5); kr('kaizo', 1); },
    rSanpou:   u => allEnemies((u ? 7 : 5) + bonusAtk()),
    rZenmai:   u => { kr('gear', u ? 3 : 2); drawN(2); },
    rYashiki:  u => { gainBlock(u ? 11 : 8); kr('wana', 2); },
    rOoningyo: () => kr('deku', 2),
    rTanegashima:u => { attack(u ? 27 : 20); kr('gear', 1); },
    rGoei:     u => { eachMember(P => { P.block += u ? 6 : 4; }, '盾+' + (u ? 6 : 4)); kr('tekko', 1); },
    rKyoudou:  u => { eachMember(P => { P.block += u ? 5 : 3; }, '盾+' + (u ? 5 : 3)); kr('wana', 2); },
  },
  pay: {
    rBakuha:     (P, d, ctx) => Math.max(1, P.wana || 0) * ((d.up ? 6 : 4) + 2 * (P.kaizo || 0)) * ctx.n - ((P.wana || 0) < 2 ? 4 : 0),
    rSenju:      (P, d, ctx) => (P.wana || 0) * ((d.up ? 11 : 8) + 2 * (P.kaizo || 0)) * ctx.n,
    rOokarakuri: (P, d) => (P.gear || 0) * (d.up ? 5 : 4) - ((P.gear || 0) < 5 ? 8 : 0),
    rKaizo:      (P) => (P.gear || 0) >= 3 ? 6 + (P.deku || 0) * 2 + (P.tekko || 0) : 3,
    rHeidan:     (P, d, ctx) => Math.min((P.tekko || 0) * (d.up ? 11 : 8), ctx.need + 4),
    rMamori:     (P, d, ctx) => Math.min(((P.deku || 0) + (P.tekko || 0)) * (d.up ? 7 : 5), ctx.need + 4),
  },
  grow: [/木偶|鉄甲|仕掛け|改造|歯車/],
  gloss: [['木偶', 'からくり師の攻撃人形。自分のターン終了時に、1体につき5ダメージ（改造1につき+2）。最大4体。'],
          ['鉄甲', 'からくり師の守り人形。自分のターン開始時に、1体につきブロック+5（改造1につき+2）。最大3体。'],
          ['仕掛け', '敵が攻撃してきたとき、その敵に先に6ダメージ（改造1につき+2）。1回の攻撃で1つ使う。最大8。'],
          ['改造', '人形と仕掛けの強さが上がる。最大5。'],
          ['歯車', 'からくり師の部品。改造や大絡繰で使う。最大10。']],
  chip: P => ['deku','tekko','wana','kaizo','gear'].map(k => P[k] ? `<span class="chip kamae">${{deku:'木偶',tekko:'鉄甲',wana:'仕掛け',kaizo:'改造',gear:'歯車'}[k]} ${P[k]}</span>` : '').join(''),
  row: (P, row) => [['deku','木偶'],['tekko','鉄甲'],['wana','仕掛け'],['kaizo','改造'],['gear','歯車']].map(([k, n]) => P[k] ? row(n, P[k], GL[n]) : '').join(''),
  snap: () => ({gear: S.P.gear || 0, deku: S.P.deku || 0, tekko: S.P.tekko || 0, wana: S.P.wana || 0, kaizo: S.P.kaizo || 0}),
  hooks: {
    battleStart: () => {
      if (curMemberJob() === 'karakuri') kr('deku', 1);
      if (S.style === 'ningyo') { kr('deku', 1); addLog('人形遣い：木偶+1'); }
      if (S.style === 'shikake') { kr('wana', 2); addLog('罠師：仕掛け+2'); }
      if (S.style === 'kaizo') { kr('gear', 3); addLog('機巧師：歯車+3'); }
    },
    turnStart: () => { if (S.P.tekko) { S.P.block += S.P.tekko * tekkoBlk(); addLog(`鉄甲：ブロック+${S.P.tekko * tekkoBlk()}`); } },
    turnEnd: async () => {
      if (!S.P.deku) return;
      await dekuAttack(S.t && S.t.dekuTwice ? 2 : 1);
      if (!S || S.over) return;
      addLog(`${S.cur ? S.party[S.cur].name + 'の' : ''}木偶${S.P.deku}体が攻撃した`);
    },
  },
});

})();
