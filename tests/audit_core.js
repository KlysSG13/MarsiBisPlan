#!/usr/bin/env node
/* Регрессионные тесты MarsiBisPlan: node tests/audit_core.js — должно быть 39/39 PASS.
   Проверяет: контрольный пример решателя, Web Worker (сборка + выполнение + форма результатов),
   воспроизводимость по зерну, ключи Φjk адаптеров, опции матрицы, сохранение −∞,
   сохранность состояния при самопроверке, скорость компоновщика, клэмпы ввода. */
"use strict";
const fs = require("fs");
const vm = require("vm");

const html = fs.readFileSync(__dirname + "/../index.html", "utf8");
const script = html.match(/<script>([\s\S]*)<\/script>/)[1];

// slice: utilities .. start of section 7 (ПРОТОКОЛ) — includes sim/worker/commerce UI functions (defs only, no top-level DOM calls)
const START = script.indexOf("/* ============================== УТИЛИТЫ");
const END = script.indexOf("/* ============================== ИНИЦИАЛИЗАЦИЯ");
const core = script.slice(START, END);

const el = () => ({ textContent: "", innerHTML: "", style: {}, classList: { toggle() {}, add() {}, remove() {} }, value: "", appendChild() {}, dataset: {} });
// persistent elements by id so tests can read back rendered HTML
const els = {};
const getEl = id => els[id] || (els[id] = el());
// capture blob worker source
let capturedWorkerSrc = null;
class FakeBlob { constructor(parts, opts) { this.src = parts.join(""); } }
const sandbox = {
  document: {
    getElementById: getEl, createElement: () => el(),
    createTreeWalker: () => ({ nextNode() { return null; } }),
    querySelector: () => null, addEventListener() {}, body: { classList: { toggle() {} } },
  },
  window: { scrollTo() {} },
  localStorage: (() => { let store = {}; return { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; }, _dump: () => store }; })(),
  Blob: FakeBlob,
  URL: { createObjectURL: b => { capturedWorkerSrc = b.src; return "blob:fake"; }, revokeObjectURL() {} },
  Worker: function (url) { this.url = url; this.onmessage = null; this.onerror = null; this.terminate = () => {}; this.postMessage = () => {}; },
  setTimeout: (fn) => { return 0; }, clearTimeout() {},
  alert() {}, confirm() { return true; },
  console, Math, JSON, Object, Array, Number, String, Map, Set, Date, RegExp, isNaN, isFinite, parseFloat, parseInt,
};
vm.createContext(sandbox);
vm.runInContext(core + "\n;__exports={initData,solveMDP,marsiCompute,glueScore,optimizeComposition,runSim,runSimCore,pickAction,runEpisode,normWeights,PERSONAS,TACTICS,ADAPTERS,DEFAULT_STATE,phiKey,hashStr,mulberry32,bootstrapCI,gauss,clamp,mean,stageOf,criticalHit,pBuy,availTactics,tacticEff,JSON_REPLACER,JSON_REVIVER,save,load,resetAll,autotest,buildSimWorker,setTactCost,setTactEff," +
  "__reset:()=>{S=DEFAULT_STATE();initData()}," +
  "__S:()=>S};", sandbox);
const X = sandbox.__exports;
const reset = () => X.__reset();
const inS = code => vm.runInContext(code, sandbox);

let pass = 0, fail = 0;
const T = (name, ok, info) => { if (ok) { pass++; console.log("PASS " + name); } else { fail++; console.log("FAIL " + name + (info ? " :: " + info : "")); } };

// ---------- 1. default init ----------
reset();
T("initData fills cells", Array.isArray(X.__S().cells) && X.__S().cells.length === 6);

// ---------- 2. autotest reference values + full autotest runs ----------
inS(`S.activeParams=["interest","trust"];S.weights={interest:.3,trust:.7};S.x0={interest:0,trust:0};S.persona="__example";
S.tactics={effects:{demo:{interest:.25,trust:.10},scarcity:{interest:.30,trust:-.15},interview:{interest:.05,trust:.30}},costs:{demo:2,scarcity:.5,interview:1.5},stages:{demo:["TOFU"],scarcity:["TOFU"],interview:["TOFU"]},on:{demo:true,scarcity:true,interview:true}};
S.Tmax=2;S.gamma=.9;S.G=20;S.k0=4;S.tau0=2;S.dealMode="last";S.stages=false;S.beta=1;`);
let sol = X.solveMDP();
const exp = { interview: 5.25, demo: 3.36, scarcity: 2.45 };
for (const q of sol.Q1) T("autotest Q1 " + q.a + " == " + exp[q.a], Math.abs(q.q - exp[q.a]) <= .01, "got " + q.q.toFixed(4));
inS(`S.x0={interest:.6,trust:1};S.Tmax=1;`);
const fin = X.solveMDP(); const qs = {};
fin.Q1.forEach(q => qs[q.a] = q.q);
T("finisher: scarcity beats interview at high trust", qs.scarcity > qs.interview, JSON.stringify(qs));

