import fs from 'node:fs';
/**
 * 脉学学习记录工具 · 12 脉点推断引擎
 * 输入：左右手 寸/关/尺 浅层(阳)、深层(阴) 脉象的「有 / 无」
 * 输出：十二经脉虚实 → 疾病部位 → 母子穴（虚补母 / 实泻子）
 *
 * 用法：
 *   node maidao.mjs "左寸有 左关无 左尺有 右寸无 右关有 右尺无"
 *   node maidao.mjs "左寸浅无深有 左关浅有深无 左尺无 右寸有 右关无 右尺浅有深无"
 *   node maidao.mjs --json '{"左寸":{"浅":"有","深":"无"},"左关":"无"}'
 *   node maidao.mjs --help
 */

const POINTS = [
  { no: 1,  hand: '左', pos: '寸', layer: '浅', yinyang: '阳', meridian: '手厥阴心包经', wx: '火',
    mu: '中冲', zi: '大陵', muShu: '井木', ziShu: '输土',
    region: '心胸、上焦、上肢内侧中线',
    diseases: '胸闷心痛、心悸心烦、胃痛呕吐、掌心发热、肘臂挛急、腋下肿、失眠多梦' },
  { no: 2,  hand: '左', pos: '寸', layer: '深', yinyang: '阴', meridian: '手少阴心经', wx: '火',
    mu: '少冲', zi: '神门', muShu: '井木', ziShu: '输土',
    region: '心、胸、咽喉、目、上肢内侧后缘',
    diseases: '心悸怔忡、失眠健忘、多梦、心痛、咽干、目黄、手心热、臂内后廉痛厥' },
  { no: 3,  hand: '左', pos: '关', layer: '浅', yinyang: '阳', meridian: '足少阳胆经', wx: '木',
    mu: '侠溪', zi: '阳辅', muShu: '荥水', ziShu: '经火',
    region: '头之两侧、耳、目、胁肋、胆、下肢外侧',
    diseases: '偏头痛、耳鸣耳聋、目眩、口苦、胁肋胀痛、寒热往来、惊悸失眠、下肢外侧痛' },
  { no: 4,  hand: '左', pos: '关', layer: '深', yinyang: '阴', meridian: '足厥阴肝经', wx: '木',
    mu: '曲泉', zi: '行间', muShu: '合水', ziShu: '荥火',
    region: '胁肋、少腹、头目、巅顶、生殖器、下肢内侧',
    diseases: '胁肋胀痛、烦躁易怒、眩晕、巅顶头痛、目赤、疝气、月经不调、遗尿、少腹胀痛' },
  { no: 5,  hand: '左', pos: '尺', layer: '浅', yinyang: '阳', meridian: '手少阳三焦经', wx: '火',
    mu: '中渚', zi: '天井', muShu: '输木', ziShu: '合土',
    region: '耳、颊、咽喉、胁肋、肩臂外侧、三焦水道',
    diseases: '耳鸣耳聋、咽喉肿痛、胁肋痛、肩臂外侧痛、水肿、小便不利、便秘、偏头痛' },
  { no: 6,  hand: '左', pos: '尺', layer: '深', yinyang: '阴', meridian: '足少阴肾经', wx: '水',
    mu: '复溜', zi: '涌泉', muShu: '经金', ziShu: '井木',
    region: '腰、膝、足、肾、生殖、咽喉、下焦',
    diseases: '腰膝酸软、夜尿频多、耳鸣、水肿、咽干、足心热、畏寒肢冷、月经不调、遗精阳痿' },
  { no: 7,  hand: '右', pos: '寸', layer: '浅', yinyang: '阳', meridian: '手阳明大肠经', wx: '金',
    mu: '曲池', zi: '二间', muShu: '合土', ziShu: '荥水',
    region: '头面、口齿、鼻、咽喉、大肠、上肢外侧前缘',
    diseases: '牙痛、咽喉肿痛、鼻塞流涕、面瘫、目赤、便秘、腹痛腹泻、肩臂前缘痛' },
  { no: 8,  hand: '右', pos: '寸', layer: '深', yinyang: '阴', meridian: '手太阴肺经', wx: '金',
    mu: '太渊', zi: '尺泽', muShu: '输土', ziShu: '合水',
    region: '肺、胸、咽喉、鼻、皮毛、上肢内侧前缘',
    diseases: '咳嗽气喘、胸闷胸痛、咽喉痛、鼻塞、外感发热、咳血、上肢内侧前缘痛' },
  { no: 9,  hand: '右', pos: '关', layer: '浅', yinyang: '阳', meridian: '足阳明胃经', wx: '土',
    mu: '解溪', zi: '厉兑', muShu: '经火', ziShu: '井金',
    region: '头面、口齿、咽喉、胃脘、腹部、下肢前外侧',
    diseases: '胃痛、腹胀、呕吐、口臭、牙痛、面瘫、发热、膝髌肿痛、下肢前外侧痛' },
  { no: 10, hand: '右', pos: '关', layer: '深', yinyang: '阴', meridian: '足太阴脾经', wx: '土',
    mu: '大都', zi: '商丘', muShu: '荥火', ziShu: '经金',
    region: '脾、腹、消化、四肢肌肉、生殖、下肢内侧',
    diseases: '腹胀、便溏、食少、乏力、水肿、月经不调、崩漏、下肢内侧肿痛、舌本强' },
  { no: 11, hand: '右', pos: '尺', layer: '浅', yinyang: '阳', meridian: '手太阳小肠经', wx: '火',
    mu: '后溪', zi: '小海', muShu: '输木', ziShu: '合土',
    region: '肩胛、颈项、耳、颊、小肠',
    diseases: '颈项强痛、肩胛痛、耳鸣、颊肿、咽喉痛、腹痛腹泻、上肢外侧后缘痛' },
  { no: 12, hand: '右', pos: '尺', layer: '深', yinyang: '阴', meridian: '足太阳膀胱经', wx: '水',
    mu: '至阴', zi: '束骨', muShu: '井金', ziShu: '输木',
    region: '头项、背腰、下肢后侧、膀胱',
    diseases: '头痛项强、腰背痛、下肢后侧痛、小便不利、遗尿、痔疾、目痛' },
];

