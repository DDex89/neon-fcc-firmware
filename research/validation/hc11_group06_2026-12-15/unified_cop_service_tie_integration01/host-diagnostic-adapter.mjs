// Reproduction of the connector-isolate diagnostic adapter; supply a map of the 24 pinned module texts.
export function runHostDiagnostic(modules) {
 const seen=new Map(),logs=[];
 function clone(x,cache=new Map()){
  if(x===null||typeof x!=="object")return x;
  if(cache.has(x))return cache.get(x);
  if(ArrayBuffer.isView(x))return x.slice();
  if(x instanceof ArrayBuffer)return x.slice(0);
  if(x instanceof Map){const y=new Map();cache.set(x,y);for(const [a,b] of x)y.set(clone(a,cache),clone(b,cache));return y;}
  if(x instanceof Set){const y=new Set();cache.set(x,y);for(const a of x)y.add(clone(a,cache));return y;}
  const y=Array.isArray(x)?[]:{};cache.set(x,y);for(const k of Object.keys(x))y[k]=clone(x[k],cache);return y;
 }
 function same(a,b){
  if(Object.is(a,b))return true;
  if(a===null||b===null||typeof a!=="object"||typeof b!=="object"||Object.getPrototypeOf(a)!==Object.getPrototypeOf(b))return false;
  const ak=Object.keys(a),bk=Object.keys(b);return ak.length===bk.length&&ak.every(k=>Object.hasOwn(b,k)&&same(a[k],b[k]));
 }
 const assert={deepEqual(a,b){if(!same(a,b))throw Error("deepEqual mismatch: "+JSON.stringify(a).slice(0,400)+" != "+JSON.stringify(b).slice(0,400));},throws(f,re){let e;try{f()}catch(x){e=x;}if(!e||!re.test(e.message))throw Error("throws mismatch: "+String(e));}};
 const unavailable=new Proxy({}, {get(_t,k){throw Error("Node API unavailable: "+String(k));}});
 function load(n){
  if(seen.has(n))return seen.get(n);
  if(!modules[n])throw Error("Missing module "+n);
  let code=modules[n].content;
  const exported=[];
  code=code.replace(/^import\s+(.+?)\s+from\s+['"]([^'"]+)['"];\s*$/gm,(_,bindings,dep)=>"const "+bindings+"=__load("+JSON.stringify(dep)+");");
  code=code.replace(/^export\s+(function|const|let|class)\s+(\w+)/gm,(_,kind,name)=>{exported.push(name);return kind+" "+name});
  code=code.replace(/import\.meta\.url/g,'"offline:module"');
  const result=new Function("__load","structuredClone","console","process",code+"\nreturn {"+exported.join(",")+"};")(dep=>{
   if(dep.startsWith("./"))return load(dep.slice(2));
   if(dep==="node:assert/strict")return assert;
   if(dep==="node:fs"||dep==="node:crypto")return unavailable;
   if(dep==="node:url")return {pathToFileURL(){throw Error("Node URL API unavailable")}};
   throw Error("Unexpected import "+dep);
  },clone,{log:(...x)=>logs.push(x.join(" "))},{argv:[]});
  seen.set(n,result);return result;
 }
 load("test_hc11e_unified_cop_service_tie_integration_20261215.mjs");
 return {loaded:seen.size,output:logs};
}
