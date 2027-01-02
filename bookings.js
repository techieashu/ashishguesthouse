// =========================================================
// bookings.js — Check-ins, Reports, Forms, Edit & Cancel
// =========================================================

/* PARSE BOOKING NOTE */
function parseBookingNote(note) {
  var raw = String(note || "").trim();
  var res = { name: raw, paid: "", due: "", total: "", phone: "", isOnline: false };
  if (!raw) return res;

  var phMatch = raw.match(/\|\s*Ph:\s*([\d\s+\-]+)/i);
  if (phMatch) {
    res.phone = cleanPhoneNumber(phMatch[1]);
    raw = raw.replace(phMatch[0], "").trim();
    res.name = raw;
  }

  if (/mmt|agoda|online|booking\.com|goibibo|airbnb|upi|razorpay|gpay|paytm|phonepe/i.test(raw)) {
    res.isOnline = true;
  }

  var advMatch = raw.match(/^(.*?)\s*\(\s*₹?([\d,]+)\s*-\s*Adv\s*₹?([\d,]+)\s*(?:pending|paid)?\s*\)/i);
  if (advMatch) {
    res.name = advMatch[1].trim() || "Guest";
    res.total = advMatch[2].replace(/,/g, "");
    var tot = parseFloat(res.total);
    var adv = parseFloat(advMatch[3].replace(/,/g, ""));
    if (!isNaN(tot) && tot > 0) {
      var pVal = !isNaN(adv) && adv > 0 ? adv : Math.round(tot * 0.5);
      res.paid = String(pVal);
      res.due = String(Math.max(0, tot - pVal));
    }
    res.isOnline = true;
    return res;
  }

  var parenPrice = raw.match(/^(.*?)\s*\(\s*₹?([\d,]+)\s*\)/);
  if (parenPrice) {
    res.name = parenPrice[1].trim() || "Guest";
    res.total = parenPrice[2].replace(/,/g, "");
    return res;
  }

  var paidMatch = raw.match(/([\d,]+)\s*P\b/i);
  var dueMatch = raw.match(/([\d,]+)\s*(?:D|Due)\b/i);
  if (paidMatch) {
    res.paid = paidMatch[1].replace(/,/g, "");
    res.isOnline = true;
  }
  if (dueMatch) res.due = dueMatch[1].replace(/,/g, "");
  if (paidMatch || dueMatch) {
    var totVal = parseFloat(res.paid || 0) + parseFloat(res.due || 0);
    if (totVal > 0) res.total = String(totVal);
    res.name = raw
      .replace(/[\d,]+\s*P\b/gi, "")
      .replace(/[\d,]+\s*(?:D|Due)\b/gi, "")
      .replace(/\s+/g, " ")
      .trim() || "Guest";
    return res;
  }

  if (!res.phone && /kunal|ketan/i.test(res.name)) res.phone = "7698796829";
  return res;
}

/* GROUP MULTI-DAY & MULTI-ROOM BOOKINGS BY GUEST NAME (#1 & #10 FIX) */
function groupBookingsByGuest(datesList) {
  var blocks = loadBookings();
  var groups = {};
  for (var dIdx = 0; dIdx < datesList.length; dIdx++) {
    var dt = datesList[dIdx];
    var dayMap = {};
    if (SEED_BOOKINGS[dt]) { for (var sk in SEED_BOOKINGS[dt]) dayMap[sk] = SEED_BOOKINGS[dt][sk]; }
    if (blocks[dt]) { for (var bk in blocks[dt]) dayMap[bk] = blocks[dt][bk]; }

    for (var roomId in dayMap) {
      var note = dayMap[roomId];
      if (!note) continue;
      var parsed = parseBookingNote(note);
      var cleanKey = (parsed.name || "Guest").toLowerCase().replace(/\s+/g, " ").trim();
      if (!groups[cleanKey]) {
        groups[cleanKey] = {
          key: cleanKey,
          name: parsed.name || "Guest",
          phone: parsed.phone || "",
          roomIds: [],
          dates: [],
          maxPaid: 0,
          maxDue: 0,
          maxTotal: 0,
          isOnline: false,
          rawNote: note
        };
      }
      var g = groups[cleanKey];
      if (g.roomIds.indexOf(roomId) === -1) g.roomIds.push(roomId);
      if (g.dates.indexOf(dt) === -1) g.dates.push(dt);
      if (!g.phone && parsed.phone) g.phone = parsed.phone;
      if (parsed.isOnline) g.isOnline = true;
      var p = parseFloat(parsed.paid || 0);
      var d = parseFloat(parsed.due || 0);
      var t = parseFloat(parsed.total || 0);
      if (p > g.maxPaid) g.maxPaid = p;
      if (d > g.maxDue) g.maxDue = d;
      if (t > g.maxTotal) g.maxTotal = t;
    }
  }

  var result = [];
  for (var k in groups) {
    var item = groups[k];
    item.roomIds.sort();
    item.dates.sort();
    item.checkIn = item.dates[0];
    item.checkOut = addDays(item.dates[item.dates.length - 1], 1);
    item.roomLabels = item.roomIds.map(function(id) { return id.replace("-", " "); }).join(", ");
    if (item.maxTotal === 0 && (item.maxPaid > 0 || item.maxDue > 0)) {
      item.maxTotal = item.maxPaid + item.maxDue;
    } else if (item.maxPaid > 0 && item.maxDue > 0 && item.maxTotal < item.maxPaid + item.maxDue) {
      item.maxTotal = item.maxPaid + item.maxDue;
    }
    if (!item.phone && /kunal|ketan/i.test(item.name)) item.phone = "7698796829";
    result.push(item);
  }
  result.sort(function(a, b) {
    if (a.checkIn !== b.checkIn) return b.checkIn.localeCompare(a.checkIn);
    return a.name.localeCompare(b.name);
  });
  return result;
}


