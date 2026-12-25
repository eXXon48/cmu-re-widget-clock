/* Home widget "Today" (small, 200x170): the time and the date, refreshed every 10 s while shown. ES5. */
(function () {
  var TICK_MS = 10000;
  var DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  // Tabler Icons (MIT) "clock", outline; constant markup, no data goes into it
  var CLOCK = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
    'stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0"/>' +
    '<path d="M12 7v5l3 3"/></svg>';

  function pad(n) { return n < 10 ? "0" + n : "" + n; }
  // The HMI's time: MMUI sends it as local time, zone and daylight saving included (the Linux clock
  // runs in UTC). null = the HMI has no time yet.
  function hmiDate() {
    var ms = 0;
    try { ms = window.framework.common.getCurrentTime(); } catch (e) {}
    return ms > 0 ? new Date(ms) : null;
  }
  // hours and minutes in the format set in the HMI: "12hrs" or "24hrs"
  function clockText(d) {
    var h = d.getHours(), fmt = "";
    try { fmt = window.framework.localize.getTimeFormat(); } catch (e) {}
    return (fmt === "12hrs" ? h % 12 || 12 : pad(h)) + ":" + pad(d.getMinutes());
  }
  function div(root, className, css) {
    var e = document.createElement("div");
    e.className = className;
    for (var k in css) { if (css.hasOwnProperty(k)) { e.style[k] = css[k]; } }
    root.appendChild(e);
    return e;
  }

  // the host calls show and hide without the mount, so the one mounted copy lives here
  var time = null, date = null, timer = null;
  function tick() {
    var d = hmiDate();
    time.textContent = d ? clockText(d) : "";
    date.textContent = d ? DAYS[d.getDay()] + ", " + d.getDate() + " " + MONTHS[d.getMonth()] : "";
    timer = setTimeout(tick, TICK_MS);
  }
  function stop() { if (timer !== null) { clearTimeout(timer); timer = null; } }

  RevisedHMI.home("cmu-re-widget-clock/today", {
    render: function (ctx) {
      stop();
      var label = div(ctx.root, "TodayLabel", { position: "absolute", left: "19px", top: "16px", height: "18px", whiteSpace: "nowrap",
        color: "#888888", fontSize: "14px", lineHeight: "18px" });
      label.innerHTML = '<span style="position:relative; top:3px">' + CLOCK + "</span> Today";
      time = div(ctx.root, "TodayTime", { position: "absolute", left: "19px", top: "40px", color: "#FFFFFF", fontSize: "52px",
        fontWeight: "500", lineHeight: "64px" });
      date = div(ctx.root, "TodayDate", { position: "absolute", left: "19px", top: "112px", color: "#AAAAAA", fontSize: "16px",
        lineHeight: "22px" });
      ctx.available(true);
    },
    show: function () { stop(); tick(); },
    hide: stop,
    press: function () {}
  });
})();
