// 专用扫码链接。页面不持有投放账号、访问凭证或事件配置，不使用本地存储。
export async function startTrial(query) {
  const ticket = query.get("jg_trial");
  if (location.origin !== "https://www.aitronservice.com" || !/^[a-f0-9]{48}$/.test(ticket)) return;
  const ids = query.getAll("click_id");
  const validClick = ids.length === 1 && /^atest[a-zA-Z0-9_.~+/=-]{3,507}$/.test(ids[0]);

  const call = async (body) => {
    const cancel = new AbortController();
    const deadline = setTimeout(() => cancel.abort(), 32000);
    try {
      const response = await fetch("/juguang-test", {
        method: "POST", credentials: "omit", redirect: "error", mode: "same-origin",
        referrerPolicy: "origin", headers: { "Content-Type": "application/json" },
        signal: cancel.signal, body: JSON.stringify({ ticket, ...body }),
      });
      const result = await response.json();
      if (response.ok || ["closed","invalid","duplicate","unavailable","authorization","rejected"].includes(result?.code))
        return result;
    } catch {
      // 不显示原始错误信息，不在结果不明时自动重发。
      return { code: "uncertain" };
    } finally {
      clearTimeout(deadline);
    }
    return { code: "uncertain" };
  };

  // 无效参数静默放行，连联调提示条都不创建。
  if (!validClick) return;
  // 检查链接不包含广告点击标识，只有测试人员主动确认才会发送该标识。
  const check = await call({ action: "check" });
  const label = check?.event === "101" ? "表单提交" : check?.event === "141" ? "付费" : "";
  if (check?.code !== "ready" || !label) return;

  const hint = document.createElement("aside");
  hint.id = "jg-test";
  hint.innerHTML = `
    <style>
      #jg-test{font:500 14px/1.6 "PingFang SC","Microsoft YaHei",sans-serif}
      #jg-test .jg-note{position:fixed;left:50%;top:94px;transform:translateX(-50%);margin:0;
        z-index:40;padding:8px 16px;max-width:94vw;white-space:nowrap;border:1px solid #d7c193;
        border-radius:28px;background:#022416;color:#fbf8f2;pointer-events:none}
      #jg-test .jg-note::before{content:"";display:inline-block;background:#d7c193;
        border-radius:50%;width:7px;height:7px;margin-right:8px;vertical-align:2px}
      #jg-test dialog{margin:auto;width:min(400px,100vw - 32px);max-width:none;max-height:90vh;
        border:none;border-radius:24px;padding:24px;background:#fbf8f2;color:#022416;text-align:left;
        font:inherit;box-shadow:0 24px 72px #00140e38}
      #jg-test dialog::backdrop{background:#00140ecc}
      #jg-test small{font-size:13px;font-weight:600;letter-spacing:.08em;color:#566759}
      #jg-test h2{color:#022416;font:600 23px/1.45 "PingFang SC","Microsoft YaHei",sans-serif;
        margin:8px 0 12px;letter-spacing:-.02em;word-break:normal}
      #jg-test .jg-body{font-size:15px;line-height:1.75;font-weight:400;color:#344e40;word-break:normal}
      #jg-test .jg-actions{display:grid;gap:8px;margin-top:24px}
      #jg-test button{font:600 16px/1.35 "PingFang SC","Microsoft YaHei",sans-serif;
        padding:12px 8px;border:0;border-radius:28px;color:#fbf8f2;background:#022416;min-height:48px;cursor:pointer}
      #jg-test button:disabled{opacity:.65;cursor:wait}
      #jg-test .jg-skip{background:transparent;color:#344e40;font-size:15px;font-weight:500}
      #jg-test button:focus-visible{outline:2px solid #77612f;outline-offset:2px}
      @media(max-width:767px){#jg-test .jg-note{top:72px}}
    </style>
    <p class="jg-note" role="status"></p>
    <dialog aria-labelledby="jg-title" aria-describedby="jg-message">
      <small>小红书聚光 · 官网联调</small>
      <h2 id="jg-title"></h2>
      <p class="jg-body" id="jg-message" aria-live="polite"></p>
      <div class="jg-actions">
        <button type="button" class="jg-confirm"></button>
        <button type="button" class="jg-skip">仅访问，不发送</button>
      </div>
    </dialog>`;
  document.body.append(hint);
  const note = hint.querySelector(".jg-note");
  note.textContent = "本轮测试 · " + label;
  const dialog = hint.querySelector("dialog");
  const heading = hint.querySelector("h2");
  const message = hint.querySelector(".jg-body");
  const confirm = hint.querySelector(".jg-confirm");
  const skip = hint.querySelector(".jg-skip");
  const outcomes = {
    accepted: ["聚光接口已接收", "请回到聚光的「联调记录」核对本轮结果。"],
    duplicate: ["本次测试已使用", "未重复发送。请回到聚光核对上一条联调记录。"],
    closed: ["测试链接已失效", "请使用新生成的联调链接。"],
    invalid: ["测试信息不完整", "请重新从聚光的联调广告进入。"],
    unavailable: ["暂时无法确认发送资格", "本次未发送。请检查联调服务配置。"],
    authorization: ["未取得聚光授权", "本次未发送事件。请检查投放账号和接口权限。"],
    rejected: ["聚光未接收本次事件", "请核对所选事件与本轮联调广告，再检查聚光后台。"],
    uncertain: ["暂时无法确认结果", "请先查看聚光联调记录，本次不会自动重发。"],
  };
  let link, phase = "idle";
  const follow = () => { location.assign(link.href); };
  document.addEventListener("click", event => {
    if (!event.isTrusted || event.defaultPrevented || phase !== "idle" || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const anchor = event.target instanceof Element && event.target.closest("a[data-entry]");
    if (!anchor || !["web", "ios"].includes(anchor.dataset.entry)) return;
    event.preventDefault();
    link = anchor;
    phase = "prompt";
    heading.textContent = "确认测试「" + label + "」？";
    message.textContent = "仅供聚光联调广告扫码测试。确认后，智速工厂会向小红书发送本次点击标识、事件类型和时间。不会提交真实需求、创建订单或扣款。";
    confirm.textContent = "确认发送测试";
    dialog.showModal();
    skip.focus({ preventScroll: true });
  });
  dialog.addEventListener("cancel", event => {
    if (phase === "pending") event.preventDefault();
    else if (phase === "prompt") phase = "idle";
  });
  skip.onclick = follow;
  confirm.onclick = async event => {
    if (!event.isTrusted) return;
    if (phase === "done") return follow();
    if (phase !== "prompt") return;
    phase = "pending";
    confirm.disabled = true;
    confirm.textContent = "正在发送…";
    skip.hidden = true;
    const result = await call({
      action: "send", entry: link.dataset.entry, click_id: ids[0], confirmed: true,
    });
    const output = Object.hasOwn(outcomes, result?.code) ? outcomes[result.code] : outcomes.uncertain;
    phase = "done";
    note.textContent = heading.textContent = output[0];
    message.textContent = output[1];
    confirm.textContent = link.dataset.entry === "ios" ? "继续前往苹果商店" : "继续进入网页版";
    confirm.disabled = false;
    confirm.focus({ preventScroll: true });
  };
}
