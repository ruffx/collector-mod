export const GEAR_SPRITES = {
  beanie:  { pal: { k:'#1e2022', d:'#2c3136', l:'#485159', t:'#a87b3e' }, pat: ['....kkkk....','...kddddk...','..kddllldk..','..kddddddk..','.kddddddddk.','.kdkdkdkdkk.','.kkttkkkkkk.','.kkkkkkkkkk.'] },
  cap:     { pal: { b:'#1b1a18', r:'#9c362a', d:'#2b2824', g:'#e8c468' }, pat: ['...bbbbb....','..bdddddb...','.bddggdddb..','.bdddddddb..','.brrrrrrrbb.','brrrrrrrrrbb','bbbbbbbbbbbb'] },
  zip:     { pal: { b:'#161616', d:'#242426', z:'#c4baa2', r:'#0b0b0a' }, pat: ['..rr.zz.rr..','.bdddzzdddb.','bddddzzddddb','bd.ddzzdd.db','bd.ddzzdd.db','bd.ddzzdd.db','...ddzzdd...','...bbzzbb...'] },
  puffer:  { pal: { o:'#8f3f22', l:'#b85a28', d:'#5e2915', k:'#1b1916' }, pat: ['..kk.ll.kk..','.koollllokk.','kooolllloook','kdddkkkkdddk','kooolllloook','kdddkkkkdddk','..ooddddoo..','..kkkkkkkk..'] },
  chain:   { pal: { g:'#c9a43b', l:'#f0d878', d:'#7a5c1d' }, pat: ['.gg......gg.','g..g....g..g','.g..g..g..g.','..g..gg..g..','...gllllg...','...glgglg...','...gllllg...','....dddd....'] },
  dogtag:  { pal: { s:'#a8aeb5', d:'#5c6269', l:'#e2e6eb' }, pat: ['...s....s...','....s..s....','.....ss.....','...slllls...','...slssls...','...sdddds...','...ssddss...','....ssss....'] },
  gshock:  { pal: { k:'#1c1e1d', d:'#2c302e', g:'#6eb59e', r:'#9c362a' }, pat: ['....kkkk....','....kddk....','...kddddk...','..kdggggdk..','..kdgkkgrk..','...kddddk...','....kddk....','....kkkk....'] },
  gold:    { pal: { g:'#c9a43b', l:'#f0d878', d:'#7a5c1d', w:'#141311' }, pat: ['....gggg....','....gllg....','...gddddg...','..glwwwwlg..','..glwllwlg..','...gddddg...','....gllg....','....gggg....'] },
  cargo:   { pal: { c:'#4f4832', d:'#363122', l:'#696043', b:'#1c1a15' }, pat: ['..bbbbbbbb..','..cccccccc..','..ccc..ccc..','.clcc..cclc.','.clcc..cclc.','..cdd..ddc..','..ccc..ccc..','..bbb..bbb..'] },
  tracks:  { pal: { k:'#181a1c', w:'#ece5d0', b:'#292d30' }, pat: ['..kkkkkkkk..','..wkkkkkkw..','..wkb..bkw..','..wkk..kkw..','..wkk..kkw..','..wkb..bkw..','..wkk..kkw..','..wbb..bbw..'] },
  dunks:   { pal: { w:'#e8e2d5', r:'#9c362a', k:'#1b1a18', s:'#c4baa2' }, pat: ['....rrrr....','....rwwr....','...rrwwrr...','..rwwwwwwr..','.krwrrrrwrk.','kwwwwwwwwwwk','kssssssssssk'] },
  runners: { pal: { g:'#6eb59e', d:'#2b4a40', w:'#ece5d0', k:'#161817' }, pat: ['....gggg....','...gddddg...','..ggwwwwgg..','.kggddddggk.','kggggggggggk','kwwwwwwwwwwk','kddddddddddk'] },
};

