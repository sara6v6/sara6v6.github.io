// Translate presentation text only. Form values, participant text and exported evidence remain verbatim.
const pairs = `
Laboratory|实验室
Session record|会话记录
Session setup|会话设置
Broadcast control centre|广播控制台
Controls|操作说明
Equipment|设备
Topology|拓扑
Signal flow|信号流
Fit bench|工作台全景
Entire bench|工作台全景
Signal probe|信号探针
Choose a checkpoint|选择检查点
Arm probe|启用探针
Probe armed|探针已启用
Technique|操作方式
Receiver|接收端
Working hypothesis|工作假设
Record prediction|保存预测
Complete research briefing|完成研究简报
Test broadcast →|测试播出 →
Request hint|请求提示
Patch bay|接线区
Connection controls|接线控制
Cable|线缆
Socket|插座
Choose cable|选择线缆
Choose socket|选择插座
Confirm connection|确认连接
Unplug|拔出线缆
Cancel|取消
Keyboard plug positioning|键盘移动插头
Lift selected plug|提起选中插头
Encoder & receiver|编码与接收
Configuration|配置
Inspect configuration|查看配置
Video rate (Mb/s)|视频码率（Mb/s）
Decoder format|解码格式
Apply configuration|应用配置
Inject a fault|注入故障
Apply fault|应用故障
Diagnosis|诊断
Explain the outcome|解释测试结果
What changed, why, and which observation rules out the alternative?|哪些条件发生了变化？哪条观察可以排除另一种解释？
Save explanation revision|保存解释版本
Explanation saved for this test|已为本次测试保存解释
Explanation draft saved before testing|已保存测试前的解释草稿
Submit & check|提交并核查
Restart attempt|重新尝试
Choose work order|选择任务
Operating the bench|工作台操作说明
Amber connectors are the free ends of captive cables. Drag a plug across the patch strip to a socket. Drag empty space to turn the view. Use the focus menu for a close-up.|琥珀色插头是固定线缆的活动端。将插头拖到接线区插座。拖动空白处可转动视角，通过聚焦菜单查看近景。
In indirect mode, choose the two endpoints and confirm. A probe reading records the current checkpoint. In either mode, use the same test, configuration and hints.|间接操作先选择两个端点，再确认连接。探针保存当前检查点。两种操作方式共用测试、配置和提示。
Keyboard: focus the viewport, use ← / → to pan, + / − to zoom and Home to recenter. The patch bay includes keyboard positioning. In XR, trigger beside a plug to hold, then release. Use the bay buttons to shift your seated viewpoint. End XR at any time.|键盘操作时先聚焦视口，左右方向键平移，+ / − 缩放，Home 复位。接线区支持键盘定位。XR 中在插头旁按住扳机抓取，松开释放；用工作区按钮调整坐姿视点，可随时退出。
Pick a cable, lift it, move with arrow keys, adjust depth with [ and ], then press Enter to release. Escape cancels. Coordinates are bench-local metres.|选择线缆并提起，用方向键移动，用 [ 和 ] 调节深度，Enter 释放，Escape 取消。坐标单位为工作台局部米。
Record a prediction|请记录预测
Take a probe reading|请读取一个检查点
Restore playback and test the current configuration|请恢复播放并测试当前配置
Restart this case and sample platform ingress before repair|请重新开始本情境，在修复前采样平台输入
Submit the observation and your explanation|请提交观察与解释
Save a failed budget test and a successful test at another rate|请记录一次过载测试、路由器读数和另一码率下的成功测试
Skip|跳过
(1 low – 5 high)|(1 低 — 5 高)
Interrupt uplink|中断上行
Decoder mismatch|解码格式不匹配
Raise transmission demand|增加传输需求
Recording off|记录已关闭
Connector type mismatch|连接器类型不匹配
Socket occupied|插座已占用
Already disconnected|线缆已拔出
Selection cleared|已取消选择
Point at a device to sample its state|指向设备以测量当前状态
Patch tool active|可进行接线
Operating the bench|工作台操作说明
Check the receiver and the capture inputs.|检查接收端及采集输入。
Follow the path from each source to its next device.|从各信号源沿线查找下一台设备。
Connect the loose capture lead to the encoder and the loose network lead to its matching downstream socket.|将松脱的采集线接到编码器，将网络线接到对应的下游插座。
Take the platform reading before changing anything.|做任何改动前先读取平台输入。
A silent platform and an active platform suggest different repair sites.|平台无输入与有输入指向不同的修复位置。
If the platform is silent, inspect the router link. If it receives AVC, match the receiver decoder.|若平台无输入，检查路由器链路；若平台收到 AVC，核对接收端解码器。
Save a test at the starting rate.|保存初始码率的测试。
Compare required rate and effective capacity at the router.|在路由器比较所需码率与有效容量。
Lower the video rate until the 10% overhead fits, then test again.|降低视频码率，使加入 10% 开销后的需求在容量范围内，然后重测。
Network patch bay|网络接线区
Abandon attempt|放弃本次尝试
Abandon this attempt?|放弃本次尝试？
Your observations will stay in the record.|你的观察将保留在记录中。
Pause session|暂停会话
Resume session|继续会话
End session|结束会话
Recorded-state inspection|检查已记录的状态
Record source|记录来源
Current session|当前会话
Return to bench|返回工作台
Save on this device|保存到本机
Export JSON|导出 JSON
Export CSV|导出 CSV
Clear saved copy|清除本地副本
Compare development runs|比较开发记录
Start a recorded session|开始一次记录会话
Explore a recorded developer run|查看开发操作实录
Return to case study|返回项目案例
Portfolio work|作品集
Recording is off. To keep an event timeline, start a recorded session in setup or choose a developer run above.|记录已关闭。可在设置中开始记录，或从上方查看开发样例。
Inspect event JSON|查看原始事件 JSON
Indirect selection records endpoints. A continuous plug path is unavailable.|间接选择记录端点，此操作没有连续插头轨迹。
Event timeline|事件时间线
Selected event|选中事件
Object path|物体轨迹
Select a recorded event.|选择一条记录查看详情。
No movement samples in this session.|本会话没有物体移动采样。
Prepare the bench|准备工作台
Local session|本地会话
Starting a session closes the current attempt. Export a record you want to keep first.|开始新会话将结束当前尝试。需要保留记录时请先导出。
Mode|模式
Guided Lab|引导实验
Open Lab|自主实验
Research Session|研究会话
Guided lab|引导实验
Open lab|自主实验
Research session|研究会话
Direct spatial manipulation|直接空间操纵
Indirect spatial selection|间接空间选择
Direct manipulation|直接操纵
Indirect selection|间接选择
Work order|任务
Task set|任务组
Visitor demonstration|访客演示
Developer verification|开发验证
XR emulation test|XR 模拟测试
Record events in memory|在内存中记录事件
Include held-object coordinates (up to 10 Hz)|记录握持物体坐标（最高 10 Hz）
Optional local saves are unencrypted. Downloaded files stay on your device after a browser reset. Use an anonymous description.|可选的本机存档未经加密。浏览器重置后下载的文件仍在设备中。请使用匿名描述。
Start session|开始会话
Resume saved session|恢复本机存档
Research session briefing|研究简报
This local prototype records your chosen technique. Try positioning the plug or selecting endpoints in Guided Lab first. You can stop at any time.|本机会话记录所选操作方式。可先在引导实验中练习拖放或端点选择，并可随时结束。
Baseline · Describe your previous experience troubleshooting a broadcast.|基线问题 · 请描述你过去排查直播故障的经历。
Save baseline|保存基线回答
Build the broadcast path|搭建直播链路
One black screen, two causes|两次黑屏，两种原因
Capacity under constraints|受限带宽下的传输
Restore the missing capture and network connections. Probe one checkpoint and test the receiver.|恢复缺失的采集与网络连接，探测一个检查点并测试接收端。
Both cases begin with a blank receiver. Predict a cause and probe the platform before each repair. Compare the evidence from both cases.|两个情境均从黑屏开始。先预测原因，并在每次修复前探测平台，比较两次证据。
The receiver is dark. Restore playback, test it, and document what you observed.|接收端黑屏。请恢复播放，进行测试，并记录你的观察。
Record an overloaded test. Predict and test a lower video rate, then explain the difference in headroom.|保存一次过载测试。预测并测试较低视频码率，解释余量的变化。
Drag an amber plug to the front face of its socket. Lift and move a connected plug to unplug it.|将琥珀色插头拖向插座正面。提起并移动已连接插头即可拔出。
Select a cable and a socket on the bench or below, then confirm. Unplug a connected cable to move it.|从工作台或下方列表选择线缆和插座，然后确认。移动已接线缆前须先拔出。
○ Dark|○ 黑屏
● Playback locked|● 播放正常
Work order completed|任务已完成
Recording in memory|正在内存中记录
Recording off|记录已关闭
Saving locally|正在保存到本机
XR unavailable|XR 不可用
Enter XR|进入 XR
Field camera|现场摄像机
Studio microphone|录音室麦克风
AV encoder|音视频编码器
Access switch|接入交换机
Uplink router|上行路由器
Media platform|媒体平台
Confidence monitor|播出监视器
Close session|结束会话
Transfer · A new receiver is dark, but the platform receives video. What would you test next?|迁移问题 · 新接收端黑屏，但平台收到了视频。下一步测试什么？
Perceived control|感知控制
Feeling present (1–5, optional)|临场感（1–5，可选）
Operation effort (1–5, optional)|操作费力程度（1–5，可选）
These responses are retained for human review.|回答将保留供人工评阅。
Finish and inspect record|结束并查看记录
Reset camera|重置视角
What do you expect to find?|你预期会观察到什么？
Configuration updated|配置已更新
Prediction recorded|已保存预测
Test passed · playback locked|测试通过 · 播放正常
Test saved · receiver dark|已保存测试 · 接收端黑屏
Work order completed. Explanation retained for human review.|任务已完成，解释已保留供人工评阅。
Frozen guided diagnosis and capacity|冻结记录 · 引导诊断与容量
Frozen XR segment|冻结记录 · 模拟 XR 区段
Frozen direct build|冻结记录 · 直接操纵
Frozen indirect build|冻结记录 · 间接选择
Independent diagnosis · direct|自主诊断 · 直接操纵
Independent diagnosis · indirect|自主诊断 · 间接选择
Capacity comparison|容量对照
Desktop + emulated XR|桌面与模拟 XR
Inspect a device or follow the patch instructions below.|请选择设备进行检查，或按下方说明接线。
Desktop restored. Continue this work order.|已返回桌面，可继续当前任务。
Case 2 ready. The receiver is dark.|第二个情境已就绪，接收端黑屏。
Restart this work order?|重新开始本任务？
Your current attempt stays in the session record.|本次尝试将保留在会话记录中。
Start a fresh attempt|重新开始
`
  .trim()
  .split("\n")
  .map((line) => line.split("|"));
