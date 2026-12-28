import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { estimate, schedule, shift, today, tally, speed } from "./reading.js";

test("百万字、半小时与最后一天", () => {
  assert.deepEqual(estimate(1000000, 0, 500, 30), {
    minutes: 2000,
    days: 67,
    left: 1000000,
    perDay: 15000,
    finalMinutes: 20,
  });
  assert.equal(estimate(800000, 200000, 400, 40).days, 38);
  assert.equal(estimate(300000, 0, 500, 30).finalMinutes, 30);
  assert.equal(estimate(3500, 0, 500, 30).minutes, 7);
  assert.equal(estimate(15001, 0, 500, 30).days, 2);
  assert.equal(estimate(15001, 0, 500, 30).finalMinutes, 1);
  assert.equal(estimate(3, 3, 2, 2).days, 0);
  assert.equal(estimate(3, 3, 2, 2).finalMinutes, 0);
});
test("无效进度或速度不返回误导结果", () => {
  for (const args of [
    [0, 0, 1, 1],
    [2, 3, 1, 2],
    [2, -1, 1, 2],
    [1, 0, 0, 1],
    [1, 0, 1, 0],
    [2.2, 1, 2, 3],
  ])
    assert.throws(() => estimate(...args));
  assert.throws(() => speed(300, 0));
});
test("中文、数字、换行、扩展汉字和标点", () => {
  assert.deepEqual(tally("第 3 章，雨停了。"), { han: 5, count: 6, visible: 8, paragraphs: 1 });
  assert.deepEqual(tally("𠀀a.\r\n \n 书！"), { han: 2, count: 3, visible: 5, paragraphs: 2 });
  assert.equal(tally("").count, 0);
  assert.equal(speed(360, 54), 400);
});
test("按本地日历跨年、闰日和夏令时", () => {
  assert.equal(shift("2024-02-28", 1), "2024-02-29");
  assert.equal(shift("2026-12-28", 66), "2027-03-04");
  assert.equal(shift("2027-03-14", 1), "2027-03-15");
  assert.equal(shift("9999-12-31", 1), "");
  assert.equal(today(new Date(2027, 0, 1, 0, 15)), "2027-01-01");
});
test("均分余数、累计进度、零任务日、跳过周末", () => {
  const rows = schedule(320, 47, "2027-01-01", "2027-01-10", false);
  assert.deepEqual(
    rows.map((r) => r.quota),
    [28, 28, 28, 27, 27, 27, 27, 27, 27, 27],
  );
  assert.equal(rows.at(-1).through, 320);
  assert.deepEqual(schedule(2, 1, "2027-01-01", "2027-01-04", true), [
    { date: "2027-01-01", quota: 1, through: 2 },
    { date: "2027-01-04", quota: 0, through: 2 },
  ]);
  assert.equal(schedule(5, 0, "2027-01-01", "2027-01-01", false)[0].quota, 5);
  assert.throws(() => schedule(5, 0, "2027-01-02", "2027-01-03", true));
  assert.throws(() => schedule(5, 0, "2027-01-02", "2027-01-01", false));
  assert.throws(() => schedule(5, 0, "2027-02-29", "2027-03-10", false));
  assert.throws(() => schedule(5, 0, "2027-01-01", "2100-01-01", true));
});
test("不同余量和日期范围都准确到达目标", () => {
  for (const end of [1, 2, 9, 14, 67, 366]) {
    for (const total of [1, 2, 19, 92, 1000000, 1e9]) {
      const read = Math.floor(total / 4);
      const rows = schedule(total, read, "2024-01-01", shift("2024-01-01", end - 1), false);
      assert.equal(rows.length, end);
      assert.equal(
        rows.reduce((s, r) => s + r.quota, read),
        total,
      );
      assert.ok(rows[0].quota - rows.at(-1).quota <= 1);
      assert.equal(rows.at(-1).through, total);
    }
  }
});
const externalLinks = new Map([
  ["/", "https://www.v2dao.com/"],
  ["/million.html", "https://www.v2dao.com/novels"],
]);
const read = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
test("五页可抓取，标题和摘要唯一，canonical、结构化数据与本地资源一致", () => {
  const origin = "https://hellcase.github.io";
  const urls = [...read("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const titles = new Set(),
    descriptions = new Set();
  assert.equal(new Set(urls).size, 5);
  for (const url of urls) {
    const path = new URL(url).pathname;
    const html = read(path === "/" ? "index.html" : path.slice(1));
    assert.equal(new URL(url).origin, origin);
    assert.equal(html.match(/<h1>/g)?.length, 1);
    titles.add(html.match(/<title>([^<]+)<\/title>/)[1]);
    descriptions.add(html.match(/name="description" content="([^"]+)"/)[1]);
    assert.ok(html.includes(`rel="canonical" href="${url}"`));
    assert.ok(html.includes(`property="og:url" content="${url}"`));
    assert.ok(!/noindex|http-equiv="refresh"/i.test(html));
    const json = JSON.parse(
      html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1],
    );
    assert.equal(json["@graph"][1].url, url);
    for (const [, attr, href] of html.matchAll(/(src|href)=["']([^"']+)["']/g)) {
      const link = new URL(href, url);
      if (link.origin !== origin) {
        assert.equal(attr, "href");
        assert.equal(href, externalLinks.get(path));
        continue;
      }
      assert.ok(
        existsSync(
          new URL(link.pathname === "/" ? "index.html" : link.pathname.slice(1), import.meta.url),
        ),
        href,
      );
    }
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(ids).size, ids.length);
  }
  assert.equal(titles.size, 5);
  assert.equal(descriptions.size, 5);
  assert.ok(read("robots.txt").includes(origin + "/sitemap.xml"));
  assert.ok(read("404.html").includes("noindex"));
  assert.equal(readFileSync(new URL("cover.png", import.meta.url)).readUInt32BE(16), 1200);
});

test("仅开放两处有适龄说明的阅读入口，站长验证只在首页 head", () => {
  for (const name of ["index", "million", "count", "speed", "plan", "404"]) {
    const html = read(name + ".html");
    const expected = externalLinks.get(name === "index" ? "/" : "/" + name + ".html");
    const links = [...html.matchAll(/<a [^>]*href="https:[^>]*>[^<]+<\/a>/g)];
    assert.equal(links.length, expected ? 1 : 0);
    if (expected) {
      assert.ok(links[0][0].includes('href="' + expected + '"'));
      assert.match(
        links[0][0],
        /target="_blank" rel="noopener" referrerpolicy="origin" aria-describedby="age-note"/,
      );
      assert.ok(
        html.includes(links[0][0] + '<span id="age-note">（含成人内容，仅限 18 岁以上访问）'),
      );
    }
    const head = html.split("</head>")[0];
    for (const re of [
      /<meta name="msvalidate\.01" content="[a-f0-9]{32}">/gi,
      /<meta name="yandex-verification" content="[a-f0-9]{16}">/gi,
    ]) {
      assert.equal((head.match(re) || []).length, name === "index" ? 1 : 0);
      assert.equal((html.match(re) || []).length, name === "index" ? 1 : 0);
    }
  }
  assert.ok(!read("sitemap.xml").includes("v2dao.com"));
  assert.equal(estimate(120 * 2500, 0, 500, 30).days, 20);
});
