/*
 * 节点参数查看（Quantumult X event-interaction）
 * 用法：长按节点或策略组 → 节点参数
 * 长按策略组时，会先找出它当前实际用的节点再显示
 * 支持 QX 所有节点类型：shadowsocks(SSR)、vmess、vless、trojan、anytls、http、socks5、hysteria2、mieru
 * 依据官方 API：get_policy_state、get_server_description（QX 1.0.30 build 691+）
 * 密码、UUID 默认打码；想看全文，把下面 SHOW_SECRET 改成 true
 */
const SHOW_SECRET = false;

// 字段：[中文名, 分组]
const FIELD = {
  "method": ["加密方式", "auth"], "password": ["密码 / UUID", "auth"], "username": ["用户名", "auth"],
  "aead": ["AEAD", "auth"], "ssr-protocol": ["SSR 协议", "auth"], "ssr-protocol-param": ["SSR 协议参数", "auth"],
  "obfs": ["传输 / 混淆", "net"], "obfs-host": ["伪装域名", "net"], "obfs-uri": ["路径", "net"],
  "obfs-password": ["混淆密码", "net"], "vless-flow": ["Flow", "net"], "mieru-transport": ["mieru 传输", "net"],
  "port-hopping": ["端口跳跃", "net"], "port-hopping-interval": ["跳跃间隔", "net"],
  "up-mbps": ["上行带宽", "net"], "down-mbps": ["下行带宽", "net"], "multiplex": ["多路复用", "net"],
  "over-tls": ["TLS", "tls"], "tls-host": ["SNI", "tls"], "sni": ["SNI", "tls"],
  "tls-verification": ["证书校验", "tls"], "tls13": ["TLS 1.3", "tls"], "tls-alpn": ["ALPN", "tls"],
  "tls-no-session-ticket": ["禁用会话票据", "tls"], "tls-no-session-reuse": ["禁用会话复用", "tls"],
  "tls-cert-sha256": ["证书指纹", "tls"], "tls-pubkey-sha256": ["公钥指纹", "tls"],
  "reality-base64-pubkey": ["Reality 公钥", "tls"], "reality-hex-shortid": ["Reality ShortID", "tls"],
  "fast-open": ["TCP Fast Open", "opt"], "udp-relay": ["UDP 转发", "opt"], "udp-over-tcp": ["UDP over TCP", "opt"],
  "server_check_url": ["测速地址", "opt"], "relay": ["中继", "opt"]
};
const GROUP = [["auth", "认证"], ["net", "传输"], ["tls", "TLS / Reality"], ["opt", "选项"], ["other", "其他字段"]];
const SECRET = ["password", "obfs-password", "username", "ssr-protocol-param"];
const COLOR = {
  vless: "#5e5ce6", vmess: "#0a84ff", trojan: "#ff375f", shadowsocks: "#30b0c7", anytls: "#bf5af2",
  hysteria2: "#ff9f0a", mieru: "#32d74b", http: "#8e8e93", socks5: "#8e8e93"
};

const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function mask(v) {
  if (SHOW_SECRET || !v) return v;
  return v.length <= 8 ? "••••••" : v.slice(0, 4) + " •••• " + v.slice(-4);
}

function parse(desc) {
  const parts = desc.split(",").map(s => s.trim()).filter(Boolean);
  const first = parts.shift();
  const i = first.indexOf("=");
  const kv = parts.map(p => {
    const j = p.indexOf("=");
    return j < 0 ? [p, ""] : [p.slice(0, j).trim(), p.slice(j + 1).trim()];
  });
  return { type: first.slice(0, i).trim().toLowerCase(), addr: first.slice(i + 1).trim(), kv };
}

// QX 弹窗用 iOS 自带的 HTML 转富文本显示：不支持 flex、圆角、块背景，margin 也基本无效，
// 所以只用 <p> <span> <b> 和文字颜色；空行不管设多小都按整行高算，只在组与组之间放一个
// 短值一行显示「标签 · 值」，长值（公钥、长域名）才换行显示
const GAP = s => `<p style="font-size:${s}px">&nbsp;</p>`;

