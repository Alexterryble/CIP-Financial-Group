(() => {
 'use strict';
 const permiso=document.getElementById('ce-ubicacion-consentimiento'),boton=document.getElementById('ce-ubicacion-obtener'),estado=document.getElementById('ce-ubicacion-estado');
 if(!permiso||!boton||!estado)return;
 let posicion=null,obtenida=0,pendiente=null,generacion=0;
 function aviso(m){estado.textContent=m;}
 function solicitar(){
  if(!permiso.checked)return Promise.reject(Error('Debes autorizar y permitir la ubicación para enviar la solicitud.'));
  if(!navigator.geolocation)return Promise.reject(Error('Este navegador no permite obtener ubicación. Abre la página en Safari o Chrome actualizado.'));
  if(pendiente)return pendiente;
  const version=generacion;
  boton.disabled=true;aviso('Obteniendo tu ubicación con la mayor precisión disponible…');
  pendiente=new Promise((resolve,reject)=>navigator.geolocation.getCurrentPosition(p=>{
    if(version!==generacion||!permiso.checked){reject(Error('Debes autorizar nuevamente la ubicación.'));return;}
    const c=p.coords;
    if(!Number.isFinite(c.latitude)||!Number.isFinite(c.longitude)||!Number.isFinite(c.accuracy)||c.accuracy<0){reject(Error('La ubicación no es válida. Vuelve a solicitarla.'));return;}
    // No se confunde una localización aproximada de red con una ubicación precisa.
    if(c.accuracy>100){posicion=null;reject(Error('La ubicación es demasiado aproximada ('+Math.ceil(c.accuracy)+' metros). Activa la ubicación precisa y vuelve a intentar, de preferencia desde tu celular.'));return;}
    posicion={latitud:c.latitude,longitud:c.longitude,precision:c.accuracy,consentimiento:true};obtenida=performance.now();
    aviso('Ubicación obtenida. Precisión aproximada: '+Math.ceil(c.accuracy)+' metros. Se guardará con tu solicitud.');resolve({...posicion});
  },e=>reject(Error(e.code===1?'Sin permiso de ubicación es imposible enviar la solicitud. Permítelo en los ajustes del navegador.':e.code===3?'Se agotó el tiempo para obtener tu ubicación. Vuelve a intentar.':'No se pudo obtener tu ubicación. Activa la ubicación precisa e intenta de nuevo.')),{enableHighAccuracy:true,maximumAge:0,timeout:25000})).catch(e=>{posicion=null;obtenida=0;aviso(e.message);throw e;}).finally(()=>{pendiente=null;boton.disabled=false;});
  return pendiente;
 }
 permiso.addEventListener('change',()=>{generacion++;posicion=null;obtenida=0;if(!permiso.checked)aviso('Debes autorizar la ubicación antes de enviar.');});
 boton.addEventListener('click',()=>solicitar().catch(e=>{aviso(e.message);alert(e.message);}));
 window.CE_UBICACION={obtener:async()=>{
  if(!permiso.checked)throw Error('Sin autorizar la ubicación es imposible enviar la solicitud.');
  if(!posicion||performance.now()-obtenida>120000)return solicitar();
  if(navigator.permissions?.query){try{const p=await navigator.permissions.query({name:'geolocation'});if(p.state==='denied'){posicion=null;throw Error('Sin permiso de ubicación es imposible enviar la solicitud.');}}catch(e){if(!posicion)throw e;}}
  return {...posicion};
 }};
})();
