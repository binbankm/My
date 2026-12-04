/*
 * 节点参数查看（Loon generic 脚本）
 * 用法：安装 NodeDetail.lpx 插件后，长按节点 → 节点参数
 * 依据 Loon 官方 Script API（nsloon.app/docs/Script/script_api）：
 *   $environment.params.node / nodeInfo（节点简要信息，官方说明不含密码等敏感字段）/ policyGroup / proxyChainInfo
 *   $utils.geoip / ipasn / ipaso（Loon 本地数据库查服务器 IP 的国家、ASN、组织）
 *   $done({title, content})；htmlMessage 为社区脚本通用的富文本写法
 * 官方未列出 nodeInfo 的具体字段，脚本会把收到的全部字段原样列出，并写入日志
 */
const LABEL = {
  name: "节点名", type: "协议", protocol: "协议", address: "服务器", server: "服务器", host: "服务器",
  port: "端口", method: "加密方式", sni: "SNI", "tls-name": "SNI", tls: "TLS", transport: "传输",
  network: "传输", path: "路径", host_header: "伪装域名", "skip-cert-verify": "跳过证书校验",
  udp: "UDP 转发", "fast-open": "TCP Fast Open", flow: "Flow", alpn: "ALPN",
  "public-key": "Reality 公钥", "short-id": "Reality ShortID", obfs: "混淆", "obfs-name": "混淆域名",
  "obfs-uri": "路径", "over-tls": "TLS", "salamander-password": "混淆", "download-bandwidth": "下行带宽",
  "upload-bandwidth": "上行带宽", ip: "IP", isp: "运营商"
};

const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const params = (typeof $environment !== "undefined" && $environment.params) || {};
const name = params.node || "未知节点";
let info = params.nodeInfo || {};
if (typeof info === "string") { try { info = JSON.parse(info); } catch (e) { info = { 信息: info }; } }

function fmt(v) {
  if (v === true || String(v).toLowerCase() === "true") return ["开启", "#30d158"];
  if (v === false || String(v).toLowerCase() === "false") return ["关闭", "#8e8e93"];
  if (v && typeof v === "object") return [JSON.stringify(v), null];
  return [String(v), null];
}

console.log({ node: params.node || null, nodeInfo: info, policyGroup: params.policyGroup || null, proxyChainInfo: params.proxyChainInfo || null });
const keys = Object.keys(info).filter(k => info[k] !== "" && info[k] !== null && info[k] !== undefined && k !== "name");
const type = String(info.type || info.protocol || "").toUpperCase();
const addr = info.address || info.server || info.host || "";
const port = info.port || "";
let geo = [];
if (addr && /^[0-9a-fA-F.:]+$/.test(addr) && typeof $utils !== "undefined") {
  try {
    const cc = $utils.geoip(addr), asn = $utils.ipasn(addr), org = $utils.ipaso(addr);
    if (cc) geo.push(["地区", cc]);
    if (asn) geo.push(["ASN", "AS" + String(asn).replace(/^AS/i, "")]);
    if (org) geo.push(["组织", org]);
  } catch (e) {}
}
if (params.proxyChainInfo) geo.push(["代理链", typeof params.proxyChainInfo === "object" ? JSON.stringify(params.proxyChainInfo) : params.proxyChainInfo]);

let html = `<p style="text-align:center;font-size:12px"><b>${esc(type || "节点")}</b></p>`;
if (addr) html += `<p style="text-align:center;font-family:Menlo;font-size:13px"><b>${esc(addr)}${port ? ":" + esc(port) : ""}</b></p>`;
if (params.policyGroup) html += `<p style="text-align:center;font-size:11px;color:#8e8e93">${esc(params.policyGroup)} → ${esc(name)}</p>`;
html += `<p style="font-size:8px">&nbsp;</p>`;

let text = [];
for (const k of keys) {
  if (["type", "protocol", "address", "server", "host", "port"].includes(k)) continue;
  const label = LABEL[k] || k;
  const [v, color] = fmt(info[k]);
  const val = color ? `<span style="color:${color}"><b>${v}</b></span>` : `<span style="font-family:Menlo;font-size:12px">${esc(v)}</span>`;
  html += label.length + v.length > 34
    ? `<p style="font-size:12px;color:#8e8e93">${esc(label)}</p><p>${val}</p>`
    : `<p style="font-size:12px"><span style="color:#8e8e93">${esc(label)}</span>&nbsp;&nbsp;&nbsp;${val}</p>`;
  text.push(`${label}：${v}`);
}
for (const [label, v] of geo) {
  html += `<p style="font-size:12px"><span style="color:#8e8e93">${esc(label)}</span>&nbsp;&nbsp;&nbsp;<span style="font-family:Menlo;font-size:12px">${esc(v)}</span></p>`;
  text.push(`${label}：${v}`);
}
if (!keys.length) html += `<p style="text-align:center;color:#8e8e93">没拿到节点信息<br>请在 Loon 里长按具体节点运行</p>`;

$done({
  title: name,
  content: [type && `协议：${type}`, addr && `服务器：${addr}${port ? ":" + port : ""}`, ...text].filter(Boolean).join("\n"),
  htmlMessage: `<div style="font-family:-apple-system;font-size:14px;text-align:left">${html}</div>`
});
