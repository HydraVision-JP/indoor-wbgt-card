/*!
MIT License

Copyright (c) 2026 株式会社HydraVision

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
// Indoor WBGT Monitor v1.1.1 • History • HA read-only.
const TAG = "indoor-wbgt-card";
const ranges = [[14,25,"caution","#59a6d5"],[25,28,"warning","#edcb48"],
  [28,31,"severe_warning","#ec8a25"],[31,40,"danger","#dc4141"]];
const words = {
  ja: {
    show_details:"温湿度・更新情報を表示", show_di:"不快指数（DI）と体感を表示", show_history:"24時間の履歴を表示",
    peak:"過去24時間の最高推定WBGT", partial:"24時間内・取得できた期間の最高", now:"現在",
    atStart:"24時間前の時点", today:"今日", yesterday:"昨日", details:"推定WBGTの詳細を開く",
    empty:"過去24時間に有効な推定記録はありません", historyError:"履歴を取得できません", loading:"履歴を読み込み中…",
    lowTemp:"室温が21℃を下回っています。", highTemp:"室温が40℃を超えています。", lowRH:"湿度が20%を下回っています。",
    offline:"Home Assistant との接続を確認してください。",
    startupHelp:"起動中の表示が続く場合は、統合の状態を確認してください。",
    bothLate:"温湿度が長時間未更新",
    health:{fresh:"更新あり",waiting:"初回確認待ち",stale:"更新待ち",overdue:"長時間未更新",
      disconnected:"接続なし",unconfirmed:"時刻未確認",input_unavailable:"取得不可",invalid_unit:"単位異常",invalid_input:"入力値異常"},
    activity:{active:"機器稼働中",unconfirmed:"機器の応答未確認",disconnected:"接続なし",separate:"別機器",unknown:"機器の対応不明"},
    temperature_wait:"温度更新待ち",humidity_wait:"湿度更新待ち",
    temperature_late:"温度が長時間未更新",humidity_late:"湿度が長時間未更新",
    sensation:"体感の目安（個人差があります）",
    feelings:["寒い","肌寒い","暑くも寒くもない","快適","暑くない","やや暑い","暑い","非常に暑い"],
    di:"不快指数（DI）", title:"暑さ指数", estimate:"暑さ指数（推定WBGT）", temperature:"室温", humidity:"湿度",
    status:"データ状態", device:"WBGTデバイス", choose:"デバイスを選択", missing:"WBGTデバイスを確認してください",
    caution:"注意", warning:"警戒", severe_warning:"厳重警戒", danger:"危険", not_assessed:"判定不能",
    recalculating:"再計算中", initializing:"起動中", valid:"有効", waiting:"更新確認待ち", input_unavailable:"センサー取得不可", invalid_input:"入力値異常",
    invalid_unit:"単位異常", stale:"更新未確認", outside_range:"推定範囲外", above_range:"高温・推定範囲超過",
    not_applicable:"適用対象外", reference:"前回の推定WBGT（参考）", reported:"HAへの報告時刻",
    bounds:["25未満","25–27","28–30","31以上"], upgrade:"温湿度の自動表示には統合 v0.9.0 以降が必要です。"
  },
  en: {
    show_details:"Show temperature, humidity and update details", show_di:"Show Discomfort Index (DI) and sensation", show_history:"Show 24-hour history",
    peak:"24h peak estimated WBGT", partial:"24h peak (available data)", now:"Now",
    atStart:"24 hours ago", today:"Today", yesterday:"Yesterday", details:"Open estimated WBGT details",
    empty:"No valid estimates in the last 24 hours", historyError:"Unable to load history", loading:"Loading history…",
    lowTemp:"Temperature is below 21°C.", highTemp:"Temperature exceeds 40°C.", lowRH:"Humidity is below 20%.",
    offline:"Check the connection to Home Assistant.",
    startupHelp:"Still initializing? Check the integration in Home Assistant.",
    bothLate:"Both inputs overdue",
    health:{fresh:"Recent",waiting:"Awaiting report",stale:"Awaiting update",overdue:"Overdue",
      disconnected:"Disconnected",unconfirmed:"Time unknown",input_unavailable:"Unavailable",invalid_unit:"Invalid unit",invalid_input:"Invalid value"},
    activity:{active:"Device active",unconfirmed:"Activity unconfirmed",disconnected:"Disconnected",separate:"Separate devices",unknown:"Device link unknown"},
    temperature_wait:"Awaiting temperature",humidity_wait:"Awaiting humidity",
    temperature_late:"Temperature overdue",humidity_late:"Humidity overdue",
    sensation:"Typical sensation (varies by person)",
    feelings:["Cold","Chilly","Neutral","Comfortable","Not hot","Slightly hot","Hot","Very hot"],
    di:"Discomfort Index (DI)", title:"Indoor WBGT", estimate:"Estimated WBGT", temperature:"Temperature", humidity:"Humidity",
    status:"Data status", device:"WBGT device", choose:"Select a device", missing:"Check your WBGT device",
    caution:"Caution", warning:"Warning", severe_warning:"Severe warning", danger:"Danger", not_assessed:"Not assessed",
    recalculating:"Recalculating", initializing:"Initializing", valid:"Valid", waiting:"Waiting for fresh reports", input_unavailable:"Input unavailable", invalid_input:"Invalid input",
    invalid_unit:"Invalid unit", stale:"Report not confirmed", outside_range:"Outside estimation range",
    above_range:"High temperature / above range", not_applicable:"Not applicable",
    reference:"Last estimated WBGT (reference)", reported:"Reported to Home Assistant",
    bounds:["Below 25","25–27","28–30","31 or more"], upgrade:"Automatic input display requires integration v0.9.0 or later."
  }
};
const language = hass => /^ja(-|$)/i.test(hass?.language || "") ? "ja" : "en";
const showDI = (config,hass) => config.show_di ?? (hass.config?.country?.toUpperCase() === "JP");
const displayZone = hass => hass.locale?.time_zone==="local" ? undefined : hass.config?.time_zone;
const escapeHTML = x => String(x).replace(/[&<>"']/g, c => "&#"+c.charCodeAt(0)+";");
const number = v => (typeof v === "number" || (typeof v === "string" && v.trim())) &&
  Number.isFinite(Number(v)) ? Number(v) : null;

function rooms(hass) {
  const devices = new Map();
  for (const e of Object.values(hass?.entities || {})) {
    if (e.platform !== "indoor_wbgt" || !e.device_id ||
        !["status","wbgt","guideline","di"].includes(e.translation_key)) continue;
    const id = e.device_id;
    const device = hass.devices?.[id];
    if (!devices.has(id)) devices.set(id,{id,name:device?.name_by_user || device?.name || id});
    devices.get(id)[e.translation_key] = e.entity_id;
  }
  return [...devices.values()].filter(r=>r.status && r.wbgt && r.guideline);
}

function readRoom(hass, room, config) {
  const states = hass.states;
  const source = states[room.status];
  const a = source?.attributes || {};
  const tid = a.temperature_entity_id || config.temperature;
  const hid = a.humidity_entity_id || config.humidity;
  const t = states[tid], h = states[hid];
  const temp = number(t?.state), rh = number(h?.state);
  const unit = t?.attributes?.unit_of_measurement;
  const value = number(states[room.wbgt]?.state);
  const level = states[room.guideline]?.state;
  let status = source?.state;
  if (!["valid","waiting","input_unavailable","invalid_input","invalid_unit","stale",
    "outside_range","above_range","not_applicable"].includes(status)) status = "input_unavailable";
  const initializing = !source?.state || a.restored === true || ["unknown","unavailable"].includes(source.state);
  if (initializing) status = "initializing";
  const legacy = !initializing && !tid && !hid && source.state===status;
  // Suppress transient mismatches while HA is delivering the three entity updates.
  if (status === "valid" && (!Number.isInteger(value) || value < 0 ||
      level !== ranges.find(([,end],i)=>i===3 || value<end)[2])) status = "waiting";
  const tempOK = temp !== null && ["°C","°F"].includes(unit);
  const humidityOK = rh !== null && rh>=0 && rh<=100 && h?.attributes?.unit_of_measurement==="%";
  const inputsOK = tempOK && humidityOK;
  // Raw input changes may arrive before the coordinator's next diagnostics.
  if (!legacy && !inputsOK && status === "valid") status = "input_unavailable";
  // Input, estimate and diagnostics can arrive in separate HA messages.
  // Older integrations have no snapshot and retain their original behavior.
  if (status==="valid" && inputsOK && Object.hasOwn(a,"evaluated_wbgt") &&
      (a.evaluated_temperature!==temp || a.evaluated_unit!==unit ||
       a.evaluated_humidity!==rh || a.evaluated_wbgt!==value)) {
    return {status:"recalculating",value:null,level:"not_assessed",health:null,
      temp:null,rh:null,unit,legacy:false,reference:null};
  }
  const show = inputsOK && ["valid","outside_range","above_range","not_applicable"].includes(status);
  const health = !initializing && !legacy && a.temperature_health && a.humidity_health
    ? {temperature:a.temperature_health,humidity:a.humidity_health,
       temperature_reported:a.temperature_reported,humidity_reported:a.humidity_reported,
       activity:a.device_activity} : null;
  if (health) {
    for (const [key,input,ok] of [["temperature",t,tempOK],["humidity",h,humidityOK]]) {
      if (ok || health[key]!=="fresh") continue;
      health[key] = !input || ["unknown","unavailable"].includes(input.state)
        ? "input_unavailable" : number(input.state)===null || (key==="humidity" && (rh<0 || rh>100))
          ? "invalid_input" : "invalid_unit";
      health[key+"_reported"] = undefined;
    }
  }
  const recent = key => health?.[key]==="fresh" && status!=="valid";

  // Never pair the DI entity with a different sample during HA updates.
  const diState = states[room.di];
  const di = number(diState?.state);
  const sameSample = inputsOK && a.evaluated_temperature === temp && a.evaluated_unit === unit &&
    a.evaluated_humidity === rh && a.evaluated_di === di;
  const currentDI = sameSample && !diState?.attributes?.restored &&
    (status === "valid" || status === "outside_range") ? di : null;
  const prev = number(a.last_valid_wbgt);
  const times = [a.last_valid_temperature_reported,a.last_valid_humidity_reported];
  const reference = status==="stale" && Number.isInteger(prev) && times.every(x=>typeof x==="string" && Number.isFinite(Date.parse(x)))
    ? {prev,times} : null;
  return {status, legacy, reference, unit:unit==="°F"?"°F":"°C",
    value:status==="valid"?value:null, level:status==="valid"?level:"not_assessed",
    health, di:currentDI,
    temp:tempOK && (show || recent("temperature")) ? temp : null,
    rh:humidityOK && (show || recent("humidity")) ? rh : null};
}

const DAY = 86400000;
const MINUTE = 60000;

// Only the integration's estimate has numeric states exclusively while valid.
// Keep invalid states as separators, including unknown or malformed values.
export function readHistory(response, id, end) {
  if (!Array.isArray(response)) throw new Error("Invalid history");
  const rows = response.find(series => series[0]?.entity_id === id);
  if (!rows && response.length && !response.every(series => Array.isArray(series) && !series.length))
    throw new Error("Unexpected history entity");
  const points = [];
  for (const row of rows || []) {
    const time = Date.parse(row.last_changed ?? row.last_updated);
    if (row.entity_id !== id || !Number.isFinite(time)) throw new Error("Invalid history row");
    const value = number(row.state);
    if (time <= end) points.push({time, value:Number.isInteger(value) &&
      value >= ranges[0][0] && value <= ranges.at(-1)[1] ? value : null});
  }
  return points.sort((a,b)=>a.time-b.time);
}

export function summarize(points, now) {
  const start = now - DAY;
  const segments = [];
  let peak, segment, low = Infinity;
  for (const p of points) {
    if (p.time < start || p.time > now) continue;
    if (p.value === null) {
      segment = null;
      continue;
    }
    if (!segment) segments.push(segment = []);
    segment.push(p);
    low = Math.min(low,p.value);
    if (!peak || p.value > peak.value) peak = p;
  }
  return {peak,segments,low};
}

function historyMarkup(history, lang, zone) {
  const l = words[lang];
  if (history.error) return l.historyError;
  if (!history.points) return l.loading;
  const {points,now} = history;
  const {peak,segments,low} = summarize(points,now);
  const partial = history.coveredFrom > now-DAY;
  if (!peak) return l.empty;
  const start = now - DAY;
  const clock = new Intl.DateTimeFormat(lang,{timeZone:zone,hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
  const date = new Intl.DateTimeFormat(lang,{timeZone:zone});
  const day = date.format(peak.time)===date.format(now) ? l.today : l.yesterday;
  const when = peak.time <= start ? l.atStart : day+" "+clock.format(peak.time);
  const x = t => (Math.max(0,t-start)*600/DAY).toFixed(2);
  // Leave at least one unit of headroom. A six-unit span keeps small changes modest.
  const mid = Math.round((low+peak.value)/2);
  const half = Math.max(3,mid-low+1);
  const y = v => +(50+(mid-v)*50/half).toFixed(2);
  const labels = [mid+half,mid,mid-half].map(v=>`<span>${v}</span>`).join("");
  const markers = [];
  const chart = segments.map(run=>{
    for (const p of run) {
      if (run.length>1 && p!==peak && p!==points.at(-1)) continue;
      const tone = ranges.find(([,end],i)=>i===3 || p.value<end)[3];
      markers.push(`<i class="sample" style="left:${(p.time-start)*100/DAY}%;top:${y(p.value)}%;--tone:${tone}"></i>`);
    }
    if (run.length===1) return "";
    const first = x(run[0].time), last = x(run.at(-1).time);
    const line = run.map((p,i)=>i ? `H${x(p.time)}V${y(p.value)}` : `M${first} ${y(p.value)}`).join("");
    return `<path d="${line}V100H${first}Z" fill="url(#wbgt-fade)"/>
      <path d="${line}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`;
  }).join("");
  const ticks = [0,6,12,18,24].map(h=>`<span style="left:${h/24*100}%">${h===24?l.now:clock.format(start+h*3600000)}</span>`).join("");
  return `<button type="button" class="trend" title="${l.details}">
    <span class="peak">${partial?l.partial:l.peak} <strong>${peak.value}</strong> <span>（${when}）</span></span>
    <span class="plot" aria-hidden="true">
      <span class="scale">${labels}</span>
      <svg viewBox="0 0 600 100" preserveAspectRatio="none">
        <defs><linearGradient id="wbgt-fade" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100">
          <stop stop-color="currentColor" stop-opacity=".26"/><stop offset="1" stop-color="currentColor" stop-opacity=".02"/>
        </linearGradient></defs>
        ${chart}
      </svg>${markers.join("")}
    </span>
    <span class="ticks">${ticks}</span>
  </button>`;
}

// Replace the last minute on each refresh to include late Recorder writes.
// A new room owns a new object, so an older promise cannot update its view.
class History {
  constructor(id, card) {
    this.id = id;
    this.card = card;
    this.timer = setInterval(()=>this.refresh(), MINUTE);
  }
  stop() {
    clearInterval(this.timer);
    this.card = null;
  }
  async refresh() {
    if (this.loading || !this.card) return;
    this.loading = true;
    const now = Date.now(), start = now-DAY;
    const incremental = this.now > start + MINUTE && this.now <= now;
    const from = incremental ? this.now-MINUTE : start;
    const query = new URLSearchParams({filter_entity_id:this.id,end_time:new Date(now).toISOString(),no_attributes:"1"});
    if (incremental) query.set("skip_initial_state","1");
    try {
      const path = "history/period/"+new Date(from).toISOString()+"?"+query;
      const response = await this.card._wbgtHass.callApi("GET",path);
      const fresh = readHistory(response,this.id,now);
      if (incremental) {
        const kept = this.points.filter(p=>p.time>=start && p.time<=from);
        if (this.points[0]?.initial && this.points[0].time<start && !(this.points[1]?.time<=start))
          kept.unshift({...this.points[0],time:start});
        this.points = kept.concat(fresh.filter(p=>p.time>from));
      } else {
        // HA may include the state already in effect at the query boundary.
        // Only the initial response can establish that state, never an expired peak.
        const initial = fresh.findLast(p=>p.time<=start);
        this.points = fresh.filter(p=>p.time>start);
        if (initial) this.points.unshift({...initial,time:start,initial:true});
        this.coveredFrom = this.points[0]?.time ?? now;
      }
      this.now = now;
      this.error = false;
    } catch {
      this.error = true;
    } finally {
      this.key = null;
      this.loading = false;
      this.card?.renderHistory();
    }
  }
}

const css = `
  :host {display:block; color:var(--primary-text-color); --muted:var(--secondary-text-color,#69717a)}
  ha-card {display:block;padding:14px 16px;container-type:inline-size;box-sizing:border-box}
  header,.status,.times {display:flex;align-items:center;justify-content:space-between;gap:8px}
  header {font-size:16px;font-weight:600}
  .room {font-size:13px;color:var(--muted);font-weight:400;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:52%}
  svg {display:block;width:70%;max-width:248px;margin:6px auto 0;fill:currentColor}
  .level {text-align:center;font-weight:650;font-size:18px;line-height:26px}
  .dot {display:inline-block;border-radius:50%;background:var(--tone);height:.7em;width:.7em}
  .bands,.inputs {display:grid;grid-template-columns:repeat(4,1fr);margin:14px 0 0;text-align:center}
  .bands {font-size:clamp(11px,3.45cqw,14px);line-height:1.5;align-items:start}
  ha-card[lang="en"] .bands {grid-template-columns:1fr 1fr 1.36fr 1fr}
  .bands > div {display:grid;grid-row:span 3;grid-template-rows:subgrid;justify-items:center;align-items:center;align-self:stretch}
  .bands span,.inputs span {display:block;color:var(--muted)}
  .bands .dot {display:block;margin:0 auto 5px}
  .inputs {grid-template-columns:repeat(2,minmax(0,1fr));border-top:1px solid var(--divider-color,#ddd);padding-top:12px;gap:8px;text-align:left}
  .inputs.with-di {grid-template-columns:repeat(2,minmax(0,1fr)) minmax(120px,.9fr)}
  @container (max-width:375px) {
    .inputs.with-di {grid-template-columns:repeat(2,minmax(0,1fr))}
    .inputs .di {grid-column:1/-1;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
    .inputs .di .detail {margin:0 0 0 auto}
    .inputs .di strong {margin:0 0 0 auto}
  }
  .inputs div {padding:8px 10px;border-radius:9px;background:color-mix(in srgb,currentColor 4%,transparent);font-size:13px}
  .inputs .detail {margin-top:4px;font-size:12px;overflow-wrap:anywhere}
  .detail i {margin-right:4px}
  .inputs strong {display:block;font-size:21px;margin-top:5px;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
  small {font-size:14px}
  .status,.times,aside {font-size:13px;margin-top:10px;color:var(--muted)}
  .status span {white-space:nowrap}
  .status b {border-radius:14px;background:#ffeadf;color:#923812;padding:3px 9px;text-align:center;font-weight:500}
  .status .valid {background:#dff5e7;color:#126641}
  aside {padding-top:10px;border-top:1px solid var(--divider-color,#ddd)}
  aside strong {display:block;margin-bottom:5px;color:var(--primary-text-color)}
  .times {margin-top:3px;flex-wrap:wrap}
  .reason {text-align:center;padding:20px 0 8px;color:var(--muted)}
  .reason strong {display:block;color:var(--primary-text-color);font-size:18px;margin-bottom:5px}
  .history {font-size:clamp(12px,4cqw,13px);margin-top:14px;border-top:1px solid var(--divider-color,#ddd);padding-top:12px;color:var(--muted)}
  .trend {display:block;border:0;background:none;width:100%;padding:0;font:inherit;color:inherit;cursor:pointer;text-align:left}
  .trend:focus-visible {outline:2px solid var(--primary-color,#1483b6);outline-offset:3px}
  .peak {display:flex;align-items:baseline;flex-wrap:wrap;gap:0 4px;color:var(--primary-text-color);font-size:clamp(11px,3.85cqw,14px)}
  @container (max-width:310px){.peak {letter-spacing:-.045em;column-gap:2px}}
  .peak strong {font-size:1.35em}
  .peak span {color:var(--muted);white-space:nowrap}
  .plot,.ticks {display:block;position:relative;margin:0 6px 0 25px;color:var(--muted);font-size:11px;font-variant-numeric:tabular-nums}
  .plot {height:clamp(60px,19cqw,90px);margin-top:14px;margin-bottom:9px}
  .trend svg {position:relative;width:100%;max-width:none;height:100%;margin:0;overflow:visible;color:color-mix(in srgb,#279ad2 84%,var(--primary-text-color))}
  .scale {position:absolute;inset:0;display:flex;flex-direction:column;justify-content:space-between}
  .scale span {display:flex;align-items:center;line-height:0;margin-left:-25px;gap:9px}
  .scale span::after {content:"";flex:1;border-top:1px dashed currentColor;opacity:.25}
  .sample {position:absolute;transform:translate(-50%,-50%);width:7px;height:7px;border-radius:50%;background:var(--tone);box-shadow:0 0 0 3px color-mix(in srgb,var(--tone) 20%,transparent)}
  .ticks span {position:absolute;white-space:nowrap;transform:translateX(-50%)}
  .ticks span:first-child {transform:none}
  .ticks span:last-child {transform:translateX(-100%)}
  .ticks {height:16px}
  @container (max-width:255px){.ticks span:nth-child(even){display:none}}
  .option {display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 0;cursor:pointer}
  .option input {width:20px;height:20px;accent-color:var(--primary-color,#008fb8)}
  select {display:block;width:100%;font:inherit;padding:12px;margin:6px 0;color:var(--primary-text-color);background:var(--card-background-color);border:1px solid var(--divider-color);border-radius:8px}
`;

function rangeReason(m,l) {
  const t = m.temp;
  const reasons = [];
  if (m.status==="above_range") reasons.push(l.highTemp);
  if (m.status==="outside_range") {
    if (t!==null && t < (m.unit==="°F"?69.8:21)) reasons.push(l.lowTemp);
    if (m.rh!==null && m.rh<20) reasons.push(l.lowRH);
  }
  return reasons.join(" ");
}

// DI is already rounded to one decimal by the integration. Table 8.4.1
// (see card guide), lower bounds inclusive. Independent of the WBGT bands.
function diReading(value, l, n) {
  if (value == null) return "<strong>―</strong>";
  const band = [55,60,65,70,75,80,85].filter(limit=>value >= limit).length;
  return `<strong>${n.format(value)}</strong><span class="detail sensation" title="${l.sensation}">${l.feelings[band]}</span>`;
}

function markup(m, lang, name, zone, details, history) {
  const l = words[lang], valid = m.status==="valid";
  const outside = ["outside_range","above_range"].includes(m.status);
  const color = valid ? ranges.find(r=>r[2]===m.level)[3] : "#9ca3af";
  const n = new Intl.NumberFormat(lang,{minimumFractionDigits:1,maximumFractionDigits:1});
  const degrees = (Math.min(40,Math.max(14,m.value))-14)*180/26;
  const arcs = ranges.map(([a,b,,c])=>`<path d="M-112 0 A112 112 0 0 1 112 0" pathLength="260" stroke="${valid?c:"#d5d9df"}" stroke-width="30" fill="none" stroke-dasharray="0 ${(a-14)*10} ${(b-a)*10} 260"/>`).join("");
  const bands = ranges.map(([,,key,c],i)=>`<div><i class="dot" style="--tone:${valid?c:color}"></i>${l[key]}<span>${l.bounds[i]}</span></div>`).join("");
  const health=m.health;
  let label=l[m.status];
  if (health && m.status==="stale") {
    if (health.temperature==="overdue" && health.humidity==="overdue") label=l.bothLate;
    for (const key of ["temperature","humidity"]) {
      if (health[key==="temperature"?"humidity":"temperature"]!=="fresh") continue;
      if (health[key]==="overdue") label=l[key+"_late"];
      if (health[key]==="stale" || health[key]==="waiting") label=l[key+"_wait"];
    }
  }
  const activity=health && Object.hasOwn(l.activity,health.activity) ? l.activity[health.activity] : "";
  const input = (key,v,u)=>{
    let detail="";
    const state=health?.[key];
    if (Object.hasOwn(l.health,state)) {
      const reported=health[key+"_reported"];
      const time=typeof reported==="string" && Number.isFinite(Date.parse(reported))
        ? new Intl.DateTimeFormat(lang,{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit",hourCycle:"h23",timeZone:zone}).format(new Date(reported)) : "";
      const tone=state==="fresh"?"#27996a":["stale","waiting"].includes(state)?"#d68a00":"#db5145";
      detail=`<span class="detail"><i class="dot" style="--tone:${tone}"></i>${l.health[state]}${time?` <time>${time}</time>`:""}</span>`;
    }
    return `<div><span>${l[key]}</span><strong>${v===null?"―":n.format(v)} <small>${u}</small></strong>${detail}</div>`;
  };
  let extra = "";
  if (details && m.reference) {
    const fmt = new Intl.DateTimeFormat(lang,{dateStyle:"medium",timeStyle:"medium",timeZone:zone});
    extra = `<aside><strong>${l.reference} · ${m.reference.prev}</strong>${l.reported}
      ${m.reference.times.map((x,i)=>`<div class="times">${i?l.humidity:l.temperature}<time>${fmt.format(new Date(x))}</time></div>`).join("")}</aside>`;
  }
  return `<ha-card lang="${lang}">
    <header>${l.title}<span class="room">${activity?activity+" · ":""}${escapeHTML(name)}</span></header>
    ${outside
      ? `<div class="reason"><strong>${label}</strong>${rangeReason(m,l)}</div>`
      : `<svg viewBox="-132 -133 264 158" aria-label="${l.estimate} ${m.value??"―"}" role="img">
      ${arcs}${valid?`<path transform="rotate(${degrees})" d="M-121 0 L-90 -8 L-90 8Z"/>`:""}
      <text text-anchor="middle" y="-11" font-size="54" font-weight="600">${m.value??"―"}</text>
      <text text-anchor="middle" y="15" font-size="15">${l.estimate}</text>
    </svg>
    <div class="level" style="--tone:${color};color:${valid?"color-mix(in srgb,var(--tone) 49%,var(--primary-text-color))":"var(--muted)"}">${valid?'<i class="dot"></i> ':""}${l[m.level]}</div>
    <div class="bands">${bands}</div>`}
    ${details?`<div class="inputs${m.hasDI?" with-di":""}">${input("temperature",m.temp,m.unit)}${input("humidity",m.rh,"%")}
      ${m.hasDI?`<div class="di"><span title="${l.di}" aria-label="${l.di}">${lang==="ja"?"不快指数":"DI"}</span>${diReading(m.di,l,n)}</div>`:""}</div>`:""}
    ${outside || (valid && !details)?"":`<div class="status"><span>${l.status}</span><b class="${m.status}">${label}</b></div>`}
    ${m.status==="initializing"?`<aside>${l.startupHelp}</aside>`:""}
    ${extra}${m.legacy?`<aside>${l.upgrade}</aside>`:""}
    ${history?`<div class="history" role="group" aria-label="${l.estimate} · 24h"></div>`:""}
  </ha-card>`;
}

class Base extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({mode:"open"});
    this.shadowRoot.innerHTML = "<style>"+css+"</style><div></div>";
    this.body = this.shadowRoot.querySelector("div");
  }
  setConfig(config) {
    this.config = {...config};
    if (this._wbgtHass) this.render();
  }
  // HA assigns editor.context separately between hass and setConfig.
  set hass(hass) {
    this._wbgtHass = hass;
    if (this.registry !== hass.entities || this.devices !== hass.devices || !this.list) {
      this.registry = hass.entities;
      this.devices = hass.devices;
      this.list = rooms(hass);
    }
    if (this.config) this.render();
  }
  update(html) {
    if (this.last !== html) {
      this.last = html;
      this.body.innerHTML = html;
    }
  }
}

export class IndoorWBGTCard extends Base {
  connectedCallback() {
    if (this._wbgtHass && this.config) this.render();
  }
  disconnectedCallback() {
    this.history?.stop();
    this.history = null;
  }
  renderHistory() {
    const history = this.history;
    if (!history) return;
    const hass = this._wbgtHass;
    const zone = displayZone(hass);
    const panel = this.body.querySelector(".history");
    if (!panel) return;
    const lang = language(hass);
    const key = [history.now,history.error,lang,zone].join("|");
    if (history.key!==key) {
      history.html = historyMarkup(history,lang,zone);
      history.key = key;
    }
    panel.innerHTML = history.html;
    const button = panel.querySelector("button");
    if (button) button.onclick = ()=>this.dispatchEvent(new CustomEvent("hass-more-info",{
      detail:{entityId:history.id}, bubbles:true, composed:true
    }));
  }
  static getConfigElement() { return document.createElement(TAG+"-editor"); }
  static getStubConfig(hass) {
    const options = rooms(hass);
    return options.length===1 ? {device:options[0].id} : {};
  }
  getCardSize() {
    return 5 + (this.config?.show_details===false ? 0 : this.hasReference ? 5 : 3)
      + (this.config?.show_history===false ? 0 : 3);
  }
  render() {
    const hass = this._wbgtHass, lang = language(hass);
    const room = this.list.find(r=>r.id===this.config.device);
    const details = this.config.show_details!==false;
    const history = this.config.show_history!==false;
    if (this.history && (!history || this.history.id!==room?.wbgt || hass.connected===false)) {
      this.history.stop();
      this.history = null;
    }
    if (!room || hass.connected === false) {
      this.hasReference = false;
      this.lastData = null;
      this.update(`<ha-card>${hass.connected === false ? words[lang].offline : this.config.device?words[lang].missing:words[lang].choose}</ha-card>`);
      return;
    }
    const model = readRoom(hass, room, this.config);
    model.hasDI = Boolean(room.di) && showDI(this.config,hass);
    const zone = displayZone(hass);
    const startHistory = history && this.isConnected && !this.history;
    if (startHistory) {
      this.history = new History(room.wbgt,this);
      this.lastData = null;
    }
    const data = JSON.stringify([model,lang,room.name,zone,room.wbgt,details,history]);
    if (this.lastData===data) return;
    this.hasReference = !!model.reference;
    this.update(markup(model,lang,room.name,zone,details,history));
    this.lastData = data;
    this.renderHistory();
    if (startHistory) this.history.refresh();
  }
}

class Editor extends Base {
  render() {
    const l = words[language(this._wbgtHass)];
    const options = this.list.map(r=>`<option value="${escapeHTML(r.id)}" ${r.id===this.config.device?"selected":""}>${escapeHTML(r.name)}</option>`).join("");
    const switches = ["show_details","show_di","show_history"].map(key=>{
      const checked = key==="show_di" ? showDI(this.config,this._wbgtHass) : this.config[key]!==false;
      const disabled = key==="show_di" && this.config.show_details===false;
      return `<label class="option">${l[key]}<input type="checkbox" name="${key}" ${checked?"checked":""} ${disabled?"disabled":""}></label>`;
    }).join("");
    this.update(`<label>${l.device}<select><option value="" disabled ${this.list.some(r=>r.id===this.config.device)?"":"selected"}>${options?l.choose:l.missing}</option>${options}</select></label>${switches}`);
    this.body.querySelector("select").onchange = e => {
      const {temperature,humidity,...rest} = this.config;
      this.save({...rest,device:e.target.value});
    };
    for (const input of this.body.querySelectorAll("input")) {
      input.onchange = ()=>this.save({...this.config,[input.name]:input.checked});
    }
  }
  save(config) {
    this.config = config;
    this.render();
    this.dispatchEvent(new CustomEvent("config-changed",{detail:{config},bubbles:true,composed:true}));
  }
}
if (!customElements.get(TAG)) {
  customElements.define(TAG+"-editor",Editor);
  customElements.define(TAG,IndoorWBGTCard);
  window.customCards ??= [];
  window.customCards.push({type:TAG,name:"Indoor WBGT Monitor",preview:true});
}