/* STAFF & ADMIN CHECK-INS (COMPRESSED 2–3 COLUMN GRID + SEARCH) */
function setCheckinsDay(day) {
  currentCheckinsDay = day;
  var ids = ["ciYesterday", "ciToday", "ciTomorrow"];
  for (var i = 0; i < ids.length; i++) {
    var el = document.getElementById(ids[i]);
    if (el) el.classList.remove("active");
  }
  if (day === "yesterday") document.getElementById("ciYesterday").classList.add("active");
  if (day === "today") document.getElementById("ciToday").classList.add("active");
  if (day === "tomorrow") document.getElementById("ciTomorrow").classList.add("active");
  renderTodayCheckins();
}

function renderTodayCheckins() {
  var baseDate = formatDateISO(new Date());
  var targetDate = baseDate;
  var headingText = "Today's Check-ins";
  if (currentCheckinsDay === "yesterday") { targetDate = addDays(baseDate, -1); headingText = "Yesterday's Check-ins"; }
  else if (currentCheckinsDay === "tomorrow") { targetDate = addDays(baseDate, 1); headingText = "Tomorrow's Check-ins"; }

  var headingEl = document.getElementById("checkinsHeading");
  var dateEl = document.getElementById("todayCheckinsDate");
  var countEl = document.getElementById("todayCheckinsCount");
  var listEl = document.getElementById("todayCheckinsList");
  if (!listEl) return;

  if (headingEl) headingEl.textContent = headingText;
  if (dateEl) dateEl.textContent = "Date: " + targetDate;

  var q = (document.getElementById("checkinsSearchInput") && document.getElementById("checkinsSearchInput").value || "").toLowerCase().trim();
  var groups = groupBookingsByGuest([targetDate]).filter(function(g) {
    if (!q) return true;
    return (g.name.toLowerCase().indexOf(q) !== -1 || g.roomLabels.toLowerCase().indexOf(q) !== -1 || g.phone.indexOf(q) !== -1);
  });
  // Prioritise Udaipole (UP) check-ins first
  groups.sort(function(a, b) {
    var aUP = a.roomIds.some(function(id) { return id.indexOf("UP") === 0; });
    var bUP = b.roomIds.some(function(id) { return id.indexOf("UP") === 0; });
    if (aUP === bUP) return a.name.localeCompare(b.name);
    return aUP ? -1 : 1;
  });

  if (countEl) countEl.textContent = groups.length + " Guest" + (groups.length === 1 ? "" : "s");
  if (groups.length === 0) {
    listEl.innerHTML = "<div class='today-checkins-sub'>No matching reservations for " + targetDate + ".</div>";
    return;
  }

  lastCheckinGroups = groups;
  var html = "";
  for (var i = 0; i < groups.length; i++) {
    var g = groups[i];
    var phHtml = g.phone ? "<a href='tel:+91" + g.phone + "'>+91 " + g.phone + "</a>" : "No mobile";
    html += "<div class='checkin-row'>" +
      "<div class='checkin-row-main'>" +
        "<div class='checkin-room'>" + g.roomLabels + "</div>" +
        "<div class='checkin-name'>" + g.name + "</div>" +
        "<div class='checkin-phone'>" + phHtml + "</div>" +
      "</div>" +
      "<div class='checkin-row-actions'>" +
        "<button class='btn-secondary' onclick=\"openFormByIndex('checkin'," + i + ")\">Form</button>" +
        (currentRole === "admin" ? "<button class='btn-secondary' onclick=\"openEditByIndex('checkin'," + i + ")\">Edit</button>" : "") +
        (currentRole === "admin" ? "<button class='btn-primary' style='min-height:30px;padding:5px 7px;font-size:11px;margin-top:0;' onclick=\"openUpgradeByIndex('checkin'," + i + ")\">Upgrade</button>" : "") +
        (currentRole === "admin" ? "<button class='btn-danger' onclick=\"openCancelByIndex('checkin'," + i + ")\">Cancel</button>" : "") +
      "</div>" +
    "</div>";
  }
  listEl.innerHTML = html;
}


