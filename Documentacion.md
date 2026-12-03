# Gestión Unificada Comuna 19 — Manual técnico y funcional
Versión 3.0 | MVP multiusuario

## 1. Alcance
Aplicación web centralizada para crear, buscar, consultar, editar y eliminar registros y administrar usuarios. Se reutiliza el diseño del MVP anterior. No es una reproducción exacta de Figma. Los usuarios activos consultan todos los registros y crean nuevos; únicamente administradores editan, eliminan y gestionan usuarios. No hay aislamiento por autor.

## 2. Arquitectura
Navegador → index.html (plantilla), style.html (CSS), script.html (JS) → google.script.run → Code.gs → SpreadsheetApp → BD_Gestion_Unificada_Comuna19. MailApp envía códigos de acceso. CacheService conserva códigos y sesiones temporalmente; LockService serializa escrituras. No hay almacenamiento local de datos ni contraseñas. style.css y script.js son fuentes idénticas a sus copias HTML, sin etiquetas envolventes. No ejecutar index.html directamente.

## 3. Instalación
1. Hacer copia de seguridad del spreadsheet y del proyecto Apps Script existente.
2. Abrir BD_Gestion_Unificada_Comuna19 y copiar el ID entre /d/ y /edit de su URL.
3. Extensiones > Apps Script. Copiar Code.gs y configurar SPREADSHEET_ID y ADMIN_EMAIL con el correo real del administrador inicial.
4. Crear tres archivos HTML llamados index, style y script. Pegar respectivamente index.html, style.html y script.html. No agregar etiquetas style/script a los dos auxiliares; index ya las incluye. Guardar.
5. Revisar los encabezados de Registros y Usuarios según sección 4. No renombrar ni reorganizar datos existentes sin respaldo y mapeo. Ejecutar configurarBD_ desde el editor y conceder permisos de Sheets y envío de correo. Si Usuarios ya tiene filas, el administrador inicial debe existir como Administrador / Activo. Si está vacía se agrega automáticamente. Si Registros no existe, se detiene; si existe vacía, se inicializa.
6. Implementar > Nueva implementación > Aplicación web. Ejecutar como Yo (propietario); acceso inicialmente Solo yo para pruebas. Después, para cuentas personales externas, elegir acceso con cuenta Google si está disponible (o Cualquier persona si es imprescindible y se han evaluado riesgos). La autenticación propia sigue siendo obligatoria. No compartir la hoja ni el proyecto con usuarios normales: el acceso directo elude los permisos de la aplicación.
7. Abrir URL /exec, solicitar código, revisar correo y spam, ingresar código. Crear usuarios desde el menú Usuarios. Probar con otra cuenta y ventana privada. Para cambios de código: Gestionar implementaciones > Editar > Nueva versión > Implementar.

## 4. Diccionario de datos
Esquema supuesto, no verificado contra el archivo real. Se exige el número y orden exactos de columnas; se ignoran diferencias de mayúsculas, acentos y espacios exteriores en encabezados. No se sobrescriben encabezados existentes incompatibles.

### Registros
| Columna | Campo | Tipo / regla |
|---|---|---|
| A | id | UUID único, servidor |
| B | createdAt | ISO 8601 UTC, servidor |
| C | name | Texto obligatorio |
| D | documentType | Texto obligatorio |
| E | documentNumber | Texto obligatorio, conserva ceros |
| F | email | Correo opcional |
| G | phone | Texto opcional |
| H | date | Fecha opcional, formulario YYYY-MM-DD |
| I | category | Texto opcional |
| J | description | Texto opcional |

### Usuarios
| Columna | Campo | Regla |
|---|---|---|
| A | ID | UUID |
| B | Correo electronico | Correo único, normalizado |
| C | Rol | Administrador / Usuario |
| D | Estado | Activo / Inactivo |

No hay migración automática. Registros existentes deben tener IDs únicos y fechas compatibles. Las escrituras usan formato texto; editar filas con fórmulas reemplazaría sus valores, por lo que este esquema se destina a datos planos. No hay unicidad por documento.

## 5. Manual de usuario
Acceso: escribir correo, solicitar código, copiar código recibido e ingresar. Inicio: indicadores y registros recientes. Nuevo registro: completar nombre, tipo y número de documento y campos opcionales, guardar. Mis registros: buscar por nombre, documento o correo y pulsar Ver. Administrador: pulsar Editar, modificar campos y guardar; ID y fecha de creación se conservan. Si otra sesión modificó la fila, recargar antes de reintentar. Eliminar solicita confirmación y borra definitivamente. Usuarios: ingresar correo, elegir rol y estado, guardar; pulsar un usuario listado para cargar sus datos. El correo identifica la cuenta: cambiarlo crea otra cuenta; desactivar la anterior si corresponde. Cerrar sesión invalida el token actual.

