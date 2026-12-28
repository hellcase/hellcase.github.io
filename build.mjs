// Run with Node.js 24+. The generated pages are served directly by GitHub Pages.
import { writeFileSync } from "node:fs";
import { estimate } from "./reading.js";
const origin = "https://hellcase.github.io";
const mark = '<img src="/icon.svg" alt="" width="38" height="38">读到几点';
const pages = [
  {
    key: "home",
    nav: "小说估时",
    url: "/",
    title: "小说阅读时间计算器",
    suffix: "100 万字要看多久",
    lead: "从已读的地方接着算，看看还要读多久、哪天能读完。",
    desc: "按小说总字数、已读字数、每分钟阅读速度和每天阅读时长，估算剩余小时、读完日期和最后一天的阅读量。附 10 万到 300 万字的时间对照表。",
  },
  {
    key: "speed",
    nav: "阅读测速",
    url: "/speed.html",
    title: "中文阅读速度测试",
    suffix: "一分钟能读多少字",
    lead: "读一篇没见过的短文，测测你每分钟读多少字。",
    desc: "用两篇原创中文故事计时默读，测每分钟阅读字数，再用一个细节问题检查理解。结果可直接带入小说阅读时间计算器，无需登录。",
  },
  {
    key: "count",
    nav: "字数统计",
    url: "/count.html",
    title: "在线中文字数统计",
    suffix: "汉字、标点与阅读时长",
    lead: "统计一章有多少字，看看今天的空闲够不够读完。",
    desc: "本地统计中文汉字数、不含标点的文字数、含标点的非空白字符数和自然段数。可估算一章小说的阅读时间，原文不上传。",
  },
  {
    key: "plan",
    nav: "读书计划",
    url: "/plan.html",
    title: "阅读计划计算器",
    suffix: "每天读多少页、章或字",
    lead: "设一个想读完的日子，分出每天要读的页数、章节或字数。",
    desc: "按页数、章数或字数，从已读进度生成每天的读书计划。可跳过周六、周日，查看每天读到哪里，下载可用表格打开的 CSV 清单。",
  },
  {
    key: "guide",
    nav: "百万字指南",
    url: "/million.html",
    title: "100 万字小说要看多久？",
    suffix: "从阅读速度算到每天读几章",
    lead: "同一本小说，连续读完要多少小时，每晚读半小时又要多少天？",
    desc: "比较每分钟 300、500、800 字时，读完百万字小说需要的总时长和实际天数。通过三个算例了解怎样按章节、碎片时间和剩余进度安排阅读。",
  },
];

function duration(m) {
  const h = Math.floor(m / 60);
  return (h ? h + " 小时" : "") + (m % 60 || !h ? " " + (m % 60) + " 分钟" : "");
}
function field(id, label, value, unit, max, opts = {}) {
  const { min = 1, tip = "", step = 1 } = opts;
  return `<div class="field"><div class="label"><label for="${id}">${label}</label>${tip}</div><div class="input"><input id="${id}" name="${id}" type="number" inputmode="${step === 1 ? "numeric" : "decimal"}" value="${value}" min="${min}" max="${max}" step="${step}" required><span class="unit">${unit}</span></div></div>`;
}
function dateField(id, label) {
  return `<div class="field"><label for="${id}">${label}</label><div class="input"><input type="date" id="${id}" min="1900-01-01" max="9999-12-31" required></div></div>`;
}
const rate = field("rate", "阅读速度", 500, "字/分钟", 100000, {
  tip: '<a class="small" href="/speed.html" id="measure">测一下</a>',
});
const reset = '<button class="quiet" id="reset" type="button">重置</button>';
const notice = '<p id="notice" role="status"></p>';
const arrow =
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const eye =
  '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2" stroke-linecap="round"/></svg>';
