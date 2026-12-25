// Unit test of the Today widget: a stub DOM, HMI clock and timers. Run: node test/today.js
var assert = require("assert"), fs = require("fs"), path = require("path"), vm = require("vm");

function el(tag) {
  var e = { tagName: tag, children: [], style: {}, textContent: "", innerHTML: "", className: "" };
  e.appendChild = function (c) { e.children.push(c); c.parentNode = e; return c; };
  return e;
}
function all(e) { var out = [e]; e.children.forEach(function (c) { out = out.concat(all(c)); }); return out; }
function by(root, cls) { return all(root).filter(function (x) { return x.className === cls; })[0]; }

// 2026-12-18 is a Friday
function load(now) {
  var impls = {}, timers = {}, seq = 0, t = { now: now, fmt: "24hrs" };
  var ctx = {
    document: { createElement: el },
    framework: { common: { getCurrentTime: function () { return t.now; } }, localize: { getTimeFormat: function () { return t.fmt; } } },
    setTimeout: function (fn, ms) { timers[++seq] = { fn: fn, ms: ms }; return seq; },
    clearTimeout: function (id) { delete timers[id]; },
    RevisedHMI: { home: function (k, impl) { impls[k] = impl; } }
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "ui", "today.js"), "utf8"), ctx);
  var impl = impls["cmu-re-widget-clock/today"];
  assert.ok(impl, "registered");
  var w = { impl: impl, root: el("div"), avail: [], timers: timers, t: t };
  impl.render({ root: w.root, shape: "small", palette: { accent: "#123456" }, assets: "",
    available: function (f) { w.avail.push(f); }, title: function () {} });
  return w;
}
function fire(w) { var ids = Object.keys(w.timers); assert.strictEqual(ids.length, 1, "one timer"); var x = w.timers[ids[0]]; delete w.timers[ids[0]]; x.fn(); return x.ms; }

var checks = 0;
function check(name, fn) { fn(); checks++; console.log("PASS: " + name); }

check("renders the label, time and date", function () {
  var w = load(new Date(2026, 11, 18, 15, 24).getTime());
  w.impl.show();
  assert.strictEqual(by(w.root, "TodayLabel").innerHTML.indexOf("Today") >= 0, true);
  assert.strictEqual(by(w.root, "TodayTime").textContent, "15:24");
  assert.strictEqual(by(w.root, "TodayTime").style.fontSize, "52px");
  assert.strictEqual(by(w.root, "TodayDate").textContent, "Fri, 18 Dec");
  assert.notStrictEqual(w.avail[w.avail.length - 1], false, "always available");
});

check("ticks every 10 s while shown", function () {
  var w = load(new Date(2026, 11, 18, 9, 5).getTime());
  w.impl.show();
  assert.strictEqual(by(w.root, "TodayTime").textContent, "09:05");
  w.t.now = new Date(2026, 11, 18, 9, 6).getTime();
  assert.strictEqual(fire(w), 10000);
  assert.strictEqual(by(w.root, "TodayTime").textContent, "09:06");
});

check("hide stops the timer; show starts it again", function () {
  var w = load(new Date(2026, 11, 18, 9, 5).getTime());
  w.impl.show();
  w.impl.hide();
  assert.strictEqual(Object.keys(w.timers).length, 0);
  w.impl.show(); w.impl.show();
  assert.strictEqual(Object.keys(w.timers).length, 1, "no second timer");
  w.impl.hide();
});

check("the 12-hour format of the HMI", function () {
  [[0, "12:05"], [9, "9:05"], [12, "12:05"], [15, "3:05"]].forEach(function (c) {
    var w = load(new Date(2026, 11, 18, c[0], 5).getTime());
    w.t.fmt = "12hrs";
    w.impl.show();
    assert.strictEqual(by(w.root, "TodayTime").textContent, c[1]);
  });
});

check("empty until the HMI has a time, never the Linux clock", function () {
  var w = load(0);
  w.impl.show();
  assert.strictEqual(by(w.root, "TodayTime").textContent, "");
  assert.strictEqual(by(w.root, "TodayDate").textContent, "");
});

check("press does nothing", function () {
  var w = load(0);
  w.impl.press();
});

console.log("today PASS (" + checks + " checks)");
