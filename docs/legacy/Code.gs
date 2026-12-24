/**
 * @OnlyCurrentDoc
 */

function onOpen() {
  DocumentApp.getUi().createMenu('Story Spindle')
    .addItem('Read from cursor', 'readFromCursor')
    .addToUi();
}

// Follow siblings up through the current table cell, row and table, if any.
// Matching by paragraph text would start in the wrong place for repeated lines.
function textAfterCursor_(cursor) {
  if (!cursor) throw new Error('Click in the document body without selecting text, then try again.');
  var types = DocumentApp.ElementType;
  var node = cursor.getElement();
  if (node.getType() === types.TEXT) node = node.getParent();
  var lines = [];
  var index;
  if (node.getType() === types.PARAGRAPH || node.getType() === types.LIST_ITEM) {
    var offset = cursor.getSurroundingTextOffset();
    if (offset < 0) throw new Error('Place the cursor in a paragraph or list item.');
    lines.push(cursor.getSurroundingText().getText().slice(offset));
    index = node.getNumChildren();
  } else if ([types.BODY_SECTION, types.TABLE_CELL, types.TABLE_ROW, types.TABLE].indexOf(node.getType()) >= 0) {
    index = cursor.getOffset();
  } else {
    throw new Error('Click in a body paragraph, list or table cell.');
  }
  while (true) {
    var count = node.getNumChildren();
    for (var i = index; i < count; i++) {
      var child = node.getChild(i);
      if (typeof child.getText === 'function') lines.push(child.getText());
    }
    if (node.getType() === types.BODY_SECTION) break;
    var parent = node.getParent();
    if (!parent || typeof parent.getChildIndex !== 'function') {
      throw new Error('Start in the main document body, outside headers, footnotes and footers.');
    }
    index = parent.getChildIndex(node) + 1;
    node = parent;
  }
  var text = lines.join('\n').trim();
  if (!/[\p{L}\p{N}]/u.test(text)) throw new Error('There is no more readable text after the cursor.');
  return text;
}

function readFromCursor() {
  var ui = DocumentApp.getUi();
  var doc = DocumentApp.getActiveDocument();
  var text;
  try {
    text = textAfterCursor_(doc.getCursor());
  } catch (error) {
    ui.alert(error.message);
    return;
  }
  // Escape markup in manuscript text, even a literal closing script tag.
  var payload = JSON.stringify({
    type: 'story-spindle.cursor.v1', doc: doc.getId(), text: text, token: Utilities.getUuid()
  }).replace(/</g, '\\u003c');
  var html = '<div style="font:14px/1.5 Arial;color:#164e49" id="state">Opening the local reader…</div>' +
    '<script>' +
    'const data=' + payload + ';' +
    'const origin="https://docs.google.com";' +
    'window.addEventListener("message",e=>{' +
      'if(e.source===window.top && e.origin===origin && e.data===data.token)google.script.host.close();' +
    '});' +
    'window.top.postMessage(data,origin);' +
    'setTimeout(()=>document.getElementById("state").textContent=' +
      '"No response. Load the Story Spindle Reader extension in Chrome, reload this document and try again.",4500);' +
    '</script>';
  ui.showModelessDialog(HtmlService.createHtmlOutput(html).setWidth(320).setHeight(92), 'Story Spindle Reader');
}
