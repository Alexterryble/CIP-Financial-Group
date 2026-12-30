// direccion-por-codigo-postal-v1
(() => {
 'use strict';const form=document.getElementById('ce-form');if(!form)return;
 const cp=form.elements.namedItem('cp'),colonia=form.elements.namedItem('colonia'),municipio=form.elements.namedItem('municipio'),estado=form.elements.namedItem('estado'),lista=document.getElementById('ce-colonias'),aviso=document.getElementById('ce-cp-estado');
 const endpoint='https://sempiternalv4-production.up.railway.app/app/controllers/prestamos_personales/codigo_postal_publico.php';
 let opciones=[],secuencia=0,temporizador;
 const normal=v=>String(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
 function ponerEstado(valor){const alias={'mexico':'estado de mexico','distrito federal':'ciudad de mexico','coahuila de zaragoza':'coahuila','michoacan de ocampo':'michoacan','veracruz de ignacio de la llave':'veracruz'};const n=alias[normal(valor)]||normal(valor);const o=Array.from(estado.options).find(o=>normal(o.value)===n);estado.value=o?o.value:'';}
 function elegir(){const r=opciones.find(r=>normal(r.colonia)===normal(colonia.value));if(r){municipio.value=r.municipio;ponerEstado(r.estado);}}
 async function consultar(numero,seq){
  if(seq!==secuencia||cp.value!==numero)return;aviso.textContent='Consultando colonias…';
  const abort=new AbortController(),limite=setTimeout(()=>abort.abort(),12000);
  try{const r=await fetch(endpoint+'?cp='+encodeURIComponent(numero),{credentials:'omit',signal:abort.signal});const d=await r.json();if(seq!==secuencia||cp.value!==numero)return;if(!r.ok||!d.ok||!Array.isArray(d.opciones))throw Error();
   opciones=d.opciones.filter(r=>['colonia','municipio','estado'].every(k=>typeof r[k]==='string'&&r[k].trim()));lista.replaceChildren();for(const row of opciones){const o=document.createElement('option');o.value=row.colonia;o.label=row.municipio+' · '+row.estado;lista.append(o);}
   if(!opciones.length){aviso.textContent='No encontramos ese código. Revisa los cinco dígitos o escribe tu dirección.';return;}
   if(new Set(opciones.map(r=>r.municipio+'|'+r.estado)).size===1){municipio.value=opciones[0].municipio;ponerEstado(opciones[0].estado);}
   if(opciones.length===1&&!colonia.value)colonia.value=opciones[0].colonia;elegir();aviso.textContent='Dirección encontrada. Selecciona tu colonia y completa calle y número.';
  }catch{if(seq===secuencia)aviso.textContent='No se pudo consultar. Puedes escribir colonia, municipio y estado.';}
  finally{clearTimeout(limite);}
 }
 function cambiar(){clearTimeout(temporizador);const seq=++secuencia;cp.value=cp.value.replace(/\D/g,'').slice(0,5);opciones=[];lista.replaceChildren();colonia.value='';municipio.value='';estado.value='';aviso.textContent='Escribe los cinco dígitos de tu código postal.';if(cp.value.length===5){const numero=cp.value;temporizador=setTimeout(()=>consultar(numero,seq),300);}}
 cp.addEventListener('input',cambiar);cp.addEventListener('change',()=>{if(cp.value.length===5){clearTimeout(temporizador);consultar(cp.value,++secuencia);}});colonia.addEventListener('input',elegir);colonia.addEventListener('change',elegir);
})();
