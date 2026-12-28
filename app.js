import { tally, speed, estimate, today, shift, schedule } from "./reading.js";

const el = (id) => document.getElementById(id);
const many = (selector) => [...document.querySelectorAll(selector)];
const put = (id, text) => {
  el(id).textContent = text;
};
const num = (n) => n.toLocaleString("zh-CN");
const params = new URLSearchParams(location.hash.slice(1));
const tool = document.body.dataset.tool;

function amount(id) {
  const input = el(id);
  if (!input.validity.valid) {
    const name = input.labels[0].textContent;
    const rule =
      input.type === "date"
        ? "请检查日期"
        : `请填 ${input.min} 至 ${num(Number(input.max))} 之间的${input.step === "1" ? "整数" : "数，最多四位小数"}`;
    input.setAttribute("aria-invalid", "true");
    throw new Error(name + "，" + rule + "。");
  }
  return input.valueAsNumber;
}
function fromLink(key, fallback, max, decimals = false) {
  const value = Number(params.get(key));
  return value > 0 &&
    value <= max &&
    (decimals ? Number(value.toFixed(4)) === value : Number.isInteger(value))
    ? value
    : fallback;
}
function link(url, data) {
  return url + "#" + new URLSearchParams(data).toString();
}
function displayDate(date) {
  if (!date) return "超出日期范围";
  const [year, month, day] = date.split("-");
  return (
    (year === today().slice(0, 4) ? "" : year + "年") + Number(month) + "月" + Number(day) + "日"
  );
}
function stat(id, n, unit, n2, u2) {
  const target = el(id);
  const bold = document.createElement("b");
  bold.textContent = num(n);
  target.replaceChildren(bold, " " + unit);
  if (n2) {
    const second = bold.cloneNode();
    second.textContent = num(n2);
    target.append(" ", second, " " + u2);
  }
}
function safe(fn) {
  many("[aria-invalid]").forEach((input) => input.removeAttribute("aria-invalid"));
  put("notice", "");
  if (el("result")) el("result").hidden = false;
  try {
    fn();
  } catch (err) {
    if (el("result")) el("result").hidden = true;
    if (el("preview")) el("preview").hidden = true;
    put("notice", err.message);
  }
}
function listen(render) {
  many("input,textarea").forEach((input) => input.addEventListener("input", render));
  render();
}

function home() {
  function reset(load) {
    el("total").value = load ? fromLink("total", 100, 100000, true) : 100;
    el("read").value = load ? fromLink("read", 0, 100000, true) : 0;
    el("rate").value = load ? fromLink("rate", 500, 100000) : 500;
    el("daily").value = load ? fromLink("daily", 30, 1440) : 30;
  }
  function render() {
    many("[data-min]").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.min === el("daily").value)),
    );
    el("measure").href = "/speed.html";
    safe(() => {
      const total = amount("total");
      const read = amount("read");
      const daily = amount("daily");
      const rate = amount("rate");
      const all = Math.round(total * 10000);
      const done = Math.round(read * 10000);
      const { minutes, left, days, perDay, finalMinutes } = estimate(all, done, rate, daily);
      const fraction = (100 * done) / all;
      const pct =
        left === 0
          ? "100"
          : fraction > 99.9
            ? ">99.9"
            : done && fraction < 0.1
              ? "<0.1"
              : String(Number(fraction.toFixed(1)));
      if (minutes < 60) stat("duration", minutes, "分钟");
      else stat("duration", Math.floor(minutes / 60), "小时", minutes % 60, "分钟");
      put("words", "剩余 " + num(left) + " 字");
      put("progress", "已读 " + pct + "%");
      el("bar").style.width = fraction + "%";
      put("days", num(days) + " 天");
      put("finish", days ? displayDate(shift(today(), days - 1)) : "已读完");
      put(
        "last",
        days === 0
          ? "已读完全书。重置后可以估算下一本。"
          : days > 3660
            ? "计划清单最长 3,660 天，建议先选一卷来安排。"
            : days === 1
              ? "今天就能读完，预计需要 " + minutes + " 分钟。"
              : `每天读 ${num(perDay)} 字，最后一天读 ${finalMinutes} 分钟。`,
      );
      el("make").hidden = days === 0 || days > 3660;
      el("make").href = link("/plan.html", { unit: "word", total: all, read: done, days });
      el("measure").href = link("/speed.html", { total, read, daily });
    });
  }
  reset(true);
  el("reset").onclick = () => {
    reset(false);
    render();
  };
  many("[data-min]").forEach(
    (b) =>
      (b.onclick = () => {
        el("daily").value = b.dataset.min;
        render();
      }),
  );
  many("[data-book]").forEach(
    (a) =>
      (a.onclick = (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
        e.preventDefault();
        reset(false);
        el("total").value = a.dataset.book;
        render();
        el("total").focus({ preventScroll: true });
        window.scrollTo(0, 0);
      }),
  );
  listen(render);
}
function counter() {
  function render() {
    const { count, han, visible, paragraphs } = tally(el("sample").value);
    for (const [key, n] of Object.entries({ count, han, visible, paragraphs })) put(key, num(n));
    el("send").hidden = true;
    put("elapsed", "—");
    safe(() => {
      const rate = amount("rate");
      put("elapsed", num(Math.ceil(count / rate)) + " 分钟");
      el("send").hidden = count === 0;
      el("send").href = link("/", { total: count / 10000, rate });
    });
  }
  el("sample").addEventListener("paste", (event) => {
    const input = event.currentTarget;
    const length =
      input.value.length -
      (input.selectionEnd - input.selectionStart) +
      (event.clipboardData?.getData("text") ?? "").length;
    if (length > input.maxLength) {
      event.preventDefault();
      put("notice", "本次粘贴超过长度上限，原内容保持不变。请分段粘贴。");
    }
  });
  el("clear").onclick = () => {
    el("sample").value = "";
    render();
    el("sample").focus();
  };
  el("example").onclick = () => {
    if (el("sample").value && !window.confirm("用示例替换输入框里的文字？")) return;
    el("sample").value = "第 3 章，雨停了。";
    render();
    el("sample").focus();
    window.scrollTo(0, 0);
  };
  listen(render);
}