/* ADMIN REPORTING MODULE (GROUPED & SEARCHABLE) */
function loadReport(period) {
  var btnIds = ["repYesterday", "repToday", "repLastWeek", "repNextWeek"];
  for (var b = 0; b < btnIds.length; b++) document.getElementById(btnIds[b]).classList.remove("active");
  if (period === "yesterday") document.getElementById("repYesterday").classList.add("active");
  if (period === "today") document.getElementById("repToday").classList.add("active");
  if (period === "lastWeek") document.getElementById("repLastWeek").classList.add("active");
  if (period === "nextWeek") document.getElementById("repNextWeek").classList.add("active");

  var today = formatDateISO(new Date());
  var dates = [];
  if (period === "yesterday") dates = [addDays(today, -1)];
  if (period === "today") dates = [today];
  if (period === "lastWeek") { for (var i = -7; i <= -1; i++) dates.push(addDays(today, i)); }
  if (period === "nextWeek") { for (var k = 0; k <= 6; k++) dates.push(addDays(today, k)); }

  lastReportGroups = groupBookingsByGuest(dates);
  renderFilteredReports();
}

function renderFilteredReports() {
  var q = (document.getElementById("reportsSearchInput") && document.getElementById("reportsSearchInput").value || "").toLowerCase().trim();
  var filtered = lastReportGroups.filter(function(g) {
    if (!q) return true;
    return (g.name.toLowerCase().indexOf(q) !== -1 || g.roomLabels.toLowerCase().indexOf(q) !== -1 || g.phone.indexOf(q) !== -1);
  });

  document.getElementById("reportSummary").textContent = filtered.length + " guest booking(s) found";
  var listEl = document.getElementById("reportList");
  if (filtered.length === 0) { listEl.innerHTML = "<div class='rules-card'>No bookings match your search.</div>"; return; }

  var html = "";
  for (var r = 0; r < filtered.length; r++) {
    var g = filtered[r];
    var isOta = /\b(mmt|agoda)\b/i.test(g.name + " " + (g.rawNote || ""));
    var payInfo = isOta ? " · Prepaid (MMT/Agoda)" : ((g.maxPaid || g.maxDue) ? " · Paid: ₹" + g.maxPaid + " / Due: ₹" + g.maxDue : "");
    var origIdx = lastReportGroups.indexOf(g);
    html += "<div class='report-row'>" +
      "<div class='report-row-info'>" +
        "<div class='report-row-date'>" + g.checkIn + " → " + g.checkOut + " &middot; " + g.roomLabels + "</div>" +
        "<div><strong>" + g.name + "</strong>" + (g.phone ? " · " + g.phone : "") + payInfo + "</div>" +
      "</div>" +
      "<div class='report-row-actions'>" +
        "<button class='btn-secondary' onclick=\"openFormByIndex('report'," + origIdx + ")\">Form</button>" +
        "<button class='btn-secondary' onclick=\"openEditByIndex('report'," + origIdx + ")\">Edit</button>" +
        "<button class='btn-danger' onclick=\"openCancelByIndex('report'," + origIdx + ")\">Cancel</button>" +
      "</div></div>";
  }
  listEl.innerHTML = html;
}