const enToZh = new Map(pairs),
  zhToEn = new Map(pairs.map(([en, zh]) => [zh, en]));
export function installLanguage() {
  let chinese = false;
  const originals = new WeakMap();
  const terms = [
    ["Video carrier present", "有视频载波"],
    ["Audio carrier present", "有音频载波"],
    ["Missing capture input", "采集输入缺失"],
    ["Local feed present", "有本地信号"],
    ["No local feed", "无本地信号"],
    ["Router ingress present", "路由器有输入"],
    ["No router ingress", "路由器无输入"],
    ["Platform receives no stream", "平台未接收码流"],
    ["Platform receiving", "平台正在接收"],
    ["Playback locked", "播放正常"],
    ["No decodable input", "无可解码输入"],
    ["Transport budget exceeded", "传输需求超过容量"],
    ["Incoming", "输入"],
    ["decoder", "解码器"],
    ["Encoding", "正在编码"],
    ["Encoder format", "编码格式"],
    ["Required =", "所需码率 ="],
    ["Capacity =", "有效容量 ="],
    ["Probe the router to inspect the margin.", "请用路由器探针读取余量。"],
    ["WORK ORDER", "任务"],
    ["SET", "组"],
    ["INDEPENDENT", "自主"],
    ["GUIDED", "引导"],
    ["CASE", "情境"],
    ["Case ", "情境 "],
    [" margin", " 余量"],
    ["Equipment view", "设备视图"],
    ["Topology view", "拓扑视图"],
    ["Signal flow view", "信号流视图"],
  ];
  const button = document.querySelector("#lang");
  function translate(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = root.nodeType === Node.TEXT_NODE ? [root] : [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      if (node.parentElement?.closest("script,style,textarea,pre,#lang"))
        continue;
      const value = node.data.trim();
      let target = (chinese ? enToZh : zhToEn).get(value);
      const saved = originals.get(node);
      if (!chinese && saved?.translated === value) target = saved.original;
      if (
        chinese &&
        !target &&
        node.parentElement?.closest(
          "#feedback,#reading,#budget,#attemptLabel,#viewname,#evidence,#testlist"
        )
      ) {
        target = terms.reduce((str, [en, zh]) => str.replaceAll(en, zh), value);
      }
      if (target && target !== value) {
        if (chinese)
          originals.set(node, { original: value, translated: target });
        node.data = node.data.replace(value, target);
      }
    }
    document.querySelector("#prediction").placeholder = chinese
      ? "你预期会观察到什么？"
      : "What do you expect to find?";
  }
  function apply() {
    document.documentElement.lang = chinese ? "zh-CN" : "en";
    button.textContent = chinese ? "English" : "中文";
    try { localStorage.setItem("portfolio-language", chinese ? "zh" : "en"); } catch {}
    translate(document.body);
  }
  button.onclick = () => {
    chinese = !chinese;
    apply();
  };
  new MutationObserver((entries) => {
    if (chinese)
      for (const e of entries) {
        if (e.type === "characterData") translate(e.target);
        else for (const node of e.addedNodes) translate(node);
      }
  }).observe(document.body, {
    subtree: true,
    childList: true,
    characterData: true,
  });
  if (new URLSearchParams(location.search).get("lang") === "zh") {
    chinese = true;
    apply();
  }
}