export const SPRITES_DEF = {
  hero_sub:  { sc: 3, pal: { k:'#1b2422', h:'#0e1110', s:'#8c6647', e:'#0b0b0a', G:'#6eb59e', c:'#e2d8b8', j:'#1e2826', z:'#5a635e', p:'#191b1a', b:'#f0efe9', r:'#6eb59e' }, pat: ['..kkkkkkkk..','.kkkkkkkkkk.','.khsssssshk.','.khsesesshk.','..kssssssk..','..jjcjjcjj..','.jjjjccjjjj.','.jjjczzcjjj.','.jjjjzzjjjj.','.hjGjjjjGjh.','..jjzzzzjj..','..ppp..ppp..','..ppp..ppp..','.bbrb..brbb.'] },
  hero_tag:  { sc: 3, pal: { k:'#2e241b', h:'#c97b38', s:'#b08460', e:'#0b0b0a', R:'#8f2d24', j:'#241f1c', z:'#a87b3e', c:'#e8c468', p:'#22262b', b:'#e8e2d5', r:'#c97b38' }, pat: ['..kkkkkkkk..','.kkhhhhhhkk.','...ssssss...','...sesses...','...sRRsss...','..jjcjjcjj..','.jjjjccjjjj.','.jjjjzzjjjj.','.jjjjzzjjjj.','.jjjzzzzjjj.','..jjjjjjjj..','..ppp..ppp..','..ppp..ppp..','.bbrb..brbb.'] },
  hero_rush: { sc: 3, pal: { k:'#141414', h:'#c9a43b', s:'#9a7150', e:'#090908', j:'#1f1d18', z:'#d4b24e', c:'#ece5d0', p:'#1b1d1c', b:'#c9a43b', r:'#f0efe9' }, pat: ['..kkkkkkkk..','.kkkkkkkkkk.','..kssssssk..','..ksessesk..','...ssssss...','..hjcjjcjh..','.jjjjccjjjj.','.hjjjzzjjjh.','.jjjjzzjjjj.','..jjjjjjjj..','..ppp..ppp..','..pzp..pzp..','..ppp..ppp..','.brrb..brrb.'] },
  hero_tape: { sc: 3, pal: { k:'#292118', h:'#b58442', s:'#7d593c', e:'#090908', j:'#2f3526', z:'#b58442', c:'#f0d890', p:'#2b241d', b:'#f0efe9', r:'#b58442' }, pat: ['..kkkkkkkk..','.khhhhhhhhk.','..ssssssss..','..sesseses..','...ssssss...','..jjcjjcjj..','.jjjjccjjjj.','.jjjczzcjjj.','.jjjjzzjjjj.','.jjhjjjjhjj.','..jjjjjjjj..','..ppp..ppp..','..pzp..pzp..','.bbrb..brbb.'] },
  enemy_runner:   { sc: 3, pal: { h:'#1b1a18', s:'#9a7a58', e:'#090908', j:'#24221e', R:'#9c362a', L:'#6d7c52', p:'#171614' }, pat: ['....hhhh....','...hhhhhh...','...hssssh...','...hseseh...','....ssss....','...jjjjjj...','..jjjjjjjj..','...jjjjjj...','....jjjj....','...pp..pp...','..RL....LR..'] },
  enemy_bruiser:  { sc: 3, pal: { c:'#9e5324', d:'#592b12', e:'#090908', k:'#171614', j:'#2e2a23', p:'#1f1e1b' }, pat: ['....ccccc....','...ccccccc...','...ccceecc...','...ddddddd...','.kkkkkkkkkkk.','kkkkkkkkkkkkk','kkjjjjjjjjjkk','.kjjjjjjjjjk.','..kjjjjjjjk..','...pp...pp...','...pp...pp...'] },
  enemy_spitter:  { sc: 3, pal: { h:'#272e20', s:'#7d8f62', e:'#090908', g:'#7b9146', y:'#9ca852', j:'#1e2418', p:'#181c14' }, pat: ['...hhhhhh...','..hhhhhhhh..','..hssssssh..','..hsesesh...','.yyhgggggh..','.yyhgggggh..','.yyjjjjjjj..','..jjjjjjjj..','...pp..pp...','...pp..pp...'] },
  enemy_screamer: { sc: 3, pal: { b:'#b85a28', h:'#211e1b', m:'#b8b098', e:'#9c362a', g:'#695e49', p:'#1b1916' }, pat: ['....bbbb....','...hhhhhh...','..hhmmmmhh..','..hmeeeemh..','...mmmmmm...','..gggggggg..','.ggggggggmm.','..gggggggg..','...pp..pp...'] },
  boss_gatekeeper:   { sc: 4, pal: { k:'#141311', w:'#874622', o:'#b85a28', m:'#9c421d', j:'#29241d', c:'#9e9784', p:'#141311' }, pat: ['...kkkkkkkkkk...','..kkkkkkkkkkkk..','.kkkkoooookkkk..','.kkwwoooowwkk..','.kkwwwwwwwwkk..','.kkmmmmmmmmkk..','..mmmmmmmmmm..','.jjjjccccjjjj.','jjjjjccccjjjjj','jjjjjjjjjjjjjj','jjjjjjjjjjjjjj','.jjjjjjjjjjjj.','..pppp..pppp..','..pppp..pppp..'] },
  boss_welder_tank:  { sc: 5, pal: { a:'#c88a32', k:'#1c1b18', i:'#403b31', d:'#2c2922', p:'#5e3f22', w:'#b8b098' }, pat: ['.......aaaa.......','.....kkkkkkkk.....','...iiiiiiiiiiii...','..iipiiiiiiiiipii.','.iiiiiiiiiiiiiiii.','.iiwwiiiiiiiiwwii.','.iidddddddddddiii.','.iidddddddddddiii.','.iiiiiiiiiiiiiiii.','..pppp......pppp..','..pppp......pppp..'] },
  boss_under_shadow: { sc: 4, pal: { v:'#6b5b47', r:'#9c362a', k:'#11100e', s:'#211e1a', f:'#c4baa2', e:'#9c362a' }, pat: ['......vvvvvv......','.....kkkkkkkk.....','....kkkkkkkkkk....','...kkffffffffkk...','...kkffeeeeffkk...','...kkffffffffkk...','....ssssssssss....','...ssssssssssss...','..ssvvssssssvvss..','..ssssssssssssss..','.kss.kss..ssk.ssk.','.k...k......k...k.'] },
};

