import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
globalThis.window = {};
globalThis.customElements = new Map();
customElements.define = customElements.set;
globalThis.HTMLElement = class {
  attachShadow(){
    const select={};
    const switches=[{name:"show_details"},{name:"show_di"},{name:"show_history"}];
    const body={querySelector:()=>select,querySelectorAll:()=>switches};
    this.shadowRoot={querySelector:()=>body};
  }
  dispatchEvent(event){this.event=event}
};
const {IndoorWBGTCard: Card,readHistory,summarize} = await import("../../dist/indoor-wbgt-card.js");
function fixture() {
  const hass={entities:{},devices:{a:{name:"Room <A>"}},states:{},language:"ja",config:{time_zone:"Asia/Tokyo",country:"JP"}};
  for (const [key,state] of Object.entries({wbgt:"22",guideline:"caution",status:"valid"})){
    hass.entities[key]={entity_id:key,device_id:"a",platform:"indoor_wbgt",translation_key:key};
    hass.states[key]={state};
  }
  hass.states.status.attributes={temperature_entity_id:"t",humidity_entity_id:"h"};
  hass.states.t={state:"31",attributes:{unit_of_measurement:"°C"}};
  hass.states.h={state:"25",attributes:{unit_of_measurement:"%"}};
  const card=new Card();
  card.hass=hass;
  card.setConfig({device:"a"});
  return {hass,card,show(){card.hass=hass;return card.body.innerHTML}};
}
for (const language of ["ja","en"]) {
  const l=JSON.parse(readFileSync(new URL("./fixtures/"+language+".json",import.meta.url))).entity.sensor;
  for(const [key,label] of Object.entries(l.status.state)){
    test(language+" "+key,()=>{
      const {hass,show}=fixture();
      hass.language=language;
      hass.states.status.state=key;
      const html=show();
      assert.ok(html.includes(label));
      assert.equal(html.includes("rotate("),key==="valid");
      const outside = ["outside_range","above_range"].includes(key);
      assert.equal(html.includes(l.guideline.state.not_assessed),key!=="valid" && !outside);
      if (outside) assert.doesNotMatch(html,/<svg|class="bands"|class="level"/);
    });
  }
  for (const [v,level] of [[24,"caution"],[25,"warning"],[28,"severe_warning"],[31,"danger"]]){
    test(language+" "+v,()=>{
      const {hass,show}=fixture();
      hass.language=language;hass.states.wbgt.state=String(v);hass.states.guideline.state=level;
      assert.ok(show().includes("</i> "+l.guideline.state[level]+"</div>"));
    });
  }
}
test("only complete stale references, HA time zone",()=>{
  const {hass,show}=fixture();
  const s=hass.states.status;
  s.state="stale";
  s.attributes.last_valid_wbgt=22;
  assert.doesNotMatch(show(),/<aside>/);
  s.attributes.last_valid_temperature_reported=s.attributes.last_valid_humidity_reported="2026-12-12T23:31:16Z";
  assert.match(show(),/参考.*22/);
  assert.match(show(),/8:31:16/);
  s.state="input_unavailable";assert.doesNotMatch(show(),/<aside>/);
});
test("language, device rename, connection and mismatched states",()=>{
  const {hass,show}=fixture();
  assert.match(show(),/Room &#60;A&#62;/);
  hass.language="fr";assert.match(show(),/Indoor WBGT/);
  hass.language="ja-JP";assert.match(show(),/暑さ指数/);
  hass.devices={a:{name_by_user:"新室"}};assert.match(show(),/新室/);
  hass.connected=false;assert.doesNotMatch(show(),/rotate/);
  hass.connected=true;hass.states.wbgt.state="31";assert.match(show(),/更新確認待ち/);
  hass.states.wbgt.state="unavailable";assert.doesNotMatch(show(),/rotate/);
});
test("one or multiple devices; editor emits device only",()=>{
  const {hass,card,show}=fixture();
  assert.deepEqual(Card.getStubConfig(hass),{device:"a"});
  const other={...hass.entities};
  for(const [key,e] of Object.entries(other)) other[key+"2"]={...e,device_id:"b",entity_id:key+"2"};
  hass.entities=other;
  assert.deepEqual(Card.getStubConfig(hass),{});
  const Editor=customElements.get("indoor-wbgt-card-editor");
  const editor=new Editor();
  editor.setConfig({type:"custom:indoor-wbgt-card",temperature:"legacy"});editor.hass=hass;
  editor.body.querySelector("select").onchange({target:{value:"b"}});
  assert.equal(editor.event.type,"config-changed");
  assert.deepEqual(editor.event.detail.config,{device:"b",type:"custom:indoor-wbgt-card"});
  card.setConfig(editor.event.detail.config);assert.doesNotMatch(show(),/31.0/);
});
test("unavailable inputs, Fahrenheit and legacy source IDs",()=>{
  const {hass,show}=fixture();
  hass.states.t.attributes.unit_of_measurement="°F";hass.states.t.state="87.8";
  assert.match(show(),/87.8 <small>°F/);
  hass.states.h.state="unavailable";assert.doesNotMatch(show(),/rotate/);
  hass.states.status.attributes={};assert.match(show(),/v0.9.0/);
});

for(const key of ["temperature","humidity"]){
  test("individual freshness "+key,()=>{
    const {hass,show}=fixture(), s=hass.states.status;
    s.state="stale";
    Object.assign(s.attributes,{temperature_health:"fresh",humidity_health:"fresh",
      temperature_reported:"2026-12-13T02:15:03Z",humidity_reported:"2026-12-13T02:51:32Z",
      device_activity:"active",[key+"_health"]:"stale"});
    const html=show();
    assert.match(html,/機器稼働中/);
    assert.match(html,key==="temperature"?/温度更新待ち/:/湿度更新待ち/);
    assert.match(html,/11:15/);
    assert.match(html,key==="temperature"?/25\.0/:/31\.0/);
    assert.doesNotMatch(html,key==="temperature"?/31\.0/:/25\.0/);
    assert.doesNotMatch(html,/rotate\(/);
    s.attributes[key+"_health"]="overdue";
    assert.match(show(),/長時間未更新/);
    hass.language="en";
    assert.match(show(),/overdue/);
    s.attributes.device_activity="separate";
    assert.doesNotMatch(show(),/Device active/);
    assert.match(show(),/Separate devices/);
  });
}
test("stale pair, missing reading and untrusted diagnostics",()=>{
  const {hass,show}=fixture(), s=hass.states.status;
  s.state="stale";
  Object.assign(s.attributes,{temperature_health:"stale",humidity_health:"stale",device_activity:"unconfirmed"});
  assert.match(show(),/機器の応答未確認/);
  assert.match(show(),/更新未確認/);
  s.state="input_unavailable";
  s.attributes.temperature_health="input_unavailable";
  s.attributes.humidity_health="fresh";
  s.attributes.device_activity="<bad>";
  assert.doesNotMatch(show(),/<bad>|31\.0|rotate\(/);
  assert.match(show(),/25\.0/);
});
test("same card follows replacement inputs without keeping old readings",()=>{
  const {hass,card,show}=fixture();
  const original=JSON.stringify(card.config);
  hass.states.new_t={state:"30",attributes:{unit_of_measurement:"°C"}};
  hass.states.new_h={state:"65",attributes:{unit_of_measurement:"%"}};
  Object.assign(hass.states.status.attributes,{temperature_entity_id:"new_t",humidity_entity_id:"new_h"});
  hass.states.status.state="waiting";
  assert.doesNotMatch(show(),/rotate\(|31\.0|25\.0/);
  hass.states.status.state="valid";
  hass.states.wbgt.state="26";
  hass.states.guideline.state="warning";
  const html=show();
  assert.match(html,/30\.0/);
  assert.match(html,/65\.0/);
  assert.doesNotMatch(html,/31\.0|25\.0/);
  assert.equal(JSON.stringify(card.config),original);
});

test("HA sets editor context between hass and setConfig",()=>{
  const {hass}=fixture();
  const Editor=customElements.get("indoor-wbgt-card-editor");
  for(const context of [undefined,{}]){
    const editor=new Editor();
    editor.hass=hass;
    editor.context=context;
    editor.setConfig({device:"a"});
    assert.match(editor.body.innerHTML,/WBGTデバイス<select>.*value="a" selected/);
    editor.hass={...hass,language:"en"};
    assert.equal(editor.context,context);
    assert.match(editor.body.innerHTML,/WBGT device/);
  }
});

for(const language of ["ja","en"]){
  test("startup without diagnostics is not legacy "+language,()=>{
    const {hass,show}=fixture(), states=hass.states, ready=states.status;
    hass.language=language;
    for(const source of [undefined,{state:"valid",attributes:{restored:true}},{state:"unknown"},{state:"unavailable",attributes:{}}]){
      states.status=source;
      const html=show();
      assert.doesNotMatch(html,/v0\.9\.0|rotate\(/);
      assert.match(html,language==="ja"?/起動中/:/Initializing/);
    }
    states.status=ready;
    assert.match(show(),/rotate\(/);
    assert.doesNotMatch(show(),/起動中|Initializing/);
  });
}

for(const [id,keep,hide] of [["h",/31\.0/,/25\.0/],["t",/25\.0/,/31\.0/]]){
  test("one input lost before coordinator refresh "+id,()=>{
    const {hass,show}=fixture(), s=hass.states;
    Object.assign(s.status.attributes,{temperature_health:"fresh",humidity_health:"fresh"});
    const before=s[id].state;
    s[id].state="unavailable";
    for(const status of ["valid","input_unavailable"]){
      s.status.state=status;
      const html=show();
      assert.match(html,keep);
      assert.doesNotMatch(html,hide);
      assert.match(html,/センサー取得不可/);
      assert.match(html,/>取得不可/);
      assert.doesNotMatch(html,/rotate\(/);
    }
    s[id].state=before;
    s.status.state="valid";
    assert.match(show(),/rotate\(/);
  });
}
test("no stale side or numeric estimate during loss",()=>{
  const {hass,show}=fixture(), s=hass.states;
  Object.assign(s.status.attributes,{temperature_health:"stale",humidity_health:"fresh"});
  s.h.state="unavailable";
  assert.doesNotMatch(show(),/31\.0|25\.0|rotate\(/);
  s.t.state="unavailable";
  assert.doesNotMatch(show(),/更新あり|rotate\(/);
});

for (const [language, pending] of [["ja","再計算中"],["en","Recalculating"]]) {
  test(language+" never pair new humidity with the previous estimate",()=>{
    const {hass,show}=fixture();
    hass.language=language;
    const s=hass.states;
    const a=s.status.attributes;
    Object.assign(a,{evaluated_temperature:31,evaluated_unit:"°C",evaluated_humidity:25,evaluated_wbgt:22,
      temperature_health:"fresh",humidity_health:"fresh"});
    assert.match(show(),/rotate\(/);
    s.h.state="45";
    assert.ok(show().includes(pending));
    assert.doesNotMatch(show(),/rotate\(|45\.0 /);
    Object.assign(a,{evaluated_humidity:45,evaluated_wbgt:25});
    assert.doesNotMatch(show(),/rotate\(/);
    s.wbgt.state="25";s.guideline.state="warning";
    assert.match(show(),/rotate\(/);
    assert.match(show(),/45\.0 /);
    s.t.state="32";
    assert.ok(show().includes(pending));
    s.t.state="unavailable";
    assert.doesNotMatch(show(),/rotate\(/);
    assert.ok(!show().includes(pending));
  });
}
test("same-band estimate and unit changes must match the evaluated sample",()=>{
  const {hass,show}=fixture();
  Object.assign(hass.states.status.attributes,{evaluated_temperature:31,evaluated_unit:"°C",evaluated_humidity:25,evaluated_wbgt:23});
  assert.doesNotMatch(show(),/rotate\(/);
  hass.states.wbgt.state="23";
  assert.match(show(),/rotate\(/);
  hass.states.t.attributes.unit_of_measurement="°F";
  assert.doesNotMatch(show(),/rotate\(/);
});

for (const [language, lost, pending, overdue] of [
  ["ja", /Home Assistant との接続を確認/, /統合の状態を確認/, /温湿度が長時間未更新/],
  ["en", /Check the connection to Home Assistant/, /Check the integration/, /Both inputs overdue/],
]) {
  test(language+" distinguish browser connection loss and restore the same reading",()=>{
    const {hass,show}=fixture();
    hass.language=language;
    const valid=show();
    hass.connected=false;
    assert.match(show(),lost);
    assert.doesNotMatch(show(),/rotate\(|31\.0|センサー取得不可|Input unavailable/);
    hass.connected=true;
    assert.equal(show(),valid);
  });
  test(language+" guide unavailable integration and recover without reloading",()=>{
    const {hass,show}=fixture();
    hass.language=language;
    const s=hass.states.status;
    s.state="unavailable";
    assert.match(show(),pending);
    assert.doesNotMatch(show(),/rotate\(/);
    s.state="valid";
    assert.doesNotMatch(show(),pending);
    assert.match(show(),/rotate\(/);
  });
  test(language+" overdue pair, first report, then complete recovery",()=>{
    const {hass,show}=fixture();
    hass.language=language;
    const s=hass.states.status;
    s.state="stale";
    Object.assign(s.attributes,{temperature_health:"overdue",humidity_health:"overdue"});
    assert.match(show(),overdue);
    assert.doesNotMatch(show(),/rotate\(|31\.0|25\.0/);
    s.attributes.temperature_health="fresh";
    assert.doesNotMatch(show(),overdue);
    assert.match(show(),/31\.0/);
    assert.doesNotMatch(show(),/rotate\(|25\.0/);
    s.attributes.humidity_health="fresh";
    s.state="valid";
    assert.match(show(),/rotate\(/);
  });
}

// The mock exposes the same read-only REST shape used by the card.
const now = Date.parse("2026-12-16T20:00:00+09:00");
const minute = 60000;
const row = (offset,value,entity_id="wbgt")=>({
  entity_id,state:String(value),last_changed:new Date(now+offset*minute).toISOString()
});
const series = entries=>entries.map(([t,v])=>row(t,v));

function mount(t,request) {
  const {card,hass,show}=fixture();
  const button={};
  const panel={querySelector:()=>button};
  card.body.querySelector=()=>panel;
  card.isConnected=true;
  hass.callApi=request;
  t.mock.method(Date,"now",()=>now);
  card.connectedCallback();
  t.after(()=>card.disconnectedCallback());
  return {card,hass,show,button,panel};
}

test("night hides current gauge, category and legend but keeps daytime peak",async t=>{
  const {hass,show,panel}=mount(t,async()=>[series([[-1440,"unknown"],[-800,20],[-325,26],[-121,23],[-120,"unavailable"]])]);
  hass.states.status.state="outside_range";
  hass.states.t.state="19";
  await Promise.resolve();
  assert.match(show(),/室温が21℃を下回って/);
  assert.doesNotMatch(show(),/class="bands"|class="level"|rotate\(/);
  assert.match(panel.innerHTML,/過去24時間の最高推定WBGT <strong>26.*今日 14:35/);
  assert.doesNotMatch(panel.innerHTML,/℃|°C|H600\.00|left:100%;top:/);
  hass.states.t.state="75";
  hass.states.t.attributes.unit_of_measurement="°F";
  hass.states.h.state="15";
  assert.match(show(),/湿度が20%/);
  assert.doesNotMatch(show(),/室温が21/);
});

test("unknown range leaves a history gap and recovers without a false disconnect",async t=>{
  const {panel,show,hass}=mount(t,async()=>[series([[-1400,22],[-1300,"unknown"],[-100,25]])]);
  await Promise.resolve();
  hass.states.wbgt.state="unknown";
  hass.states.status.state="above_range";
  hass.states.t.state="41";
  assert.match(show(),/室温が40℃を超えています/);
  assert.doesNotMatch(show(),/rotate\(|切断|取得不可/);
  assert.equal(panel.innerHTML.match(/class="sample"/g).length,2);
  assert.doesNotMatch(panel.innerHTML,/<path/);
  hass.states.status.state="valid";
  hass.states.t.state="31";
  hass.states.wbgt.state="25";
  hass.states.guideline.state="warning";
  assert.match(show(),/rotate\(/);
});

test("invalid states break the line, a long valid interval alone does not",()=>{
  const rows=series([[-1440,19],[-700,19],[-680,"unavailable"],[-660,22],[-630,"unknown"],[-600,0],[-590,41],[-500,""],[-450,20.5]]);
  const {peak,segments}=summarize(readHistory([rows],"wbgt",now),now);
  assert.deepEqual(segments.map(run=>run.map(p=>p.value)),[[19,19],[22]]);
  assert.equal(peak.value,22);
});

test("two isolated points across disconnect, no colored gap, gauge recovers",async t=>{
  const {panel,show,hass}=mount(t,async()=>[series([[-1400,19],[-1300,"unavailable"],[-100,22]])]);
  await Promise.resolve();
  hass.states.status.state="input_unavailable";
  assert.doesNotMatch(show(),/rotate\(/);
  assert.match(panel.innerHTML,/取得できた期間の最高 <strong>22/);
  assert.equal(panel.innerHTML.match(/class="sample"/g).length,2);
  assert.doesNotMatch(panel.innerHTML,/<path/);
  hass.states.status.state="valid";
  assert.match(show(),/rotate\(/);
});

test("earliest tied maximum, local date and left boundary",async t=>{
  const {panel,hass,show,card}=mount(t,async()=>[series([[-15,28],[-1230,28],[-1440,21]])]);
  await Promise.resolve();
  assert.match(panel.innerHTML,/昨日 23:30/);
  hass.config.time_zone="UTC";
  show();
  assert.match(panel.innerHTML,/Yesterday|昨日 14:30/);
  hass.config.time_zone="Asia/Tokyo";
  card.history.points[0].value=28;
  show();
  assert.match(panel.innerHTML,/24時間前の時点/);
  assert.doesNotMatch(panel.innerHTML,/昨日/);
});

test("history steps at each change and colors peak by the fixed gauge thresholds",async t=>{
  const {panel}=mount(t,async()=>[series([[-1440,24],[-1200,25],[-960,27],[-720,28],[-480,30],[-240,31]])]);
  await Promise.resolve();
  assert.match(panel.innerHTML,/M0.00 90H100.00V80H200.00V60H300.00V50H400.00V30H500.00V20"/);
  assert.match(panel.innerHTML,/--tone:#dc4141/);
});

test("loading, empty, error, retry and single point preserve the gauge",async t=>{
  const {card,panel,hass,show}=mount(t,async()=>[]);
  assert.match(panel.innerHTML,/読み込み中/);
  await Promise.resolve();
  assert.equal(panel.innerHTML,"過去24時間に有効な推定記録はありません");
  hass.callApi=async()=>{throw Error("offline")};
  await card.history.refresh();
  assert.equal(panel.innerHTML,"履歴を取得できません");
  assert.match(show(),/rotate\(/);
  hass.callApi=async()=>[[row(0,22)]];
  await card.history.refresh();
  assert.match(panel.innerHTML,/class="sample" style="left:100%;top:50%/);
  assert.doesNotMatch(panel.innerHTML,/<path/);
});

test("constant winter history is centered with six units of visible range",async t=>{
  const {panel}=mount(t,async()=>[series([[-1440,17],[0,17]])]);
  await Promise.resolve();
  assert.ok(panel.innerHTML.includes('<span class="scale"><span>20</span><span>17</span><span>14</span>'));
  assert.match(panel.innerHTML,/M0.00 50H600.00V50"/);
  assert.equal(panel.innerHTML.match(/class="sample"/g).length,2);
});

test("winter variation scales from valid samples and leaves the gap unpainted",async t=>{
  const {panel}=mount(t,async()=>[series([[-1440,15],[-1200,19],[-1100,"unavailable"],[-720,16],[0,17]])]);
  await Promise.resolve();
  assert.match(panel.innerHTML,/M0.00 83.33H100.00V16.67V100H0.00Z/);
  assert.match(panel.innerHTML,/M300.00 66.67H600.00V50V100H300.00Z/);
  assert.equal(panel.innerHTML.match(/fill="url\(#wbgt-fade\)"/g).length,2);
  assert.doesNotMatch(panel.innerHTML,/H300.00V66.67/);
});

test("full valid range fits, with no extension after the last recorded time",async t=>{
  const {panel}=mount(t,async()=>[series([[-1440,14],[-720,40]])]);
  await Promise.resolve();
  assert.match(panel.innerHTML,/M0.00 96.43H300.00V3.57"/);
  assert.doesNotMatch(panel.innerHTML,/H600.00/);
});

test("rolling window discards an expired peak and only requests the tail",async t=>{
  const calls=[];
  const {card,hass,show,panel}=mount(t,async(method,path)=>{
    calls.push([method,path]);
    return calls.length===1?[series([[-1440,19],[-1439,31],[-1438,20],[-60,21]])]:[[row(1,26)]];
  });
  await Promise.resolve();
  for(let i=0;i<10;i++){hass.states.t.state=String(21+i);show()}
  assert.equal(calls.length,1);
  assert.match(panel.innerHTML,/<strong>31/);
  Date.now.mock.mockImplementation(()=>now+3*minute);
  await card.history.refresh();
  assert.match(panel.innerHTML,/<strong>26/);
  assert.equal(calls[0][0],"GET");
  assert.match(calls[0][1],/filter_entity_id=wbgt&/);
  assert.ok(calls[1][1].includes(new Date(now-minute).toISOString()));
  assert.match(calls[1][1],/skip_initial_state/);
});

test("room switch rejects late response, dispatches correct detail and stops timer",async t=>{
  let resolve;
  const pending=new Promise(r=>{resolve=r});
  const clear=t.mock.method(globalThis,"clearInterval");
  const {card,hass,button,panel}=mount(t,()=>pending);
  const old=card.history;
  hass.entities=Object.fromEntries(Object.entries(hass.entities).map(([key,e])=>[key,{...e,entity_id:key==="wbgt"?"office":key,device_id:"b"}]));
  hass.states.office={state:"22"};
  hass.callApi=async()=>[[row(-100,22,"office")]];
  card.hass=hass;
  card.setConfig({device:"b"});
  await Promise.resolve();
  resolve([[row(-100,31)]]);
  await pending;
  assert.match(panel.innerHTML,/<strong>22/);
  assert.equal(old.card,null);
  button.onclick();
  assert.equal(card.event.type,"hass-more-info");
  assert.deepEqual(card.event.detail,{entityId:"office"});
  assert.ok(card.event.bubbles && card.event.composed);
  card.disconnectedCallback();
  assert.equal(clear.mock.callCount(),2);
  assert.equal(card.history,null);
});

test("wrong-room and corrupt responses do not become a valid chart",()=>{
  assert.throws(()=>readHistory([[row(-10,31,"other")]],"wbgt",now));
  assert.throws(()=>readHistory([[{entity_id:"wbgt",state:"25"}]],"wbgt",now));
});

test("an expired recorded maximum does not become a guessed boundary peak",()=>{
  const points=readHistory([series([[-1441,31],[-700,20],[-50,21]])],"wbgt",now);
  assert.equal(summarize(points,now).peak.value,21);
  assert.equal(summarize(points,now+1441*minute).peak,undefined);
});

test("HA initial state persists until its recorded end, including a midnight rollover",async t=>{
  const {card,panel,hass}=mount(t,async()=>[series([[-1500,31],[-1435,"unavailable"],[-90,25],[-60,22]])]);
  await Promise.resolve();
  assert.match(panel.innerHTML,/24時間前の時点/);
  hass.callApi=async()=>[];
  Date.now.mock.mockImplementation(()=>now+minute);
  await card.history.refresh();
  assert.match(panel.innerHTML,/24時間前の時点/);
  Date.now.mock.mockImplementation(()=>now+241*minute);
  await card.history.refresh();
  assert.match(panel.innerHTML,/<strong>25.*昨日 18:30/);
});

test("empty day after outage and next recorder response",async t=>{
  const {card,panel,hass}=mount(t,async()=>[series([[-1440,"unavailable"],[-800,"unknown"]])]);
  await Promise.resolve();
  assert.equal(panel.innerHTML,"過去24時間に有効な推定記録はありません");
  hass.language="en";
  hass.callApi=async()=>[[row(0,21)]];
  await card.history.refresh();
  assert.match(panel.innerHTML,/24h peak estimated WBGT/);
  assert.match(panel.innerHTML,/Today 20:00/);
});

test("editor changes options independently and preserves the selected room",()=>{
  const {hass}=fixture();
  const Editor=customElements.get("indoor-wbgt-card-editor");
  const editor=new Editor();
  editor.setConfig({device:"a",type:"custom:indoor-wbgt-card"});
  editor.hass=hass;
  assert.equal(editor.body.innerHTML.match(/checked/g).length,3);
  for(const control of editor.body.querySelectorAll("input")){
    control.checked=false;
    control.onchange();
  }
  assert.deepEqual(editor.event.detail.config,{device:"a",type:"custom:indoor-wbgt-card",show_history:false,show_details:false,show_di:false});
  editor.hass={...hass,language:"en"};
  assert.match(editor.body.innerHTML,/Show 24-hour history/);
  assert.doesNotMatch(editor.body.innerHTML,/checked/);
});

test("four combinations preserve gauge, category and legend",()=>{
  const {card,show}=fixture();
  for(const details of [true,false]) for(const history of [true,false]){
    card.setConfig({device:"a",show_details:details,show_history:history});
    const html=show();
    assert.match(html,/rotate\(/);
    assert.match(html,/class="bands"/);
    assert.equal(html.includes('class="inputs"'),details);
    assert.equal(html.includes('class="status"'),details);
    assert.equal(html.includes('class="history"'),history);
  }
});

test("compact mode keeps errors and hides old readings",()=>{
  const {card,hass,show}=fixture();
  card.setConfig({device:"a",show_details:false,show_history:false});
  const s=hass.states.status;
  Object.assign(s.attributes,{last_valid_wbgt:22,last_valid_temperature_reported:"2026-12-15T01:00:00Z",last_valid_humidity_reported:"2026-12-15T01:00:00Z"});
  for(const [state,reason] of [["stale","更新未確認"],["input_unavailable","センサー取得不可"],["outside_range","推定範囲外"],["above_range","高温・推定範囲超過"],["waiting","更新確認待ち"]]){
    s.state=state;
    const html=show();
    assert.ok(html.includes(reason));
    assert.doesNotMatch(html,/参考|rotate\(|class="inputs"/);
  }
});

test("history disabled does no work and ignores a late response when turned off",async t=>{
  const {card,hass,show}=fixture();
  let calls=0,finish;
  hass.callApi=()=>{calls++;return new Promise(r=>{finish=r})};
  card.setConfig({device:"a",show_history:false});
  card.isConnected=true;
  card.connectedCallback();
  t.after(()=>card.disconnectedCallback());
  assert.equal(calls,0);
  const panel={querySelector:()=>null};
  card.body.querySelector=()=>panel;
  card.setConfig({device:"a",show_history:true});
  const active=card.history;
  assert.equal(calls,1);
  card.setConfig({device:"a",show_history:false});
  assert.equal(active.card,null);
  finish([[row(0,31)]]);
  await Promise.resolve();
  assert.equal(card.history,null);
  assert.doesNotMatch(show(),/class="history"/);
  assert.equal(calls,1);
});

function diFixture() {
  const f = fixture();
  const {hass} = f;
  hass.entities = {...hass.entities, renamed:{
    platform:"indoor_wbgt", translation_key:"di", device_id:"a", entity_id:"renamed"
  }};
  hass.states.renamed = {state:"75.5"};
  Object.assign(hass.states.status.attributes, {
    evaluated_temperature:31, evaluated_unit:"°C", evaluated_humidity:25,
    evaluated_wbgt:22, evaluated_di:75.5
  });
  return f;
}

test("DI defaults follow installation country in both editor and card, independent of language",()=>{
  const {hass,show}=diFixture();
  const Editor=customElements.get("indoor-wbgt-card-editor");
  const editor=new Editor();
  editor.setConfig({device:"a"});
  for(const country of ["JP","US",null,undefined,"jp"]){
    hass.config.country=country;
    for(const language of ["en","ja"]){
      hass.language=language;
      editor.hass=hass;
      const expected=country==="JP" || country==="jp";
      assert.equal(/name="show_di" checked/.test(editor.body.innerHTML),expected);
      assert.equal(show().includes('class="di"'),expected);
      assert.equal(show().includes('inputs with-di'),expected);
    }
  }
});

test("DI can be hidden in Japan or enabled elsewhere without changing temperature or humidity",()=>{
  const {card,hass,show}=diFixture();
  for(const enabled of [false,true]){
    hass.config.country=enabled?"US":"JP";
    card.setConfig({device:"a",show_di:enabled});
    const html=show();
    assert.equal(html.includes('class="di"'),enabled);
    assert.equal(html.includes('inputs with-di'),enabled);
    assert.match(html,/室温.*31\.0.*湿度.*25\.0/s);
  }
  const legacy=fixture();
  legacy.card.setConfig({device:"a",show_di:true});
  assert.match(legacy.show(),/class="inputs"/);
});

test("editor remembers DI preference when details are toggled",()=>{
  const {hass}=diFixture();
  hass.config.country="CA";
  const Editor=customElements.get("indoor-wbgt-card-editor");
  const editor=new Editor();
  editor.hass=hass;
  editor.setConfig({device:"a",show_history:false});
  const toggle=(name,checked)=>{
    const input=editor.body.querySelectorAll("input").find(i=>i.name===name);
    input.checked=checked;
    input.onchange();
  };
  toggle("show_di",true);
  toggle("show_details",false);
  assert.match(editor.body.innerHTML,/name="show_di" checked disabled/);
  toggle("show_details",true);
  assert.doesNotMatch(editor.body.innerHTML,/name="show_di"[^>]*disabled/);
  assert.deepEqual(editor.event.detail.config,{device:"a",show_history:false,show_di:true,show_details:true});
});

test("DI follows the selected device, language and existing details switch",()=>{
  const {card,hass,show}=diFixture();
  assert.match(show(),/不快指数.*<strong>75\.5<\/strong>/);
  hass.language="en";
  assert.match(show(),/Discomfort Index.*>DI<.*>75\.5</);
  card.setConfig({device:"a",show_details:false});
  assert.doesNotMatch(show(),/class="di"/);
  assert.doesNotMatch(fixture().show(),/class="di"/);
});

test("fresh temperature below table range keeps DI without a WBGT gauge",()=>{
  const {hass,show}=diFixture();
  hass.states.status.state="outside_range";
  hass.states.t.state="17.4";
  hass.states.h.state="37.4";
  hass.states.wbgt.state="unknown";
  hass.states.guideline.state="not_assessed";
  Object.assign(hass.states.status.attributes,{
    evaluated_temperature:17.4,evaluated_humidity:37.4,evaluated_di:61.5,evaluated_wbgt:null
  });
  assert.doesNotMatch(show(),/>75\.5<|detail sensation/);
  hass.states.renamed.state="61.5";
  assert.match(show(),/>61\.5<.*>暑くも寒くもない</);
  assert.doesNotMatch(show(),/rotate\(/);
  hass.states.h.state="55";
  assert.doesNotMatch(show(),/>61\.5<|detail sensation/);
});

test("DI is suppressed on stale, invalid, high or partially restored samples",()=>{
  const {hass,show}=diFixture();
  for(const status of ["waiting","input_unavailable","not_applicable","invalid_input","invalid_unit","stale","above_range"]){
    hass.states.status.state=status;
    assert.doesNotMatch(show(),/>75\.5<|detail sensation/);
  }
  hass.states.status.state="valid";
  hass.states.renamed.attributes={restored:true};
  assert.doesNotMatch(show(),/>75\.5<|detail sensation/);
  delete hass.states.renamed;
  assert.doesNotMatch(show(),/>75\.5<|detail sensation/);
});

test("DI sensation follows the displayed decimal and language at every boundary",()=>{
  const {hass,show}=diFixture();
  for (const [value,ja,en] of [
    [54.9,"寒い","Cold"],[55,"肌寒い","Chilly"],[59.9,"肌寒い","Chilly"],
    [60,"暑くも寒くもない","Neutral"],[64.9,"暑くも寒くもない","Neutral"],[65,"快適","Comfortable"],
    [68.2,"快適","Comfortable"],[69.9,"快適","Comfortable"],[70,"暑くない","Not hot"],
    [74.9,"暑くない","Not hot"],[75,"やや暑い","Slightly hot"],[79.9,"やや暑い","Slightly hot"],
    [80,"暑い","Hot"],[84.9,"暑い","Hot"],[85,"非常に暑い","Very hot"]
  ]) {
    hass.states.renamed.state=String(value);
    hass.states.status.attributes.evaluated_di=value;
    for (const [lang,label] of [["ja",ja],["en",en]]) {
      hass.language=lang;
      assert.ok(show().includes(`>${label}</span>`), `${lang} DI ${value}`);
    }
  }
});