/* FRICTION-PROTECTED CANCEL / DELETE BOOKING (#4) */
function promptCancelBookingFromModal() {
  var checkIn = document.getElementById("checkIn").value;
  var checkOut = document.getElementById("checkOut").value;
  var dates = getDatesInRange(checkIn, checkOut);
  openCancelModal({
    roomIds: activeModalRoomIds.slice(),
    dates: dates,
    label: activeModalRoomIds.join(", ") + " (" + checkIn + " to " + checkOut + ")"
  });
}
function openCancelModalFromGroup(gJson) {
  var g = JSON.parse(decodeURIComponent(gJson));
  openCancelModal({
    roomIds: g.roomIds,
    dates: g.dates,
    label: g.name + " · " + g.roomLabels + " (" + g.checkIn + " → " + g.checkOut + ")"
  });
}
function promptCancelBookingFromForm() {
  if (!activeConfirmForm || !activeConfirmForm.roomIds) return;
  openCancelModal({
    roomIds: activeConfirmForm.roomIds,
    dates: activeConfirmForm.dates || [activeConfirmForm.checkIn],
    label: activeConfirmForm.guestName + " · " + activeConfirmForm.roomLabel + " (" + activeConfirmForm.checkIn + " → " + activeConfirmForm.checkOut + ")"
  });
}
function openCancelModal(target) {
  activeCancelTarget = target;
  document.getElementById("cancelBookingSummary").innerHTML = "<strong>Deleting:</strong> " + target.label;
  document.getElementById("cancelConfirmInput").value = "";
  var btn = document.getElementById("confirmCancelBtn");
  btn.disabled = true;
  btn.classList.add("btn-disabled");
  document.getElementById("cancelModal").classList.remove("hidden");
}
function closeCancelModal() {
  document.getElementById("cancelModal").classList.add("hidden");
  activeCancelTarget = null;
}
function checkCancelPhrase() {
  var val = document.getElementById("cancelConfirmInput").value.trim().toLowerCase();
  var btn = document.getElementById("confirmCancelBtn");
  if (val === "cancel this booking") {
    btn.disabled = false;
    btn.classList.remove("btn-disabled");
  } else {
    btn.disabled = true;
    btn.classList.add("btn-disabled");
  }
}
function executeCancelBooking() {
  if (!activeCancelTarget) return;
  var updates = {};
  for (var i = 0; i < activeCancelTarget.dates.length; i++) {
    var d = activeCancelTarget.dates[i];
    for (var r = 0; r < activeCancelTarget.roomIds.length; r++) {
      var rid = activeCancelTarget.roomIds[r];
      updates[d + "/" + rid] = null;
      if (cloudBlocks[d] && cloudBlocks[d][rid]) delete cloudBlocks[d][rid];
      if (SEED_BOOKINGS[d] && SEED_BOOKINGS[d][rid]) delete SEED_BOOKINGS[d][rid];
    }
  }
  saveLocalCache(cloudBlocks);
  dbRef.update(updates);
  closeCancelModal();
  closeBlockModal();
  closeConfirmationForm();
  renderAll();
}

/* GROUPED BOOKING CONFIRMATION FORM (#1, #8, #9, #10) */
var activeConfirmForm = {};

function openConfirmationFormFromModal() {
  var checkIn = document.getElementById("checkIn").value;
  var checkOut = document.getElementById("checkOut").value;
  var name = document.getElementById("guestName").value.trim() || "Guest";
  var price = parseFloat(document.getElementById("negPrice").value) || 0;
  var pct = getSelectedPct();
  var paid = price > 0 ? Math.round(price * (pct / 100)) : 0;
  var due = Math.max(0, price - paid);
  var phone = cleanPhoneNumber(document.getElementById("custPhone").value);
  var adults = parseInt(document.getElementById("adults").value, 10) || 0;
  var children = parseInt(document.getElementById("children10").value, 10) || 0;
  renderBookingForm({
    name: name, phone: phone, roomIds: activeModalRoomIds.slice(),
    roomLabels: activeModalRoomIds.map(function(id) { return id.replace("-", " "); }).join(", "),
    checkIn: checkIn, checkOut: checkOut, dates: getDatesInRange(checkIn, checkOut),
    maxTotal: price, maxPaid: paid, maxDue: due, isOnline: true, totalGuests: adults + children
  });
}

function openGroupedBookingForm(gJson) {
  var g = JSON.parse(decodeURIComponent(gJson));
  var totalCap = 0;
  for (var i = 0; i < g.roomIds.length; i++) {
    var rm = getRoomObj(g.roomIds[i]);
    totalCap += rm ? rm.capacity : 2;
  }
  g.totalGuests = totalCap;
  renderBookingForm(g);
}