const gearIconCache = Object.create(null);
const spriteCache = Object.create(null);

export function getGearIconDataURL(iconId, rarityColor) {
  const key = `${iconId}_${rarityColor || ''}`;
  if (gearIconCache[key]) return gearIconCache[key];
  const def = GEAR_SPRITES[iconId] || GEAR_SPRITES.beanie;
  const sc = 3;
  const w = def.pat[0].length;
  const h = def.pat.length;
  const c = document.createElement('canvas');
  c.width = w * sc;
  c.height = h * sc;
  const cx = c.getContext('2d');
  cx.imageSmoothingEnabled = false;
  for (let r = 0; r < h; r++) {
    for (let col = 0; col < w; col++) {
      const colr = def.pal[def.pat[r][col]];
      if (colr) {
        cx.fillStyle = colr;
        cx.fillRect(col * sc, r * sc, sc, sc);
      }
    }
  }
  if (rarityColor) {
    cx.strokeStyle = rarityColor;
    cx.lineWidth = 2;
    cx.strokeRect(1, 1, c.width - 2, c.height - 2);
  }
  return (gearIconCache[key] = c.toDataURL());
}

export function getSprite(id) {
  if (spriteCache[id]) return spriteCache[id];
  const parts = id.split('_');
  const flip = parts.includes('L');
  const white = parts.includes('w');
  const clean = parts.filter((x) => x !== 'L' && x !== 'w' && x !== 'R');
  const baseKey = clean.slice(0, 2).join('_');
  const def = SPRITES_DEF[clean.join('_')] || SPRITES_DEF[baseKey] || SPRITES_DEF.enemy_runner;
  const pal = white ? Object.fromEntries(Object.keys(def.pal).map((k) => [k, '#d8d0ba'])) : def.pal;
  const h = def.pat.length;
  const w = def.pat[0].length;
  const c = document.createElement('canvas');
  c.width = w * def.sc;
  c.height = h * def.sc;
  const cx = c.getContext('2d');
  cx.imageSmoothingEnabled = false;
  for (let r = 0; r < h; r++) {
    for (let col = 0; col < w; col++) {
      const colr = pal[def.pat[r][flip ? (w - 1 - col) : col]];
      if (colr) {
        cx.fillStyle = colr;
        cx.fillRect(col * def.sc, r * def.sc, def.sc, def.sc);
      }
    }
  }
  return (spriteCache[id] = c);
}
