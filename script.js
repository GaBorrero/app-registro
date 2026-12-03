const views = ['dashboard','new','records','users']; let registros = [],
token='', user=null, editing=null; const admin=()=>user?.role==='administrador';
const $=id=>document.getElementById(id); function rpc(name,...args){return new
Promise((resolve,reject)=>google.script.run.withSuccessHandler(resolve).withFailureHandler(reject)[name](...args));}
function
resetForm(){editing=null;$('registrationForm').reset();$('formTitle').textContent = 'Nuevo registro';} $('requestCode').onclick=async()=>{try{await
rpc('solicitarCodigo',$('loginEmail').value);$('loginStatus').textContent='Si el
correo está autorizado, recibirá un
código.';}catch(e){$('loginStatus').textContent=e.message;}};
$('signIn').onclick=async()=>{try{const r=await
rpc('iniciarSesion',$('loginEmail').value,$('loginCode').value);token=r.token;user=r.user;$('loginCode').value='';$('login').hidden=true;$('app').hidden=false;$('usersNav').hidden=!admin();$('identity').textContent=user.email+'
·
'+user.role;showView('dashboard');cargarRegistros();}catch(e){$('loginStatus').textContent=e.message;}};
$('logout').onclick=async()=>{try{await
rpc('cerrarSesion',token);}finally{location.reload();}}; async function
loadUsers(){try{const rows=await
rpc('listarUsuarios',token);$('usersList').replaceChildren();rows.forEach(r=>{const
b=document.createElement('button');b.textContent=r.email+' · '+r.role+' ·
'+r.state;b.onclick=()=>{const
f=$('userForm');f.elements.email.value=r.email;f.elements.role.value=r.role;f.elements.state.value=r.state;};$('usersList').append(b);});}catch(e){errorServidor(e);}}
$('userForm').onsubmit=async e=>{e.preventDefault();const
b=e.currentTarget.querySelector('button');b.disabled=true;try{await
rpc('guardarUsuario',token,Object.fromEntries(new
FormData(e.currentTarget)));await loadUsers();toast('Usuario
guardado');}catch(err){errorServidor(err);}finally{b.disabled=false;}}; function
errorServidor(e){ toast(e.message || 'Error de conexión'); } function
cargarRegistros(){
google.script.run.withSuccessHandler(rows=>{registros=rows;renderDashboard();renderRecords();}).withFailureHandler(e=>{registros=[];renderDashboard();renderRecords();errorServidor(e);}).listarRegistros(token);
} function showView(view){ if(view==='users'&&!admin())return;
if(view==='users')loadUsers();
views.forEach(v=>document.getElementById(v+'View').classList.toggle('active',v===view));
document.querySelectorAll('.nav-item').forEach(btn=>btn.classList.toggle('active',btn.dataset.view===view));
document.querySelector('.sidebar').classList.remove('open');
if(view==='dashboard') renderDashboard(); if(view==='records')
{renderRecords();cargarRegistros();} }
document.querySelectorAll('[data-view]').forEach(el=>el.addEventListener('click',()=>{if(el.dataset.view==='new')resetForm();showView(el.dataset.view);}));
document.getElementById('startRegister').addEventListener('click',()=>{resetForm();showView('new');});
document.getElementById('emptyStart').addEventListener('click',()=>{resetForm();showView('new');});
document.getElementById('recordsNew').addEventListener('click',()=>{resetForm();showView('new');});
document.getElementById('cancelForm').addEventListener('click',()=>showView('dashboard'));
document.getElementById('menuToggle').addEventListener('click',()=>document.querySelector('.sidebar').classList.toggle('open'));
document.getElementById('searchRecords').addEventListener('input',renderRecords);
document.getElementById('registrationForm').addEventListener('submit',e=>{
e.preventDefault(); const data=Object.fromEntries(new
FormData(e.currentTarget).entries()); const form=e.currentTarget; const
button=form.querySelector('[type="submit"]'); button.disabled=true; const
operation=editing?rpc('editarRegistro',token,editing.id,data,editing):rpc('guardarRegistro',token,data);
operation.then(()=>{button.disabled=false;resetForm();toast('Registro
guardado');showView('dashboard');cargarRegistros();}).catch(e=>{button.disabled=false;errorServidor(e);});
}); function renderDashboard(){
document.getElementById('recordCount').textContent=registros.length;
document.getElementById('lastActivity').textContent=registros.length?formatDate(registros[0].createdAt):'—';
const recent=registros.slice(0,4); const
container=document.getElementById('recentList');
if(!recent.length){container.innerHTML=`
<div class="empty-state">
  <div class="empty-icon">▤</div>
  <h3>Aún no tienes registros</h3>
  <p>Cuando crees registros, aparecerán aquí.</p>
  <button class="button outline" id="emptyStartAgain">
    Crear mi primer registro
  </button>
</div>
`;document.getElementById('emptyStartAgain').onclick=()=>{resetForm();showView('new');};return}
container.innerHTML=recent.map(recordRow).join('');
attachRecordActions(container); } function renderRecords(){ const
query=(document.getElementById('searchRecords').value||'').toLowerCase().trim();
const filtered=registros.filter(r=>(r.name+' '+r.documentNumber+'
'+r.email).toLowerCase().includes(query)); const
container=document.getElementById('allRecords');
if(!filtered.length){container.innerHTML=`
<div class="empty-state">
  <h3>
    ${registros.length?'No encontramos coincidencias':'No hay registros
    disponibles'}
  </h3>
  <p>
    ${registros.length?'Intenta con otra búsqueda.':'Agrega un nuevo registro
    para empezar.'}
  </p>
</div>
`;return} container.innerHTML=filtered.map(recordRow).join('');
attachRecordActions(container); } function recordRow(r){ return `
<div class="record-row">
  <div class="record-avatar">
    ${escapeHtml((r.name||'R').charAt(0).toUpperCase())}
  </div>
  <div class="record-meta">
    <strong>${escapeHtml(r.name||'Registro')}</strong
    ><small
      >${escapeHtml(r.documentType||'')} ${escapeHtml(r.documentNumber||'')}
      ${r.email?'· '+escapeHtml(r.email):''}</small
    >
  </div>
  <span class="record-date">${formatDate(r.createdAt)}</span>
  <div class="record-actions">
    <button data-detail="${escapeHtml(r.id)}">Ver</button>${admin()?`<button
      data-edit="${escapeHtml(r.id)}"
    >
      Editar</button
    ><button data-delete="${escapeHtml(r.id)}">Eliminar</button>`:""}
  </div>
</div>
`; } function attachRecordActions(root){
root.querySelectorAll('[data-edit]').forEach(btn=>btn.onclick=()=>{if(!admin())return;const
r=registros.find(x=>x.id===btn.dataset.edit);if(!r)return;resetForm();editing={...r};const
f=$('registrationForm');Object.keys(r).forEach(k=>{if(f.elements.namedItem(k))f.elements.namedItem(k).value=r[k];});$('formTitle').textContent='Editar
registro';showView('new');});
root.querySelectorAll('[data-delete]').forEach(btn=>btn.onclick=()=>{if(confirm('¿Eliminar
este
registro?')){btn.disabled=true;google.script.run.withSuccessHandler(()=>{toast('Registro
eliminado');cargarRegistros();}).withFailureHandler(e=>{btn.disabled=false;errorServidor(e);}).eliminarRegistro(token,btn.dataset.delete);}});
root.querySelectorAll('[data-detail]').forEach(btn=>btn.onclick=()=>{const
r=registros.find(x=>x.id===btn.dataset.detail);if(!r)return;alert(`Nombre:
${r.name}\nDocumento: ${r.documentType} ${r.documentNumber}\nCorreo:
${r.email||'—'}\nTeléfono: ${r.phone||'—'}\nCategoría:
${r.category||'—'}\nDescripción: ${r.description||'—'}`)}) } function
formatDate(date){if(!date)return'—';return new
Date(date).toLocaleDateString('es-CO',{day:'2-digit',month:'short',year:'numeric'})}
function escapeHtml(str){return
String(str).replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]))}
let toastTimer; function toast(message){const
el=document.getElementById('toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2800)}
renderDashboard();
