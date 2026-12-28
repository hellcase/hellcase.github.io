// The same arithmetic is used by the UI, static examples and Node tests.
export function tally(text) {
  const clean = text.normalize("NFC");
  return {
    han: clean.match(/\p{Script=Han}/gu)?.length ?? 0,
    count: clean.match(/[\p{L}\p{N}]/gu)?.length ?? 0,
    visible: clean.match(/[^\p{White_Space}\p{Cf}]/gu)?.length ?? 0,
    paragraphs: clean.split(/\r\n?|\n/).filter((line) => line.trim()).length,
  };
}

export function speed(count, seconds) {
  if (count <= 0 || !Number.isFinite(seconds) || seconds <= 0)
    throw new Error("请先读完短文再结束计时。");
  return Math.max(1, Math.round((count * 60) / seconds));
}

export function remaining(total, read) {
  if (
    !Number.isSafeInteger(total) ||
    !Number.isSafeInteger(read) ||
    total < 1 ||
    read < 0 ||
    read > total
  ) {
    throw new Error("已读量不能超过总量，请检查输入。");
  }
  return total - read;
}

export function estimate(total, read, rate, daily) {
  const left = remaining(total, read);
  if (!Number.isInteger(rate) || rate <= 0 || !Number.isInteger(daily) || daily <= 0) {
    throw new Error("阅读速度和每天时长都要大于零。");
  }
  const perDay = daily * rate;
  return {
    left,
    perDay,
    minutes: Math.ceil(left / rate),
    days: Math.ceil(left / perDay),
    finalMinutes: left ? Math.ceil((left % perDay || perDay) / rate) : 0,
  };
}

// Use the reader's local calendar date, then do date-only arithmetic in UTC.
export function today(now = new Date()) {
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}
const day = 86400000;
function epoch(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) throw new Error("请填写完整日期。");
  const t = Date.parse(iso + "T00:00:00Z");
  if (!Number.isFinite(t) || new Date(t).toISOString().slice(0, 10) !== iso)
    throw new Error("请检查日期。");
  return t;
}
export function shift(iso, days) {
  const date = new Date(epoch(iso) + days * day);
  return !Number.isFinite(date.getTime()) || date.getUTCFullYear() > 9999
    ? ""
    : date.toISOString().slice(0, 10);
}
export function schedule(total, read, start, end, weekdays) {
  const left = remaining(total, read);
  const from = epoch(start);
  const to = epoch(end);
  if (to < from) throw new Error("截止日期不能早于开始日期。");
  if ((to - from) / day >= 3660) throw new Error("计划最多覆盖 3,660 天，请缩短日期范围。");
  const dates = [];
  for (let t = from; t <= to; t += day) {
    const dt = new Date(t);
    if (weekdays && [0, 6].includes(dt.getUTCDay())) continue;
    dates.push(dt.toISOString().slice(0, 10));
  }
  if (!dates.length) throw new Error("这段时间没有工作日，请延长日期或取消跳过周末。");
  const base = Math.floor(left / dates.length);
  const extra = left % dates.length;
  return dates.map((date, i) => ({
    date,
    quota: base + Number(i < extra),
    through: read + (i + 1) * base + Math.min(i + 1, extra),
  }));
}
