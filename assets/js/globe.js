/*
 * Kovra hero globe
 * A point sphere of network nodes. Red arcs are payments settling,
 * blue arcs are agent and program calls. Drag to spin.
 * Plain Canvas 2D with a small perspective projection — no dependencies.
 */
(function () {
  "use strict";

  var host = document.querySelector("[data-globe]");
  if (!host) return;

  var canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  host.appendChild(canvas);
  var ctx = canvas.getContext("2d");

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var RED = [255, 46, 76];
  var BLUE = [76, 130, 255];
  var POINTS = window.innerWidth < 700 ? 2200 : 4200;
  var CAM = 3.1;          // camera distance in sphere radii
  var TILT = -0.42;       // fixed tilt toward the viewer

  var W = 0, H = 0, DPR = 1, R = 0, CX = 0, CY = 0;
  var yaw = 0.6, yawVel = 0.0019;
  var dragging = false, lastX = 0;
  var running = true, visible = true;

  // ---- Fibonacci sphere with gentle density bands so it reads like land and sea
  var nodes = [];
  var golden = Math.PI * (3 - Math.sqrt(5));
  function hash(n) { var x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }
  function band(x, y, z) {
    // cheap smooth "continent" field from a few sine waves
    return Math.sin(x * 3.1 + 1.3) * Math.cos(y * 2.7 - 0.4) + Math.sin(z * 3.7 + x * 1.9) * 0.8 + Math.cos(y * 5.1 + z * 2.3) * 0.35;
  }
  for (var i = 0; i < POINTS; i++) {
    var y = 1 - (i / (POINTS - 1)) * 2;
    var r = Math.sqrt(1 - y * y);
    var th = golden * i;
    var x = Math.cos(th) * r, z = Math.sin(th) * r;
    var land = band(x, y, z) > 0.15;
    if (!land && hash(i) > 0.22) continue; // sparse "ocean"
    nodes.push({ x: x, y: y, z: z, land: land, s: land ? 1 : 0.55 });
  }

  // ---- Arcs
  var arcs = [];
  var hubs = nodes.filter(function (n) { return n.land; });
  function pick() { return hubs[(Math.random() * hubs.length) | 0]; }
  function angle(a, b) { return Math.acos(Math.max(-1, Math.min(1, a.x * b.x + a.y * b.y + a.z * b.z))); }

  function spawn(preProgress) {
    var a = pick(), b = pick(), tries = 0;
    while ((angle(a, b) < 0.45 || angle(a, b) > 1.9) && tries++ < 20) b = pick();
    var machine = Math.random() < 0.28;
    var dist = angle(a, b);
    arcs.push({
      a: a, b: b,
      color: machine ? BLUE : RED,
      lift: 0.12 + dist * 0.16,
      t: preProgress || 0,
      speed: (machine ? 0.55 : 0.42) / (0.6 + dist),
      ping: 0
    });
  }
  for (var k = 0; k < 22; k++) spawn(Math.random());

  // great-circle slerp with altitude lift
  function arcPoint(arc, t) {
    var a = arc.a, b = arc.b;
    var om = angle(a, b), so = Math.sin(om) || 1e-6;
    var k1 = Math.sin((1 - t) * om) / so, k2 = Math.sin(t * om) / so;
    var x = a.x * k1 + b.x * k2, y = a.y * k1 + b.y * k2, z = a.z * k1 + b.z * k2;
    var h = 1 + Math.sin(Math.PI * t) * arc.lift;
    return { x: x * h, y: y * h, z: z * h };
  }

  // ---- Projection
  var cy0 = Math.cos(TILT), sy0 = Math.sin(TILT);
  function project(p, cyaw, syaw) {
    // yaw around Y
    var x = p.x * cyaw - p.z * syaw;
    var z = p.x * syaw + p.z * cyaw;
    // tilt around X
    var y = p.y * cy0 - z * sy0;
    z = p.y * sy0 + z * cy0;
    var f = CAM / (CAM - z);
    return { x: CX + x * R * f, y: CY - y * R * f, z: z, f: f };
  }

  function resize() {
    var rect = host.getBoundingClientRect();
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = rect.width; H = rect.height;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    R = Math.min(W * 0.31, H * 0.34);
    CX = W * 0.54; CY = H * 0.47;
  }

  function rgba(c, a) { return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")"; }

  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!dragging) {
      yaw += yawVel * dt * 60;
      yawVel += (0.0019 - yawVel) * 0.02; // ease back to idle spin after a fling
    }
    draw(dt);
    if (running && visible && !reduceMotion) requestAnimationFrame(frame);
  }

  function draw(dt) {
    ctx.clearRect(0, 0, W, H);
    var cyaw = Math.cos(yaw), syaw = Math.sin(yaw);

    // atmosphere
    var g = ctx.createRadialGradient(CX, CY, R * 0.82, CX, CY, R * 1.35);
    g.addColorStop(0, "rgba(43,107,255,0.10)");
    g.addColorStop(1, "rgba(43,107,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(CX, CY, R * 1.35, 0, Math.PI * 2); ctx.fill();

    // disc to occlude back-facing arcs softly
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.beginPath(); ctx.arc(CX, CY, R * 1.005, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(126,163,255,0.16)";
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(CX, CY, R * 1.04, 0, Math.PI * 2); ctx.stroke();

    // nodes
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      var p = project(n, cyaw, syaw);
      var front = p.z > 0;
      var a = front ? 0.22 + p.z * 0.7 : 0.04 + (1 + p.z) * 0.05;
      a *= n.s;
      var size = (n.land ? 1.7 : 1.1) * p.f * (front ? 1 : 0.75);
      ctx.fillStyle = "rgba(255,255,255," + a.toFixed(3) + ")";
      ctx.fillRect(p.x - size / 2, p.y - size / 2, size, size);
    }

    // arcs
    ctx.lineCap = "round";
    for (var j = arcs.length - 1; j >= 0; j--) {
      var arc = arcs[j];
      if (!reduceMotion) arc.t += arc.speed * dt;
      var head = Math.min(arc.t, 1);
      var tail = Math.max(0, head - 0.38);
      var STEPS = 28;
      var prev = null;
      for (var s = 0; s <= STEPS; s++) {
        var t = tail + (head - tail) * (s / STEPS);
        var q = project(arcPoint(arc, t), cyaw, syaw);
        if (prev) {
          var vis = (q.z > -0.15 && prev.z > -0.15) ? 1 : 0.12;
          var fade = (s / STEPS);
          ctx.strokeStyle = rgba(arc.color, (fade * 0.9 * vis).toFixed(3));
          ctx.lineWidth = 0.6 + fade * 1.4;
          ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(q.x, q.y); ctx.stroke();
        }
        prev = q;
      }
      // head glow
      if (arc.t < 1 && prev && prev.z > -0.15) {
        ctx.fillStyle = rgba(arc.color, 1);
        ctx.shadowColor = rgba(arc.color, 0.9);
        ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.arc(prev.x, prev.y, 2.1, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
      }
      // arrival ping
      if (arc.t >= 1) {
        arc.ping += dt * 1.6;
        var e = project(arc.b, cyaw, syaw);
        if (e.z > 0) {
          ctx.strokeStyle = rgba(arc.color, Math.max(0, 0.8 - arc.ping));
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.arc(e.x, e.y, 2 + arc.ping * 16, 0, Math.PI * 2); ctx.stroke();
        }
        arc.tailFade = (arc.tailFade || 0) + dt * 1.2;
        if (arc.ping > 1) { arcs.splice(j, 1); spawn(0); }
      }
    }
  }

  // ---- Interaction: drag to spin
  host.addEventListener("pointerdown", function (e) {
    dragging = true; lastX = e.clientX; yawVel = 0;
    host.setPointerCapture && host.setPointerCapture(e.pointerId);
  });
  host.addEventListener("pointermove", function (e) {
    if (!dragging) return;
    var dx = e.clientX - lastX; lastX = e.clientX;
    yaw += dx * 0.006; yawVel = dx * 0.006;
    if (reduceMotion) draw(0);
  });
  function end() { dragging = false; }
  host.addEventListener("pointerup", end);
  host.addEventListener("pointercancel", end);

  // ---- Lifecycle
  var ro = new ResizeObserver(function () { resize(); if (reduceMotion) draw(0); });
  ro.observe(host);
  resize();

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      var was = visible;
      visible = entries[0].isIntersecting;
      if (visible && !was && !reduceMotion) { last = performance.now(); requestAnimationFrame(frame); }
    }).observe(host);
  }
  document.addEventListener("visibilitychange", function () {
    running = !document.hidden;
    if (running && visible && !reduceMotion) { last = performance.now(); requestAnimationFrame(frame); }
  });

  if (reduceMotion) { draw(0); } else { requestAnimationFrame(frame); }
})();
