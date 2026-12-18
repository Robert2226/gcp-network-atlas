/**
 * Yosemite Christmas Trip Tracker v4 — Google Apps Script Backend
 *
 * Connected Sheet: Yosemite Day Trip Tracker (Prototype)
 * Sheet ID: 13GRVZtrbhZy2dPwL6ssgmLU4457joX9BIVS7ku1A2nc
 *
 * Endpoints:
 *   GET                -> Serves self-contained Index.html Web App
 *   GET ?format=json   -> Returns { updatedAt, tripDate, departure, photoAlbumUrl, items, comments } as JSON
 *
 * Client-callable functions (via google.script.run):
 *   getAllData()               -> { items, comments, photoAlbumUrl }
 *   getPlan()                  -> List of itinerary cards
 *   savePlanItem(item)         -> Add or update an itinerary row; returns updated items
 *   deletePlanItem(rowNumber)  -> Delete an itinerary row; returns updated items
 *   getComments()              -> List of free-form comments
 *   saveComment(comment)       -> Add or update a comment row; returns updated comments
 *   deleteComment(rowNumber)   -> Delete a comment row; returns updated comments
 */

const SPREADSHEET_ID = '13GRVZtrbhZy2dPwL6ssgmLU4457joX9BIVS7ku1A2nc';
const ITINERARY_SHEET = 'Itinerary';
const ITINERARY_HEADERS = ['Time', 'What to Do', 'Why It Will Be Fun', 'Added By'];

const COMMENTS_SHEET = 'Comments';
const COMMENTS_HEADERS = ['Date', 'Name', 'Comment'];

const TRIP_INFO_SHEET = 'Trip Info';

function doGet(e) {
  const params = (e && e.parameter) || {};
  if (params.format === 'json') {
    const payload = {
      updatedAt: new Date().toISOString(),
      tripDate: '2026-12-30T05:30:00-08:00',
      departure: 'Ripon, CA',
      photoAlbumUrl: getSharedAlbumUrl_(),
      items: getPlan(),
      comments: getComments()
    };
    return ContentService
      .createTextOutput(JSON.stringify(payload))
      .setMimeType(ContentService.MimeType.JSON);
  }

  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Yosemite Winter Escape')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function getAllData() {
  return {
    items: getPlan(),
    comments: getComments(),
    photoAlbumUrl: getSharedAlbumUrl_()
  };
}

/**
 * Returns the target Spreadsheet — prefers the bound sheet, falls back to ID.
 */
function getSpreadsheet_() {
  try {
    const active = SpreadsheetApp.getActiveSpreadsheet();
    if (active) return active;
  } catch (err) {
    // Standalone script fallback
  }
  return SpreadsheetApp.openById(SPREADSHEET_ID);
}

/**
 * Reads the "Shared Photo Album" URL from the "Trip Info" tab.
 * Returns a valid https:// (or http://) URL string, or '' if still a placeholder.
 */
function getSharedAlbumUrl_() {
  try {
    const ss = getSpreadsheet_();
    const sh = ss.getSheetByName(TRIP_INFO_SHEET);
    if (!sh) return '';

    const values = sh.getDataRange().getDisplayValues();
    for (let i = 0; i < values.length; i++) {
      const field = String(values[i][0] || '').trim().toLowerCase();
      if (field === 'shared photo album' || field === 'photo album' || field === 'trip photos') {
        const rawVal = String(values[i][1] || '').trim();
        if (/^https?:\/\/\S+/i.test(rawVal)) {
          return rawVal;
        }
        return '';
      }
    }
  } catch (err) {
    return '';
  }
  return '';
}

/* ===========================
 * ITINERARY (Ideas Board)
 * =========================== */
function getItinerarySheetAndMap_() {
  const ss = getSpreadsheet_();
  let sh = ss.getSheetByName(ITINERARY_SHEET);
  if (!sh) {
    sh = ss.insertSheet(ITINERARY_SHEET);
    sh.getRange(1, 1, 1, ITINERARY_HEADERS.length).setValues([ITINERARY_HEADERS]);
  }

  const lastCol = Math.max(sh.getLastColumn(), ITINERARY_HEADERS.length);
  const rawHeaders = sh.getRange(1, 1, 1, lastCol).getDisplayValues()[0]
    .map(h => String(h || '').trim());

  const findCol = (candidates, fallbackIdx) => {
    const idx = rawHeaders.findIndex(h =>
      candidates.some(c => h.toLowerCase() === c.toLowerCase())
    );
    return idx >= 0 ? idx : fallbackIdx;
  };

  return {
    sheet: sh,
    lastCol: lastCol,
    colMap: {
      time: findCol(['Time', 'When'], 0),
      title: findCol(['What to Do', 'Stop Name', 'Activity', 'Idea'], 1),
      why: findCol(['Why It Will Be Fun', 'Why Fun', 'Notes', 'Description'], 2),
      addedBy: findCol(['Added By', 'Name', 'Who'], 3)
    }
  };
}

function getPlan() {
  const { sheet, lastCol, colMap } = getItinerarySheetAndMap_();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];

  const values = sheet.getRange(2, 1, lastRow - 1, lastCol).getDisplayValues();
  const items = [];

  values.forEach((row, idx) => {
    const time = String(row[colMap.time] || '').trim();
    const title = String(row[colMap.title] || '').trim();
    const why = String(row[colMap.why] || '').trim();
    const addedBy = String(row[colMap.addedBy] || '').trim();
    if (!title && !why) return;

    items.push({
      rowNumber: idx + 2,
      time: time,
      title: title,
      why: why,
      addedBy: addedBy || 'Family'
    });
  });

  return items;
}

