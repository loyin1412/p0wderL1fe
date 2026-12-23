(() => {
  'use strict';
  const D = window.CLIMATE_DATA;
  if (!D) return;
  const $ = (selector) => document.querySelector(selector);
  const page = document.body.dataset.page;
  const fmt = new Intl.NumberFormat('zh-CN');
  const categories = D.categories;
  const categoryById = Object.fromEntries(categories.map((item) => [item.id, item]));
  /* 类别色板：地图散点与类别占比图共用同一套颜色 */
  const catPalette={drought:'#a73527',flood:'#315a69',precipitation:'#376a8a',temperature:'#8f6032',wind:'#4f6950',famine:'#9b5c26',pest:'#728047',disease:'#7a4c64',crops:'#4a7653',cloud:'#706079',optical:'#a05e78',visibility:'#6b716c',thunder_lightning:'#9b7234',cloud_gas:'#806a59'};
  const regionSelect = $('#region-filter');
  let scope = '福建省';
  if (regionSelect?.value) scope = regionSelect.value;
  /* 省级战事年表（省份 × 年份）与气候子类聚合数据；缺文件时退回旧的福建/全国两份表 */
  const WAR = window.WAR_PROV || null;
  const SUB = window.CLIMATE_SUBCATS || null;
  const Y_MIN = D.meta.start, Y_MAX = D.meta.end;
  /* 「气候记录」面板的时间窗：默认全时段，可用输入框改成任意起止年 */
  let yearFrom = Y_MIN, yearTo = Y_MAX;

  function esc(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  }
  const provinceNames = {
    '安徽省':'安徽省','北京市':'北京市','福建省':'福建省','甘肅省':'甘肃省','廣東省':'广东省','廣西壯族自治區':'广西壮族自治区',
    '貴州省':'贵州省','海南省':'海南省','河北省':'河北省','河南省':'河南省','黑龍江省':'黑龙江省','湖北省':'湖北省','湖南省':'湖南省',
    '吉林省':'吉林省','江蘇省':'江苏省','江西省':'江西省','遼寧省':'辽宁省','內蒙古自治區':'内蒙古自治区','寧夏回族自治區':'宁夏回族自治区',
    '青海省':'青海省','山東省':'山东省','山西省':'山西省','陝西省':'陕西省','上海市':'上海市','四川省':'四川省','天津市':'天津市',
    '西藏自治區':'西藏自治区','新疆維吾爾自治區':'新疆维吾尔自治区','雲南省':'云南省','浙江省':'浙江省','重慶市':'重庆市'
  };
  function provinceLabel(value) { return provinceNames[value] || value; }
  const codebookZh = {
    'Non-Specific':'未特指','Drought':'干旱','Enduring Sunny days':'持续晴天','Dried water channel':'河渠干涸','Dried tidal water':'潮水干涸','Dried lake/pond':'湖泊或池塘干涸','Dried well water':'井水干涸','Dried stream water':'溪流水干涸',
    'Flood':'洪水','Tidal flood':'潮灾','Lake/pond flood':'湖泊或池塘泛滥','Debris flow, landslides':'泥石流或滑坡','Dragon description':'龙见记载','River overflow/flood':'河流决溢',
    'Rainfall':'降雨','Snow':'降雪','Hail':'冰雹','Freezing rain':'冻雨','Icy rain':'雨凇','Uncertain':'不确定',
    'Warm/hot/sultry':'温暖、炎热或闷热','Prolonged sunny days':'持续晴天','Cold':'寒冷','Icy objects':'物体结冰','Frozen ground water':'地表水结冰','Frozen sea/salty water':'海水或盐水结冰','Prolonged cast days':'持续阴天','Hard rime':'重霜','Hard rime on woods':'树木重霜','Frost':'霜','Black frost':'黑霜','Dew':'露',
    'Typhoon/Hurricane':'台风或飓风','Tornado':'龙卷风','Waterspout':'水龙卷','Wind':'风','Black wind':'黑风','Red wind':'红风','Pale/yellow wind':'白风或黄风',
    'Clouds':'云','Abnormal clouds':'异常云','Fiber-like clouds':'丝状云','Red-jade color clouds':'红色或玉色云','Iridescent clouds':'虹彩云','Black cloud':'黑云','Red/bloody cloud':'红云或血云','Pale/yellow cloud':'白云或黄云','Indigo cloud':'靛色云','Violet cloud':'紫云',
    'Thunder':'雷','lightning':'闪电','Lightning alike in sky':'天空似闪电',
    'Haze':'霾','Dust':'尘','Red haze':'红霾','Yellow haze':'黄霾','Rained black dust':'黑尘雨','Rained red dust':'红尘雨','Black dust':'黑尘','Red dust':'红尘','Fog':'雾','Black fog':'黑雾','Red fog':'红雾','Pale/yellow fog':'白雾或黄雾',
    'Halo':'晕','Colored halo':'彩晕','Corona':'华','Rainbow':'虹','Special color rainbow':'异色虹','Afterglow':'晚霞','Abnormal sky color':'异常天色','Mirage':'海市蜃楼',
    'Gas, Air':'气或空气','Irregular gas, air':'异常气或空气','Colored gas, air':'彩色气或空气','White gas, air':'白气','Black gas, air':'黑气','Red gas, air':'红气','Pale/yellow gas, air':'白气或黄气','Indigo gas, air':'靛气','Blue gas, air':'蓝气',
    'Famine':'饥荒','Human-eating':'人食人','Uncertain crops':'作物不确定','Crops':'作物','Grains':'谷物','Vegetables/fruits':'蔬菜或水果','Cash crops':'经济作物',
    'Pestilence':'疫病','Peculiar epidemics':'奇异疫病','Pox':'痘疫','Miasm':'瘴气','Malaria':'疟疾','Dysentery':'痢疾','Cholera':'霍乱','Uncertain pestilence':'不确定疫病','Plague':'鼠疫','Locust':'蝗灾','Other insects':'其他虫害','Other agro-disease':'其他农作物病害'
  };
  function codeLabel(value) { return codebookZh[value] || value; }
  function currentType() { return $('#type-filter')?.value || 'drought'; }
  function typeLabel(id) { return id === 'all' ? '全部编码类型' : (categoryById[id]?.label || '旱象'); }
  function catRows(type, region) {
    return D.records.filter((row) => (type === 'all' || row.c === type) && (region === 'cn' || row.p === region));
  }
  function climateTotal(region, type = 'all') {
    if (region === 'cn') {
      if (type === 'all') return D.meta.total;
      return categoryById[type]?.total || 0;
    }
    if (type === 'all') return catRows('all', region).reduce((sum, row) => sum + row.n, 0);
    return catRows(type, region).reduce((sum, row) => sum + row.n, 0);
  }
  /* ── 「气候记录」面板的时间窗（只作用于该面板，不影响气候志的世纪视图） ── */
  function inRange(year) { return year >= yearFrom && year <= yearTo; }
  function rangeLabel() { return yearFrom === Y_MIN && yearTo === Y_MAX ? `${Y_MIN}—${Y_MAX}` : `${yearFrom}—${yearTo}`; }
  function climateTotalR(region, type = 'all') {
    let sum = 0;
    for (const row of D.records) {
      if (!inRange(row.y)) continue;
      if (type !== 'all' && row.c !== type) continue;
      if (region !== 'cn' && row.p !== region) continue;
      sum += row.n;
    }
    return sum;
  }
  /* ── 子类编码聚合（climate-subcats.js：年份 × 大类 × 子类 × 省份） ── */
  let subByCat = null;
  function subRows(catId) {
    if (!SUB) return [];
    if (!subByCat) {
      /* 只建一次索引：按 SUB.cats 的位置分组，避免每次渲染都全表扫描 */
      subByCat = {};
      SUB.cats.forEach((id) => { subByCat[id] = []; });
      for (const row of SUB.records || []) {
        const bucket = subByCat[SUB.cats[row[1]]];
        if (bucket) bucket.push(row);
      }
    }
    return subByCat[catId] || [];
  }
  /* 返回 [{code,n}]：当前时间窗、当前地域下某一大类的子类计数 */
  function subcatCounts(catId, region) {
    const counts = new Map();
    const provIndex = region === 'cn' ? -1 : (SUB?.provs || []).indexOf(region);
    for (const row of subRows(catId)) {
      if (!inRange(row[0])) continue;
      if (provIndex >= 0 && row[3] !== provIndex) continue;
      counts.set(row[2], (counts.get(row[2]) || 0) + row[4]);
    }
    return [...counts.entries()].map(([code, n]) => ({code, n}));
  }
  /* 子类代码的中文名：类别 codebook 里 code → 英文 → 中文；codebook 未收录的少数编码直接标出代码 */
  function subLabel(catId, code) {
    const item = (categoryById[catId]?.codebook || []).find((entry) => entry.code === code);
    return item ? codeLabel(item.en) : `编码 ${code}`;
  }
  function hasWarSeries(region) {
    if (!WAR) return region === 'cn' || region === '福建省';
    if (region === 'cn') return true;
    const table = WAR.counts?.[region];
    return !!(table && Object.keys(table).length);
  }
  /* 战事年表：返回 [{y,n}] 的逐年条目；全国 = 各省合计 */
  function wars(region) {
    if (!WAR) {
      const list = region === 'cn' ? D.chinaWars : region === '福建省' ? D.fujianWars : [];
      return (list || []).map((war) => ({y: war.y, n: 1}));
    }
    const yearly = new Map();
    if (region === 'cn') {
      for (const name in WAR.counts) for (const year in WAR.counts[name]) {
        const y = Number(year);
        yearly.set(y, (yearly.get(y) || 0) + WAR.counts[name][year]);
      }
    } else {
      const table = WAR.counts?.[region] || {};
      for (const year in table) yearly.set(Number(year), table[year]);
    }
    return [...yearly.entries()].map(([y, n]) => ({y, n})).sort((a, b) => a.y - b.y);
  }
  function warYears(region) {
    const yearly = new Map();
    for (const war of wars(region)) yearly.set(war.y, (yearly.get(war.y) || 0) + war.n);
    return yearly;
  }
  function warTotal(region) {
    return wars(region).reduce((sum, war) => sum + war.n, 0);
  }
  function bins(type, region) {
    const annual = new Map();
    for (const row of catRows(type, region)) annual.set(row.y, (annual.get(row.y) || 0) + row.n);
    const warAnnual = warYears(region);
    const result = [];
    for (let start = D.meta.start; start <= D.meta.end; start += 10) {
      const end = Math.min(start + 9, D.meta.end);
      let climate = 0, war = 0;
      for (let year = start; year <= end; year++) {
        climate += annual.get(year) || 0;
        war += warAnnual.get(year) || 0;
      }
      result.push({start, end, climate, war, complete:end - start === 9});
    }
    return result;
  }
  function pearson(points) {
    const n = points.length;
    if (n < 2) return NaN;
    const mx = points.reduce((sum,p) => sum + p.climate, 0) / n;
    const my = points.reduce((sum,p) => sum + p.war, 0) / n;
    let numerator = 0, sx = 0, sy = 0;
    for (const point of points) {
      const dx = point.climate - mx, dy = point.war - my;
      numerator += dx * dy; sx += dx * dx; sy += dy * dy;
    }
    return sx && sy ? numerator / Math.sqrt(sx * sy) : NaN;
  }
  function typeOptions() {
    const select = $('#type-filter');
    if (!select || select.dataset.ready) return;
    const selected = select.value || 'drought';
    select.innerHTML = '<option value="all">全部编码类型</option>' + categories.map((cat) => `<option value="${esc(cat.id)}">${esc(cat.label)}</option>`).join('');
    select.value = selected;
    select.dataset.ready = '1';
  }
  function regionOptions() {
    if (!regionSelect || regionSelect.dataset.ready) return;
    const selected = regionSelect.value || '福建省';
    regionSelect.innerHTML = '<option value="cn">全国</option>' + D.meta.provinces.map((province) => `<option value="${esc(province)}">${esc(provinceLabel(province))}</option>`).join('');
    regionSelect.value = selected;
    scope = selected;
    regionSelect.dataset.ready = '1';
  }
  function setupControls() {
    regionSelect?.addEventListener('change', () => { scope = regionSelect.value; render(); });
    $('#type-filter')?.addEventListener('change', render);
  }
  /* ── 「气候记录」面板的起止年筛选：留空 = 全时段；非法或颠倒则提示并回到全时段 ── */
  function setupYearRange() {
    const form = $('#year-range');
    if (!form) return;
    const fromInput = $('#year-from'), toInput = $('#year-to'), message = $('#year-msg');
    const say = (text) => { if (message) message.textContent = text; };
    const apply = () => {
      const rawFrom = (fromInput?.value || '').trim(), rawTo = (toInput?.value || '').trim();
      const invalid = (raw) => raw !== '' && !Number.isFinite(Number(raw));
      let a = Y_MIN, b = Y_MAX, note = '';
      if (invalid(rawFrom) || invalid(rawTo)) {
        note = `年份需填数字，已按全时段 ${Y_MIN}—${Y_MAX} 显示。`;
      } else {
        if (rawFrom !== '') a = Math.round(Number(rawFrom));
        if (rawTo !== '') b = Math.round(Number(rawTo));
        if (a < Y_MIN || b > Y_MAX) {
          note = `年份需在 ${Y_MIN}—${Y_MAX} 之间，已按全时段显示。`;
          a = Y_MIN; b = Y_MAX;
        } else if (a > b) {
          note = '起始年不能大于结束年，已按全时段显示。';
          a = Y_MIN; b = Y_MAX;
        }
      }
      yearFrom = a; yearTo = b;
      if (fromInput) fromInput.value = a === Y_MIN && rawFrom === '' ? '' : String(a);
      if (toInput) toInput.value = b === Y_MAX && rawTo === '' ? '' : String(b);
      say(note);
      drawRecords();
    };
    form.addEventListener('submit', (event) => { event.preventDefault(); apply(); });
    $('#year-reset')?.addEventListener('click', () => {
      if (fromInput) fromInput.value = '';
      if (toInput) toInput.value = '';
      yearFrom = Y_MIN; yearTo = Y_MAX;
      say('');
      drawRecords();
    });
  }
  function setScopeText() {
    const label = scope === 'cn' ? '全国' : provinceLabel(scope);
    document.querySelectorAll('[data-scope-label]').forEach((node) => { node.textContent = label; });
    return label;
  }
  function setupNavFade() {
    const nav = $('.site-nav');
    if (!nav) return;
    document.addEventListener('wheel', (event) => {
      if (Math.abs(event.deltaY) > 2) nav.classList.toggle('fade', event.deltaY > 0);
    }, {passive:true});
    document.addEventListener('keydown', (event) => {
      if (['PageDown','ArrowDown',' ','Spacebar','End'].includes(event.key)) nav.classList.add('fade');
      if (['PageUp','ArrowUp','Home'].includes(event.key)) nav.classList.remove('fade');
    });
    window.addEventListener('scroll', () => nav.classList.toggle('fade', window.scrollY > 30), {passive:true});
  }
  function drawTimeline() {
    const svg = $('#timeline');
    if (!svg) return;
    const data = bins(currentType(), scope);
    const complete = data.filter((item) => item.complete);
    const maxClimate = Math.max(1, ...data.map((item) => item.climate));
    const maxWar = Math.max(1, ...data.map((item) => item.war));
    const W=980,H=350,L=48,R=18,T=18,B=48,plotW=W-L-R,plotH=H-T-B;
    const step=plotW/data.length, barW=Math.max(4,step*.55);
    const yAt=(value,max)=>T+plotH-(value/max)*plotH;
    const grid=[0,.25,.5,.75,1].map((part)=>{
      const y=T+plotH*(1-part);
      return `<line class="gridline" x1="${L}" x2="${W-R}" y1="${y}" y2="${y}"/><text class="axis-text" x="${L-8}" y="${y+3}" text-anchor="end">${Math.round(part*100)}</text>`;
    }).join('');
    const bars=data.map((item,index)=>{
      const x=L+index*step+(step-barW)/2;
      const height=(item.climate/maxClimate)*(plotH*.9);
      return `<rect class="bar-climate" x="${x.toFixed(2)}" y="${(T+plotH-height).toFixed(2)}" width="${barW.toFixed(2)}" height="${height.toFixed(2)}"><title>${item.start}–${item.end}：${typeLabel(currentType())} ${fmt.format(item.climate)} 条</title></rect>`;
    }).join('');
    const line=data.map((item,index)=>`${index===0?'M':'L'} ${(L+index*step+step/2).toFixed(2)} ${yAt(item.war,maxWar).toFixed(2)}`).join(' ');
    const points=data.map((item,index)=>{
      const x=L+index*step+step/2, y=yAt(item.war,maxWar);
      return `<circle class="war-point" cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="3.2"><title>${item.start}–${item.end}：战事 ${item.war} 项</title></circle>`;
    }).join('');
    const ticks=data.map((item,index)=>index%5===0||index===data.length-1?`<text class="axis-text" x="${(L+index*step+step/2).toFixed(2)}" y="${H-18}" text-anchor="middle">${item.start}</text>`:'').join('');
    const warLayer=hasWarSeries(scope)?`<path class="war-line" d="${line}"/>${points}`:'';
    svg.innerHTML=`<title>每十年气候编码记录与战事条目的归一化走势</title>${grid}${bars}${warLayer}${ticks}<text class="axis-text" x="${L}" y="${H-2}">十年窗起始年</text>`;
    const bestClimate=data.reduce((a,b)=>b.climate>a.climate?b:a,data[0]);
    const bestWar=data.reduce((a,b)=>b.war>a.war?b:a,data[0]);
    const r=pearson(complete);
    const scopeText = setScopeText();
    const warText = hasWarSeries(scope) ? `战事峰值出现在 ${bestWar.start}–${bestWar.end} 年（${bestWar.war} 项）` : '当前省份暂无同口径战事年表';
    $('#timeline-readout').textContent=`${scopeText}范围内，${typeLabel(currentType())}记录峰值出现在 ${bestClimate.start}–${bestClimate.end} 年（${fmt.format(bestClimate.climate)} 条）；${warText}。${hasWarSeries(scope) ? `完整十年窗 r = ${Number.isFinite(r)?r.toFixed(3):'无法计算'}。` : '气候记录仍可单独浏览。'}`;
    $('#timeline-scope').textContent=`${scopeText} · ${typeLabel(currentType())}记录与战事条目`;
  }
  function drawProvinces() {
    const svg=$('#province-chart');
    if(!svg)return;
    const type=currentType(), counts=new Map();
    for(const row of D.records){
      if(!inRange(row.y))continue;
      if(type!=='all'&&row.c!==type)continue;
      counts.set(row.p,(counts.get(row.p)||0)+row.n);
    }
    const entries=[...counts.entries()].sort((a,b)=>b[1]-a[1]);
    const shown=scope==='cn'?entries.slice(0,18):entries;
    /* 横向条形：左侧地区名，右侧横条由左向右延伸，条尾之外单列数值 */
    const W=900,rowH=30,H=Math.max(56,shown.length*rowH+26),labelW=96,valueW=76;
    const plotW=W-labelW-valueW;
    const max=Math.max(1,...shown.map((item)=>item[1]));
    const bars=shown.map(([name,value],index)=>{
      const y=14+index*rowH, width=Math.max(1,(value/max)*plotW);
      const shortName=provinceLabel(name).replace(/省$/,'').replace(/壮族自治区|回族自治区|维吾尔自治区|自治区$/,'');
      return `<text class="bar-label" x="${labelW-12}" y="${y+11}" text-anchor="end">${esc(shortName)}</text>`
        +`<rect class="rank-track" x="${labelW}" y="${y}" width="${plotW}" height="13"/>`
        +`<rect class="rank-bar" x="${labelW}" y="${y}" width="${width.toFixed(2)}" height="13"><title>${esc(name)}：${fmt.format(value)} 条</title></rect>`
        +`<text class="bar-value" x="${labelW+plotW+10}" y="${y+11}">${fmt.format(value)}</text>`;
    }).join('');
    svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.innerHTML=`<title>${typeLabel(type)}记录按省份横向排序</title>${bars||'<text class="axis-text" x="30" y="40">该范围没有对应记录</text>'}`;
    $('#rank-description').textContent=scope==='cn'?`显示记录最多的 ${shown.length} 个省级地区，共 ${fmt.format(climateTotalR('cn',type))} 条（${rangeLabel()}）。`: `${provinceLabel(scope)}共 ${fmt.format(climateTotalR(scope,type))} 条记录（${rangeLabel()}）。`;
  }
  function drawCodebook() {
    const body=$('#codebook-rows');
    if(!body)return;
    /* 「全部」时按类别分组列出 14 类的全部子类编码；单一类别时只列该类。
       条数取自 climate-subcats.js（年份 × 大类 × 子类 × 省份），与环形图同一份数据。 */
    const groups=currentType()==='all'?categories:[categoryById[currentType()]].filter(Boolean);
    const rows=[];
    for(const cat of groups){
      const counts=new Map();
      if(SUB){
        for(const item of subcatCounts(cat.id,scope))counts.set(item.code,item.n);
      }else{
        for(const row of catRows(cat.id,scope)){ if(!inRange(row.y))continue; counts.set(row.s,(counts.get(row.s)||0)+row.n); }
      }
      const entries=(cat.codebook||[]).map((item)=>({code:item.code,en:item.en,zh:codeLabel(item.en),n:counts.get(item.code)||0})).sort((a,b)=>b.n-a.n);
      if(!entries.length)continue;
      /* 组标题右侧用该类在当前的合计条数，与上方统计卡同一口径 */
      rows.push(`<tr class="code-group"><td colspan="3">${esc(cat.label)}</td><td class="num">${fmt.format(climateTotalR(scope,cat.id))}</td></tr>`);
      rows.push(...entries.map((item)=>`<tr><td><span class="code-tag">${esc(item.code)}</span></td><td>${esc(item.zh)}</td><td>${esc(item.en)}</td><td class="num">${fmt.format(item.n)}</td></tr>`));
    }
    body.innerHTML=rows.join('')||'<tr><td colspan="4" class="empty">没有找到分类编码表。</td></tr>';
  }
  /* ── 同色系色阶：以类别主色为基准，按明度插值生成 N 个可区分的深浅色 ── */
  function hexToHsl(hex){
    const v=String(hex).replace('#','');
    const r=parseInt(v.slice(0,2),16)/255,g=parseInt(v.slice(2,4),16)/255,b=parseInt(v.slice(4,6),16)/255;
    const max=Math.max(r,g,b),min=Math.min(r,g,b),l=(max+min)/2,d=max-min;
    let h=0,s=0;
    if(d>0){
      s=d/(1-Math.abs(2*l-1));
      if(max===r)h=((g-b)/d)%6;else if(max===g)h=(b-r)/d+2;else h=(r-g)/d+4;
      h*=60;if(h<0)h+=360;
    }
    return [h,s,l];
  }
  function hslToHex(h,s,l){
    const c=(1-Math.abs(2*l-1))*s, x=c*(1-Math.abs((h/60)%2-1)), m=l-c/2;
    let rgb;
    if(h<60)rgb=[c,x,0];else if(h<120)rgb=[x,c,0];else if(h<180)rgb=[0,c,x];
    else if(h<240)rgb=[0,x,c];else if(h<300)rgb=[x,0,c];else rgb=[c,0,x];
    const to=(value)=>Math.max(0,Math.min(255,Math.round((value+m)*255))).toString(16).padStart(2,'0');
    return `#${to(rgb[0])}${to(rgb[1])}${to(rgb[2])}`;
  }
  function colorRamp(base,count){
    if(count<=1)return [base];
    const [h,s]=hexToHsl(base);
    return Array.from({length:count},(_,i)=>{
      const t=i/(count-1);
      /* 明度由深到浅，饱和度略降，色相轻微漂移：相邻扇区既能看出同源，也能分清 */
      const light=0.24+t*0.50;
      const sat=Math.min(0.9,Math.max(0.16,s*(1-t*0.35)+0.04));
      const hue=(h-8+16*t+360)%360;
      return hslToHex(hue,sat,light);
    });
  }
  /* 粗估文字宽度：中文按 1em、西文数字按 0.55em */
  function textWidth(text,size){
    let width=0;
    for(const ch of String(text)) width+=ch.charCodeAt(0)>255?size:size*0.55;
    return width;
  }
  /* ── 各类记录总览：全部模式看 14 类占比，选定类别时看该类的子类占比 ── */
  function drawCategoryOverview() {
    const svg=$('#category-pie'), legend=$('#category-legend'), kicker=$('#pie-kicker');
    if(!svg)return;
    const type=currentType();
    let items=[];
    if(type==='all'){
      items=categories.map((category)=>({label:category.label,color:catPalette[category.id]||'#8A7B62',n:climateTotalR(scope,category.id)}))
        .filter((item)=>item.n>0);
    }else{
      const subs=subcatCounts(type,scope).filter((item)=>item.n>0).sort((a,b)=>b.n-a.n);
      const ramp=colorRamp(catPalette[type]||'#8A7B62',subs.length);
      items=subs.map((item,index)=>({label:subLabel(type,item.code),color:ramp[index],n:item.n}));
    }
    const total=items.reduce((sum,item)=>sum+item.n,0);
    const slices0=items.map((item)=>({...item,pct:total?100*item.n/total:0}));
    if(legend)legend.innerHTML=slices0.map((item)=>`<span><i style="background:${item.color}"></i>${esc(item.label)} ${item.pct.toFixed(1)}%</span>`).join('');
    if(kicker)kicker.textContent=type==='all'
      ?`14 类编码在当前时间窗 ${rangeLabel()} 的占比，扇区角度按条数分配`
      :`${typeLabel(type)}下的子类占比，同一色系以深浅区分`;
    if(!slices0.length){
      svg.innerHTML='<text class="axis-text" x="30" y="40">该范围没有对应记录</text>';
      return;
    }
    const W=980,H=470,cx=W/2,cy=H/2,R=134,r=84;
    const at=(radius,angle)=>[cx+radius*Math.cos(angle),cy+radius*Math.sin(angle)];
    let cursor=-Math.PI/2;
    const slices=slices0.map((item)=>{
      const span=Math.min(Math.PI*2-0.0006,Math.PI*2*item.n/(total||1));
      const a0=cursor, a1=cursor+span, mid=a0+span/2;
      cursor=a1;
      return {...item,a0,a1,mid};
    });
    const arcs=slices.map((slice)=>{
      const large=slice.a1-slice.a0>Math.PI?1:0;
      const p0=at(R,slice.a0),p1=at(R,slice.a1),q1=at(r,slice.a1),q0=at(r,slice.a0);
      const d=`M${p0[0].toFixed(2)} ${p0[1].toFixed(2)} A${R} ${R} 0 ${large} 1 ${p1[0].toFixed(2)} ${p1[1].toFixed(2)} L${q1[0].toFixed(2)} ${q1[1].toFixed(2)} A${r} ${r} 0 ${large} 0 ${q0[0].toFixed(2)} ${q0[1].toFixed(2)} Z`;
      return `<path class="cat-slice" d="${d}" fill="${slice.color}"><title>${esc(slice.label)} · ${fmt.format(slice.n)} 条 · ${slice.pct.toFixed(1)}%</title></path>`;
    }).join('');
    /* 外侧标签：每一个扇区都标（含 0.x% 的小扇区）；
       左右两侧各自做垂直碰撞松弛（最小间距 16px），整体越界时平移回来，文字过长先缩到 10px 再截断 */
    const PAD=14, MIN_GAP=16, LABEL_X=R+34;
    const sided={left:[],right:[]};
    slices.forEach((slice)=>{
      const side=Math.cos(slice.mid)>=0?'right':'left';
      sided[side].push({slice,y:cy+Math.sin(slice.mid)*(R+26)});
    });
    const labels=[];
    for(const side of ['left','right']){
      const list=sided[side].sort((a,b)=>a.y-b.y);
      if(!list.length)continue;
      const gap=Math.min(MIN_GAP,(H-2*PAD)/Math.max(1,list.length-1));
      for(let i=1;i<list.length;i++) if(list[i].y-list[i-1].y<gap) list[i].y=list[i-1].y+gap;
      const over=list[list.length-1].y-(H-PAD);
      if(over>0) list.forEach((item)=>item.y-=over);
      const under=PAD-list[0].y;
      if(under>0) list.forEach((item)=>item.y+=under);
      for(const item of list){
        const p0=at(R+2,item.slice.mid), p1=at(R+22,item.slice.mid);
        const tx=cx+(side==='right'?1:-1)*LABEL_X;
        const anchor=side==='right'?'start':'end';
        const avail=side==='right'?(W-10-tx):(tx-10);
        let size=11;
        let text=`${item.slice.label} ${item.slice.pct.toFixed(1)}%`;
        if(textWidth(text,size)>avail) size=10;
        if(textWidth(text,size)>avail){
          let name=item.slice.label;
          while(name.length>1&&textWidth(`${name}… ${item.slice.pct.toFixed(1)}%`,size)>avail) name=name.slice(0,-1);
          text=`${name}… ${item.slice.pct.toFixed(1)}%`;
        }
        labels.push(`<path class="pie-leader" d="M${p0[0].toFixed(1)} ${p0[1].toFixed(1)} L${p1[0].toFixed(1)} ${p1[1].toFixed(1)} L${(tx+(side==='right'?-7:7)).toFixed(1)} ${item.y.toFixed(1)}"/>`
          +`<text class="pie-label${size<11?' sm':''}" x="${tx.toFixed(1)}" y="${(item.y+4).toFixed(1)}" text-anchor="${anchor}">${esc(text)}</text>`);
      }
    }
    svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
    svg.innerHTML=`<title>${type==='all'?'14 类气候编码记录数占比':`${typeLabel(type)}子类记录数占比`}环形图</title>${arcs}${labels.join('')}`
      +`<text class="pie-total-num" x="${cx}" y="${cy+4}" text-anchor="middle">${fmt.format(total)}</text>`
      +`<text class="pie-total-cap" x="${cx}" y="${cy+27}" text-anchor="middle">${type==='all'?'条记录':`${typeLabel(type)}记录`}</text>`;
  }
  function drawRecords() {
    if(!$('#province-chart'))return;
    $('#records-total').textContent=fmt.format(climateTotalR(scope,currentType()));
    $('#records-period').textContent=rangeLabel();
    const now=$('#year-range-now');
    if(now)now.textContent=`${rangeLabel()}（共 ${yearTo-yearFrom+1} 年）`;
    /* 省级记录分布只在「全国」范围有意义：选具体省份时整块隐藏 */
    const provincePanel=$('#province-panel');
    const showProvinces=scope==='cn';
    if(provincePanel)provincePanel.hidden=!showProvinces;
    if(showProvinces)drawProvinces();
    drawCategoryOverview();drawCodebook();
  }
  /* ── 类别 × 世纪：先按世纪切列，再按类别归行 ── */
  function centuryBins() {
    const list = [];
    for (let start = 1401; start <= D.meta.end; start += 100) {
      list.push({start, end: Math.min(start + 99, D.meta.end), label: `${Math.floor((start - 1) / 100) + 1} 世纪`});
    }
    return list;
  }
  function centuryTable(region) {
    const cols = centuryBins();
    const rows = categories.map((category) => ({category, cells: cols.map(() => 0)}));
    const index = new Map(categories.map((category, i) => [category.id, i]));
    for (const row of D.records) {
      if (region !== 'cn' && row.p !== region) continue;
      const i = index.get(row.c);
      if (i == null) continue;
      const j = cols.findIndex((col) => row.y >= col.start && row.y <= col.end);
      if (j < 0) continue;
      rows[i].cells[j] += row.n;
    }
    return {cols, rows, totals: cols.map((_, j) => rows.reduce((sum, row) => sum + row.cells[j], 0))};
  }
  function shortCount(value) {
    if (value >= 10000) return `${(value / 10000).toFixed(1).replace(/\.0$/, '')}万`;
    return fmt.format(value);
  }
  function drawCenturyHeat() {
    const svg = $('#heatmap');
    if (!svg) return;
    const {cols, rows} = centuryTable(scope);
    const values = rows.reduce((list, row) => list.concat(row.cells.filter((n) => n > 0)), []);
    const lo = values.length ? Math.min(...values) : 1;
    const hi = values.length ? Math.max(...values) : 1;
    /* 对数分级：1 最浅、5 最深；两边取极值，中间按 ln 均分 */
    const level = (n) => {
      if (n <= 0) return 0;
      if (hi <= lo) return 3;
      const ratio = (Math.log(n) - Math.log(lo)) / (Math.log(hi) - Math.log(lo));
      return 1 + Math.min(4, Math.floor(ratio * 5));
    };
    const FILL = ['#F6F1E6', '#E3ECDA', '#B7CDAB', '#89AD80', '#5C8956', '#2C5A38'];
    const W = 980, L = 104, R = 22, T = 30, rowH = 28, cellH = 26;
    const colW = (W - L - R) / cols.length;
    const H = T + rows.length * rowH + 46;
    const heads = cols.map((col, j) => `<text class="heat-col" x="${(L + colW * j + colW / 2).toFixed(1)}" y="${T - 11}" text-anchor="middle">${col.label}</text>`).join('');
    const body = rows.map((row, i) => {
      const y = T + i * rowH;
      const label = `<text class="heat-row" x="${L - 10}" y="${y + 18}" text-anchor="end">${esc(row.category.label)}</text>`;
      const cells = row.cells.map((n, j) => {
        const lv = level(n);
        const x = L + colW * j + 1, w = colW - 2;
        const tone = lv >= 4 ? '#FBF7EE' : lv === 0 ? '#C4B49B' : '#38472F';
        return `<rect class="heat-cell" x="${x.toFixed(1)}" y="${y + 1}" width="${w.toFixed(1)}" height="${cellH}" fill="${FILL[lv]}"><title>${esc(row.category.label)} · ${cols[j].label} · ${fmt.format(n)} 条</title></rect>`
          + `<text class="heat-val" x="${(x + w / 2).toFixed(1)}" y="${(y + 1 + cellH / 2 + 4).toFixed(1)}" text-anchor="middle" fill="${tone}">${shortCount(n)}</text>`;
      }).join('');
      return label + cells;
    }).join('');
    const legendY = T + rows.length * rowH + 24;
    const swatches = FILL.map((fill, k) => `<rect x="${L + k * 26}" y="${legendY}" width="24" height="8" fill="${fill}"/>`).join('');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = `<title>14 类气候编码按世纪分布的记录数热力图</title>${heads}${body}`
      + `<text class="heat-scale" x="${L - 10}" y="${legendY + 8}" text-anchor="end">条数</text>${swatches}`
      + `<text class="heat-scale" x="${L + FILL.length * 26 + 10}" y="${legendY + 8}">对数分级：浅 → 深；0 条留白</text>`;
  }
  function drawCenturyShare() {
    const svg = $('#stackbar');
    if (!svg) return;
    const legend = $('#stack-legend');
    const {cols, rows, totals} = centuryTable(scope);
    const FALLBACK = ['#8A7B62', '#6E7D6A', '#93705E', '#7A7A66'];
    const colorOf = (row, i) => catPalette[row.category.id] || FALLBACK[i % FALLBACK.length];
    const W = 980, L = 2, R = 136, T = 6, rowH = 34, barH = 22;
    const barW = W - L - R;
    const H = T + cols.length * rowH - 12;
    const bars = cols.map((col, j) => {
      const total = totals[j], y = T + j * rowH;
      let x = L;
      const parts = rows.map((row, i) => {
        const n = row.cells[j];
        if (!n || !total) return '';
        const w = (barW * n) / total;
        const pct = ((100 * n) / total).toFixed(1);
        const rect = `<rect class="stack-seg" x="${x.toFixed(2)}" y="${y}" width="${Math.max(0.6, w).toFixed(2)}" height="${barH}" fill="${colorOf(row, i)}"><title>${col.label} · ${esc(row.category.label)} · ${pct}%</title></rect>`;
        x += w;
        return rect;
      }).join('');
      return parts + `<text class="stack-label" x="${(L + barW + 10).toFixed(1)}" y="${y + barH / 2 + 4}">${col.label} · ${fmt.format(total)} 条</text>`;
    }).join('');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = `<title>各世纪气候记录类别占比</title>${bars}`;
    if (legend) legend.innerHTML = rows.map((row, i) => `<span><i style="background:${colorOf(row, i)}"></i>${esc(row.category.label)}</span>`).join('');
  }
  function drawHome() {
    if(!$('#timeline'))return;
    $('#metric-climate').textContent=fmt.format(climateTotal(scope));
    $('#metric-war').textContent=hasWarSeries(scope) ? fmt.format(warTotal(scope)) : '—';
    $('#metric-area').textContent=scope==='cn'?'31 个省级地区':scope;
    $('#metric-type').textContent=`${D.meta.categoryCount} 类`; 
    drawTimeline();
  }
  function setupMap() {
    const box=$('#climate-map');
    if(!box)return;
    const region=$('#map-region'), type=$('#map-type'), decade=$('#map-decade');
    const tl=$('#map-timeline'), yearInput=$('#map-year-input'), detail=$('#map-detail');
    const big=$('#map-big-year'), sInput=$('#map-search'), sRes=$('#map-search-res'), sBtn=$('#map-search-btn');
    if(!window.CLIMATE_POINTS||!window.CLIMATE_BOUNDARIES){
      $('#map-loading').textContent='地图数据未能载入';return;
    }
    /* 逐年点位：新文件是 [年, 类别, 经度, 纬度, 省, 条数] 的紧凑数组 */
    const P_CATS=window.CLIMATE_POINTS.cats||[], P_PROVS=window.CLIMATE_POINTS.provs||[];
    const POINTS=(window.CLIMATE_POINTS.records||[]).map((row)=>Array.isArray(row)
      ?{yr:row[0],c:P_CATS[row[1]],x:row[2],lat:row[3],p:P_PROVS[row[4]],n:row[5],subs:row[6]||null}
      :{yr:D.meta.start+(row.d||0)*10,c:row.c,x:row.x,lat:row.y,p:row.p,n:row.n,subs:row.subs||null,d:row.d});
    const START=D.meta.start, END=D.meta.end, MAXIDX=Math.max(0,Math.floor((END-START)/10)), BASE_ZOOM=4.6;
    /* 子类别编码表：REACHES 的 *SubCatgorical_code.txt，编码 → 英文名 → 中文 */
    const SUBCODE=window.CLIMATE_POINTS.subcode||{};
    const subName=(cat,code)=>{
      const table=SUBCODE[String(P_CATS.indexOf(cat))]||{};
      const name=table[code];
      return name?codeLabel(name):String(code);
    };
    let selectedYear=1600;
    if(decade&&decade.value!=null&&decade.value!=="")selectedYear=START+Number(decade.value)*10;
    if(yearInput&&Number(yearInput.value))selectedYear=Number(yearInput.value);
    selectedYear=Math.max(START,Math.min(END,Math.round(selectedYear)));
    let decadeIndex=Math.max(0,Math.min(MAXIDX,Math.floor((selectedYear-START)/10)));
    if(region)region.innerHTML='<option value="">全国</option>'+D.meta.provinces.map((province)=>`<option value="${esc(province)}">${esc(provinceLabel(province))}</option>`).join('');
    if(type)type.innerHTML='<option value="all">全部编码类别</option>'+categories.map((cat)=>`<option value="${esc(cat.id)}">${esc(cat.label)}</option>`).join('');
    if(decade)decade.max=String(MAXIDX);
    let map=null;
    let mapMode=document.body.dataset.defaultMode||'both';
    /* ephemeral 只放「按年重建」的临时层（战事点），府界缓存不在这里，clear() 不能碰它 */
    const ephemeral=[];
    const emojiLabels=[];
    const emojiOverlays=[];
    /* 府界与府州名缓存：feature → Polygon[] / Text，懒初始化后只改样式与可见性 */
    let fuPolys=null, fuLabels=null;
    /* 最近一次 draw 算出的「府界 → 逐年统计摘要」，供点击/悬停时调用 currentStat() 取数 */
    let lastWash=new Map();
    let emojiPlaces=[];
    const warsForMap=[...(window.BATTLES||[]),...(window.BATTLESCN||[])].filter((item,index,array)=>array.findIndex((other)=>`${other.n}|${other.y}|${other.x}|${other.y2}`===`${item.n}|${item.y}|${item.x}|${item.y2}`)===index);
    const palette=catPalette;
    const areaStyle=(id)=>({fill:palette[id]||'#F2C94C'});
    const emoji={precipitation:'🌧️',temperature:'🌡️',wind:'💨',cloud:'☁️',thunder_lightning:'⚡',visibility:'🌫️',optical:'🔆',cloud_gas:'🌀',famine:'🥣',crops:'🌾',disease:'💊',pest:'🦗'};
    /* 表情样式：透明底 + 一层薄白外发光，随缩放一起放大 */
    function emojiStyle(scale){
      const step=scale||1;
      const thin=(1.4*step).toFixed(1), wide=(2.6*step).toFixed(1);
      return {background:"transparent",backgroundColor:"transparent",border:"none",borderWidth:"0",
        boxShadow:"none",padding:"0",margin:"0",cursor:"pointer",
        fontSize:(14*step).toFixed(1)+"px",lineHeight:(16*step).toFixed(1)+"px",
        textShadow:`0 0 ${thin}px #FFFFFF,0 0 ${wide}px rgba(255,255,255,.85)`};
    }
    /* 府州名：与战事舆图同款——白字、深红描边光晕、幼圆 */
    const FU_LBL={color:"#FFFFFF",fontSize:"15px",
      fontFamily:'"幼圆","YouYuan","PingFang SC","Microsoft YaHei",sans-serif',
      fontWeight:"700",background:"transparent",border:"none",padding:"0 2px",whiteSpace:"nowrap",
      letterSpacing:"2px",
      textShadow:"0 0 2px rgba(0,0,0,.95),0 0 4px rgba(0,0,0,.6)"};
    const clear=()=>{
      while(ephemeral.length){const item=ephemeral.pop();try{item.setMap(null)}catch(e){}}
      while(emojiOverlays.length){const item=emojiOverlays.pop();try{item.setMap(null)}catch(e){}}
      emojiLabels.length=0;
    };
    const tip=(text)=>{$('#map-tooltip').textContent=text};
    const setDetail=(html)=>{if(detail)detail.innerHTML=html};
    /* 详情标题右侧的返回键：回到默认提示并重绘 */
    const BACK='<button type="button" class="dback" data-back="1">← 返回</button>';
    const bindBack=()=>{
      const btn=detail&&detail.querySelector('.dback');
      if(btn)btn.addEventListener('click',()=>{
        if(detail){delete detail.dataset.picked;delete detail.dataset.sel}
        draw();
      });
    };
    const lab=(value)=>categoryById[value]?.label||'气候';
    function inRing(x,y,ring){
      let inside=false;
      for(let i=0,j=ring.length-1;i<ring.length;j=i++){
        const xi=ring[i][0], yi=ring[i][1], xj=ring[j][0], yj=ring[j][1];
        if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))inside=!inside;
      }
      return inside;
    }
    function inFeature(x,y,feature){
      const rings=feature.r||[];
      if(!rings.length)return false;
      /* 先用外环包盒快速排除绝大多数府界，省掉逐点扫描环上的几十个顶点 */
      const bb=feature.__bb;
      if(bb&&(x<bb[0]||x>bb[2]||y<bb[1]||y>bb[3]))return false;
      if(!inRing(x,y,rings[0]))return false;
      return true;
    }
    function showFeature(feature,stat,year){
      if(detail)detail.dataset.picked=String(selectedYear);
      const rows=stat
        ?[['旱象',`${fmt.format(stat.drought)} 条`],['水患',`${fmt.format(stat.flood)} 条`],['其他气候',`${fmt.format(stat.other)} 条`]]
        :[['本年记录','无气候编码']];
        setDetail(`<div class="dtitle">${esc(feature.n||'府界')} · ${year} 年${BACK}</div>`+
        rows.map(([k,v])=>`<div class="drow"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')+
        '<p class="dnote">面的颜色取自本府界内当年的气候编码：旱象红、水患蓝、其余浅黄。</p>');
      bindBack();
    }
    /* 点击/悬停时取「当前年份」的府界摘要：数值来自最近一次 draw 的 lastWash，不锁死建对象时的年份 */
    function currentStat(feature){ return lastWash.get(feature)||null; }
    /* 府界与府州名只建一次：全部 feature 的 Polygon/Text 都进缓存，之后永不 new */
    function buildBoundaries(){
      if(fuPolys)return;
      fuPolys=new Map(); fuLabels=new Map();
      for(const feature of window.CLIMATE_BOUNDARIES.features){
        const rings=(feature.r||[]).filter((ring)=>ring&&ring.length>2);
        if(!rings.length)continue;
        const outer=rings[0];
        let minX=180,minY=90,maxX=-180,maxY=-90,cx=0,cy=0;
        for(const point of outer){
          if(point[0]<minX)minX=point[0];
          if(point[0]>maxX)maxX=point[0];
          if(point[1]<minY)minY=point[1];
          if(point[1]>maxY)maxY=point[1];
          cx+=point[0];cy+=point[1];
        }
        feature.__bb=[minX,minY,maxX,maxY];
        /* 每个环单独成面（与战事舆图同法），避免多环拼出怪形或留白；
           先不带 map，等当年进入范围再 setMap / show，仍未上图的用 setMap(map) 挂上去 */
        const list=[];
        rings.forEach((ring,index)=>{
          const poly=new AMap.Polygon({path:ring.map((point)=>[point[0],point[1]]),
            fillColor:'#F2C94C',fillOpacity:0,strokeColor:'#C9A227',strokeWeight:index===0?.9:.6,strokeOpacity:0,zIndex:20,
            cursor:'pointer',bubble:true});
          poly.__f=feature;poly.__k='';poly.__on=0;poly.__added=0;
          poly.on('mouseover',()=>tip(`${feature.n||'府界'} · ${selectedYear} 年`));
          poly.on('click',()=>showFeature(feature,currentStat(feature),selectedYear));
          list.push(poly);
        });
        fuPolys.set(feature,list);
        /* 府州名只用 setMap(map)/setMap(null) 控制显隐：hide() 后再 show() 会留下 0×0 的空节点 */
        const fu=new AMap.Text({text:(feature.n||'').replace(/府$|州$|路$/,''),
          position:[cx/outer.length,cy/outer.length],anchor:'center',zIndex:60,style:FU_LBL});
        fu.__f=feature;fu.__on=false;fu.__vis=false;
        fu.on('click',()=>showFeature(feature,currentStat(feature),selectedYear));
        fuLabels.set(feature,fu);
      }
    }
    /* 府州名只在「当年在范围内」且 6.5 级以上时挂到地图上 */
    function applyFuLabels(){
      if(!map||!fuLabels)return;
      const zoom=map.getZoom();
      fuLabels.forEach((label)=>{
        const want=label.__vis&&zoom>=6.5;
        if(label.__on===want)return;
        label.__on=want;
        try{label.setMap(want?map:null)}catch(e){}
      });
    }
    /* 逆地理编码：把历史坐标落到今天的行政区 */
    let geocoder=null; const geoCache={};
    function modernPlace(lng,lat,cb){
      const key=Number(lng).toFixed(3)+','+Number(lat).toFixed(3);
      if(geoCache[key]!=null)return cb(geoCache[key]);
      if(!window.AMap)return cb('');
      const run=()=>{
        try{
          if(!geocoder)geocoder=new AMap.Geocoder({radius:1000});
          geocoder.getAddress([Number(lng),Number(lat)],(status,result)=>{
            /* “今地”只保留到区/县一级：省 + 市 + 区（县），不要街道村镇那么细 */
            let addr='';
            if(status==='complete'&&result&&result.regeocode){
              const rg=result.regeocode, c=rg.addressComponent||{};
              const parts=[];
              if(c.province)parts.push(c.province);
              if(c.city&&c.city!==c.province)parts.push(c.city);
              if(c.district)parts.push(c.district);
              addr=parts.join('');
              if(!addr){
                const full=rg.formattedAddress||'';
                const cut=full.match(/^.+?(?:区|县|旗|市)/);
                addr=cut?cut[0]:full;
              }
            }
            geoCache[key]=addr;cb(addr);
          });
        }catch(e){cb('')}
      };
      if(window.AMap.Geocoder)run();
      else if(AMap.plugin)AMap.plugin('AMap.Geocoder',run);
      else cb('');
    }
    function showPlace(place,year,list){
      /* 点开表情时把镜头收到它“画在图上”的位置（合并过的表情是被散开的那一点），缓动放到 8 级 */
      if(map){
        const tx=place.__px!=null?place.__px:place.x, ty=place.__py!=null?place.__py:place.lat;
        try{if(map.getZoom()<8)map.setZoomAndCenter(8,[tx,ty],false,450)}catch(e){}
      }
      /* 同一个聚合标记下的同类别记录可以上一条/下一条翻着看；不同类别不混在一起。
         若只有一个点但本坐标有多条同类记录，则按子类别（细类）拆成多条逐条翻 */
      let group=(list&&list.length?list:[place]).filter((item)=>item.c===place.c);
      let index=Math.max(0,group.indexOf(place));
      let cur=place;
      if(group.length<=1&&place.n>1&&place.subs&&place.subs.length){
        /* 同一坐标的多条记录按细分展开，逐条可翻（同细分也各自算一条） */
        const list=[];
        place.subs.forEach(([name,mag,dur,count])=>{
          for(let k=0;k<count;k++)list.push({c:place.c,x:place.x,lat:place.lat,p:place.p,n:1,sub:name,mag:mag,dur:dur,__px:place.__px,__py:place.__py});
        });
        if(list.length>1){group=list;index=0;cur=group[0]}
      }
      if(detail)detail.dataset.picked=String(selectedYear);
      const key=`${place.x},${place.lat}`;
      if(detail)detail.dataset.sel=key;
      const paint=(addr)=>{
        if(!detail||detail.dataset.sel!==key)return;
        const rows=[['类别',lab(cur.c)],['细分',cur.sub?subName(cur.c,cur.sub):'—'],
          ['强度',cur.mag!=null&&cur.mag!==''?String(cur.mag):'—'],
          ['持续',cur.dur!=null&&cur.dur!==''?String(cur.dur):'—'],
          ['记录',fmt.format(cur.n)+' 条'],
          ['坐标',`${cur.x}°E, ${cur.lat}°N`],['今地',addr||'定位中…'],['年份',`${year} 年`],['所属',provinceLabel(cur.p)]];
        const nav=group.length>1
          ?`<div class="dnav"><button type="button" class="dnavb" data-d="-1"${index<=0?' disabled':''}>← 上一条</button><span>${index+1} / ${group.length}</span><button type="button" class="dnavb" data-d="1"${index>=group.length-1?' disabled':''}>下一条 →</button></div>`
          :'';
        setDetail(`<div class="dtitle">${esc(cur.p)} · ${esc(lab(cur.c))}${cur.sub?' · '+esc(subName(cur.c,cur.sub)):''}${BACK}</div>`+
          rows.map(([k,v])=>`<div class="drow"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')+
          '<p class="dnote">“今地”由高德逆地理编码给出，是历史坐标对应的当代行政区；「细分」是 REACHES 的子类别编码。</p>'+nav);
        bindBack();
        if(nav)detail.querySelectorAll('.dnavb').forEach((btn)=>btn.addEventListener('click',()=>{
          const next=group[index+Number(btn.dataset.d)];
          if(next)showPlace(next,year,group);
        }));
      };
      paint('');
      modernPlace(place.x,place.lat,(addr)=>paint(addr));
      tip(`${place.p} · ${lab(place.c)} · ${place.n} 条记录${group.length>1?`（${index+1}/${group.length}）`:''}`);
    }
    /* 表情层：同一年份、直径 1km 内的记录并成一颗⭐，表情散到四周；其余保持原位 */
    function renderEmoji(){
      if(!map)return;
      while(emojiOverlays.length){const item=emojiOverlays.pop();try{item.setMap(null)}catch(e){}}
      emojiLabels.length=0;
      const places=emojiPlaces;
      if(!places.length)return;
      const zoom=map.getZoom();
      const scale=Math.min(3.4,Math.max(1,1+(zoom-BASE_ZOOM)*0.35));
      const dpp=360/(256*Math.pow(2,zoom));
      const KM_DEG=111.32, CL_MAX=6;
      const kmBetween=(a,b)=>{
        const midLat=((a.lat+b.lat)/2)*Math.PI/180;
        const dx=(a.x-b.x)*KM_DEG*Math.cos(midLat);
        const dy=(a.lat-b.lat)*KM_DEG;
        return Math.sqrt(dx*dx+dy*dy);
      };
      const clusters=[];
      places.forEach((place)=>{
        if(!emoji[place.c])return;
        let box=null;
        for(const item of clusters){
          if(item.members.length>=CL_MAX)continue;
          /* 只有直径 1km 内（半径 0.5km）的记录才并成聚合标记 */
          if(kmBetween(item,place)<=0.5){box=item;break}
        }
        if(box){box.members.push(place);box.sx+=place.x;box.sy+=place.lat}
        else clusters.push({x:place.x,lat:place.lat,sx:place.x,sy:place.lat,members:[place]});
      });
      const addEmoji=(place,x,lat,siblings)=>{
        /* 记下表情实际画在图上的坐标：合并成黑点后表情被散开，定位要跟着它走 */
        place.__px=x;place.__py=lat;
        const label=new AMap.Text({map:map,text:emoji[place.c],position:[x,lat],anchor:"center",zIndex:70,
          style:emojiStyle(scale)});
        label.on('mouseover',()=>tip(`${place.p} · ${lab(place.c)} · ${fmt.format(place.n)} 条记录`));
        label.on('click',()=>showPlace(place,selectedYear,siblings));
        emojiOverlays.push(label);emojiLabels.push(label);
      };
      /* 散开半径：屏幕约 26px，但最大不超过 0.1°（约 11km），否则低级别会把表情甩到几百公里外 */
      const spread=Math.min(0.1,Math.max(0.012,26*scale*dpp));
      clusters.forEach((cluster)=>{
        const members=cluster.members;
        if(members.length===1){addEmoji(members[0],members[0].x,members[0].lat,members);return}
        const cx=cluster.sx/members.length, cy=cluster.sy/members.length;
        const dot=new AMap.Marker({map:map,position:[cx,cy],anchor:'center',zIndex:74,
          content:'<div class="cl-dot" role="img" aria-label="重叠气候记录">⭐</div>'});
        dot.on('mouseover',()=>tip(`${members.length} 类气候记录重叠于此，点击展开`));
        dot.on('click',()=>{
          /* 点⭐也把镜头收到这里，同样是 8 级、缓动 */
          if(map&&map.getZoom()<8){try{map.setZoomAndCenter(8,[cx,cy],false,450)}catch(e){}}
          showCluster(members,cx,cy,selectedYear);
        });
        emojiOverlays.push(dot);
        members.forEach((place,index)=>{
          const angle=(Math.PI*2*index)/members.length-Math.PI/2;
          addEmoji(place,cx+spread*Math.cos(angle),cy+spread*Math.sin(angle)*1.2,members);
        });
      });
    }
    /* 重叠处的⭐：列出该坐标附近所有类别，逐条可点开 */
    function showCluster(members,x,lat,year){
      if(detail)detail.dataset.picked=String(selectedYear);
      if(detail)detail.dataset.sel=`c:${x},${lat}`;
      const rows=members.map((place,index)=>`<div class="clrow" data-cl="${index}"><span class="cle">${emoji[place.c]||'•'}</span><b>${esc(lab(place.c))}</b><em>${fmt.format(place.n)} 条 · ${esc(place.p)}</em></div>`).join('');
      setDetail(`<div class="dtitle">此处 ${members.length} 类气候记录${BACK}</div>${rows}<p class="dnote">这些记录坐标相邻，已收成一颗⭐、表情散在周围；点上面任一条看该类记录详情。</p>`);
      const box=$('#map-detail');
      if(box)box.querySelectorAll('.clrow').forEach((row)=>{
        row.addEventListener('click',()=>{
          /* 上一条/下一条只在同一类别里翻，不会串到别的类别 */
          const picked=members[Number(row.dataset.cl)];
          const same=members.filter((item)=>item.c===picked.c);
          showPlace(picked,year,same);
        });
      });
      bindBack();
      tip(`此处 ${members.length} 类气候记录`);
    }
    function showBattle(battle,year){
      if(detail)detail.dataset.picked=String(selectedYear);
      /* 「地点」= 该年 CHGIS 府州界里的府州名；「今地」= 高德逆编码到的当代区/县 */
      const hist=[battle.p,battle.q].filter(Boolean).join(' · ');
      const loc=[battle.nc,battle.nd].filter(Boolean).join(' · ');
      const bx0=Number(battle.x), by0=Number(battle.y2);
      let fuName='';
      if(Number.isFinite(bx0)&&Number.isFinite(by0)){
        const fs=(window.CLIMATE_BOUNDARIES&&window.CLIMATE_BOUNDARIES.features)||[];
        for(const f of fs){
          if(f.b>battle.y||f.e<battle.y)continue;
          if(inFeature(bx0,by0,f)){fuName=f.n||'';break}
        }
      }
      const place=fuName||hist||'（该年府州界未覆盖）';
      const key=`b|${battle.n}|${battle.y}|${battle.x}|${battle.y2}`;
      if(detail)detail.dataset.sel=key;
      const paint=(addr)=>{
        if(!detail||detail.dataset.sel!==key)return;
        const bx=Number(battle.x), by=Number(battle.y2);
        /* 逆地理编码可能只返回「中华人民共和国」（海面/境外点），这种不算定位成功 */
        const usable=!!addr&&addr!=='中华人民共和国'&&/(省|自治区|市|区|县|旗)/.test(addr);
        const coord=Number.isFinite(bx)&&Number.isFinite(by)?`${bx}°E, ${by}°N`:'';
        const today=usable?addr:(loc||coord||'无坐标，无法定位');
        const rows=[['年份',`${battle.y} 年`],['朝代',battle.d||'未标注'],['地点',place],
          ['今地',today],['记录',battle.c?`${battle.c} 条`:'—'],
          ['来源',battle.s||battle.src||'战事年表']];
        setDetail(`<div class="dtitle">${esc(battle.n)}${BACK}</div>`+
          rows.map(([k,v])=>`<div class="drow"><span>${esc(k)}</span><b>${esc(String(v))}</b></div>`).join('')+
          `<p class="dnote">当前年份 ${year} 年。“地点”取该年 CHGIS 府州界内的府州名，“今地”是高德逆地理编码到的当代行政区（只保留到区/县一级）；战事点层级高于气候面与表情。</p>`);
        bindBack();
        tip(`${battle.n} · ${battle.y} 年 · ${today}`);
      };
      paint(loc);
      const bx=Number(battle.x), by=Number(battle.y2);
      if(Number.isFinite(bx)&&Number.isFinite(by)){
        modernPlace(bx,by,(addr)=>{if(addr)paint(addr)});
      }
    }
    function drawTimeline(year){
      if(!tl)return;
      const W=320,pad=9;
      const x=(value)=>pad+((value-START)/(END-START))*(W-2*pad);
      let marks='',labels='';
      for(let value=1400;value<=1900;value+=100){
        marks+=`<line x1="${x(value).toFixed(1)}" x2="${x(value).toFixed(1)}" y1="27" y2="39" stroke="#B08A5A" stroke-width="1"/>`;
        labels+=`<text x="${x(value).toFixed(1)}" y="53" font-size="9" fill="#8A6A45" text-anchor="middle">${value}</text>`;
      }
      const cx=x(year);
      tl.innerHTML=`<line x1="${pad}" x2="${W-pad}" y1="36" y2="36" stroke="#D8C6A6" stroke-width="3"/>`+
        `<line x1="${pad}" x2="${cx}" y1="36" y2="36" stroke="#8C1C13" stroke-width="3" opacity=".45"/>`+
        marks+labels+
        `<circle cx="${cx}" cy="36" r="7" fill="#8C1C13" stroke="#F6F1E6" stroke-width="2"/>`;
    }
    const setYear=(year)=>{
      selectedYear=Math.max(START,Math.min(END,Math.round(year)));
      decadeIndex=Math.max(0,Math.min(MAXIDX,Math.floor((selectedYear-START)/10)));
      draw();
    };
    if(tl){
      /* 拖动状态用开关记，不靠 event.buttons：触屏、手写笔、部分触控板在拖动中
         buttons 会是 0，那样时间轴就完全拖不动了 */
      let dragging=false;
      /* 同一帧内的多次 pointermove 只重绘一次：先攒目标年份，rAF 到点再统一 setYear */
      let pendingYear=null, rafId=0;
      const flush=()=>{
        rafId=0;
        const year=pendingYear;
        pendingYear=null;
        if(year!=null)setYear(year);
      };
      const seek=(event)=>{
        const rect=tl.getBoundingClientRect();
        const ratio=Math.min(1,Math.max(0,(event.clientX-rect.left)/rect.width));
        pendingYear=START+ratio*(END-START);
        if(!rafId)rafId=requestAnimationFrame(flush);
      };
      /* 松手时补一次同步落图，保证最后一次拖动真的生效 */
      const stop=()=>{
        dragging=false;tl.classList.remove('dragging');
        if(rafId){cancelAnimationFrame(rafId);rafId=0}
        if(pendingYear!=null){const year=pendingYear;pendingYear=null;setYear(year)}
      };
      tl.addEventListener('pointerdown',(event)=>{
        dragging=true;tl.classList.add('dragging');
        event.preventDefault();
        try{tl.setPointerCapture(event.pointerId)}catch(e){}
        seek(event);
      });
      tl.addEventListener('pointermove',(event)=>{if(dragging)seek(event)});
      tl.addEventListener('pointerup',stop);
      tl.addEventListener('pointercancel',stop);
      tl.addEventListener('lostpointercapture',stop);
      tl.addEventListener('keydown',(event)=>{
        if(event.key==='ArrowLeft'){event.preventDefault();setYear(selectedYear-1)}
        if(event.key==='ArrowRight'){event.preventDefault();setYear(selectedYear+1)}
      });
    }
    /* 全局左右键：不在输入框里时，一年一年挪时间轴 */
    document.addEventListener('keydown',(event)=>{
      const tag=((event.target&&event.target.tagName)||'').toUpperCase();
      if(tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT')return;
      if(event.key==='ArrowLeft'){event.preventDefault();setYear(selectedYear-1)}
      if(event.key==='ArrowRight'){event.preventDefault();setYear(selectedYear+1)}
    });
    if(yearInput){
      const applyYear=()=>{
        const year=Number(yearInput.value);
        if(!Number.isFinite(year))return;
        setYear(Math.max(START,Math.min(END,Math.round(year))));
      };
      yearInput.addEventListener('change',applyYear);
      const go=$('#map-year-go');
      if(go)go.addEventListener('click',applyYear);
    }
    /* 今地名检索：与战事舆图同一个高德 PlaceSearch */
    let placeSearch=null,searchPin=null;
    function bindResults(pois){
      if(!sRes)return;
      if(!pois.length){sRes.innerHTML='<div>未找到该地名</div>';sRes.classList.add('on');return}
      sRes.innerHTML=pois.map((poi,index)=>`<div data-i="${index}"><b>${esc(poi.name||'')}</b><br><span style="color:#8A6A45">${esc([poi.pname,poi.cityname,poi.adname,poi.address].filter(Boolean).join(' '))}</span></div>`).join('');
      sRes.classList.add('on');
      sRes.querySelectorAll('div[data-i]').forEach((row)=>{
        row.addEventListener('click',()=>{
          const poi=pois[Number(row.dataset.i)];
          if(!poi||!poi.location||!map)return;
          map.setZoomAndCenter(12,poi.location);
          if(searchPin)searchPin.setMap(null);
          searchPin=new AMap.Marker({map:map,position:poi.location,anchor:'center',zIndex:300,
            content:'<div style="width:11px;height:11px;border-radius:50%;background:#1E6B52;border:2px solid #FFFDF7;box-shadow:0 0 6px rgba(30,107,82,.5)"></div>'});
          sRes.classList.remove('on');
          if(detail)detail.dataset.picked="1";
          setDetail(`<div class="dtitle">今 · ${esc(poi.name||'')}</div><div class="drow"><span>现址</span><b>${esc([poi.pname,poi.cityname,poi.adname,poi.address].filter(Boolean).join(' '))}</b></div><p class="dnote">已在地图上定位到今天的位置；历史记录仍按所选年份显示。</p>`);
        });
      });
    }
    function runSearch(){
      const keyword=(sInput&&sInput.value||'').trim();
      if(!keyword||!window.AMap)return;
      if(!placeSearch){
        AMap.plugin(['AMap.PlaceSearch'],()=>{
          placeSearch=new AMap.PlaceSearch({pageSize:10});
          placeSearch.search(keyword,(status,result)=>bindResults((result&&result.poiList&&result.poiList.pois)||[]));
        });
        return;
      }
      placeSearch.search(keyword,(status,result)=>bindResults((result&&result.poiList&&result.poiList.pois)||[]));
    }
    if(sBtn)sBtn.addEventListener('click',runSearch);
    if(sInput)sInput.addEventListener('keydown',(event)=>{if(event.key==='Enter'){event.preventDefault();runSearch()}});
    if(region)region.addEventListener('change',()=>{fitRegion();draw()});
    /* 选中省份时，把镜头收到该省范围；回到全国则复位 */
    function fitRegion(){
      if(!map||!region)return;
      const prov=region.value;
      if(!prov){try{map.setZoomAndCenter(4.6,[110.5,33.5],true)}catch(e){}return}
      const pts=POINTS.filter((item)=>item.p===prov&&(item.yr!=null?item.yr===selectedYear:true));
      if(!pts.length)return;
      let minX=180,maxX=-180,minY=90,maxY=-90;
      pts.forEach((item)=>{minX=Math.min(minX,item.x);maxX=Math.max(maxX,item.x);minY=Math.min(minY,item.lat);maxY=Math.max(maxY,item.lat)});
      const pad=0.3;
      minX-=pad;maxX+=pad;minY-=pad;maxY+=pad;
      /* 手算能容纳该省范围的缩放级别，避免 setBounds 在 file:// 下把 zoom 弄成 NaN */
      const size=(map.getSize&&map.getSize())||{width:1024,height:700};
      const w=size.width||1024,h=size.height||700;
      const libOf=Math.max(0.02,(maxY-minY));
      const cosLat=Math.max(0.2,Math.cos(((minY+maxY)/2)*Math.PI/180));
      const zx=Math.log2((w*360)/(256*Math.max(0.05,maxX-minX)));
      const zy=Math.log2((h*360)/(256*Math.max(0.05,libOf/cosLat)));
      const z=Math.max(3.5,Math.min(12,Math.min(zx,zy)));
      try{map.setZoomAndCenter(z,[(minX+maxX)/2,(minY+maxY)/2],false,520)}catch(e){}
    }
    if(type)type.addEventListener('change',draw);
    if(decade)decade.addEventListener('input',draw);
    document.querySelectorAll('[data-map-mode]').forEach((button)=>button.addEventListener('click',()=>{
      mapMode=button.dataset.mapMode;
      document.querySelectorAll('[data-map-mode]').forEach((item)=>item.classList.toggle('is-active',item===button));
      draw();
    }));
    document.querySelectorAll('[data-map-mode]').forEach((item)=>item.classList.toggle('is-active',item.dataset.mapMode===mapMode));
    document.querySelectorAll('[data-map-zoom]').forEach((button)=>button.addEventListener('click',()=>{
      if(!map)return;
      const action=button.dataset.mapZoom;
      if(action==='in')map.zoomIn();
      else if(action==='out')map.zoomOut();
      else map.setZoomAndCenter(4.6,[110.5,33.5]);
    }));
    /* 右侧栏下滑时，顶部导航淡出 */
    const sidePanel=document.querySelector('.mapside');
    if(sidePanel){
      const sideNav=sidePanel.querySelector('.sidenav');
      if(sideNav)sidePanel.addEventListener('scroll',()=>sideNav.classList.toggle('dim',sidePanel.scrollTop>12),{passive:true});
    }
    /* 点位索引：初始化时按年（旧格式按十年窗）分桶，拖动时不再全表扫两万条 */
    let pointsByYear=null, pointsByDecade=null;
    function buildPointIndex(){
      if(pointsByYear)return;
      pointsByYear=new Map(); pointsByDecade=new Map();
      for(const item of POINTS){
        const byYear=item.yr!=null;
        const bucket=byYear?pointsByYear:pointsByDecade;
        const key=byYear?item.yr:item.d;
        const list=bucket.get(key);
        if(list)list.push(item);else bucket.set(key,[item]);
      }
    }
    function pointsOfYear(){
      buildPointIndex();
      const byYear=pointsByYear.get(selectedYear), byDecade=pointsByDecade.get(decadeIndex);
      if(byYear&&byDecade)return byYear.concat(byDecade);
      return byYear||byDecade||[];
    }
    function draw(){
      const start=START+decadeIndex*10, end=Math.min(start+9,END);
      const selectedType=type?type.value:'all', selectedProvince=region?region.value:'';
      const boundaries=window.CLIMATE_BOUNDARIES.features.filter((feature)=>feature.b<=selectedYear&&feature.e>=selectedYear);
      const places=pointsOfYear().filter((item)=>(selectedType==='all'||item.c===selectedType)&&(!selectedProvince||item.p===selectedProvince));
      const maxCount=Math.max(1,...places.map((place)=>place.n));
      const battles=mapMode==='both'?warsForMap.filter((battle)=>battle.y===selectedYear&&(!selectedProvince||selectedProvince==='cn'||selectedProvince==='全国'||(selectedProvince==='福建省'&&window.BATTLES?.includes(battle)))).filter((battle)=>Number.isFinite(Number(battle.x))&&Number.isFinite(Number(battle.y2))):[];
      const total=places.reduce((sum,place)=>sum+place.n,0);
      if(decade)decade.value=String(decadeIndex);
      if(yearInput&&document.activeElement!==yearInput)yearInput.value=String(selectedYear);
      if(big)big.textContent=String(selectedYear);
      const yearLabel=$('#map-year'); if(yearLabel)yearLabel.textContent=`公元 ${selectedYear} 年`;
      const setText=(id,value)=>{const el=$('#'+id);if(el)el.textContent=value};
      setText('map-war-count',mapMode==='weather'?'已隐藏':fmt.format(battles.length));
      setText('map-count',fmt.format(total));
      setText('map-sites',fmt.format(places.length));
      setText('map-boundary-year',`${selectedYear} 年 · ${boundaries.length} 府界`);
      setText('map-category-name',selectedType==='all'?'全部类别':typeLabel(selectedType));
      const keyDot=document.querySelector('.map-key i');
      if(keyDot)keyDot.style.background=selectedType==='all'?'#B23A2A':(areaStyle(selectedType).fill);
      const legend=$('#map-legend');
      if(legend)legend.innerHTML=[['drought','旱象'],['flood','水患'],['other','有记载·无旱涝'],['none','无记录'],['war','战事']].map(([id,name])=>`<span><i style="background:${id==='drought'?'#C0392B':id==='flood'?'#2E6DA4':id==='war'?'#8C1C13':id==='other'?'#F2C94C':'#FBE3A6'}"></i>${name}</span>`).join('');
      drawTimeline(selectedYear);
      $('#map-loading').hidden=true;
      if(!map)return;
      clear();
      /* 先按“府界”汇总当年的气候编码：旱象红面、水患蓝面、其余浅黄面 */
      const wash=new Map();
      places.forEach((place)=>{
        for(const feature of boundaries){
          if(!inFeature(place.x,place.lat,feature))continue;
          let stat=wash.get(feature);
          if(!stat){stat={drought:0,flood:0,other:0};wash.set(feature,stat)}
          const count=place.n||1;
          if(place.c==='drought')stat.drought+=count;
          else if(place.c==='flood')stat.flood+=count;
          else stat.other+=count;
          break;
        }
      });
      /* 府界面与府州名：对象只在首次绘制时建好，之后每次只做差量（显隐 + 换色） */
      buildBoundaries();
      lastWash=wash;
      for(const feature of window.CLIMATE_BOUNDARIES.features){
        const on=feature.b<=selectedYear&&feature.e>=selectedYear;
        const stat=on?wash.get(feature):null;
        /* 没有记录的府也铺浅黄，保证所有府界都被渲染 */
        let fill='#F2C94C', opacity=.30, stroke='#C9A227';
        if(stat){
          if(stat.drought>0&&stat.drought>=stat.flood){fill='#C0392B';opacity=.55;stroke='#8C2A1E'}
          else if(stat.flood>0){fill='#2E6DA4';opacity=.55;stroke='#1F4C74'}
          else {fill='#F2C94C';opacity=.55}
        }
        const key=`${fill}|${opacity}|${stroke}`;
        const polys=fuPolys.get(feature);
        if(polys){
          for(const poly of polys){
            if(!on){if(poly.__on){poly.hide();poly.__on=0}continue}
            if(!poly.__on){
              if(poly.__added)poly.show();else{poly.setMap(map);poly.__added=1}
              poly.__on=1;
            }
            /* 指纹相同就不重设样式，避免拖动帧里反复触发重绘 */
            if(poly.__k!==key){
              poly.setOptions({fillColor:fill,fillOpacity:opacity,strokeColor:stroke,strokeOpacity:.6});
              poly.__k=key;
            }
          }
        }
        const label=fuLabels.get(feature);
        if(label)label.__vis=on;
      }
      /* 表情层交给 renderEmoji：同年、近处的记录会合并成⭐聚合标记 */
      emojiPlaces=places;
      renderEmoji();
      /* 战事点：更大、层级高于一切气候要素 */
      battles.forEach((battle)=>{
        const place=[battle.p,battle.q,battle.nc,battle.nd].filter(Boolean).join(' · ')||'地点未标注';
        const pin=new AMap.Marker({map:map,position:[Number(battle.x),Number(battle.y2)],anchor:"center",zIndex:200,
          content:'<div class="war-pin">⚔</div>'});
        pin.on('mouseover',()=>tip(`${battle.n} · ${battle.y} 年 · ${place}`));
        pin.on('click',()=>showBattle(battle,selectedYear));
        ephemeral.push(pin);
      });
      if(detail&&detail.dataset.picked&&detail.dataset.picked!==String(selectedYear))delete detail.dataset.picked;
      if(detail&&!detail.dataset.picked){
        setDetail(`<p class="dhint">${selectedProvince?provinceLabel(selectedProvince):'全国'} · ${selectedYear} 年：${fmt.format(places.length)} 个气候坐标、${fmt.format(total)} 条记录${mapMode==='both'?`；当年战事 ${battles.length} 场`:''}。点地图上的面、表情或战事点看详情。</p>`);
      }
      syncScale();
    }
    /* 缩放联动：表情与战事点随级数放大，府州名到 6.5 级才出现 */
    function syncScale(){
      if(!map)return;
      const zoom=map.getZoom();
      const scale=Math.min(3.4,Math.max(1,1+(zoom-BASE_ZOOM)*0.35));
      const host=document.getElementById('climate-map');
      if(host)host.style.setProperty('--mk',scale.toFixed(2));
      emojiLabels.forEach((label)=>{
        const style=emojiStyle(scale);
        try{label.setStyle?label.setStyle(style):label.setOptions({style:style})}catch(e){}
      });
      applyFuLabels();
    }
    /* 底图：与战事舆图、诸生地图同一套高德配置与海陆配色 */
    function boot(){
      if(!window.AMap){
        $('#map-loading').textContent='底图未能加载（离线或密钥限制），右侧统计仍可使用';
        draw();
        return;
      }
      map=new AMap.Map("climate-map",{zoom:4.6,center:[110.5,33.5],zooms:[3,20],keyboardEnable:false,
        mapStyle:"amap://styles/fresh",showLabel:false});
      /* 缩放过程中只更新便宜的比例变量，表情字号等缩放结束再统一刷新，动画才不卡 */
      map.on('zoomchange',()=>{
        const host=document.getElementById('climate-map');
        if(host)host.style.setProperty('--mk',Math.min(3.4,Math.max(1,1+(map.getZoom()-BASE_ZOOM)*0.35)).toFixed(2));
      });
      map.on('zoomend',syncScale);
      (window.PROV&&window.PROV.features||[]).forEach((feature)=>{
        if(!feature||!feature.r)return;
        new AMap.Polygon({map:map,path:feature.r.map((ring)=>ring.map((point)=>[point[0],point[1]])),
          fillColor:"#DCEBD2",fillOpacity:.24,strokeColor:"#B7CEA9",strokeWeight:.8,strokeOpacity:.8,zIndex:5});
      });
      draw();
    }
    boot();
  }

  function render() {
    setScopeText();
    if(page==='home')drawHome();
    if(page==='records')drawRecords();
    /* 合并页：气候志与气候记录两块同时在一个 DOM 里，各自按存在的节点初始化 */
    if(page==='merged'){drawHome();drawRecords();drawCenturyHeat();drawCenturyShare();}
  }
  typeOptions();regionOptions();setupControls();setupYearRange();setupNavFade();render();setupMap();
})();