function val(k, v) {
  const low = String(v).toLowerCase();
  if (v === "" || low === "true") return [`<span style="color:#30d158"><b>开启</b></span>`, 2];
  if (low === "false") return [`<span style="color:#8e8e93">关闭</span>`, 2];
  const shown = SECRET.includes(k) ? mask(v) : v;
  return [`<span style="font-family:Menlo;font-size:12px">${esc(shown)}</span>`, String(shown).length];
}

function card(title, rows, color) {
  if (!rows.length) return "";
  let h = `<p style="font-size:11px;color:${color}"><b>${esc(title)}</b></p>`;
  for (const [label, [v, len]] of rows) {
    if (label.length + len > 34) {
      h += `<p style="font-size:12px;color:#8e8e93">${esc(label)}</p><p>${v}</p>`;
    } else {
      h += `<p style="font-size:12px"><span style="color:#8e8e93">${esc(label)}</span>&nbsp;&nbsp;&nbsp;${v}</p>`;
    }
  }
  return h;
}

async function main() {
  const input = $environment.params;
  let node = input, chain = [];

  try {
    const st = await $configuration.sendMessage({ action: "get_policy_state", content: input });
    const path = st && st.ret && st.ret[input];
    if (Array.isArray(path) && path.length) { chain = path; node = path[path.length - 1]; }
  } catch (e) {}

  const res = await $configuration.sendMessage({ action: "get_server_description", content: node });
  const desc = res && res.ret && res.ret[node];
  const wrap = h => `<div style="font-family:-apple-system;font-size:14px;text-align:left">${h}</div>`;

  if (!desc) {
    const builtin = { direct: "直连", reject: "拒绝", proxy: "代理" }[String(node).toLowerCase()];
    $done({
      title: "节点参数",
      htmlMessage: wrap(`<p style="text-align:center;color:#8e8e93;line-height:1.6">` +
        (builtin ? `「${esc(input)}」当前走的是内置策略<br><b style="color:inherit">${builtin}</b>，没有节点参数`
                 : `没找到「${esc(node)}」的参数<br>请长按具体节点或策略组`) + `</p>`)
    });
    return;
  }

  const { type, addr, kv } = parse(desc);
  const c = addr.lastIndexOf(":");
  const host = c > 0 ? addr.slice(0, c) : addr;
  const port = c > 0 ? addr.slice(c + 1) : "";
  const tag = (kv.find(x => x[0] === "tag") || [])[1] || node;
  const color = COLOR[type] || "#8e8e93";
  const reality = kv.some(x => x[0] === "reality-base64-pubkey");

  // 头部：协议标签 + 服务器地址（居中）
  let h = `<p style="text-align:center;font-size:12px">` +
    `<span style="background-color:${color};color:#ffffff"><b>&nbsp;${esc(type.toUpperCase())}&nbsp;</b></span>` +
    (reality ? `&nbsp;&nbsp;<span style="color:${color}"><b>REALITY</b></span>` : "") + `</p>` +
    `<p style="text-align:center;font-family:Menlo;font-size:13px"><b>${esc(host)}</b>` +
    `<span style="color:${color}"><b>:${esc(port)}</b></span></p>`;
  if (chain.length > 1) {
    h += `<p style="text-align:center;font-size:11px;color:#8e8e93">${chain.map(esc).join(" → ")}</p>`;
  }

  // 按分组归类
  const buckets = {};
  for (const [k, v] of kv) {
    if (k === "tag") continue;
    const f = FIELD[k];
    const g = f ? f[1] : "other";
    (buckets[g] = buckets[g] || []).push([f ? f[0] : k, val(k, v)]);
  }
  for (const [g, title] of GROUP) h += card(title, buckets[g] || [], color);


  $done({ title: tag, htmlMessage: wrap(h) });
}

main().catch(e => $done({ title: "节点参数", message: "出错了：" + e }));
