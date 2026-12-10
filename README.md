<div align="center">

# My

Quantumult X · Loon · Surge 自用脚本

</div>

### <img src="Script/Icon/NodeSeek.png" width="28" align="absmiddle"> NodeSeek 签到

NodeSeek + DeepFlood，每天 8:05 自动签到

**[Quantumult X](https://quantumult.app/x/open-app/ui?module=gallery&type=task&action=add&content=%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fbinbankm%2FMy%2Fmain%2FScript%2FQuantumultX%2FNodeSeek.json%22%5D)** · **[Loon](https://www.nsloon.com/openloon/import?plugin=https://raw.githubusercontent.com/binbankm/My/main/Script/Loon/NodeSeek.lpx)** · **[Surge](https://raw.githubusercontent.com/binbankm/My/main/Script/Surge/NodeSeek.sgmodule)**

登录后进个人主页抓 Cookie。Loon 抓到后可在参数里关掉 Cookie 开关。

### <img src="Script/Icon/Loopback.png" width="28" align="absmiddle"> 本机回环

替代 LocalDevVPN，给 SideStore 用

**[Loon](https://www.nsloon.com/openloon/import?plugin=https://raw.githubusercontent.com/binbankm/My/main/Script/Loon/Loopback.lpx)**

Quantumult X 在 `[general]` 加 `reflected_routes=10.7.0.1/32`

Surge 在 `[General]` 加 `ipv6-vif = disabled`、`tun-included-routes = 10.7.0.1/32`，`[IP Rewrite]` 加 `10.7.0.1 = reflect`

开启后重连一次，SideStore 关闭 Use Local VPN，Device IP 填 `10.7.0.1`。

> [!TIP]
> 用 Safari 打开本页再点链接。Surge 复制模块链接，在「模块 → 安装新模块」粘贴。

<div align="center"><sub>by <a href="https://github.com/binbankm">binbankm</a></sub></div>
