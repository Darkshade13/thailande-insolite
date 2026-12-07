"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const {stripTypeScriptTypes}=require("node:module");
const source=fs.readFileSync(require("node:path").join(__dirname,"../../supabase/functions/evasion-destination-brief/index.ts"),"utf8");
const ctx=vm.createContext({URL,Response,Request,Deno:{serve(){}},console});
vm.runInContext(stripTypeScriptTypes(source),ctx);
const original="https://thumb.wikimedia.org/wikipedia/commons/thumb/4/49/photo.jpg/960px-photo.jpg";
const tracked=original+"?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail";
assert.equal(ctx.safePhotoUrl(tracked).href,original);
assert.equal(ctx.safePhotoUrl(original).href,original);
for(const value of [
 original+"?redirect=https://example.com/",
 original+"?utm_source=commons.wikimedia.org&unexpected=x",
 original+"#fragment",
 original.replace("thumb.wikimedia.org","example.com"),
 original.replace("thumb.wikimedia.org","thumb.wikimedia.org.example.com"),
 original.replace("thumb.wikimedia.org","test@thumb.wikimedia.org"),
 original.replace("thumb.wikimedia.org","thumb.wikimedia.org:8080"),
 original.replace("/wikipedia/commons/","/other/"),
 original.replace("https:","http:")
])assert.equal(ctx.safePhotoUrl(value),null,value);
console.log("Destination photo URL regression tests OK");
