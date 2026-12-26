chrome.runtime.onInstalled.addListener(({reason}) => {
  if (reason === "install") chrome.tabs.create({ url: chrome.runtime.getURL("help.html") });
});
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if(message.type==="export28"&&sender.tab&&sender.frameId===0){
    chrome.tabs.create({url:chrome.runtime.getURL("export28.html?source="+sender.tab.id)});
    return;
  }
  if(sender.tab&&["independent26","licensed26","library40"].includes(message.type)){
    chrome.tabs.create({url:chrome.runtime.getURL(message.type==="library40"?"voice40.html":message.type==="independent26"?"voice35.html":"licensed.html")});
    return;
  }
  if(message.type==="voices41"&&sender.tab&&sender.frameId===0){
    chrome.runtime.sendNativeMessage("com.storyspindle.reader",{op:"catalogue41"}).then(data=>{
      reply(Object.entries(data.voices).filter(([,v])=>v.ready).map(([id,v])=>[id,v.name]));
    }).catch(()=>reply([]));
    return true;
  }
  if (message.type === "standardVoices" && sender.tab) {
    fetch(chrome.runtime.getURL("voice-data.json")).then(r=>r.json()).then(data=>reply(data.standard)).catch(()=>reply([]));
    return true;
  }
  if (message.type === "studio" && sender.tab && sender.frameId === 0) {
    const mode = message.cast ? "cast" : "story";
    chrome.tabs.create({ url: chrome.runtime.getURL(`studio.html?source=${sender.tab.id}&mode=${mode}`) });
  }
  if (message.type === "help" && sender.tab) chrome.tabs.create({ url: chrome.runtime.getURL("help.html") });
});

chrome.action.onClicked.addListener(async tab => {
  try {
    await chrome.tabs.sendMessage(tab.id, { type: "open" });
  } catch {
    await chrome.tabs.create({ url: chrome.runtime.getURL("help.html") });
  }
});

// Each tab owns a private voice process while reading. Disconnecting drops any
// pending audio and releases the model, including when the tab is closed.
chrome.runtime.onConnect.addListener(port => {
  if (port.name !== "reader" || port.sender.frameId !== 0 ||
      !/^https:\/\/docs\.google\.com\/(?:a\/[^/]+\/)?document\//.test(port.sender.url)) {
    port.disconnect();
    return;
  }
  const host = chrome.runtime.connectNative("com.storyspindle.reader");
  port.onMessage.addListener(request => host.postMessage(request));
  host.onMessage.addListener(reply => port.postMessage(reply));
  port.onDisconnect.addListener(() => host.disconnect());
  host.onDisconnect.addListener(() => {
    const reason = chrome.runtime.lastError?.message || "Speech helper closed.";
    try {
      port.postMessage({ error: reason + " Run Setup Reader.cmd and try again." });
      port.disconnect();
    } catch { /* Tab already closed. */ }
  });
});
