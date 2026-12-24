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

})();
