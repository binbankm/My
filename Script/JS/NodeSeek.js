/*
 * NodeSeek & DeepFlood 每日签到（Loon / Surge / Quantumult X 通用）
 * 作者：binbankm  https://github.com/binbankm/My
 *
 * 用法
 * 1. 开启抓 Cookie 的重写/脚本，登录后进入个人主页（头像 → 个人信息），弹出「Cookie 成功」即可
 * 2. 抓到后关掉抓 Cookie 的重写/脚本
 * 3. 定时任务每天跑一次，两个站有 Cookie 的都会签，合成一条通知
 *
 * 奖励模式：默认固定 5 个鸡腿。
 * Loon、Surge 在插件/模块参数里改；Quantumult X 改下面 QX_RANDOM 为 true 即为随机鸡腿。
 */

const QX_RANDOM = false;
const COOKIE_TTL_DAYS = 30; // 估算有效期，只用于提醒临期，不影响签到
const NEAR_DAYS = 3;

const SITES = {
  nodeseek: { name: "NodeSeek", host: "www.nodeseek.com", key: "NS_COOKIE", expiry: "NS_COOKIE_EXPIRY", arg: "NodeSeek" },
  deepflood: { name: "DeepFlood", host: "www.deepflood.com", key: "DF_COOKIE", expiry: "DF_COOKIE_EXPIRY", arg: "DeepFlood" },
};

// ---------- 环境兼容 ----------
const isQX = typeof $task !== "undefined";
const env = {
  read: (k) => (isQX ? $prefs.valueForKey(k) : $persistentStore.read(k)) || "",
  write: (v, k) => (isQX ? $prefs.setValueForKey(v, k) : $persistentStore.write(v, k)),
  notify: (t, s, b) => {
    console.log(`[通知] ${t} | ${s} | ${String(b).replace(/\n/g, " ")}`);
    if (isQX) $notify(t, s, b);
    else if (typeof $notification !== "undefined") $notification.post(t, s, b);
  },
  post: (url, headers, body) =>
    new Promise((resolve, reject) => {
      if (isQX) {
        $task.fetch({ url, method: "POST", headers, body }).then(
          (r) => resolve({ status: r.statusCode || 0, body: r.body || "" }),
          (e) => reject(e && e.error ? e.error : e)
        );
      } else {
        $httpClient.post({ url, headers, body }, (err, resp, data) =>
          err ? reject(err) : resolve({ status: (resp && resp.status) || 0, body: data || "" })
        );
      }
    }),
  done: () => $done({}),
};

// Loon / Surge 参数：Mode-NodeSeek / Mode-DeepFlood = default | random
let args = {};
if (typeof $argument !== "undefined" && $argument) {
  if (typeof $argument === "object") args = $argument;
  else {
    try { args = JSON.parse($argument); } catch (e) {
      // Surge：Mode-NodeSeek=default&Mode-DeepFlood=random
      String($argument).split("&").forEach((kv) => {
        const i = kv.indexOf("=");
        if (i > 0) args[kv.slice(0, i).trim()] = decodeURIComponent(kv.slice(i + 1).trim());
      });
    }
  }
}
const isRandom = (site) => {
  const v = args[`Mode-${site.arg}`];
  return v === undefined ? QX_RANDOM : String(v).trim().toLowerCase() === "random";
};

const fmtDate = (ts) => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

// ---------- 抓 Cookie ----------
function capture() {
  const url = $request.url || "";
  console.log(`[NodeSeek] 抓 Cookie 已触发：${url}`);
  const site = Object.values(SITES).find((s) => url.includes(s.host));
  if (!site) return;
  const h = $request.headers || {};
  const k = Object.keys(h).find((x) => x.toLowerCase() === "cookie");
  const cookie = k ? h[k] : "";
  if (!cookie || !cookie.trim()) {
    env.notify(`${site.name} · Cookie · 失败`, "没拿到 Cookie，请先登录再进个人主页", "");
    return;
  }
  if (env.read(site.key) === cookie) return; // 没变化不重复提醒
  const exp = Date.now() + COOKIE_TTL_DAYS * 86400000;
  const ok = env.write(cookie, site.key) && env.write(String(exp), site.expiry);
  env.notify(
    `${site.name} · Cookie · ${ok ? "成功" : "失败"}`,
    ok ? "已保存，可以关掉抓 Cookie 的重写了" : "写入存储失败",
    ok ? `预计有效期至：${fmtDate(exp)}` : ""
  );
}

// ---------- 签到 ----------
async function checkin(site) {
  const cookie = env.read(site.key);
  if (!cookie) return null; // 没抓过这个站，跳过
  const exp = parseInt(env.read(site.expiry), 10) || 0;
  const remain = exp ? Math.floor((exp - Date.now()) / 86400000) : -1;
  const tip = remain >= 0 && remain <= NEAR_DAYS ? `（Cookie 约剩 ${remain} 天，记得重新抓）` : "";
  const random = isRandom(site);
  const headers = {
    Cookie: cookie,
    "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
    Origin: `https://${site.host}`,
    Referer: `https://${site.host}/board`,
    Accept: "application/json, text/plain, */*",
    "Content-Type": "application/json",
  };
  try {
    const r = await env.post(`https://${site.host}/api/attendance?random=${random}`, headers, "{}");
    let data = {};
    try { data = typeof r.body === "string" ? JSON.parse(r.body) : r.body || {}; } catch (e) {}
    const msg = String(data.message || data.msg || "");
    console.log(`[${site.name}] HTTP ${r.status} ${msg || String(r.body).slice(0, 150)}`);
    // 先看网站返回的原因：重复签到有时也会回 500
    if (/已.*签到|重复/.test(msg)) return `${site.name}：今天已签过`;
    if (r.status >= 200 && r.status < 300) {
      const got = data.gain !== undefined && data.current !== undefined ? `+${data.gain} 鸡腿，共 ${data.current}` : msg || "签到成功";
      return `${site.name}：✅ ${got}${tip}`;
    }
    const why = { 401: "登录失效，请重新抓 Cookie", 403: "被风控，换个节点再试", 429: "请求太频繁，稍后再试" }[r.status];
    return `${site.name}：❌ ${r.status} ${why || msg || "未知错误，看脚本日志"}`;
  } catch (e) {
    return `${site.name}：❌ 网络错误 ${e && e.message ? e.message : e}`;
  }
}

async function main() {
  if (typeof $request !== "undefined") return capture();
  const lines = [];
  for (const site of Object.values(SITES)) {
    const res = await checkin(site);
    if (res) lines.push(res);
  }
  if (!lines.length) env.notify("NodeSeek 签到", "还没有 Cookie", "先登录 NodeSeek 或 DeepFlood 进个人主页抓一次");
  else env.notify("NodeSeek 签到", "", lines.join("\n"));
}

main().catch((e) => console.log(`脚本异常：${e}`)).finally(env.done);