## 6. Referencia de API
Todas las operaciones de datos requieren token; las administrativas requieren rol vigente Administrador. Errores se devuelven mediante failure handler.
| Función | Contrato |
|---|---|
| doGet / include_ | Plantilla y archivos auxiliares |
| configurarBD_ | Inicialización manual y verificación |
| solicitarCodigo(email) | Solicita código por MailApp; respuesta genérica |
| iniciarSesion(email,code) | Devuelve token y usuario; consume código |
| cerrarSesion(token) | Invalida token |
| listarRegistros(token) | Arreglo de registros |
| guardarRegistro(token,data) | Valida, crea UUID y guarda |
| editarRegistro(token,id,data,original) | Admin; compara versión original, conserva ID y fecha |
| eliminarRegistro(token,id) | Admin; elimina fila por ID |
| listarUsuarios(token) | Admin; lista usuarios |
| guardarUsuario(token,data) | Admin; alta o actualización por correo |
| auth_ / user_ | Verifica sesión y rol/estado vigente |
| sheet_ / rows_ / locate_ | Verifica esquema, lee filas y localiza ID único |
| clean_ / safe_ / write_ | Valida, protege fórmulas y escribe texto |
| locked_ | Serializa operaciones de escritura |

Frontend: rpc encapsula google.script.run en promesas; showView navega; cargarRegistros actualiza datos; renderDashboard/renderRecords muestran datos; attachRecordActions conecta botones; resetForm limpia estado de edición; loadUsers lista cuentas. El rol visible es orientativo: el servidor decide permisos.

## 7. Seguridad y límites
Códigos de 12 caracteres hexadecimales, derivados de UUID; se guarda hash SHA-256, no código en claro. Vencimiento nominal 10 minutos; sesión nominal 60 minutos, token en memoria del navegador. CacheService puede expulsar entradas antes del vencimiento; solicitar otro código o volver a entrar. Limitación básica de correo: 120 segundos por cuenta y contador global de 20 solicitudes por ventana móvil aproximada de una hora; no es una defensa integral contra abuso. No hay límite explícito de intentos de verificación ni auditoría persistente; antes de producción reforzar rate limiting, revisar cuotas MailApp, implementar auditoría y considerar proveedor de identidad gestionado. UUID no ofrece garantía contractual de aleatoriedad criptográfica. No se garantiza seguridad de producción. Las cuentas inactivas se rechazan en cada operación; si se reactivan, una sesión previa aún no vencida podría recuperar acceso. No compartir tokens. El administrador inicial no se puede desactivar o degradar desde la interfaz. Otros administradores tienen los mismos permisos. El propietario de Sheets conserva acceso directo. LockService no protege cambios manuales ni otros proyectos. No hay recuperación automática de borrados, paginación ni registro de autor. Probar con datos ficticios; aplicar Ley 1581 de 2012, minimización, autorización, retención y controles institucionales antes de tratar datos reales.

## 8. Plan de pruebas (pendiente en entorno real)
| Caso | Resultado esperado |
|---|---|
| Correo no registrado o inactivo | No recibe código |
| Código erróneo, vencido o reutilizado | Acceso denegado |
| Usuario activo | Puede crear, consultar y buscar |
| Usuario llama editarRegistro directamente | Servidor rechaza |
| Usuario llama eliminarRegistro o guardarUsuario | Servidor rechaza |
| Admin edita | Cambios guardados; ID y fecha intactos |
| Dos administradores editan misma versión | Segunda edición rechazada |
| Usuario desactivado durante sesión | Siguiente operación rechazada |
| Intento de degradar administrador inicial | Rechazado |
| Encabezados incompatibles | Error sin sobrescribir |
| Dos altas simultáneas | Filas independientes |
| Cerrar sesión / vencimiento | Token rechazado |
| Datos con HTML o fórmulas | Texto escapado / no ejecutado |

## 9. Solución de problemas
Código no llega: comprobar Usuarios, estado, correo, spam, permisos y cuotas MailApp; esperar dos minutos antes de repetir. Acceso denegado: iniciar sesión nuevamente y comprobar rol. Encabezados incompatibles: comparar sección 4 con hoja real; adaptar mapeo sin destruir datos. google.script.run indefinido: abrir URL /exec, no archivo local. Cambios no aparecen: publicar nueva versión. Conflicto de edición: volver a listado, recargar y revisar cambios. No usar URL /dev para terceros.

## 10. Flujograma y mantenimiento
Abrir flujograma.drawio en https://app.diagrams.net mediante Archivo > Abrir desde > Dispositivo. El XML es editable. Mantener sincronizados style.css/style.html y script.js/script.html. Realizar copias de seguridad, pruebas de regresión y revisión de permisos antes de cada publicación. Se verificó sintaxis JS/GS y XML; no se ejecutó en Apps Script ni se comprobó apertura en Draw.io. Pendiente validar esquema real, entrega de correo, despliegue y pruebas de seguridad.
