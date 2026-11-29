// RADAR 60 — servicio de datos (Google Apps Script vinculado a la planilla)
// Hojas: "reportes" y "comentarios". Para ocultar una fila, poner FALSE en la columna "visible".

var HOJAS = {
  reportes: ['id', 'fecha', 'lat', 'lng', 'lugar', 'residuos', 'tamano', 'quema', 'observaciones', 'autor', 'visible', 'foto'],
  comentarios: ['id', 'fecha', 'reporte_id', 'autor', 'texto', 'visible']
};
var LUGARES = ['Baldío', 'Esquina', 'Banquina', 'Canal', 'Plaza o espacio verde', 'Otro'];
var RESIDUOS = ['Domiciliario', 'Plásticos', 'Poda', 'Escombros', 'Otro'];
var TAMANOS = ['Pequeño (<1 m²)', 'Mediano (1–10 m²)', 'Grande (>10 m²)'];

function hoja_(nombre) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var h = ss.getSheetByName(nombre);
  if (!h) {
    h = ss.insertSheet(nombre);
    h.appendRow(HOJAS[nombre]);
    h.setFrozenRows(1);
  }
  var enc = HOJAS[nombre];
  if (h.getLastColumn() < enc.length) h.getRange(1, 1, 1, enc.length).setValues([enc]);
  return h;
}

function filas_(nombre) {
  var datos = hoja_(nombre).getDataRange().getValues();
  var enc = datos.shift();
  return datos.map(function (f) {
    var o = {};
    enc.forEach(function (k, i) { o[k] = f[i]; });
    return o;
  }).filter(function (o) { return o.visible !== false && String(o.visible).toUpperCase() !== 'FALSE'; });
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function texto_(v, max) {
  return String(v == null ? '' : v).replace(/[<>]/g, '').trim().slice(0, max);
}

function carpetaFotos_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('CARPETA_FOTOS');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var c = DriveApp.createFolder('RADAR 60 - Fotos');
  props.setProperty('CARPETA_FOTOS', c.getId());
  return c;
}

function guardarFoto_(dataUrl, nombre) {
  var m = /^data:image\/jpeg;base64,([A-Za-z0-9+\/=]+)$/.exec(String(dataUrl || ''));
  if (!m || m[1].length > 3500000) return '';
  var blob = Utilities.newBlob(Utilities.base64Decode(m[1]), 'image/jpeg', nombre + '.jpg');
  var f = carpetaFotos_().createFile(blob);
  f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return f.getId();
}

// Ejecutar una vez desde el editor para autorizar el acceso a Google Drive.
function autorizarDrive() {
  Logger.log('Carpeta de fotos: ' + carpetaFotos_().getUrl());
}

function doGet() {
  var reportes = filas_('reportes').map(function (r) {
    return { id: r.id, fecha: r.fecha, lat: Number(r.lat), lng: Number(r.lng), lugar: r.lugar,
      residuos: String(r.residuos).split('|').filter(String), tamano: r.tamano, quema: r.quema === true || r.quema === 'TRUE',
      observaciones: r.observaciones, autor: r.autor, foto: r.foto || '' };
  });
  var comentarios = filas_('comentarios').map(function (c) {
    return { id: c.id, fecha: c.fecha, reporte_id: c.reporte_id, autor: c.autor, texto: c.texto };
  });
  return json_({ ok: true, reportes: reportes, comentarios: comentarios });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var d = JSON.parse(e.postData.contents || '{}');
    var ahora = new Date();
    if (d.tipo === 'reporte') {
      var lat = Number(d.lat), lng = Number(d.lng);
      if (!(lat < -24.0 && lat > -24.45 && lng < -64.6 && lng > -65.1)) return json_({ ok: false, error: 'La ubicación queda fuera de San Pedro de Jujuy.' });
      var lugar = LUGARES.indexOf(d.lugar) >= 0 ? d.lugar : 'Otro';
      var residuos = (d.residuos || []).filter(function (r) { return RESIDUOS.indexOf(r) >= 0; });
      if (!residuos.length) return json_({ ok: false, error: 'Elegí al menos un tipo de residuo.' });
      var tamano = TAMANOS.indexOf(d.tamano) >= 0 ? d.tamano : TAMANOS[0];
      var h = hoja_('reportes');
      var id = 'R60-' + Utilities.formatDate(ahora, 'America/Argentina/Jujuy', 'yyMMdd') + '-' + ('000' + h.getLastRow()).slice(-3);
      var foto = '';
      if (d.foto) { try { foto = guardarFoto_(d.foto, id); } catch (errFoto) { foto = ''; } }
      h.appendRow([id, ahora, lat, lng, lugar, residuos.join('|'), tamano, d.quema === true, texto_(d.observaciones, 300), texto_(d.autor, 40), true, foto]);
      return json_({ ok: true, id: id });
    }
    if (d.tipo === 'comentario') {
      var t = texto_(d.texto, 400);
      if (t.length < 3) return json_({ ok: false, error: 'El comentario está vacío.' });
      var hc = hoja_('comentarios');
      var idc = 'C-' + hc.getLastRow();
      hc.appendRow([idc, ahora, texto_(d.reporte_id, 30) || 'general', texto_(d.autor, 40), t, true]);
      return json_({ ok: true, id: idc });
    }
    return json_({ ok: false, error: 'Pedido no reconocido.' });
  } catch (err) {
    return json_({ ok: false, error: 'No se pudo guardar. Probá de nuevo.' });
  } finally {
    lock.releaseLock();
  }
}
