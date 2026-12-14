// 仅由本机联调脚本装入官网副本。线上首页不引用此文件，deploy.sh 也不复制 local/。
(() => {
  if (location.hostname !== "localhost") return;
  const ids = new URLSearchParams(location.search).getAll("click_id");
  if (ids.length !== 1 || !/^demo-[a-f0-9]{32}$/.test(ids[0])) return;

  // 只计本次广告访问中第一次主动选择。浏览器照常跳转，不等待统计请求。
  let sent = false;
  document.addEventListener("click", (event) => {
    if (sent || !event.isTrusted || event.defaultPrevented || event.button !== 0) return;
    const link = event.target instanceof Element && event.target.closest("a[data-entry]");
    if (!link) return;
    const entry = link.dataset.entry;
    if (entry !== "web" && entry !== "ios") return;
    sent = true;
    fetch("/__local/entry-click", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ click_id: ids[0], entry }),
      keepalive: true,
      credentials: "omit",
      referrerPolicy: "no-referrer",
      mode: "same-origin",
      redirect: "error",
    }).then((response) => {
      if (!response.ok) sent = false;
    }).catch(() => { sent = false; });
  });
})();
