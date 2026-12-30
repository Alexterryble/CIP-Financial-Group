// solicitud-codigo-asesor-obligatorio-v1
(() => {
 'use strict';
 const $=id=>document.getElementById(id),form=$('ce-form');if(!form)return;
 const endpoint='https://sempiternalv4-production.up.railway.app/app/controllers/prestamos_personales/solicitud_publica.php';
 const moneda=v=>new Intl.NumberFormat('es-MX',{style:'currency',currency:'MXN'}).format(v/100);
 let enviando=false,ticket=null,confirmacionVista=false;
 function confirmarVista(){confirmacionVista=true;try{form.requestSubmit();}finally{confirmacionVista=false;}}
 form.addEventListener('ce-confirmar-vista',confirmarVista);
 function plan(valor){const m=/^(\d+)(?:\.(\d{1,2}))?$/.exec(String(valor));if(!m)return null;const capital=Number(m[1])*100+Number((m[2]||'').padEnd(2,'0'));if(capital<500000||capital>1000000)return null;const total=Math.floor((capital*135+50)/100),cuota=Math.floor((total+8)/16);return {capital,total,cuota,ultima:total-15*cuota};}
 function actualizar(){const p=plan($('ce-monto').value);$('ce-capital').textContent=p?moneda(p.capital):'—';$('ce-interes').textContent=p?moneda(p.total-p.capital):'—';$('ce-total').textContent=p?moneda(p.total):'—';$('ce-cuota').textContent=p?moneda(p.cuota):'—';$('ce-monto-form').textContent=p?moneda(p.capital):'Selecciona un monto';$('ce-ajuste').textContent=!p?'Elige un monto entre $5,000 y $10,000.':p.ultima===p.cuota?'16 pagos semanales de '+moneda(p.cuota)+'.':'15 pagos de '+moneda(p.cuota)+' y un último pago de '+moneda(p.ultima)+' por ajuste de centavos.';if(p)$('ce-rango').value=String(p.capital/100);}
 $('ce-rango').addEventListener('input',()=>{$('ce-monto').value=$('ce-rango').value;actualizar();});$('ce-monto').addEventListener('input',actualizar);actualizar();
 // aval-obligatorio-v1
 function aval(){const si=true;$('ce-aval').hidden=!si;$('ce-aval').querySelectorAll('input').forEach(i=>{i.disabled=!si;i.required=si&&i.name!=='aval_rfc';});}aval();
 document.querySelectorAll('[data-upper]').forEach(i=>i.addEventListener('input',()=>{i.value=i.value.toUpperCase();}));document.querySelectorAll('[data-phone]').forEach(i=>i.addEventListener('input',()=>{i.value=i.value.replace(/\D/g,'').slice(0,10);}));
 async function preparar(){if(!ticket){ticket=(async()=>{const r=await fetch(endpoint,{cache:'no-store',credentials:'omit'});const d=await r.json();if(!r.ok||!d.ok)throw Error(d.message||'No se pudo iniciar la solicitud. Intenta nuevamente.');return {...d,inicio:Date.now()};})().catch(e=>{ticket=null;throw e;});}return ticket;}
 form.addEventListener('focusin',()=>{preparar().catch(()=>{});},{once:true});
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(enviando||!form.reportValidity())return;const p=plan($('ce-monto').value);if(!p){$('ce-status').textContent='Selecciona un monto entre $5,000 y $10,000.';$('ce-monto').focus();return;}
  const fd=new FormData(form);let bytes=0;for(const i of form.querySelectorAll('input[type=file]:not(:disabled)')){if(i.files.length>Number(i.dataset.max||1)){$('ce-status').textContent='Revisa el número de archivos: '+i.closest('label').childNodes[0].textContent;return;}for(const f of i.files){bytes+=f.size;if(f.size>10*1024*1024){$('ce-status').textContent='El archivo '+f.name+' supera 10 MB.';return;}}}if(bytes>50*1024*1024){$('ce-status').textContent='El conjunto de documentos supera 50 MB. Reduce el tamaño de los archivos.';return;}
  if(window.CE_VISTA&&!confirmacionVista){CE_VISTA.revisar(confirmarVista);return;}
  enviando=true;$('ce-enviar').disabled=true;$('ce-revisar')?.setAttribute('disabled','');$('ce-status').textContent='Enviando tu solicitud y documentos. Mantén esta página abierta…';
  try {
   const t=await preparar();const espera=2200-(Date.now()-t.inicio);if(espera>0)await new Promise(resolve=>setTimeout(resolve,espera));
   if(!window.CE_UBICACION)throw Error('No se pudo cargar la ubicación. Actualiza la página antes de enviar.');
   const ubicacion=await CE_UBICACION.obtener();
   const datos={};for(const [k,v] of fd.entries())if(typeof v==='string'&&k!=='sitio_web')datos[k]=v.trim();datos.ubicacion=ubicacion;datos.con_aval=true;datos.consentimiento=form.elements.consentimiento.checked;datos.monto=(p.capital/100).toFixed(2);
   const body=new FormData();body.set('datos',JSON.stringify(datos));body.set('token',t.token);body.set('operacion_id',t.operacion_id);body.set('sitio_web',String(fd.get('sitio_web')||''));for(const [k,v] of fd.entries())if(v instanceof File&&v.size)body.append(k,v,v.name);
   const r=await fetch(endpoint,{method:'POST',body,credentials:'omit'});const d=await r.json().catch(()=>{throw Error('La respuesta no pudo leerse. Intenta nuevamente sin cerrar la página.');});if(!r.ok||!d.ok){if(String(d.message).includes('venció'))ticket=null;throw Error(d.message||'No se pudo enviar. Intenta nuevamente.');}
   window.CE_VISTA?.limpiar();$('ce-folio').textContent=d.folio;$('ce-confirmacion-datos').textContent=datos.nombre_completo+' · Código de asesor: '+datos.codigo_asesor+' · Monto solicitado: '+moneda(p.capital)+' · Total calculado: '+moneda(p.total)+' · 16 semanas.';$('ce-form-shell').hidden=true;$('ce-confirmacion').hidden=false;$('ce-confirmacion').scrollIntoView({behavior:'smooth'});document.body.classList.add('ce-comprobante');$('ce-status').textContent='';
  }catch(error){$('ce-status').textContent=error.message||'No se pudo enviar. Tus datos siguen en esta página.';}finally{enviando=false;$('ce-enviar').disabled=false;$('ce-revisar')?.removeAttribute('disabled');}
 });
 $('ce-comprobante').addEventListener('click',()=>window.print());
 const elementos=document.querySelectorAll('.ce-reveal');if('IntersectionObserver'in window){const obs=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){e.target.classList.add('ce-visible');obs.unobserve(e.target);}},{threshold:.1});elementos.forEach(e=>obs.observe(e));}else elementos.forEach(e=>e.classList.add('ce-visible'));
 window.addEventListener('beforeunload',e=>{if(enviando){e.preventDefault();e.returnValue='';}});
})();