function planner() {
  const units = { page: "页", word: "字", chapter: "章" };
  let unit, rows, shown;
  function mode(key) {
    unit = units[key];
    many("[data-unit]").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.unit === key)),
    );
    many(".field .unit").forEach((s) => (s.textContent = unit));
    el("total").labels[0].textContent = "总" + unit + "数";
    el("read").labels[0].textContent = "已读完";
  }
  function reset(load) {
    const key = params.get("unit");
    mode(load && Object.hasOwn(units, key) ? key : "page");
    el("total").value = load ? fromLink("total", 360, 1e9) : 360;
    el("read").value = load ? fromLink("read", 0, 1e9) : 0;
    el("start").value = today();
    el("end").value = shift(today(), load ? fromLink("days", 30, 3660) - 1 : 29);
    el("weekdays").checked = false;
  }
  function show() {
    const end = Math.min(rows.length, shown + 14);
    for (; shown < end; shown++) {
      const { date, quota, through } = rows[shown];
      const row = el("schedule").insertRow();
      row.insertCell().textContent = date;
      row.insertCell().textContent = quota ? num(quota) + " " + unit : "休息";
      row.insertCell().textContent = num(through) + " " + unit;
    }
    el("more").hidden = shown === rows.length;
  }
  function render() {
    safe(() => {
      const total = amount("total");
      const read = amount("read");
      amount("start");
      amount("end");
      rows = schedule(total, read, el("start").value, el("end").value, el("weekdays").checked);
      const min = rows.at(-1).quota,
        max = rows[0].quota;
      stat("pace", min, unit, max !== min ? max : 0, unit);
      if (min !== max) el("pace").childNodes[1].textContent = " 至 ";
      put(
        "range",
        total === read
          ? "已读完，无需再安排。"
          : `剩余 ${num(total - read)} ${unit}，共 ${num(rows.length)} 个可读日。${min !== max ? "前 " + num((total - read) % rows.length) + " 天每天读 " + num(max) + " " + unit + "，其余每天读 " + num(min) + " " + unit + "。" : ""}`,
      );
      el("preview").hidden = el("download").hidden = total === read;
      shown = 0;
      el("schedule").replaceChildren();
      if (total > read) show();
    });
  }
  el("download").onclick = () => {
    const lines = [
      `日期,当天读（${unit}）,累计读到（${unit}）`,
      ...rows.map((r) => [r.date, r.quota, r.through].join(",")),
    ];
    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "阅读计划-" + rows[0].date + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  };
  el("more").onclick = show;
  el("reset").onclick = () => {
    reset(false);
    render();
  };
  many("[data-unit]").forEach(
    (b) =>
      (b.onclick = () => {
        mode(b.dataset.unit);
        render();
      }),
  );
  reset(true);
  listen(render);
}
const stories = [
  {
    title: "末班车的灯",
    paragraphs: [
      "阿桐刚接手这条线路时，老师傅特意嘱咐她，末班车开到白桥以后，别急着关掉车厢里的灯。白桥是终点，桥对面连个车站都没有。她问为什么，师傅摆了摆手，让她到了自己看。",
      "第一晚，最后一位乘客在菜市场下了车。阿桐把空车开到白桥，拉起手刹，照旧留着灯。雨点从挡风玻璃上滚下去，桥下的水黑得像一匹缎子。过了两分钟，岸边亮起一盏小灯，晃了两下。",
      "第二天，那盏灯又来了。第三天没下雨，她看见一条木船慢慢靠岸，船头堆着青菜。一个人跳上石阶，把缆绳在铁环上挽了两圈，朝她挥手。借着车窗透出去的一片光，他正好看清被水打湿的台阶。",
      "冬天到了，轮渡换了新码头，石阶上装了路灯。阿桐以为再也见不到那个摇灯的人了。除夕的末班车刚停稳，车门外有人轻轻敲了三下。她一开门，先闻到了一股葱油饼的香味。",
    ],
    question: "船上的人借着车灯看清了什么？",
    answers: ["桥上的站牌", "岸边的石阶", "船头的青菜"],
    correct: 1,
  },
  {
    title: "消失的蓝线",
    paragraphs: [
      "父亲留下的旧地图上有一条细细的蓝线，从钟楼后面的小巷出发，绕过花市，在南门口拐了一个弯，最后停在城外的砖窑。地图角上写着一个日期，正好是我出生的前一天。",
      "我照着蓝线走了一遍。钟楼还在，小巷已经拓宽。卖花的铺子只剩下一间，门口晾着几捆晒干的草。店主看了看地图，又把眼镜往上推了推，说那一年冬天雪很大，连公交车都停了好几天。",
      "到南门口时，我发现地图的折缝里夹着一张小纸片。纸片正面印着一架缝纫机，背面用铅笔写着两个字：慢走。我给母亲打电话，她听我念完，笑了好长时间。",
      "原来父亲骑车去城外接外婆，怕她坐在后座上颠得难受，头一天特意把沿途平坦的路描了下来。外婆不识字，却能看懂他画的线。后来每次来城里，她都把这张地图折好，放进棉袄最里头的口袋。",
    ],
    question: "折缝里的纸片正面印着什么？",
    answers: ["一架缝纫机", "一辆公交车", "一座钟楼"],
    correct: 0,
  },
];