// 24 穴定位（与 miniprogram/utils/data.js 同源）
const ACU_POS = {
'大陵': '腕横纹中央，掌长肌腱与桡侧腕屈肌腱之间',
  '中冲': '手中指尖端中央',
  '神门': '腕横纹尺侧端，尺侧腕屈肌腱桡侧凹陷',
  '少冲': '小指桡侧指甲角旁 0.1 寸',
  '阳辅': '外踝尖上 4 寸，腓骨前缘',
  '侠溪': '足背第 4、5 趾间，趾蹼缘后方',
  '行间': '足背第 1、2 趾间，趾蹼缘后方',
  '曲泉': '屈膝，腘横纹内侧端凹陷',
  '天井': '肘尖直上 1 寸凹陷处',
  '中渚': '手背第 4、5 掌骨间，掌指关节后方凹陷',
  '复溜': '太溪直上 2 寸，跟腱前缘',
  '涌泉': '足底，屈足卷趾时足心前 1/3 凹陷',
  '曲池': '屈肘，肘横纹外侧端与肱骨外上髁连线中点',
  '二间': '第 2 掌指关节桡侧前缘凹陷，赤白肉际',
  '太渊': '腕掌侧横纹桡侧，桡动脉搏动处',
  '尺泽': '肘横纹中，肱二头肌腱桡侧凹陷',
  '解溪': '足背踝关节横纹中央凹陷',
  '厉兑': '足第 2 趾外侧趾甲角旁 0.1 寸',
  '大都': '足大趾内侧，第 1 跖趾关节前下方赤白肉际',
  '商丘': '内踝前下方凹陷',
  '后溪': '第 5 掌指关节尺侧后方，横纹头赤白肉际',
  '小海': '肘内侧，尺骨鹰嘴与肱骨内上髁之间',
  '至阴': '足小趾外侧趾甲角旁 0.1 寸',
  '束骨': '第 5 跖趾关节后方，赤白肉际',
};

const POS_ORDER = ['寸', '关', '尺'];
const LAYER_ORDER = ['浅', '深'];

