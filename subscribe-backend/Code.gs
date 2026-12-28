/**
 * Tech Hot Topics Feed — subscribe backend (Google Apps Script).
 *
 * Own code, running on the arnavsharma.muse@gmail.com Google account.
 * The feed site's sticky Subscribe form POSTs here; signups are stored in
 * a Google Sheet this script creates ("Tech Hot Topics Subscribers").
 * Muse's hourly job reads the list back with the shared secret and sends
 * each subscriber the daily edition at their chosen local time.
 *
 * Endpoints:
 *   POST {email, delivery_time:"HH:MM", timezone:"IANA name", honey:""}
 *        -> {ok:true}            (subscribe / update preferences)
 *   POST {action:"unsubscribe", email, key:SECRET}
 *        -> {ok:true, removed:n}
 *   GET  ?key=SECRET             -> {ok:true, subscribers:[...]}
 *
 * Deploy: Web app, Execute as "Me", Who has access "Anyone".
 * Replace __SECRET__ with a long random string before deploying; keep the
 * real value out of any public repo.
 */

var SECRET = '__SECRET__';
var SHEET_NAME = 'Subscribers';
var HEADERS = ['email', 'delivery_time', 'timezone', 'subscribed_at', 'updated_at'];

function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getSheet() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('SPREADSHEET_ID');
  var ss = null;
  if (id) {
    try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; }
  }
  if (!ss) {
    ss = SpreadsheetApp.create('Tech Hot Topics Subscribers');
    props.setProperty('SPREADSHEET_ID', ss.getId());
  }
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(HEADERS);
  }
  return sheet;
}

function validEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 254;
}
function validTime(t) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
}
function validTimezone(tz) {
  return tz === 'UTC' || /^[A-Za-z_]+(\/[A-Za-z_+-]+)+$/.test(tz);
}

function doPost(e) {
  var data = {};
  try { data = JSON.parse(e.postData.contents || '{}'); } catch (err) {
    return jsonOut({ ok: false, error: 'bad json' });
  }
  if (data.honey) return jsonOut({ ok: true }); // bot trap: pretend success

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sheet = getSheet();
    var rows = sheet.getDataRange().getValues();

    if (data.action === 'unsubscribe') {
      if (data.key !== SECRET) return jsonOut({ ok: false, error: 'unauthorized' });
      var target = String(data.email || '').trim().toLowerCase();
      var removed = 0;
      for (var i = rows.length - 1; i >= 1; i--) {
        if (String(rows[i][0]).toLowerCase() === target) {
          sheet.deleteRow(i + 1);
          removed++;
        }
      }
      return jsonOut({ ok: true, removed: removed });
    }

    var email = String(data.email || '').trim().toLowerCase();
    var time = String(data.delivery_time || '').trim();
    var tz = String(data.timezone || '').trim();
    if (!validEmail(email)) return jsonOut({ ok: false, error: 'invalid email' });
    if (!validTime(time)) return jsonOut({ ok: false, error: 'invalid delivery_time' });
    if (!validTimezone(tz)) return jsonOut({ ok: false, error: 'invalid timezone' });

    var now = new Date().toISOString();
    for (var r = 1; r < rows.length; r++) {
      if (String(rows[r][0]).toLowerCase() === email) {
        // Plain-text format first, or Sheets converts "09:00" to a time value.
        sheet.getRange(r + 1, 2).setNumberFormat('@').setValue(time);
        sheet.getRange(r + 1, 3).setValue(tz);
        sheet.getRange(r + 1, 5).setValue(now);
        return jsonOut({ ok: true, updated: true });
      }
    }
    if (rows.length > 5000) return jsonOut({ ok: false, error: 'list full' });
    sheet.appendRow([email, time, tz, now, now]);
    sheet.getRange(sheet.getLastRow(), 2).setNumberFormat('@').setValue(time);
    return jsonOut({ ok: true, updated: false });
  } finally {
    lock.releaseLock();
  }
}

function doGet(e) {
  if (!e.parameter || e.parameter.key !== SECRET) {
    return jsonOut({ ok: false, error: 'unauthorized' });
  }
  var sheet = getSheet();
  var rows = sheet.getDataRange().getValues();
  var subscribers = [];
  for (var i = 1; i < rows.length; i++) {
    subscribers.push({
      email: rows[i][0],
      delivery_time: rows[i][1],
      timezone: rows[i][2],
      subscribed_at: rows[i][3],
      updated_at: rows[i][4]
    });
  }
  return jsonOut({ ok: true, subscribers: subscribers });
}