function renderBookingForm(g) {
  var isOtaPrepaid = /\b(mmt|agoda|makemytrip)\b/i.test((g.name || "") + " " + (g.rawNote || ""));
  var totalNum = parseFloat(g.maxTotal) || 0;
  var paidVal = isOtaPrepaid ? "Prepaid" : (g.maxPaid ? String(g.maxPaid) : (totalNum > 0 ? String(Math.round(totalNum * 0.5)) : ""));
  var dueVal = isOtaPrepaid ? "0" : (g.maxDue ? String(g.maxDue) : (totalNum > 0 ? String(totalNum - Math.round(totalNum * 0.5)) : ""));
  var isOnline = Boolean(isOtaPrepaid || g.isOnline || paidVal);
  var cleanPh = cleanPhoneNumber(g.phone || "");

  activeConfirmForm = {
    roomIds: g.roomIds, roomLabel: g.roomLabels, checkIn: g.checkIn, checkOut: g.checkOut,
    dates: g.dates, guestName: g.name || "Guest", phone: cleanPh,
    price: totalNum ? String(totalNum) : "", paid: paidVal, due: dueVal
  };

  var onlineBox = isOnline ? "&#9745;" : "&#9744;";
  var disabledAttr = (paidVal || dueVal) ? "" : " disabled";
  var checkedAttr = (paidVal || dueVal) ? " checked" : "";

  var html = "<table class='agh-form-table'>" +
    "<tr><th colspan='4' class='agh-form-title'>Ashish Guest House - Booking Form</th><td class='agh-label'>Reg. No.</td><td style='min-width:85px;'>&nbsp;</td></tr>" +
    "<tr><td class='agh-label'>Name</td><td colspan='2'>" + (g.name || "") + "</td><td class='agh-label'>Age: &nbsp;&nbsp;&nbsp;&nbsp;</td><td class='agh-label'>Room No.</td><td>" + g.roomLabels + "</td></tr>" +
    "<tr><td class='agh-label'>Check-In</td><td>Date: " + g.checkIn + "</td><td colspan='2'>Time: &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</td><td class='agh-label'>Purpose of Visit</td><td></td></tr>" +
    "<tr><td class='agh-label'>Mode of Arrival</td><td></td><td class='agh-label'>Coming From</td><td></td><td class='agh-label'>Going To</td><td></td></tr>" +
    "<tr><td class='agh-label'>ID Proof (Aadhar No.)</td><td colspan='5'></td></tr>" +
    "<tr><td class='agh-label'>No. of Guest (" + (g.totalGuests || 2) + ")</td><td>Male: &nbsp;&nbsp;</td><td>Female: &nbsp;&nbsp;</td><td colspan='3'>Children: &nbsp;&nbsp;</td></tr>" +
    "<tr><td class='agh-label'>Full Address (postal)</td><td colspan='5' style='height:38px;'></td></tr>" +
    "<tr><td class='agh-label'>Mobile No.</td><td colspan='2'>" + cleanPh + "</td><td class='agh-label'>Alternate No.</td><td colspan='2'></td></tr>" +
    "<tr><td class='agh-label'>Amount</td><td>" + (totalNum ? "₹" + totalNum : "") + "</td>" +
    "<td style='min-width:140px;font-size:11px;line-height:1.5;'>" +
      "<label class='no-print' style='display:flex;align-items:center;gap:4px;font-weight:700;margin-bottom:3px;cursor:pointer;'>" +
        "<input type='checkbox' id='bfPaymentReceived'" + checkedAttr + " onchange='toggleBookingFormPaymentFields()'> Payment received" +
      "</label>" +
      "<div><strong>Paid:</strong> <input type='number' id='bfPaidInput' value='" + paidVal + "' placeholder='₹'" + disabledAttr + " oninput='updateBookingFormDue()' style='width:68px;padding:2px 4px;border:1px solid #cbd5e1;border-radius:4px;font-size:11px;'></div>" +
      "<div style='margin-top:2px;'><strong>Due:</strong> <input type='number' id='bfDueInput' value='" + dueVal + "' placeholder='₹'" + disabledAttr + " style='width:68px;padding:2px 4px;border:1px solid #cbd5e1;border-radius:4px;font-size:11px;'></div>" +
      "<div style='margin-top:2px;'>Online " + onlineBox + " &nbsp; Cash &#9744;</div>" +
    "</td>" +
    "<td class='agh-label'>Staff Signature</td><td class='agh-label'>Guest Signature</td><td></td></tr>" +
    "<tr><td colspan='6'><strong>Declaration:</strong> I declare that the above information is correct to the best of my knowledge. I shall abide by the rules and regulation of Ashish Guest House.</td></tr>" +
    "<tr><td class='agh-label'>Check-Out</td><td>Date: " + g.checkOut + "</td><td colspan='2'>Time: &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</td><td class='agh-label'>Guest Signature</td><td></td></tr>" +
  "</table>";

  document.getElementById("printableBookingForm").innerHTML = html;
  document.getElementById("confirmFormModal").classList.remove("hidden");
}