function table(head, rows, caption) {
  return `<div class="scroll"><table><caption>${caption}</caption><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((v, i) => (i ? `<td>${v}</td>` : `<th scope="row">${v}</th>`)).join("")}</tr>`).join("")}</tbody></table></div>`;
}
function faq(items) {
  return `<section class="faq"><h2>常见问题</h2>${items.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("")}</section>`;
}
function mainSiteLink(path, text) {
  return `<a href="https://www.v2dao.com${path}" target="_blank" rel="noopener" referrerpolicy="origin" aria-describedby="age-note">${text}</a><span id="age-note">（含成人内容，仅限 18 岁以上访问）</span>`;
}
const home = `
<section class="panel split" aria-label="小说估时工具">
  <div class="controls">
    <div class="row"><h2>阅读设置</h2>${reset}</div>
    <div class="grid">
      ${field("total", "小说总字数", 100, "万字", 100000, { min: 0.0001, step: 0.0001 })}
      ${field("read", "已读字数", 0, "万字", 100000, { min: 0, step: 0.0001 })}
      ${rate}
      ${field("daily", "每天阅读", 30, "分钟", 1440)}
    </div>
    <div class="choices"><span>每天读</span>${[15, 30, 60, 90].map((m) => `<button type="button" data-min="${m}" aria-pressed="${m === 30}">${m} 分钟</button>`).join("")}</div>
    <p class="note">1 万字填 1，3,500 字填 0.35。<a href="/count.html">统计一章字数</a></p>
    ${notice}
  </div>
  <div class="result" id="result">
    <div aria-live="polite" aria-atomic="true">
      <div class="result-label">${eye}剩余阅读时间</div>
      <p class="total" id="duration"><b>33</b> 小时 <b>20</b> 分钟</p>
      <div class="line"><span id="words">剩余 1,000,000 字</span><span id="progress">已读 0%</span></div>
      <div class="track"><span id="bar"></span></div>
      <dl><div><dt>还需要</dt><dd id="days">67 天</dd></div><div><dt>预计读完</dt><dd id="finish">从今天算起</dd></div></dl>
      <p id="last" class="sub">每天读 15,000 字，最后一天读 20 分钟。</p>
    </div>
    <a class="primary" id="make" href="/plan.html#unit=word&amp;total=1000000&amp;read=0&amp;days=67">生成每日阅读计划 ${arrow}</a>
  </div>
</section>
<article class="prose">
 <h2>只记得读到第几章，怎么算剩余时间？</h2>
 <p>在我们的 ${mainSiteLink("/", "V2DAO 主站")} 追书时，可以先看小说目录，记下最新一章和自己读完的那一章。比如已更新到第 200 章，读完了第 80 章，就还剩 120 章。</p>
 <p>从剩下的章节里选三章，<a href="/count.html">统计字数</a>后取平均。假设每章约 2,500 字，剩下的 120 章就有 30 万字。每分钟读 500 字，每天读半小时，读完这 120 章需要 20 天。<a href="/#total=30" data-book="30">用 30 万字试算</a></p>
 <h2>不同长度的小说，分别要读多久？</h2>
 <p>假设每分钟读 500 字，每天读半小时，一天能读 15,000 字。一本 30 万字的小说刚好读 20 天。换成 100 万字，连续读大约需要 33 小时 20 分钟，分到每天则需要 67 天。</p>
 ${table(
   ["全书字数", "总阅读时间", "每天 30 分钟", "每天 1 小时"],
   [10, 20, 30, 50, 100, 200, 300].map((w) => {
     const e = estimate(w * 10000, 0, 500, 30);
     return [
       `<a href="/#total=${w}" data-book="${w}">${w} 万字</a>`,
       duration(e.minutes),
       e.days + " 天",
       Math.ceil(e.minutes / 60) + " 天",
     ];
   }),
   "从头开始读，每分钟 500 字。点字数可载入对应示例。",
 )}
 <h2>怎么估算剩下的阅读时间？</h2>
 <p>先用全书字数减去已读字数，再除以每分钟读的字数。比如 80 万字已读四分之一，还剩 60 万字。每分钟读 400 字，需要 1,500 分钟，也就是 25 小时。每天通勤读 40 分钟，第 38 天就能读完。</p>
 <p>长短章差别大时，可以按卷分别估算。如果你习惯每次读完一整章，也可以直接<a href="/plan.html#unit=chapter&amp;total=200&amp;read=80&amp;days=20">把剩下的 120 章排进 20 天</a>，每天读 6 章。</p>
 ${faq([
   [
     "每分钟 500 字是标准阅读速度吗？",
     "500 只是可修改的示例。对白、动作和需要来回看的设定读起来速度不同。可以先做一次<a href='/speed.html'>中文阅读速度测试</a>，再用你正在读的一章校正。",
   ],
   [
     "阅读时间包括停顿和休息吗？",
     "只算真正阅读的时间。如果午休有半小时，其中十分钟需要走路和收拾东西，每天阅读就填 20 分钟。分钟和天数按实际余量向上取整。",
   ],
   [
     "读完日期为什么把今天也算上？",
     "默认今天能读满设定时长。若今晚已经读过了，在每日计划中把开始日期改成明天，也能跳过周末。",
   ],
   [
     "小说还在连载怎么办？",
     "按当前已更新的总字数计算，结果表示追平目前进度的时间。如果作者每天更新 4,000 字，你每天读 15,000 字，积压的部分每天只减少 11,000 字。",
   ],
 ])}