const HAS_WORDS = ['有', '有力', '明显', '清晰', '实', '强', '盛', '+', '＋', '1', '√', '✓', 'Y', 'y', '是', '○', '●', '■', '摸得到'];
const NONE_WORDS = ['无', '无力', '微弱', '细弱', '摸不到', '摸不着', '虚', '弱', '空', '-', '－', '—', '0', '×', '✗', 'N', 'n', '否', '·', '／', '/'];

function norm(raw) {
  if (raw == null) return null;
  const s = String(raw).trim();
  if (s === '') return null;
  if (HAS_WORDS.includes(s)) return '有';
  if (NONE_WORDS.includes(s)) return '无';
  if (/有|明显|清晰|实|强|是|√|✓/.test(s)) return '有';
  if (/无|微弱|细弱|摸不|虚|弱|否|×|✗|空/.test(s)) return '无';
  return null;
}

/** 从一段中文/符号文本里解析 12 脉点。未标注深浅时，结论同时作用于该部位浅层与深层。 */
const SHALLOW_RE = /[浅表浮阳]/;
const DEEP_RE = /[深里沉阴]/;
const VALUE_RE = /(摸不到|摸不着|摸得到|有力|无力|明显|清晰|微弱|细弱|细软|实|虚|强|弱|盛|空|是|否|有|无|1|0|\+|-|√|✓|×|✗|[YyNn])/;

function extractValue(seg) {
  if (!seg) return null;
  const mm = seg.match(VALUE_RE);
  return mm ? norm(mm[0]) : null;
}

function parse(text) {
  const raw = String(text).replace(/[，,；;。、/|]+/g, ' ').replace(/\s+/g, ' ');
  const toks = [];
  const reTok = /(左|右)|(寸|关|尺)/g;
  let m;
  while ((m = reTok.exec(raw)) !== null) {
    toks.push({ kind: m[1] ? 'hand' : 'pos', val: m[1] || m[2], start: m.index, end: m.index + 1 });
  }
  const got = {};
  const flat = {};
  let curHand = null;
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t.kind === 'hand') { curHand = t.val; continue; }
    if (!curHand) continue;
    const seg = raw.slice(t.end, i + 1 < toks.length ? toks[i + 1].start : raw.length);
    const key = curHand + t.val;
    const ms = seg.search(SHALLOW_RE);
    const md = seg.search(DEEP_RE);
    const marks = [];
    if (ms >= 0) marks.push({ layer: '浅', idx: ms });
    if (md >= 0) marks.push({ layer: '深', idx: md });
    marks.sort(function (x, y) { return x.idx - y.idx; });
    if (marks.length === 0) {
      const v0 = extractValue(seg);
      if (v0) flat[key] = v0;
    } else {
      let any = false;
      for (let j = 0; j < marks.length; j++) {
        const to = j + 1 < marks.length ? marks[j + 1].idx : seg.length;
        const vj = extractValue(seg.slice(marks[j].idx + 1, to));
        if (vj) { got[key + marks[j].layer] = vj; any = true; }
      }
      if (!any) flat[key] = flat[key] || null;
    }
  }
  for (const k of Object.keys(flat)) {
    if (flat[k]) { got[k + '浅'] = got[k + '浅'] || flat[k]; got[k + '深'] = got[k + '深'] || flat[k]; }
  }
  for (const p of POINTS) p.state = got[p.hand + p.pos + p.layer] || null;
  return POINTS;
}