function sendBookingFormWhatsApp(target) {
  var f = activeConfirmForm;
  if (!f || !f.roomIds) return;
  var paidVal = document.getElementById("bfPaidInput") ? document.getElementById("bfPaidInput").value : f.paid;
  var dueVal = document.getElementById("bfDueInput") ? document.getElementById("bfDueInput").value : f.due;
  var dueNum = parseFloat(dueVal);
  var isPrepaid = String(paidVal).toLowerCase() === "prepaid" || (!isNaN(dueNum) && dueNum === 0);
  var advText = f.price
    ? (isPrepaid
        ? "• *Total:* ₹" + f.price + " | *Status:* Fully Paid\n"
        : "• *Total:* ₹" + f.price + " | *Paid:* ₹" + (paidVal || 0) + " | *Due:* ₹" + (dueVal || 0) + "\n")
    : "";

  var photoLines = f.roomIds.map(function(id) {
    var rm = getRoomObj(id);
    return rm ? "  " + rm.label + ": https://ashishguesthouse.vercel.app/" + rm.img : "";
  }).filter(Boolean).join("\n");

  var msg = "";
  var targetPhone = "";
  if (target === "customer") {
    targetPhone = f.phone ? (f.phone.length === 10 ? "91" + f.phone : f.phone) : "";
    if (!targetPhone || targetPhone.length < 10) {
      var entered = prompt("Enter customer 10-digit WhatsApp number:");
      if (!entered) return;
      var cleaned = cleanPhoneNumber(entered);
      if (cleaned.length < 10) { alert("Please enter a valid 10-digit mobile number."); return; }
      targetPhone = "91" + cleaned;
      activeConfirmForm.phone = cleaned;
    }
    var policyNote = isPrepaid
      ? "Your booking is fully paid."
      : "*Note:* 100% of the balance must be cleared at *check-in* (not check-out).";
    msg = "*BOOKING CONFIRMED — Ashish Guest House, Udaipur*\n\n" +
      "• *Guest:* " + f.guestName + "\n" +
      "• *Room:* " + f.roomLabel + "\n" +
      "• *Check-In:* " + f.checkIn + " (12:00 PM)\n" +
      "• *Check-Out:* " + f.checkOut + " (11:00 AM)\n" +
      advText + (photoLines ? "• *Photo(s):*\n" + photoLines + "\n" : "") + "\n" +
      policyNote + "\n\n" +
      "*Important Policy:* This booking is *non-refundable with no cancellation*. *No drinking (alcohol) and no smoking* allowed inside the guest house premises.";
  } else {
    targetPhone = ENQUIRY_WHATSAPP;
    msg = "*NEW CONFIRMED ENTRY — Ashish Guest House*\n\n" +
      "• *Guest Name:* " + f.guestName + "\n" +
      "• *Customer Mobile:* " + (f.phone || "Not provided") + "\n" +
      "• *Room No.:* " + f.roomLabel + "\n" +
      "• *Check-In:* " + f.checkIn + " (12:00 PM)\n" +
      "• *Check-Out:* " + f.checkOut + " (11:00 AM)\n" +
      advText + "\nPlease update the guest register entry upon arrival.";
  }
  window.open("https://wa.me/" + targetPhone + "?text=" + encodeURIComponent(msg), "_blank");
}

function toggleBookingFormPaymentFields() {
  var isReceived = document.getElementById("bfPaymentReceived").checked;
  var paidEl = document.getElementById("bfPaidInput");
  var dueEl = document.getElementById("bfDueInput");
  paidEl.disabled = !isReceived;
  dueEl.disabled = !isReceived;
}
function updateBookingFormDue() {
  var paidEl = document.getElementById("bfPaidInput");
  var dueEl = document.getElementById("bfDueInput");
  var total = parseFloat(activeConfirmForm && activeConfirmForm.price);
  var paid = parseFloat(paidEl.value);
  if (!isNaN(total) && total > 0 && !isNaN(paid)) dueEl.value = Math.max(0, total - paid);
}
function closeConfirmationForm() { document.getElementById("confirmFormModal").classList.add("hidden"); }


function openFormByIndex(source, idx) {
  var g = source === "checkin" ? lastCheckinGroups[idx] : lastReportGroups[idx];
  if (!g) return;
  var totalCap = 0;
  for (var i = 0; i < g.roomIds.length; i++) {
    var rm = getRoomObj(g.roomIds[i]);
    totalCap += rm ? rm.capacity : 2;
  }
  g.totalGuests = totalCap;
  renderBookingForm(g);
}
function openCancelByIndex(source, idx) {
  var g = source === "checkin" ? lastCheckinGroups[idx] : lastReportGroups[idx];
  if (!g) return;
  openCancelModal({
    roomIds: g.roomIds,
    dates: g.dates,
    label: g.name + " · " + g.roomLabels + " (" + g.checkIn + " → " + g.checkOut + ")"
  });
}



