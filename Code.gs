const SPREADSHEET_ID = "1mRkPz5W1dNV9E4Va7i8WqlbtxOk3PBaBleucRCB9cUQ";
const ADMIN_EMAIL = "gabrielborrero@gmail.com";

const HEADERS = ['id','createdAt','name','documentType','documentNumber','email','phone','date','category','description'];
const USERS = ['ID','Correo electronico','Rol','Estado'];
function doGet(){return HtmlService.createTemplateFromFile('index').evaluate().setTitle('Gestión Comuna 19');}
function include_(name){return HtmlService.createHtmlOutputFromFile(name).getContent();}
function norm_(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();}
function sheet_(name,headers){const s=SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(name);if(!s)throw Error('Falta pestaña '+name);if(s.getLastColumn()!==headers.length||headers.some((h,i)=>norm_(s.getRange(1,i+1).getDisplayValue())!==norm_(h)))throw Error('Encabezados incompatibles: '+name);return s;}
function rows_(s){return s.getLastRow()<2?[]:s.getRange(2,1,s.getLastRow()-1,s.getLastColumn()).getDisplayValues();}
function users_(){return rows_(sheet_('Usuarios',USERS));}
function user_(email){const matches=users_().filter(r=>norm_(r[1])===norm_(email));if(matches.length!==1)return null;const r=matches[0];const role=norm_(r[2]);return norm_(r[3])==='activo'&&['administrador','usuario'].includes(role)?{email:norm_(r[1]),role}:null;}
function locked_(fn){const l=LockService.getScriptLock();l.waitLock(10000);try{return fn();}finally{l.releaseLock();}}
function secret_(){return Utilities.getUuid().replace(/-/g,'')+Utilities.getUuid().replace(/-/g,'');}
function hash_(s){return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,s).map(b=>('0'+(b&255).toString(16)).slice(-2)).join('');}
function cache_(){return CacheService.getScriptCache();}
function solicitarCodigo(email){email=norm_(email);if(email.length>254||!/^\S+@\S+\.\S+$/.test(email))return true;return locked_(()=>{const c=cache_(),key=hash_(email);if(c.get('rate:'+key)||!user_(email))return true;const total=Number(c.get('mailcount')||0);if(total>=20)return true;c.put('mailcount',String(total+1),3600);c.put('rate:'+key,'1',120);const code=secret_().slice(0,12);c.put('otp:'+key,hash_(code),600);MailApp.sendEmail(email,'Código de acceso Comuna 19','Código de un solo uso: '+code+'\nVence en 10 minutos. No lo compartas.');return true;});}
function iniciarSesion(email,code){return locked_(()=>{email=norm_(email);const c=cache_(),key=hash_(email),stored=c.get('otp:'+key);if(!stored||stored!==hash_(String(code||'').trim())||!user_(email))throw Error('Código inválido o vencido.');c.remove('otp:'+key);const token=secret_();c.put('session:'+hash_(token),email,3600);return {token,user:user_(email)};});}
function auth_(token,admin){const email=cache_().get('session:'+hash_(String(token||'')));const u=email&&user_(email);if(!u||admin&&u.role!=='administrador')throw Error('Acceso denegado o sesión vencida.');return u;}
function cerrarSesion(token){cache_().remove('session:'+hash_(String(token||'')));return true;}
function configurarBD_(){const ss=SpreadsheetApp.openById(SPREADSHEET_ID);const r=ss.getSheetByName('Registros');if(!r)throw Error('Falta Registros');if(!r.getLastRow())r.appendRow(HEADERS);sheet_('Registros',HEADERS);if(!/^\S+@\S+\.\S+$/.test(ADMIN_EMAIL))throw Error('Configura ADMIN_EMAIL');let u=ss.getSheetByName('Usuarios');if(!u)u=ss.insertSheet('Usuarios');if(!u.getLastRow())u.appendRow(USERS);sheet_('Usuarios',USERS);if(!users_().length)u.appendRow([Utilities.getUuid(),norm_(ADMIN_EMAIL),'Administrador','Activo']);if(!user_(ADMIN_EMAIL)||user_(ADMIN_EMAIL).role!=='administrador')throw Error('Verifica administrador inicial en Usuarios');}
function records_(){return sheet_('Registros',HEADERS);}
function listarRegistros(token){auth_(token,false);return rows_(records_()).filter(r=>r[0]).reverse().map(r=>Object.fromEntries(HEADERS.map((h,i)=>[h,r[i]])));}
function clean_(data){const r=Object.fromEntries(HEADERS.slice(2).map(k=>[k,String((data||{})[k]||'').trim()]));if(!r.name||!r.documentType||!r.documentNumber)throw Error('Campos obligatorios');if(r.email&&!/^\S+@\S+\.\S+$/.test(r.email))throw Error('Correo inválido');if(Object.values(r).some(v=>v.length>5000))throw Error('Campo demasiado largo');return r;}
function safe_(v){return /^[=+\-@]/.test(v)?"'"+v:v;}
function write_(s,row,values){s.getRange(row,1,1,values.length).setNumberFormat('@').setValues([values.map(safe_)]);SpreadsheetApp.flush();}
function guardarRegistro(token,data){return locked_(()=>{auth_(token,false);const s=records_(),r=clean_(data);write_(s,s.getLastRow()+1,[Utilities.getUuid(),new Date().toISOString(),...HEADERS.slice(2).map(k=>r[k])]);return true;});}
function locate_(s,id){const a=rows_(s),matches=a.map((r,i)=>r[0]===String(id)?i:-1).filter(i=>i>=0);if(matches.length!==1)throw Error('ID inexistente o duplicado');return {row:matches[0]+2,data:a[matches[0]]};}
function editarRegistro(token,id,data,original){return locked_(()=>{auth_(token,true);const s=records_(),p=locate_(s,id),r=clean_(data);if(HEADERS.some((k,i)=>String((original||{})[k])!==p.data[i]))throw Error('Registro modificado por otro usuario; recarga.');write_(s,p.row,[p.data[0],p.data[1],...HEADERS.slice(2).map(k=>r[k])]);return true;});}
function eliminarRegistro(token,id){return locked_(()=>{auth_(token,true);const s=records_();s.deleteRow(locate_(s,id).row);SpreadsheetApp.flush();return true;});}
function listarUsuarios(token){auth_(token,true);return users_().map(r=>({id:r[0],email:r[1],role:r[2],state:r[3]}));}
function guardarUsuario(token,data){return locked_(()=>{auth_(token,true);const s=sheet_('Usuarios',USERS),email=norm_(data.email),role=norm_(data.role),state=norm_(data.state);if(!/^\S+@\S+\.\S+$/.test(email)||!['administrador','usuario'].includes(role)||!['activo','inactivo'].includes(state))throw Error('Usuario inválido');if(email===norm_(ADMIN_EMAIL)&&(role!=='administrador'||state!=='activo'))throw Error('No se puede desactivar el administrador inicial');const a=rows_(s),m=a.map((r,i)=>norm_(r[1])===email?i:-1).filter(i=>i>=0);if(m.length>1)throw Error('Correo duplicado');const i=m[0];write_(s,i===undefined?s.getLastRow()+1:i+2,[i===undefined?Utilities.getUuid():a[i][0],email,role==='administrador'?'Administrador':'Usuario',state==='activo'?'Activo':'Inactivo']);return true;});}

function inicializarBaseDatos() {
  configurarBD_();
}