</article>`;
const speedPage = `
<section class="panel split">
 <div class="controls">
   <div class="row"><h2 id="story-title">末班车的灯</h2><button id="next" class="quiet" type="button">换一篇</button></div>
   <p id="instructions">按平时看小说的速度默读。点开始后才会出现正文，读完立即结束，再回答一道小问题。</p>
   <div id="story" hidden></div>
   <div class="row actions"><button class="primary" id="timer" type="button">开始阅读</button><span id="clock">00:00</span></div>
   <div id="question" hidden><p id="prompt"></p><div id="answers"></div><p id="feedback" role="status"></p></div>
   ${notice}
 </div>
 <div class="result" aria-live="polite">
   <div class="result-label">${eye}你的默读速度</div>
   <p class="total"><b id="score">—</b> 字/分钟</p>
   <p class="sub" id="explain">计时从点「开始阅读」到点「读完了」为止，答题不计时。</p>
   <a class="primary" id="apply" hidden href="/">用这个速度算读完时间 ${arrow}</a>
 </div>
</section>
<article class="prose">
 <h2>一分钟读多少字，怎么算？</h2>
 <p>每分钟阅读字数等于正文里的文字数乘 60，再除以阅读秒数。举例说，读完 360 字花了 54 秒，速度就是每分钟 400 字。同样的速度读 3,000 字的一章，用时约 7 分 30 秒。</p>
 <h2>怎样让测速接近平时读书的节奏？</h2>
 <p>选一篇没读过的故事，把屏幕调到平时的字号。读到对话可以停一下，没看清也可以回看。答题时如果连细节都没记住，建议换另一篇，放慢一点重测。重复读同一篇会受记忆影响。</p>
 <p>长篇小说里快节奏的对白常和费解的线索交错。还可以用<a href="/count.html">字数统计</a>数一段自己正在读的内容，另行计时几分钟。把两次的字数相加，再除以总用时，通常比只看最快那次更接近你平时的速度。</p>
 ${faq([
   [
     "为什么点了开始后不能暂停？",
     "计时包含中途停顿，便于知道这一段阅读实际占用了多少时间。遇到打断，可以点「换一篇」重新开始。",
   ],
   [
     "标点会影响测试结果吗？",
     "句号和引号会影响你停顿的时间，但不计入文字数。计数排除标点、空白和标题，结果四舍五入到整数。",
   ],
   ["测试能衡量理解能力吗？", "这里的问题只检查一个故事细节，无法衡量整体理解、记忆力或语言水平。"],
 ])}
</article>`;

const countPage = `
<section class="panel split">
 <div class="controls">
   <div class="row"><h2><label for="sample">需要统计的文字</label></h2><button id="clear" class="quiet" type="button">清空</button></div>
   <textarea maxlength="500000" autocomplete="off" spellcheck="false" id="sample" placeholder="粘贴一段中文或一章小说…" aria-describedby="privacy"></textarea>
   <p class="note" id="privacy">只在本页计算，不上传、不保存原文。单次最多 50 万个 UTF-16 代码单元，长文请分段。</p>
   ${rate}${notice}
 </div>
 <div class="result">
  <div aria-live="polite">
   <div class="result-label">文字数（不含标点）</div>
   <p class="total"><b id="count">0</b> 字</p>
   <dl class="counts"><div><dt>其中汉字</dt><dd id="han">0</dd></div><div><dt>含标点字符</dt><dd id="visible">0</dd></div><div><dt>非空行</dt><dd id="paragraphs">0</dd></div><div><dt>预计用时</dt><dd id="elapsed">0 分钟</dd></div></dl>
  </div>
  <a class="primary" hidden href="/" id="send">用这个字数估时 ${arrow}</a>
 </div>