// ---------- 3. Web Worker: real buildSimWorker output must RUN ----------
reset();
try { X.buildSimWorker(); } catch (e) { T("buildSimWorker() executes", false, e.message); }
T("buildSimWorker() executes", capturedWorkerSrc != null, "no source captured");
if (capturedWorkerSrc) {
  const posted = [];
  const wsandbox = { postMessage: m => posted.push(m), console };
  vm.createContext(wsandbox);
  let runErr = null;
  try { vm.runInContext(capturedWorkerSrc, wsandbox); } catch (e) { runErr = e.message; }
  T("real worker source parses", runErr === null, runErr);
  if (!runErr) {
    wsandbox.onmessage({ data: { S: X.__S(), PERSONAS: X.PERSONAS, TACTICS: X.TACTICS, policy: {}, idx: {}, strats: ["pi", "B1", "B2", "B3"], n: 30, seed: 7, sigS: 1, cS: 1 } });
    const last = posted[posted.length - 1];
    T("real worker simulation completes (type=done)", last && last.type === "done", JSON.stringify(last).slice(0, 160));
    T("worker posts progress messages", posted.some(m => m.type === "progress"));
    // shape: main[strat] must be the strategy's result object (not double-wrapped)
    const mainOk = last && last.main && ["pi", "B1", "B2", "B3"].every(k => last.main[k] && typeof last.main[k].conv.m === "number" && typeof last.main[k].steps === "number");
    T("worker results correctly shaped (no double wrap)", !!mainOk, last ? JSON.stringify(Object.keys(last.main.pi || {})) : "?");
    const sensOk = last && last.sens && Array.isArray(last.sens.pts) && last.sens.pts.length === 3 && last.sens.c1.every(v => typeof v === "number");
    T("worker sensitivity results shaped", !!sensOk);
  }
}
// negative control: old serialization style (bare expressions) must NOT define names
const negSrc = ["clamp", "sigmoid", "mean"].map(n => `(${n}Ref)`).join(";"); // cannot compile directly; check instead:
const names = ["clamp", "sigmoid", "gauss", "mulberry32", "hashStr", "mean", "bootstrapCI", "normWeights", "availTactics", "tacticEff", "pBuy", "stageOf", "criticalHit", "pickAction", "runEpisode", "runSimCore"];
const allBound = names.every(n => new RegExp("(const|var|let|function)\\s+" + n + "\\b").test(capturedWorkerSrc || ""));
T("worker source binds every core function by name", allBound, names.filter(n => !new RegExp("(const|var|let|function)\\s+" + n + "\\b").test(capturedWorkerSrc || "")).join(","));

// ---------- 4. reproducibility ----------
reset();
X.solveMDP();
const r1 = X.runSim(["B1", "pi"], 500, 424242, 1, 1);
const r2 = X.runSim(["B1", "pi"], 500, 424242, 1, 1);
T("B1 reproducible with same seed", r1.B1.conv.m === r2.B1.conv.m, r1.B1.conv.m + " vs " + r2.B1.conv.m);
T("pi reproducible with same seed", r1.pi.profit.m === r2.pi.profit.m);

// ---------- 5. adapter phi keys ----------
const setAdapter = k => inS(`S.adapter=${JSON.stringify(k)};S.cells=null;S.phi=null;S.cellLinks=null;initData();`);
for (const ad of ["stand", "retail", "service", "composition"]) {
  setAdapter(ad);
  const ids = X.__S().cells.map(c => c.id);
  const mm = [];
  for (const k in X.__S().phi) {
    const [a, b] = k.split("|");
    if (!ids.includes(a) || !ids.includes(b)) mm.push(k + "=" + X.__S().phi[k]);
  }
  T(`adapter "${ad}": phi keys all map to real cells`, mm.length === 0, mm.join("; "));
}
// service: preset compatibility must actually apply now (phiKey sorts pair alphabetically)
setAdapter("service");
const Ssvc = X.__S();
T("service: recep|rest synergy applied", Ssvc.phi[X.phiKey("recep", "rest")] === .5, "got " + Ssvc.phi[X.phiKey("recep", "rest")]);
T("service: rest|cabinet synergy applied", Ssvc.phi[X.phiKey("rest", "cabinet")] === .5, "got " + Ssvc.phi[X.phiKey("rest", "cabinet")]);