/* ADMIN EDIT BOOKING (DATES, ROOMS, GUEST, MOBILE, PRICE) */
var activeEditTarget = null;

function openEditByIndex(source, idx) {
  var g = source === "checkin" ? lastCheckinGroups[idx] : lastReportGroups[idx];
  if (!g) return;
  openEditBookingModal(g);
}

function openEditFromForm() {
  if (!activeConfirmForm || !activeConfirmForm.roomIds) return;
  openEditBookingModal({
    name: activeConfirmForm.guestName,
    phone: activeConfirmForm.phone,
    roomIds: activeConfirmForm.roomIds,
    roomLabels: activeConfirmForm.roomLabel,
    checkIn: activeConfirmForm.checkIn,
    checkOut: activeConfirmForm.checkOut,
    dates: activeConfirmForm.dates || getDatesInRange(activeConfirmForm.checkIn, activeConfirmForm.checkOut),
    maxTotal: parseFloat(activeConfirmForm.price) || 0,
    maxPaid: parseFloat(activeConfirmForm.paid) || 0,
    rawNote: ""
  });
}

function openEditBookingModal(g) {
  activeEditTarget = g;
  document.getElementById("editOldSummary").innerHTML =
    "<strong>Current:</strong> " + (g.name || "Guest") + " · " + (g.roomLabels || g.roomIds.join(", ")) +
    " (" + g.checkIn + " → " + g.checkOut + ")";
  document.getElementById("editCheckIn").value = g.checkIn || "";
  document.getElementById("editCheckOut").value = g.checkOut || "";
  document.getElementById("editRoomIds").value = (g.roomIds || []).join(", ");
  document.getElementById("editGuestName").value = g.name || "";
  document.getElementById("editGuestPhone").value = cleanPhoneNumber(g.phone || "");
  document.getElementById("editTotalPrice").value = g.maxTotal || "";
  document.getElementById("editPaidAmt").value = g.maxPaid || "";
  document.getElementById("editBookingModal").classList.remove("hidden");
}

function closeEditBookingModal() {
  document.getElementById("editBookingModal").classList.add("hidden");
  activeEditTarget = null;
}

function saveEditedBooking() {
  if (!activeEditTarget) return;
  var newCheckIn = document.getElementById("editCheckIn").value;
  var newCheckOut = document.getElementById("editCheckOut").value;
  var newRoomsRaw = document.getElementById("editRoomIds").value;
  var newName = document.getElementById("editGuestName").value.trim() || "Guest";
  var newPhone = cleanPhoneNumber(document.getElementById("editGuestPhone").value);
  var newTotal = parseFloat(document.getElementById("editTotalPrice").value) || 0;
  var newPaid = parseFloat(document.getElementById("editPaidAmt").value) || 0;

  if (!newCheckIn || !newCheckOut || newCheckOut <= newCheckIn) {
    alert("Check-out date must be after Check-in date.");
    return;
  }
  var newRoomIds = newRoomsRaw.split(",").map(function(s) {
    return s.trim().toUpperCase().replace(/\s+/g, "-");
  }).filter(Boolean);
  if (newRoomIds.length === 0) {
    alert("Please enter at least one room ID (e.g. GV-101).");
    return;
  }

  var note = newName;
  if (newTotal > 0) {
    var adv = newPaid > 0 ? newPaid : Math.round(newTotal * 0.5);
    note += " (₹" + newTotal + " - Adv ₹" + adv + " paid)";
  }
  if (newPhone) note += " | Ph: " + newPhone;

  var updates = {};
  // 1. Clear old dates/rooms
  var oldDates = activeEditTarget.dates || [];
  var oldRooms = activeEditTarget.roomIds || [];
  for (var i = 0; i < oldDates.length; i++) {
    var od = oldDates[i];
    for (var r = 0; r < oldRooms.length; r++) {
      var orid = oldRooms[r];
      updates[od + "/" + orid] = null;
      if (cloudBlocks[od] && cloudBlocks[od][orid]) delete cloudBlocks[od][orid];
      if (SEED_BOOKINGS[od] && SEED_BOOKINGS[od][orid]) delete SEED_BOOKINGS[od][orid];
    }
  }
  // 2. Write new dates/rooms
  var newDates = getDatesInRange(newCheckIn, newCheckOut);
  for (var j = 0; j < newDates.length; j++) {
    var nd = newDates[j];
    if (!cloudBlocks[nd]) cloudBlocks[nd] = {};
    for (var k = 0; k < newRoomIds.length; k++) {
      var nrid = newRoomIds[k];
      updates[nd + "/" + nrid] = note;
      cloudBlocks[nd][nrid] = note;
    }
  }

  saveLocalCache(cloudBlocks);
  dbRef.update(updates);
  closeEditBookingModal();
  closeConfirmationForm();
  renderAll();
  if (currentTab === "REPORTS") loadReport("nextWeek");
}



