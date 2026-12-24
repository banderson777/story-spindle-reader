chrome.commands.getAll().then(commands => {
  const shortcut = commands.find(command => command.name === "_execute_action")?.shortcut;
  if (!shortcut) return;
  const key = document.createElement("kbd");
  key.textContent = shortcut;
  document.getElementById("shortcut").append("or press ", key);
});
document.getElementById("keys").onclick = event => {
  event.preventDefault();
  chrome.tabs.create({url:"chrome://extensions/shortcuts"});
};
