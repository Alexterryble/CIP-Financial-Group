const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
(async()=>{
 const fields={},nodes={},pending=[],timers=new Map();let next=0;
 function el(){return {value:'',textContent:'',children:[],events:{},addEventListener(n,f){this.events[n]=f;},append(o){this.children.push(o);},replaceChildren(){this.children=[];}};}
 for(const k of ['cp','colonia','municipio','estado'])fields[k]=el();fields.estado.options=['','Estado de México','Ciudad de México','Veracruz'].map(value=>({value}));
 const form={elements:{namedItem:k=>fields[k]}};nodes['ce-colonias']=el();nodes['ce-cp-estado']=el();
 const ctx={document:{getElementById:k=>k==='ce-form'?form:nodes[k],createElement:el},AbortController,setTimeout(f){const id=++next;timers.set(id,f);return id;},clearTimeout(id){timers.delete(id);},fetch:(url)=>new Promise(resolve=>pending.push({url,resolve}))};
 vm.runInNewContext(fs.readFileSync('public/credi-express-direccion.js','utf8'),ctx);
 const tick=()=>new Promise(r=>setImmediate(r));
 async function cp(value){fields.cp.value=value;fields.cp.events.input();fields.cp.events.change();await tick();}
 const finish=(n,opciones)=>pending[n].resolve({ok:true,json:async()=>({ok:true,opciones})});
 await cp('01234');assert(pending[0].url.endsWith('cp=01234'));
 finish(0,[{colonia:'Uno',municipio:'Municipio Ficticio',estado:'México'},{colonia:'Dos',municipio:'Municipio Ficticio',estado:'México'}]);await tick();
 assert.equal(nodes['ce-colonias'].children.length,2);assert.equal(fields.municipio.value,'Municipio Ficticio');assert.equal(fields.estado.value,'Estado de México');assert.equal(fields.colonia.value,'');
 fields.colonia.value='Dos';fields.colonia.events.input();assert.equal(fields.municipio.value,'Municipio Ficticio');
 await cp('11111');await cp('22222');finish(2,[{colonia:'Actual',municipio:'Actual',estado:'Ciudad de México'}]);await tick();finish(1,[{colonia:'Anterior',municipio:'Anterior',estado:'México'}]);await tick();assert.equal(fields.colonia.value,'Actual');assert.equal(fields.estado.value,'Ciudad de México');
 await cp('33333');finish(3,[{colonia:'A',municipio:'Primero',estado:'México'},{colonia:'B',municipio:'Segundo',estado:'Veracruz'}]);await tick();assert.equal(fields.municipio.value,'');fields.colonia.value='B';fields.colonia.events.change();assert.equal(fields.municipio.value,'Segundo');assert.equal(fields.estado.value,'Veracruz');
 await cp('99999');finish(4,[]);await tick();assert.match(nodes['ce-cp-estado'].textContent,/escribe tu dirección/);fields.colonia.value='Manual';assert.equal(fields.colonia.value,'Manual');
 await cp('88888');pending[5].resolve({ok:false,json:async()=>({ok:false})});await tick();assert.match(nodes['ce-cp-estado'].textContent,/Puedes escribir/);
 const html=fs.readFileSync('public/credi-express.html','utf8'),direccion=html.slice(html.indexOf('<span>B</span> Dirección'),html.indexOf('<span>C</span>'));
 assert(direccion.indexOf('name="cp"')<direccion.indexOf('name="colonia"'));assert(html.includes('<option value="TRANSFERENCIA">Transferencia</option>'));assert(fs.readFileSync('public/credi-express-vista.js','utf8').includes("v('entrega_tipo')==='TRANSFERENCIA'"));
 console.log('OK: código postal primero, colonias, estado, municipio, ceros iniciales, selección, respuestas fuera de orden y captura manual; entrega en vista previa.');
})().catch(e=>{console.error(e);process.exitCode=1;});