function savePlanItem(item) {
  if (!item || typeof item !== 'object') {
    throw new Error('Missing item details.');
  }

  const time = String(item.time || '').trim();
  const title = String(item.title || '').trim();
  const why = String(item.why || '').trim();
  const addedBy = String(item.addedBy || 'Family').trim() || 'Family';

  if (!title) {
    throw new Error('Please tell us what you want to do.');
  }

  const { sheet, lastCol, colMap } = getItinerarySheetAndMap_();
  const rowNum = Number(item.rowNumber);

  if (rowNum && rowNum >= 2 && rowNum <= sheet.getLastRow()) {
    const existing = sheet.getRange(rowNum, 1, 1, lastCol).getValues()[0];
    existing[colMap.time] = time;
    existing[colMap.title] = title;
    existing[colMap.why] = why;
    existing[colMap.addedBy] = addedBy;
    sheet.getRange(rowNum, 1, 1, lastCol).setValues([existing]);
  } else {
    const newRow = new Array(lastCol).fill('');
    newRow[colMap.time] = time;
    newRow[colMap.title] = title;
    newRow[colMap.why] = why;
    newRow[colMap.addedBy] = addedBy;
    sheet.appendRow(newRow);
  }

  return getPlan();
}

function deletePlanItem(rowNumber) {
  const rowNum = Number(rowNumber);
  const { sheet } = getItinerarySheetAndMap_();
  if (!rowNum || rowNum < 2 || rowNum > sheet.getLastRow()) {
    throw new Error('Could not find that idea to delete.');
  }
  sheet.deleteRow(rowNum);
  return getPlan();
}

/* ===========================
 * COMMENTS (Free-form Notes)
 * =========================== */
function getCommentsSheetAndMap_() {
  const ss = getSpreadsheet_();
  let sh = ss.getSheetByName(COMMENTS_SHEET);
  if (!sh) {
    sh = ss.insertSheet(COMMENTS_SHEET);
    sh.getRange(1, 1, 1, COMMENTS_HEADERS.length).setValues([COMMENTS_HEADERS]);
  }

  const lastCol = Math.max(sh.getLastColumn(), COMMENTS_HEADERS.length);
  const rawHeaders = sh.getRange(1, 1, 1, lastCol).getDisplayValues()[0]
    .map(h => String(h || '').trim());

  const findCol = (candidates, fallbackIdx) => {
    const idx = rawHeaders.findIndex(h =>
      candidates.some(c => h.toLowerCase() === c.toLowerCase())
    );
    return idx >= 0 ? idx : fallbackIdx;
  };

  return {
    sheet: sh,
    lastCol: lastCol,
    colMap: {
      date: findCol(['Date', 'When', 'Date Added'], 0),
      name: findCol(['Name', 'Who', 'Added By'], 1),
      text: findCol(['Comment', 'Note', 'Text', 'Message'], 2)
    }
  };
}

function getComments() {
  const { sheet, lastCol, colMap } = getCommentsSheetAndMap_();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];

  const values = sheet.getRange(2, 1, lastRow - 1, lastCol).getDisplayValues();
  const comments = [];

  values.forEach((row, idx) => {
    const date = String(row[colMap.date] || '').trim();
    const name = String(row[colMap.name] || '').trim();
    const text = String(row[colMap.text] || '').trim();
    if (!text) return;

    comments.push({
      rowNumber: idx + 2,
      date: date,
      name: name || 'Family',
      text: text
    });
  });

  return comments;
}

function saveComment(comment) {
  if (!comment || typeof comment !== 'object') {
    throw new Error('Missing comment details.');
  }

  const name = String(comment.name || 'Family').trim() || 'Family';
  const text = String(comment.text || '').trim();
  if (!text) {
    throw new Error('Please write a comment before saving.');
  }

  const { sheet, lastCol, colMap } = getCommentsSheetAndMap_();
  const rowNum = Number(comment.rowNumber);
  const today = Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'America/Los_Angeles', 'yyyy-MM-dd');

  if (rowNum && rowNum >= 2 && rowNum <= sheet.getLastRow()) {
    const existing = sheet.getRange(rowNum, 1, 1, lastCol).getValues()[0];
    if (!existing[colMap.date]) existing[colMap.date] = today;
    existing[colMap.name] = name;
    existing[colMap.text] = text;
    sheet.getRange(rowNum, 1, 1, lastCol).setValues([existing]);
  } else {
    const newRow = new Array(lastCol).fill('');
    newRow[colMap.date] = today;
    newRow[colMap.name] = name;
    newRow[colMap.text] = text;
    sheet.appendRow(newRow);
  }

  return getComments();
}

function deleteComment(rowNumber) {
  const rowNum = Number(rowNumber);
  const { sheet } = getCommentsSheetAndMap_();
  if (!rowNum || rowNum < 2 || rowNum > sheet.getLastRow()) {
    throw new Error('Could not find that comment to delete.');
  }
  sheet.deleteRow(rowNum);
  return getComments();
}
