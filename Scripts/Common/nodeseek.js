/*
 * NodeSeek / DeepFlood 每日签到（Quantumult X、Loon、Surge 通用）
 *
 * 用法：登录网站后打开一次自己的个人主页，脚本自动保存 Cookie；之后定时任务每天签到。
 * 两个站点各自保存 Cookie，没登录过的站点会跳过。
 * 奖励：默认固定 5 个鸡腿；把 RANDOM 改成 true 为随机（Loon 插件里可直接切换）。
 */

const RANDOM_DEFAULT = false;

const SITES = {
  nodeseek: { name: "NodeSeek", host: "www.nodeseek.com" },
  deepflood: { name: "DeepFlood", host: "www.deepflood.com" },
};

const isQX = typeof $task !== "undefined";
const store = {
  get: (k) => (isQX ? $prefs.valueForKey(k) : $persistentStore.read(k)) || "",
  set: (k, v) => (isQX ? $prefs.setValueForKey(v, k) : $persistentStore.write(v, k)),
};
const notify = (t, s, b) => (isQX ? $notify(t, s, b) : $notification.post(t, s, b));

function random() {
  if (typeof $argument === "undefined" || !$argument) return RANDOM_DEFAULT;
  const a = typeof $argument === "string" ? $argument : JSON.stringify($argument);
  return /random|true/i.test(a);
}

function post(url, headers) {
  return new Promise((resolve, reject) => {
    if (isQX) {
      $task.fetch({ url, method: "POST", headers, body: "{}" }).then(
        (r) => resolve({ status: r.statusCode, body: r.body }),
        (e) => reject(e.error || e)
      );
    } else {
      $httpClient.post({ url, headers, body: "{}" }, (e, r, d) =>
        e ? reject(e) : resolve({ status: r.status, body: d })
      );
    }
  });
}

function saveCookie() {
  const host = ($request.url.match(/^https:\/\/([^/]+)/) || [])[1] || "";
  const key = Object.keys(SITES).find((k) => SITES[k].host === host);
  if (!key) return;
  const h = $request.headers || {};
  const cookie = h.Cookie || h.cookie || "";
  if (!cookie) return notify(SITES[key].name, "获取 Cookie 失败", "请登录后再打开一次个人主页");
  if (store.get(`ns_cookie_${key}`) === cookie) return; // 没变化不重复提醒
  store.set(`ns_cookie_${key}`, cookie);
  notify(SITES[key].name, "Cookie 已保存", "之后会每天自动签到，可以关掉获取 Cookie 的开关");
}

async function checkin(key, rnd) {
  const { name, host } = SITES[key];
  const cookie = store.get(`ns_cookie_${key}`);
  if (!cookie) return null;
  const headers = {
    Cookie: cookie,
    Origin: `https://${host}`,
    Referer: `https://${host}/board`,
    Accept: "application/json, text/plain, */*",
    "Content-Type": "application/json",
    "User-Agent":
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
  };
  try {
    const r = await post(`https://${host}/api/attendance?random=${rnd}`, headers);
    let d = {};
    try { d = JSON.parse(r.body); } catch (_) {}
    const msg = String(d.message || d.msg || "");
    if (/已签到|重复/.test(msg)) return `${name}：今天已签过`;
    if (r.status >= 200 && r.status < 300 && d.gain !== undefined)
      return `${name}：+${d.gain} 鸡腿，共 ${d.current}`;
    if (r.status === 401) return `${name}：登录失效，请重新打开个人主页获取 Cookie`;
    if (r.status === 403) return `${name}：被风控拦截（403），换个节点再试`;
    return `${name}：${msg || "HTTP " + r.status}`;
  } catch (e) {
    return `${name}：请求失败 ${e}`;
  }
}

(async () => {
  if (typeof $request !== "undefined") return saveCookie();
  const rnd = random();
  await new Promise((r) => setTimeout(r, (Math.floor(Math.random() * 20) + 1) * 1000));
  const out = [];
  for (const k of Object.keys(SITES)) {
    const res = await checkin(k, rnd);
    if (res) out.push(res);
  }
  console.log(out.join("\n") || "没有保存的 Cookie");
  notify("NodeSeek 签到", rnd ? "随机鸡腿" : "固定鸡腿", out.join("\n") || "还没有 Cookie：请先登录并打开一次个人主页");
})().finally(() => $done({}));