function looseJson(s) {
  try { return JSON.parse(s); } catch (e) { /* 继续尝试宽松解析 */ }
  let t = String(s).trim();
  t = t.replace(/([{,]\s*)([^"{}\[\]:,]+?)(\s*:)/g, '$1"$2"$3');
  t = t.replace(/(:\s*)([^"{}\[\]:,\s]+)/g, '$1"$2"');
  try { return JSON.parse(t); } catch (e) { return null; }
}

function parseJson(obj) {
  for (const p of POINTS) {
    const base = p.hand + p.pos;
    const v = obj[base + p.layer] ?? obj[base + (p.layer === '浅' ? '表层' : '深层')] ?? probe(obj, p);
    p.state = norm(v);
  }
  return POINTS;
}
function probe(obj, p) {
  const node = obj[p.hand + p.pos];
  if (node === undefined || node === null) return null;
  if (typeof node === 'object') return node[p.layer] ?? node[p.layer === '浅' ? 'surface' : 'deep'];
  return node;
}

function render(points) {
  const out = [];
  const ruled = points.filter(p => p.state);
  if (ruled.length === 0) {
    return '未解析到任何脉点信息。\n\n示例：`左寸有 左关无 左尺有 右寸无 右关有 右尺无`\n或分层：`左寸浅有无？深有 ...`（浅=阳、深=阴）';
  }
  out.push('# 脉学学习记录工具 · 判读结果\n');
  out.push('## 一、脉点逐条判读\n');
  out.push('| 序号 | 脉点 | 阴阳层 | 对应经脉 | 脉象 | 虚实 | 疾病部位 | 针灸取穴 |');
  out.push('|---|---|---|---|---|---|---|---|');
  for (const p of points) {
    const st = p.state;
    const xu = st === '有' ? '**实**（气血壅滞）' : st === '无' ? '**虚**（气血不足）' : '未测';
    const acu = st === '有' ? `泻 ${p.zi}（${p.ziShu}）` : st === '无' ? `补 ${p.mu}（${p.muShu}）` : '—';
    out.push(`| ${p.no} | ${p.hand}${p.pos}·${p.layer} | ${p.yinyang} | ${p.meridian} | ${st || '—'} | ${xu} | ${p.region} | ${acu} |`);
  }
  const shi = points.filter(p => p.state === '有');
  const xu = points.filter(p => p.state === '无');
  out.push('\n## 二、病位汇总（按部位分层）\n');
  const zones = [['寸（上焦 · 头面心胸肺）', ['寸']], ['关（中焦 · 脘腹肝胆脾胃）', ['关']], ['尺（下焦 · 腰膝肾膀胱肠）', ['尺']]];
  for (const [title, poss] of zones) {
    const rows = points.filter(p => poss.includes(p.pos) && p.state);
    if (!rows.length) continue;
    out.push(`**${title}**`);
    for (const p of rows) {
      out.push(`- ${p.hand}${p.pos}${p.layer}（${p.meridian}）${p.state === '有' ? '实' : '虚'}：病变区域 → ${p.region}；常见表现 → ${p.diseases}`);
    }
    out.push('');
  }
  out.push('## 三、取穴方案（虚补母 · 实泻子）\n');
  if (shi.length) {
    out.push('**实证 → 泻子穴（针刺泻法：捻转幅度大、频率快、时间长；非专业可重按揉、刮痧出痧）**');
    for (const p of shi) out.push(`- ${p.meridian}：**${p.zi}**（五输·${p.ziShu}）`);
    out.push('');
  }
  if (xu.length) {
    out.push('**虚证 → 补母穴（针刺补法：捻转幅度小、频率慢、时间短；非专业可轻揉、艾灸温补）**');
    for (const p of xu) out.push(`- ${p.meridian}：**${p.mu}**（五输·${p.muShu}）`);
    out.push('');
  }
  out.push('## 四、汇总\n');
  out.push(`- 实测脉点 ${ruled.length}/12，其中实（有）${shi.length} 条、虚（无）${xu.length} 条。`);
  out.push(`- 泻穴：${shi.length ? shi.map(p => p.zi).join('、') : '无'}`);
  out.push(`- 补穴：${xu.length ? xu.map(p => p.mu).join('、') : '无'}`);
  const missing = points.filter(p => !p.state);
  if (missing.length) out.push(`- 未提供的脉点：${missing.map(p => p.hand + p.pos + p.layer).join('、')}`);
  out.push('\n> ⚠️ 本结果由表格规则机械换算，属养生外治参考，不能替代执业中医师四诊合参的诊断；针刺须由持证医师操作。');
  return out.join('\n');
}

function jsonDump(points) {
  return JSON.stringify(points.map(p => ({
    no: p.no, point: p.hand + p.pos + p.layer, yinyang: p.yinyang, meridian: p.meridian,
    pulse: p.state, pattern: p.state === '有' ? '实' : p.state === '无' ? '虚' : null,
    region: p.region, diseases: p.diseases,
    acupoint: p.state === '有' ? p.zi : p.state === '无' ? p.mu : null,
    method: p.state === '有' ? '泻子' : p.state === '无' ? '补母' : null,
  })), null, 2);
}

function help() {
  return [
    '脉学学习记录工具 · 12 脉点推断引擎',
    '',
    '用法：',
    '  node maidao.mjs "左寸有 左关无 左尺有 右寸无 右关有 右尺无"',
    '  node maidao.mjs "左寸浅无深有 左关浅有深无 左尺无 右寸有 右关无 右尺浅有深无"',
    '  node maidao.mjs --json "{\\"左寸\\":{\\"浅\\":\\"有\\",\\"深\\":\\"无\\"},\\"左关\\":\\"无\\"}"',
    '  node maidao.mjs --points            # 打印 12 脉点对照总表',
    '  node maidao.mjs --rx "左寸浅无 左关有 左尺有 右寸无"   # 输出完整文字处方（与小程序 / 网页版逐字一致）',
    '',
    '脉象写法：有 = 搏动明显有力 = 实证 = 泻子穴；无 = 微弱/摸不到 = 虚证 = 补母穴。',
    '浅层 = 阳（腑/表），深层 = 阴（脏/里）。未注明深浅时，结论同时用于该部位浅层与深层。',
  ].join('\n');
}

function printPoints() {
  const out = ['| 序号 | 脉点 | 阴阳 | 对应经脉 | 五行 | 母穴(虚补) | 子穴(实泻) |', '|---|---|---|---|---|---|---|'];
  for (const p of POINTS) out.push(`| ${p.no} | ${p.hand}${p.pos}·${p.layer} | ${p.yinyang} | ${p.meridian} | ${p.wx} | ${p.mu} | ${p.zi} |`);
  return out.join('\n');
}

// ---------- 文字处方（与 miniprogram/utils/rx.js 逐字一致） ----------
const RX_POS = { '寸': 0, '关': 1, '尺': 2 };
const RX_HAND = { '左': 0, '右': 1 };

function rxSort(a, b) {
  return (RX_POS[a.pos] - RX_POS[b.pos]) ||
    (RX_HAND[a.hand] - RX_HAND[b.hand]) ||
    (a.layer === '浅' ? -1 : 1);
}

function rxAcuLine(p) {
  const isShi = p.state === '有';
  const acu = isShi ? p.zi : p.mu;
  const shu = isShi ? p.ziShu : p.muShu;
  return '  · ' + acu + '（' + p.meridian + ' · ' + shu + '）\n' +
    '    定位：' + (ACU_POS[acu] || '') + '\n' +
    (isShi
      ? '    泻法：捻转幅度大、频率快、操作时间长，出针不按闭针孔（须持证医师）\n' +
        '    非专业替代：拇指重按 30–60 秒至酸胀，或刮痧至出痧'
      : '    补法：捻转幅度小、频率慢、操作时间短，出针后按闭针孔（须持证医师）\n' +
        '    非专业替代：指腹轻揉 1–2 分钟，或温和灸 10–15 分钟');
}

function rxRecLine(hand) {
  return hand + '手：' + ['寸', '关', '尺'].map(function (pos) {
    const seg = ['浅', '深'].map(function (layer) {
      const p = POINTS.filter(function (q) { return q.hand === hand && q.pos === pos && q.layer === layer; })[0];
      return layer + (p.state === null ? '未测' : p.state);
    }).join(' ');
    return pos + ' ' + seg;
  }).join('  ｜  ');
}

function buildRx(points) {
  const shi = points.filter(function (p) { return p.state === '有'; }).sort(rxSort);
  const xu = points.filter(function (p) { return p.state === '无'; }).sort(rxSort);
  const total = shi.length + xu.length;
  const L = [];
  L.push('脉学学习记录工具 · 脉点判读处方');
  L.push('记录时间：____ 年 __ 月 __ 日        姓名：____________');
  L.push('');
  L.push('【一】脉象记录（有＝搏动有力＝实；无＝摸不到＝虚）');
  L.push('  ' + rxRecLine('左'));
  L.push('  ' + rxRecLine('右'));
  L.push('');
  L.push('【二】经脉虚实');
  L.push('  实（有脉，' + shi.length + ' 条）：' + (shi.length ? '' : '无'));
  shi.forEach(function (p, i) {
    L.push('    ' + (i + 1) + '. ' + p.hand + p.pos + '·' + p.layer + '（' + p.yinyang + '）  ' +
      p.meridian + ' → 实 → 泻 ' + p.zi);
  });
  L.push('  虚（无脉，' + xu.length + ' 条）：' + (xu.length ? '' : '无'));
  xu.forEach(function (p, i) {
    L.push('    ' + (i + 1) + '. ' + p.hand + p.pos + '·' + p.layer + '（' + p.yinyang + '）  ' +
      p.meridian + ' → 虚 → 补 ' + p.mu);
  });
  L.push('');
  L.push('【三】取穴方案（虚则补其母 · 实则泻其子）');
  L.push('');
  L.push('  ▍实 · 泻子穴');
  if (shi.length) { shi.forEach(function (p) { L.push(rxAcuLine(p)); }); } else { L.push('    无'); }
  L.push('');
  L.push('  ▍虚 · 补母穴');
  if (xu.length) { xu.forEach(function (p) { L.push(rxAcuLine(p)); }); } else { L.push('    无'); }
  L.push('');
  L.push('【四】调理顺序');
  L.push('  1. 先泻后补：先取全部泻穴（实），再取补穴（虚）。');
  L.push('     虚象明显或体质虚弱者，可改为先补后泻，或分两次完成。');
  L.push('  2. 组内按上焦 → 中焦 → 下焦（寸 → 关 → 尺）依次操作。');
  L.push('  3. 同一条经脉只取 1 穴；多经异常可同时取穴，同名穴可取双侧。');
  L.push('  4. 单次总穴数建议不超过 8 个；超过则按主诉分次完成。');
  L.push('  本次次序：');
  L.push('    泻：' + (shi.length ? shi.map(function (p) { return p.zi; }).join(' → ') : '无'));
  L.push('    补：' + (xu.length ? xu.map(function (p) { return p.mu; }).join(' → ') : '无'));
  if (total > 8) L.push('    ⚠ 本次共 ' + total + ' 穴，已超过 8 穴，建议分 2 次完成。');
  L.push('');
  L.push('【五】频次与复测');
  L.push('  · 外治调理隔日或每周 2–3 次；针刺留针与疗程由医师决定。');
  L.push('  · 每次调理前重摸 12 脉点，对比同一位置搏动强弱，作为调整依据。');
  L.push('  · 脉点由实转平和、由无转有，即为方向对路。');
  L.push('');
  L.push('【六】安全提示');
  L.push('  · 本结果为表格规则换算，属养生外治参考，不构成诊断或医嘱。');
  L.push('  · 针刺须由持证医师操作；孕妇、出血倾向、严重心脑血管病、皮肤破损感染者不做针刺，慎用刮痧艾灸。');
  L.push('  · 出现胸痛剧烈、意识改变、大出血、持续高热、剧烈腹痛等急症，立即就医。');
  L.push('  · 不因本结果停用任何西药。');
  L.push('');
  return L.join('\n');
}

const argv = process.argv.slice(2);
if (argv.length === 0 || argv.includes('-h') || argv.includes('--help')) { console.log(help()); process.exit(0); }
if (argv.includes('--points')) { console.log(printPoints()); process.exit(0); }
const jsonIdx = argv.indexOf('--json');
const fileIdx = argv.indexOf('--json-file');
let points;
if (fileIdx >= 0) {
  const parsed = looseJson(fs.readFileSync(argv[fileIdx + 1], 'utf8'));
  if (!parsed) { console.error('JSON 文件解析失败'); process.exit(1); }
  points = parseJson(parsed);
} else if (jsonIdx >= 0) {
  const parsed = looseJson(argv[jsonIdx + 1]);
  if (!parsed) { console.error('--json 参数解析失败，请检查格式'); process.exit(1); }
  points = parseJson(parsed);
} else {
  points = parse(argv.join(' '));
}
const text = argv.includes('--rx') ? buildRx(points) : render(points);
console.log(argv.includes('--raw') ? jsonDump(points) : text + (argv.includes('--json-out') ? '\n\n```json\n' + jsonDump(points) + '\n```' : ''));