function testSpeed() {
  let index = 0,
    started = null,
    interval;
  function reset() {
    clearInterval(interval);
    started = null;
    put("story-title", stories[index].title);
    put("timer", "开始阅读");
    put("clock", "00:00");
    put("score", "—");
    put("explain", "计时从点「开始阅读」到点「读完了」为止，答题不计时。");
    put("notice", "");
    put("feedback", "");
    el("instructions").hidden = false;
    el("story").hidden = el("question").hidden = el("apply").hidden = true;
    el("story").replaceChildren();
  }
  function tick() {
    const secs = Math.floor((performance.now() - started) / 1000);
    put(
      "clock",
      [Math.floor(secs / 60), secs % 60].map((n) => String(n).padStart(2, "0")).join(":"),
    );
  }
  function change() {
    index = (index + 1) % stories.length;
    reset();
    window.scrollTo(0, 0);
  }
  el("next").onclick = change;
  el("timer").onclick = () => {
    const story = stories[index];
    if (!el("question").hidden) {
      change();
      return;
    }
    if (started === null) {
      el("instructions").hidden = true;
      for (const text of story.paragraphs) {
        const p = document.createElement("p");
        p.textContent = text;
        el("story").append(p);
      }
      el("story").hidden = false;
      put("timer", "读完了");
      el("story-title").scrollIntoView({ block: "start" });
      started = performance.now();
      interval = setInterval(tick, 250);
      return;
    }
    const seconds = (performance.now() - started) / 1000;
    if (seconds < 3) {
      put("notice", "计时还在继续。请先读完短文。");
      return;
    }
    put("notice", "");
    clearInterval(interval);
    tick();
    const count = tally(story.paragraphs.join("")).count;
    const rate = speed(count, seconds);
    put("score", num(rate));
    put("explain", `读了 ${count} 字，用时 ${seconds.toFixed(1)} 秒。答题时间不计入结果。`);
    el("apply").href = link("/", {
      rate,
      total: fromLink("total", 100, 100000, true),
      read: fromLink("read", 0, 100000, true),
      daily: fromLink("daily", 30, 1440),
    });
    el("apply").hidden = el("question").hidden = false;
    el("story").hidden = true;
    put("timer", "再测一篇");
    put("prompt", story.question);
    el("answers").replaceChildren();
    story.answers.forEach((text, i) => {
      const button = document.createElement("button");
      button.textContent = text;
      button.type = "button";
      button.onclick = () => {
        many("#answers button").forEach((b) => (b.disabled = true));
        button.classList.add("chosen");
        put(
          "feedback",
          i === story.correct
            ? "答对了，你留意到了这个细节。"
            : "答案是「" + story.answers[story.correct] + "」。可以放慢一点，换篇故事再读。",
        );
      };
      el("answers").append(button);
    });
    el("story-title").scrollIntoView({ block: "start" });
  };
  reset();
}

({ home, count: counter, speed: testSpeed, plan: planner })[tool]();
