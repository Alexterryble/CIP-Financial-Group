const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../public/credi-express-ubicacion.js'),'utf8');
function fixture(){const elements={};for(const id of ['ce-ubicacion-consentimiento','ce-ubicacion-obtener','ce-ubicacion-estado'])elements[id]={checked:false,disabled:false,textContent:'',listeners:{},addEventListener(e,f){this.listeners[e]=f;}};let now=0,calls=0,handler=(ok)=>ok({coords:{latitude:19.28,longitude:-99.65,accuracy:11}});const context={document:{getElementById:id=>elements[id]},navigator:{geolocation:{getCurrentPosition(ok,fail,options){calls++;assert.equal(options.enableHighAccuracy,true);assert.equal(options.maximumAge,0);handler(ok,fail);}}},window:{},performance:{now:()=>now},alert(){},console};vm.runInNewContext(source,context);return {elements,context,api:context.window.CE_UBICACION,setHandler(f){handler=f;},advance(ms){now+=ms;},get calls(){return calls;}};}
(async()=>{
 let f=fixture();await assert.rejects(f.api.obtener,/autorizar/);assert.equal(f.calls,0);
 f.elements['ce-ubicacion-consentimiento'].checked=true;let u=await f.api.obtener();assert.equal(u.precision,11);assert.equal(f.calls,1);await f.api.obtener();assert.equal(f.calls,1);
 f.advance(120001);await f.api.obtener();assert.equal(f.calls,2);
 f.elements['ce-ubicacion-consentimiento'].checked=false;f.elements['ce-ubicacion-consentimiento'].listeners.change();await assert.rejects(f.api.obtener,/autorizar/);
 f=fixture();f.elements['ce-ubicacion-consentimiento'].checked=true;f.setHandler((ok,fail)=>fail({code:1}));await assert.rejects(f.api.obtener,/Sin permiso/);
 f.setHandler(ok=>ok({coords:{latitude:19,longitude:-99,accuracy:101}}));await assert.rejects(f.api.obtener,/demasiado aproximada/);
 f.setHandler(ok=>ok({coords:{latitude:19,longitude:-99,accuracy:15}}));u=await f.api.obtener();assert.equal(u.precision,15);
 f.context.navigator.permissions={query:async()=>({state:'denied'})};await assert.rejects(f.api.obtener,/Sin permiso/);
 f=fixture();f.elements['ce-ubicacion-consentimiento'].checked=true;let finish;f.setHandler(ok=>{finish=ok;});const p=f.api.obtener();f.elements['ce-ubicacion-consentimiento'].checked=false;f.elements['ce-ubicacion-consentimiento'].listeners.change();finish({coords:{latitude:19,longitude:-99,accuracy:10}});await assert.rejects(p,/autorizar nuevamente/);
 console.log('OK: permiso obligatorio, precisión máxima, vigencia, reintento y revocación durante captura; coordenadas ficticias.');
})().catch(e=>{console.error(e);process.exitCode=1;});