</section>
<article class="prose">
 <h2>汉字数、文字数和字符数有什么区别？</h2>
 <p>试试这句「第 3 章，雨停了。」。不算外层引号，里面有 5 个汉字、1 个数字和 2 个标点。按汉字数是 5，按文字数是 6，含标点、不含空白的字符数是 8。</p>
 <button type="button" class="secondary" id="example">载入这句示例</button>
 <p>文字数按 Unicode 字母和数字逐个统计，英文单词 book 计为 4 个字母。含标点字符还包括符号，组合表情可能由多个码点构成。每个有内容的换行段算一行，排版自动折行不增加行数。</p>
 <h2>只读一章，来得及吗？</h2>
 <p>一章有 4,200 个字，如果每分钟读 350 字，刚好需要 12 分钟。若只剩 10 分钟，先读 3,500 字左右，可以在下一个场景切换处停下。页面将零散秒数向上取整到分钟，方便留时间。</p>
 ${faq([
   [
     "为什么和小说平台显示的字数不同？",
     "平台可能包含章节标题、作者附言和部分标点。估算正文阅读时长时，建议只粘贴自己要读的部分，前后采用相同口径。",
   ],
   [
     "跳到估时页会带走原文吗？",
     "只传字数和速度两个数值。离开前如果还要用到原文，请在自己的编辑器里另行保留。",
   ],
 ])}
</article>`;

const planPage = `
<section class="panel split">
 <div class="controls">
   <div class="row"><h2>安排阅读进度</h2>${reset}</div>
   <div class="switch" role="group" aria-label="阅读单位">${[
     ["page", "按页"],
     ["chapter", "按章"],
     ["word", "按字"],
   ]
     .map(
       ([id, text]) =>
         `<button type="button" data-unit="${id}" aria-pressed="${id === "page"}">${text}</button>`,
     )
     .join("")}</div>
   <div class="grid">
    ${field("total", "总页数", 360, "页", 1000000000)}
    ${field("read", "已读完", 0, "页", 1000000000, { min: 0 })}
    ${dateField("start", "开始日期")}${dateField("end", "截止日期")}
   </div>
   <label class="check"><input type="checkbox" id="weekdays"> 跳过周六和周日</label>${notice}
 </div>
 <div class="result" id="result">
   <div aria-live="polite">
    <div class="result-label">每天安排</div>
    <p class="total" id="pace"><b>12</b> 页</p>
    <p id="range" class="sub">从今天开始，30 天读完 360 页。</p>
   </div>
   <button class="primary" type="button" id="download">下载每日清单 CSV</button>
 </div>
</section>
<article class="prose">
 <section id="preview" hidden>
  <h2>每日阅读清单</h2>
  <div class="scroll"><table><thead><tr><th scope="col">日期</th><th scope="col">当天读</th><th scope="col">累计读到</th></tr></thead><tbody id="schedule"></tbody></table></div>
  <button type="button" class="secondary" id="more" hidden>显示更多日期</button>
 </section>
 <h2>怎样分配每天的页数？</h2>
 <p>从总页数里减掉已经读完的页数，除以可读天数。开始日和截止日都算在内。比如一本 320 页的书，已经读完 47 页，还剩 273 页。接下来 10 天，前 3 天每天读 28 页，后 7 天每天读 27 页，最后一天正好读到第 320 页。</p>
 <p>如果按字数计划，填实际字数，例如 20 万字填 200000。上一个工具按时间预算估算天数，这里会把余量均分到这些天里，因此单日目标可能略有不同。想留更多机动时间，可以把截止日提前一两天。</p>
 ${faq([
   [
     "想在月底读完，只在工作日读怎么办？",
     "把截止日期选在这个月最后一天，勾选跳过周六和周日。清单按星期排除周末，不会自动处理法定假日或调休。",
   ],
   [
     "漏读了几天，怎么重新安排？",
     "把已读完改成实际读完的页数，开始日期改成下一次能阅读的日期，保留原截止日，清单就会重新计算。",
   ],
   [
     "为什么最后几天显示休息？",
     "剩余章节或页数比天数还少时，按整章或整页排在前面，后面留作缓冲。需要慢一些可以换成更小的单位。",
   ],
 ])}
