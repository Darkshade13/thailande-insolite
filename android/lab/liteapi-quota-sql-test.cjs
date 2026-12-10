"use strict";
// Local PostgreSQL (PGlite) only. Provide the package on NODE_PATH; never connect real Supabase.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),{PGlite}=require("@electric-sql/pglite");
(async()=>{
 const db=new PGlite(),rpc="public.evasion_reserve_liteapi_live_calls";
 const reserve=async(calls,limit)=>(await db.query("SELECT "+rpc+"($1,$2) AS allowed",[calls,limit])).rows[0].allowed;
 try{
  await db.exec("CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;");
  const sql=fs.readFileSync(path.join(__dirname,"../../supabase/lab/evasion_v21_liteapi_quota.sql"),"utf8");
  await db.exec(sql);await db.exec(sql);
  for(const role of ["anon","authenticated"]){
   await db.exec("SET ROLE "+role);
   await assert.rejects(reserve(1,8),/permission denied/);
   await db.exec("RESET ROLE");
  }
  await db.exec("SET ROLE service_role");
  await assert.rejects(db.query("SELECT * FROM evasion_internal.liteapi_live_quota"),/permission denied/);
  assert.equal(await reserve(13,40),false);
  assert.equal(await reserve(3,2),false);
  assert.deepEqual(await Promise.all([reserve(4,8),reserve(4,8),reserve(1,8)]),[true,true,false]);
  assert.equal(await reserve(1,7),false);
  await db.exec("RESET ROLE; UPDATE evasion_internal.liteapi_live_quota SET month_utc='2000-01-01'; SET ROLE service_role;");
  assert.equal(await reserve(2,2),true);
  assert.equal(await reserve(1,2),false);
  await db.exec("RESET ROLE; UPDATE evasion_internal.liteapi_live_quota SET month_utc='2999-01-01'; SET ROLE service_role;");
  assert.equal(await reserve(1,100),false);
  console.log("PASS: atomic SQL counter, server role only, shared ceiling, month rollover, no rollback to an older month.");
 }finally{await db.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