// ---------- 6. phi select options: rendered matrix must mark actual value selected ----------
setAdapter("stand");
inS("renderGlue();");
const phiHtml = els["phiBox"] ? els["phiBox"].innerHTML : "";
for (const [a, b, v] of [["entry_zone", "demo_zone", "0.6"], ["demo_zone", "negot", "0.4"], ["cash", "negot", "-0.4"], ["nav_zone", "demo_zone", "0.2"], ["leadmag", "cash", "0.2"]]) {
  const k = X.phiKey(a, b);
  // find the cell for pair k: value must appear as a selected option in its select
  const sel = phiHtml.split("<select").find(s => s.includes(`setPhi('${k}'`)) || "";
  const ok = sel.includes(`value="${v}" selected`);
  T(`phi select for ${k} shows ${v} selected`, ok, (sel.match(/<option[^>]*selected[^>]*>/g) || ["no selected option"]).join(","));
}

// ---------- 7. -Infinity survives JSON round-trip (save/load, export/import, projects) ----------
reset();
inS(`S.phi[phiKey(S.cells[0].id,S.cells[1].id)]=-Infinity;`);
const exported = JSON.stringify(X.__S(), X.JSON_REPLACER);
const back = JSON.parse(exported, X.JSON_REVIVER);
const pk = X.phiKey(X.__S().cells[0].id, X.__S().cells[1].id);
T("-Infinity survives JSON round-trip with app replacer/reviver", back.phi[pk] === -Infinity, "got " + back.phi[pk]);
T("export marker string is used", exported.includes('"-Infinity"'), "raw marker missing");

// ---------- 8. full autotest() must preserve user state ----------
reset();
sandbox.renderAll = () => {}; // stub: real renderAll lives in the init section, outside the slice
inS(`S.marsi.eps=.3;S.phi[phiKey(S.cells[0].id,S.cells[1].id)]=-Infinity;`);
let atErr = null;
try { X.autotest(); } catch (e) { atErr = e.message + "\n" + (e.stack || "").split("\n").slice(0, 3).join(" | "); }
T("autotest() runs without errors", atErr === null, atErr);
T("autotest() preserves user eps", X.__S().marsi.eps === .3, "eps=" + X.__S().marsi.eps);
T("autotest() preserves -Infinity ban", X.__S().phi[pk] === -Infinity, "phi=" + X.__S().phi[pk]);
T("autotest() reports all checks passed", els["autotestOut"] && els["autotestOut"].innerHTML.includes("Самопроверка пройдена"), (els["autotestOut"] ? els["autotestOut"].innerHTML.match(/callout[^<]*|Пройдено[^<]*/) : ["?"])[0]);

// ---------- 9. solve+sim smoke on default ----------
reset();
const solv = X.solveMDP();
T("solveMDP V0 finite", isFinite(solv.V0), "V0=" + solv.V0);
T("solveMDP path non-empty", solv.path.length > 0);
const simr = X.runSim(["pi", "B2"], 300, 999, 1, 1);
T("runSim produces finite profit", isFinite(simr.pi.profit.m));

// ---------- 10. optimizeComposition scale ----------
inS(`for(let i=0;i<20;i++)S.cells.push({id:"x"+i,name:"X"+i,aspect:"a",cost:3,sup:[],t:.5,m:.5,f:.5,e:.5,y:.5,g:.5,h:.5,r:.5,done:false});`);
let t0 = Date.now();
let top = X.optimizeComposition(X.marsiCompute().W);
let dt = Date.now() - t0;
T("optimizeComposition 26 zones fast (<5s, greedy)", dt < 5000 && top.length > 0, dt + "ms, results=" + top.length);
t0 = Date.now();
top = X.optimizeComposition(X.marsiCompute().W);
dt = Date.now() - t0;
T("optimizeComposition repeat under 5s", dt < 5000, dt + "ms");
// exhaustive path still exact for small n
reset();
top = X.optimizeComposition(X.marsiCompute().W);
T("optimizeComposition 6 zones exhaustive works", top.length > 0 && top[0].ids.length > 0);

// ---------- 11. clamp helpers ----------
reset();
X.setTactEff("demo", "trust", "7");
T("setTactEff clamps to [-1,1]", X.__S().tactics.effects.demo.trust === 1, "got " + X.__S().tactics.effects.demo.trust);
X.setTactCost("demo", "-5");
T("setTactCost clamps to >=0", X.__S().tactics.costs.demo === 0, "got " + X.__S().tactics.costs.demo);

console.log("\n== " + pass + " passed, " + fail + " failed ==");
process.exit(fail ? 1 : 0);
