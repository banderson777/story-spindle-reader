// Verify both historical training pins and the current opt-in synthesis hooks.
// The bundled 3.2 and 3.3 models predate the hooks. Keep their reports intact.
const fs=require("node:fs"),assert=require("node:assert/strict"),crypto=require("node:crypto");
const revisions={
  "extension/speech27.js":["e9fe9f9f99afd8409a835871bdaae4745d73b573c5a0b0858fbcfbe2834e0bbb","c23c706b91b6065793a362fab286dea5bc28b4b636fa525e901710bd2dce3f01"],
  "extension/engine29.js":["9537ea7f9ad304721405a12b168dfa69908a5074daf86a6a1e728a1ecf3ae9bc","f91465263d80b4ff632398d69db5d165758d76e23604bf1cb6b6f74985bf9cc0"]
};
const hash=source=>crypto.createHash("sha256").update(source.replace(/\r\n/g,"\n")).digest("hex");
module.exports=function verifySource(file,expected){
  const current=hash(fs.readFileSync(file,"utf8"));
  if(current===expected)return; // Includes local rebuilds from the current sources.
  assert.ok(Object.hasOwn(revisions,file),file);
  assert.deepEqual([expected,current],revisions[file],file);
  const revision="e1a0666d6efeb6ac51413e618bd072c58ef2aaf1";
  if(fs.existsSync(".git")&&!fs.existsSync(".git/shallow")){
    const source=require("node:child_process").execFileSync("git",["show",revision+":"+file],{encoding:"utf8"});
    assert.equal(hash(source),expected,file);
  }
};
