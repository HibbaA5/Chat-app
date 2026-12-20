import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import app from './index.js';
process.env.MONGO_URI='mock';
process.env.GOOGLE_GENERATIVE_AI_API_KEY='mock';
mongoose.connect=async()=>{};
const Chat=mongoose.model("Painting"), data=[], calls=[];
Chat.find=({conversation})=>({sort:()=>({limit:n=>({lean:()=>data.filter(c=>c.conversation===conversation).slice(-n).reverse()})})});
Chat.create=async c=>data.push(c);
const request=global.fetch;
global.fetch=async (url,opts)=>{
  calls.push([String(url),JSON.parse(opts.body)]);
  return Response.json({candidates:[{content:{role:"model",parts:[{text:"Sample answer"}]},finishReason:"STOP"}]});
};
const server=app.listen(0);
try {
const base='http://localhost:'+server.address().port;
const page=await request(base);
assert.match(await page.text(),/select id="model"/);
const cookie=page.headers.get('set-cookie').split(';')[0];
for(const model of ['gemini-3.5-flash-lite','gemini-3.8-flash','bad']){
const r=await request(base+'/new',{method:'POST',headers:{cookie},body:new URLSearchParams({model,prompt:calls.length ? "How do I mix the sea blue?" : "I am painting a coast with acrylics"}),redirect:'manual'});
assert.equal(r.status,model==='bad'?400:303);
}
assert.equal(calls.length,2);
assert.match(calls[1][0],/gemini-3.8-flash/);
assert.match(JSON.stringify(calls[1][1].systemInstruction),/Painting Guide/);
assert.deepEqual(calls[1][1].contents.map(x=>x.role),['user','model','user']);
assert.match(await (await request(base,{headers:{cookie}})).text(),/Sample answer/);
assert.doesNotMatch(await (await request(base)).text(),/Sample answer/);
assert.equal(calls[1][1].contents[0].parts[0].text,"I am painting a coast with acrylics");
assert.equal(calls[1][1].contents[2].parts[0].text,"How do I mix the sea blue?");
const reset=await request(base+'/reset',{method:'POST',headers:{cookie},redirect:'manual'});
assert.equal(reset.status,303);
assert.match(reset.headers.get("set-cookie"),/studio_id=;/);
console.log("All checks passed");
}finally{server.close()}
