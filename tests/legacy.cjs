const vm = require("node:vm");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const types = new Proxy({}, {get: (_, name) => name});
function element(type, ...children) {
  const result = {
    getType: () => type, getParent: () => result.parent,
    getText: () => children.map(c => typeof c === "string" ? c : c.getText()).join("\n"),
    getChildIndex: child => children.indexOf(child),
    getChild: i => children[i], getNumChildren: () => children.length
  };
  for (const c of children) if (typeof c === "object") c.parent = result;
  return result;
}
const paragraph = (s,t="PARAGRAPH") => element(t, element("TEXT",s));
const cursor = (node, pos) => ({
  getElement: () => node, getOffset: () => pos, getSurroundingTextOffset: () => pos,
  getSurroundingText: () => node.getType() === "TEXT" ? node.getParent() : node
});
let html;
const env = {
  DocumentApp: {ElementType:types, getUi:()=>({showModelessDialog:()=>{},alert: msg=>assert.fail(msg)})},
  Utilities: {getUuid:()=> "unique"},
  HtmlService: {createHtmlOutput:s=>{html=s;return {setWidth(){return this},setHeight(){return this}}}}
};
vm.runInNewContext(fs.readFileSync("docs/legacy/Code.gs","utf8"),env);
function dialog(){
  const start = paragraph("Skip me. A quiet train left London shortly before noon.");
  element("BODY_SECTION",start,paragraph("It stopped at the next station."),paragraph("Last passage."));
  env.DocumentApp.getActiveDocument = () => ({getId:()=>"sample",getCursor:()=>cursor(start.getChild(0),9)});
  env.readFromCursor();
  return html;
}
module.exports = dialog;
if (require.main === module) {
  const read = env.textAfterCursor_;
  const item = paragraph("same","LIST_ITEM"), first = paragraph("London");
  const body = element("BODY_SECTION",paragraph("same"),item,
    element("TABLE",element("TABLE_ROW",element("TABLE_CELL",first),element("TABLE_CELL",paragraph("York"))),
      element("TABLE_ROW",element("TABLE_CELL",paragraph("Bath")))),paragraph("done"));
  assert.equal(read(cursor(first.getChild(0),3)),"don\nYork\nBath\ndone");
  assert.equal(read(cursor(item,2)),"me\nLondon\nYork\nBath\ndone");
  assert.equal(read(cursor(item,4)),"London\nYork\nBath\ndone");
  assert.equal(read(cursor(body,3)),"done");
  assert.throws(()=>read(cursor(body,4)),/no more/);
  assert.throws(()=>read(null),/without selecting/);
  assert.ok(dialog().includes("A quiet train") && !html.includes("Skip me"));
  const special = paragraph("😀 text </script> end");
  element("BODY_SECTION",special);
  env.DocumentApp.getActiveDocument = () => ({getId:()=>"sample",getCursor:()=>cursor(special,3)});
  env.readFromCursor();
  assert.ok(html.includes("text \\u003c/script> end"));
  console.log("Cursor, repeated text, Unicode, document boundary, list, table and markup checks passed.");
}