/* ROOM UPGRADE AT CHECK-IN (BLOCKS NEW ROOM, UNBLOCKS OLD ROOM) */
var activeUpgradeTarget = null;

function openUpgradeByIndex(source, idx) {
  var g = source === "checkin" ? lastCheckinGroups[idx] : lastReportGroups[idx];
  if (!g) return;
  activeUpgradeTarget = g;
  document.getElementById("upgradeOldSummary").innerHTML =
    "<strong>Guest:</strong> " + g.name + "<br>" +
    "<strong>Current Room:</strong> " + g.roomLabels + " (" + g.checkIn + " → " + g.checkOut + ")";

  var sel = document.getElementById("upgradeNewRoom");
  sel.innerHTML = "";
  var dates = g.dates || getDatesInRange(g.checkIn, g.checkOut);
  var freeRooms = ROOMS.filter(function(rm) {
    return g.roomIds.indexOf(rm.id) === -1 && !getBookingNoteForRoom(rm.id, dates);
  });
  // Prioritise Udaipole first
  freeRooms.sort(function(a, b) {
    if (a.prop === b.prop) return a.id.localeCompare(b.id);
    return a.prop === "UP" ? -1 : 1;
  });
  if (freeRooms.length === 0) {
    var opt = document.createElement("option");
    opt.value = "";
    opt.textContent = "No available rooms for these dates";
    sel.appendChild(opt);
  } else {
    freeRooms.forEach(function(rm) {
      var opt = document.createElement("option");
      opt.value = rm.id;
      opt.textContent = rm.label + " (" + rm.propName + " - Max " + rm.capacity + ", " + rm.ac + ")";
      sel.appendChild(opt);
    });
  }
  document.getElementById("upgradeCostType").value = "free";
  document.getElementById("upgradeExtraAmt").value = "";
  toggleUpgradeCostInput();
  document.getElementById("upgradeRoomModal").classList.remove("hidden");
}

function toggleUpgradeCostInput() {
  var type = document.getElementById("upgradeCostType").value;
  var wrap = document.getElementById("upgradeExtraAmtWrap");
  if (type === "paid") wrap.classList.remove("hidden");
  else wrap.classList.add("hidden");
}

function closeUpgradeModal() {
  document.getElementById("upgradeRoomModal").classList.add("hidden");
  activeUpgradeTarget = null;
}

function executeRoomUpgrade() {
  if (!activeUpgradeTarget) return;
  var newRoomId = document.getElementById("upgradeNewRoom").value;
  if (!newRoomId) { alert("Please select an available room to upgrade to."); return; }
  var costType = document.getElementById("upgradeCostType").value;
  var extraAmt = costType === "paid" ? (parseFloat(document.getElementById("upgradeExtraAmt").value) || 0) : 0;

  var g = activeUpgradeTarget;
  var dates = g.dates || getDatesInRange(g.checkIn, g.checkOut);
  var newTotal = (parseFloat(g.maxTotal) || 0) + extraAmt;
  var upgradeTag = extraAmt > 0
    ? " [Upgraded from " + g.roomLabels + " +₹" + extraAmt + "]"
    : " [Free upgrade from " + g.roomLabels + "]";

  var note = g.name + upgradeTag;
  if (newTotal > 0) note += " (₹" + newTotal + " - Adv ₹" + (g.maxPaid || 0) + " paid)";
  if (g.phone) note += " | Ph: " + g.phone;

  var updates = {};
  for (var i = 0; i < dates.length; i++) {
    var d = dates[i];
    // Unblock old room(s)
    for (var r = 0; r < g.roomIds.length; r++) {
      var oldId = g.roomIds[r];
      updates[d + "/" + oldId] = null;
      if (cloudBlocks[d] && cloudBlocks[d][oldId]) delete cloudBlocks[d][oldId];
      if (SEED_BOOKINGS[d] && SEED_BOOKINGS[d][oldId]) delete SEED_BOOKINGS[d][oldId];
    }
    // Block new upgraded room
    if (!cloudBlocks[d]) cloudBlocks[d] = {};
    updates[d + "/" + newRoomId] = note;
    cloudBlocks[d][newRoomId] = note;
  }

  saveLocalCache(cloudBlocks);
  dbRef.update(updates);
  closeUpgradeModal();
  renderAll();
  if (currentTab === "CHECKINS") renderTodayCheckins();
}