</article>`;
const guide = `
<article class="panel guide">
 <p class="intro">按每分钟读 500 字计算，<strong>100 万字需要 33 小时 20 分钟</strong>。如果一晚只读 30 分钟，前 66 晚可以读完 99 万字，最后一晚再读 20 分钟，第 67 晚收尾。</p>
 <a class="primary" href="/#total=100&amp;daily=30">用我的速度算一遍 ${arrow}</a>
 <h2>同样的 100 万字，不同读法差几天？</h2>
 <p>先算总用时。1,000,000 字除以每分钟的字数，得到分钟数。再除以每天能留给阅读的分钟数，有余数就多留一天。表里的速度都是算例，选和自己平时接近的一行即可。</p>
 ${table(
   ["每分钟", "连续读完", "每天半小时", "每天 1 小时"],
   [300, 400, 500, 600, 800, 1000].map((s) => {
     const e = estimate(1000000, 0, s, 30);
     return [s + " 字", duration(e.minutes), e.days + " 天", Math.ceil(e.minutes / 60) + " 天"];
   }),
   "从第一章开始算，分钟和天数分别向上取整。",
 )}
 <h2>只有上班路上能看，多久能看完？</h2>
 <p>假设一天真正能读的时间是早上坐车 18 分钟，晚上回程 12 分钟。每分钟 500 字，一天就是 15,000 字。每周通勤五天能读 75,000 字，13 周读完 975,000 字，第 14 周再读两天。周末完全不用补进度。</p>
 <p>如果返程太累，只有早上那 18 分钟能看，一天就剩下 9,000 字。前 111 天读完 999,000 字，第 112 个通勤日才能收尾。估时前可以记录两三天实际能用的分钟数，别把整个车程都算进去。</p>
 <h2>每章 2,500 字，一个月能读完吗？</h2>
 <p>如果每章一样长，100 万字正好是 400 章。按 30 天分配，前 10 天每天读 14 章，后 20 天每天读 13 章。每分钟读 500 字，一章要 5 分钟，分别需要 70 分钟和 65 分钟。</p>
 <p>碰到特别长的一章，可以在前一天的章节末停下，第二天按剩余章数重排。要是故事本身分成几大卷，给每卷留一个周末收尾，会比每天掐着秒表读更轻松。</p>
 <a href="/plan.html#unit=chapter&amp;total=400&amp;days=30">查看 400 章的 30 天阅读清单</a>
 <h2>已读 40 万字，遇到连载更新怎么办？</h2>
 <p>如果总量停在 100 万字，剩下 60 万字，按每天读 15,000 字，还需要 40 天。若每天先更新 3,000 字，每天的净进度就只有 12,000 字，要 50 天才能追平。遇到断更、加更，按最新总字数重新算就行。</p>
 <p>连载作品不一定每天更新。以我们的 ${mainSiteLink("/novels", "V2DAO 小说栏目")} 为例，选定一本书，连续两个周一晚上看看目录。假如最新章节从第 214 章变成第 228 章，一周新增 14 章，平均每天 2 章。每章约 1,500 字，日均更新量就是上例中的 3,000 字。</p>
 <p>当日更新量等于或超过日阅读量时，按这样的节奏就追不上连载。可以把目标换成读完当前卷，记录卷末的章节号，再用<a href="/plan.html">每日阅读计划</a>排出不受新章节影响的清单。</p>
 <h2>不清楚自己的阅读速度？</h2>
 <p>先做一次<a href="/speed.html">中文阅读速度测试</a>，再挑一章难度相近的小说，记下读完花的分钟数。比如 3,600 字用时 9 分钟，实际速度就是每分钟 400 字。此时表里第二行会比默认示例更适合你。</p>
