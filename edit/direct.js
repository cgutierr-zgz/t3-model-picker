export function setup() {
  const $ = (s) => document.querySelector(s);
  const clamp = (x) => Math.max(0, Math.min(x, 1));
  const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
  document.body.insertAdjacentHTML(
    "beforeend",
    `
 <div id="shell">
  <canvas id="portrait" width="1080" height="1350"></canvas>
  <div id="mast"><img src="${$("header img").src}">T3 CODE <span>RUNWAY COLLECTION &nbsp; / &nbsp; 01</span></div>
  <div id="brand"><div>MODEL</div><strong>Picker</strong></div>
  <div id="app">
   <div id="tabs"><i></i><i></i><i></i><b>T3 Code</b></div>
   <div id="input"><div id="prompt">Build a model picker.<i></i></div>
   <div id="bar"><span>＋</span><div id="choice"></div><div id="send">↑</div></div></div>
  </div>
 </div>
 <div id="stage"></div>
 <div id="confirm">Select model ↵</div>
 <svg id="pointer" width="57" height="70" viewBox="0 0 38 46"><path d="M3 3L34 28 20 29 27 41 20 44 14 31 4 41Z" stroke="#15151c" stroke-width="2.4" fill="white" stroke-linejoin="round"/></svg>
 <div id="flash"></div>`,
  );
  const stage = $("#stage");
  stage.append($("canvas"), $("main"));
  const portrait = $("#portrait").getContext("2d");
  const cues = [
    // Cut in seconds, look, animation in, speed, close, digital push
    [0, 1, 2.95, 0, false, 0],
    [1, 1, 1.22, 1.17, false, 0.058],
    [2.5, 1, 3.35, 1.08, true, 0.084],
    [3.5, 2, 1.91, 1.26, false, 0.06],
    [4.5, 2, 3.48, 0.93, true, 0.038],
    [5, 5, 2.13, 1.27, false, 0.068],
    [6, 4, 2.48, 1.3, false, 0.04],
    [6.5, 3, 2.54, 1.28, false, 0.03],
    [7, 0, 2.32, 1.24, false, 0.07],
    [8, 0, 3.76, 1.1, true, 0.04],
    [9, 6, 2.62, 1, false, 0.015],
    [9.5, 6, 3.43, 0.95, true, 0.08],
    [10.5, 6, 3.7, 0.52, false, 0],
    [11.25, 6, 3.85, 0, false, 0],
  ];
  window.cut = (seconds) => {
    const t = seconds - 2;
    const enter = smooth((seconds - 0.8) / 0.54);
    $("#portrait").style.transform =
      `scale(1.37) translate(6%,${1 - 5 * enter}%)`;
    const open = smooth((t - 0.28) / 0.36);
    const zoom = smooth((t - 0.69) / 0.36);
    const exit = smooth((t - 11.13) / 0.35);
    const size = (0.25 + 0.54 * open + 0.21 * zoom) * (1 - 0.76 * exit);
    $("#shell").style.filter = `blur(${8 * open * (1 - exit)}px)`;
    stage.style.opacity =
      smooth((t - 0.28) / 0.12) * (1 - smooth((exit - 0.57) / 0.43));
    stage.style.transform = `translateY(${250 * (1 - open + exit)}px) scale(${size})`;
    stage.style.borderRadius = `${44 * (1 - zoom + exit)}px`;
    $("#brand").style.transform = `translateY(${315 * (1 - enter)}px)`;
    $("#brand div").style.transform =
      `translateX(${-98 * (1 - smooth(seconds / 0.27))}px) scaleX(.86)`;
    $("#brand strong").style.transform =
      `translateX(${116 * (1 - smooth((seconds - 0.08) / 0.32))}px)`;
    $("#app").style.transform =
      `translateY(${125 * (1 - enter)}px) scale(${0.92 + 0.08 * enter})`;
    $("#app").style.opacity = enter;
    const k = cues.findLastIndex((c) => Math.max(0, t) >= c[0]);
    const [at, id, start, speed, close, push] = cues[k];
    const u = (t - at) / ((cues[k + 1]?.[0] ?? 12.25) - at);
    if (t < 1.05 || t >= 11.13) {
      window.frame(1, 3.2 + (t < 1.05 ? seconds : seconds - 14) * 0.67, true);
      portrait.drawImage($("#stage canvas"), 0, 0, 1080, 1350);
    }
    window.frame(id, start + (t - at) * speed, close);
    const picked = t >= 11.13;
    if (t < 1 || picked) {
      $("#choice").innerHTML =
        $("small svg").outerHTML +
        $("h1").textContent +
        '<svg width="26" height="26" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
      $("#choice svg").style.fill = picked ? "#629bff" : "#fa8858";
    }
    $("#choice").classList.toggle("hover", seconds > 1.94 && t < 0.5);
    $("#choice").style.transform =
      `scale(${1 - 0.055 * Math.exp(-(((t - 0.24) / 0.058) ** 2))})`;
    $("#stage canvas").style.transformOrigin = "50% 35%";
    $("#stage canvas").style.transform = "scale(" + (1 + push * u) + ")";
    $("section").style.opacity = 1;
    $("section").style.transform =
      "translateY(" + 12 * (1 - smooth(u * 6)) + "px)";
    $("#count").textContent =
      t < 1
        ? "01 / 07"
        : String(
            Math.min(7, [1, 3.5, 5, 6, 6.5, 7, 9].filter((v) => v <= t).length),
          ).padStart(2, "0") + " / 07";
    const confirm = t >= 10.5 && t < 11.14;
    $("#confirm").style.display = confirm ? "block" : "none";
    $("#confirm").textContent = t < 11.06 ? "Select model ↵" : "Selected ✓";
    if (confirm) $("section").style.transform = "translateY(-120px)";
    const cursor = $("#pointer");
    cursor.style.opacity = confirm
      ? smooth((t - 10.5) / 0.09)
      : picked
        ? exit
        : smooth((seconds - 1.23) / 0.16) * (1 - open);
    const rect = $(confirm ? "#confirm" : "#choice").getBoundingClientRect();
    const dx = rect.right - 43,
      dy = rect.top + rect.height * 0.58;
    const from = smooth(confirm ? (t - 10.5) / 0.5 : (seconds - 1.3) / 0.82);
    const to = smooth((t - 11.48) / 0.54);
    cursor.style.left =
      (picked ? dx + 165 * to : 965 + (dx - 965) * from) + "px";
    cursor.style.top =
      (picked
        ? dy + 85 * to
        : 1230 + (dy - 1230) * from - 65 * Math.sin(from * Math.PI)) + "px";
    $("#flash").style.opacity = [-1.74, 1, 2.5, 3.5, 5, 7, 8].reduce(
      (v, b) => v + 0.52 * Math.exp(-(((t - b) / 0.034) ** 2)),
      0,
    );
  };
}