</article>`;

const sections = { home, speed: speedPage, count: countPage, plan: planPage, guide };
const write = (name, data) =>
  writeFileSync(new URL(name, import.meta.url), data.trim().replace(/[ \t]+$/gm, "") + "\n");
for (const page of pages) {
  const url = origin + page.url;
  const title = page.title + "｜" + page.suffix + " - 读到几点";
  const isGuide = page.key === "guide";
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": origin + "/#site",
        name: "读到几点",
        url: origin + "/",
        inLanguage: "zh-CN",
      },
      {
        "@type": isGuide ? "Article" : "WebApplication",
        name: page.title,
        url,
        description: page.desc,
        inLanguage: "zh-CN",
        isPartOf: { "@id": origin + "/#site" },
        ...(isGuide
          ? {
              headline: page.title,
              author: { "@type": "Organization", name: "读到几点" },
              image: origin + "/cover.png",
            }
          : {
              applicationCategory: "UtilitiesApplication",
              operatingSystem: "Any",
              isAccessibleForFree: true,
              offers: { "@type": "Offer", price: "0", priceCurrency: "CNY" },
            }),
      },
    ],
  };
  write(
    page.url === "/" ? "index.html" : page.url.slice(1),
    `<!doctype html>
<html lang="zh-CN">
<head>
 <meta charset="utf-8">
 <meta name="viewport" content="width=device-width, initial-scale=1">
 <title>${title}</title>
 <meta name="description" content="${page.desc}">
 <meta name="theme-color" content="#303276">
 <link rel="canonical" href="${url}">${page.key === "home" ? '\n <meta name="msvalidate.01" content="C564C62AFC19C3BE0AF1E3010637D911">\n <meta name="yandex-verification" content="7ee8589a647e4ea6">' : ""}
 <link rel="icon" href="/icon.svg" type="image/svg+xml">
 <meta property="og:locale" content="zh_CN">
 <meta property="og:site_name" content="读到几点">
 <meta property="og:type" content="${isGuide ? "article" : "website"}">
 <meta property="og:title" content="${title}">
 <meta property="og:description" content="${page.desc}">
 <meta property="og:url" content="${url}">
 <meta property="og:image" content="${origin}/cover.png">
 <meta property="og:image:alt" content="读到几点，月夜里坐在书上的小猫">
 <meta name="twitter:card" content="summary_large_image">
 <meta property="og:image:width" content="1200">
 <meta property="og:image:height" content="630">
 <link rel="stylesheet" href="/style.css">
 <script type="application/ld+json">${JSON.stringify(schema)}</script>
 ${isGuide ? "" : '<script type="module" src="/app.js"></script>'}
</head>
<body data-tool="${page.key}">
<a href="#main" class="skip">跳到正文</a>
<header><div class="wrap nav"><a class="brand" href="/">${mark}</a>
<nav aria-label="阅读工具">${pages.map((p) => `<a href="${p.url}"${p.key === page.key ? ' aria-current="page"' : ""}>${p.nav}</a>`).join("")}</nav></div></header>
<main id="main"><div class="scene"><div class="wrap">
 <div class="heading"><h1>${page.title}</h1><p>${page.lead}</p></div>
 <img src="/evening.svg" width="800" height="330" class="art" fetchpriority="high" alt="">
</div></div>
<div class="wrap content">
 ${isGuide ? "" : "<noscript>开启 JavaScript 可使用交互工具，下方的算例和说明可以直接阅读。</noscript>"}
 ${sections[page.key]}
 <aside><h2>${isGuide ? "动手算一算" : "继续探索"}</h2><div>${pages
   .filter((p) => p !== page)
   .map((p) => `<a href="${p.url}">${p.title} ${arrow}</a>`)
   .join("")}</div></aside>
</div></main>
<footer><div class="wrap"><a class="brand" href="/">${mark}</a><span>本地计算 · 无需注册 · 不上传阅读内容</span></div></footer></body></html>`,
  );
}
write(
  "404.html",
  `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>页面未找到 - 读到几点</title><link rel="stylesheet" href="/style.css"></head><body><main class="wrap"><article class="panel guide"><h1>这页不在书里</h1><p>地址可能有误，也可能已经移动。</p><a class="primary" href="/">回到小说阅读时间计算器</a></article></main></body></html>`,
);
write(
  "robots.txt",
  `User-agent: *
Allow: /
Sitemap: ${origin}/sitemap.xml`,
);
write(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((p) => `  <url><loc>${origin}${p.url}</loc></url>`).join("\n")}
</urlset>`,
);
