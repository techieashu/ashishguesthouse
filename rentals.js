// =========================================================
// rentals.js — Monthly Rentals Calendar, Payments & UPI
// =========================================================

/* RENTALS MONTHLY CALENDAR VIEW & PAYMENT CONFIRMATION (#6) */
function getCurrentRentalMonthKey() {
  var now = new Date();
  return now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0");
}

function getRentalKey(r) {
  return String((r.room || "room") + "_" + (r.name || "tenant")).replace(/[^a-zA-Z0-9_]/g, "_");
}

function getRentalPaymentStatus(r, monthKey) {
  var mk = monthKey || getCurrentRentalMonthKey();
  var key = getRentalKey(r);
  if (cloudRentalPayments && cloudRentalPayments[mk] && cloudRentalPayments[mk][key]) {
    return cloudRentalPayments[mk][key];
  }
  return r.paid ? { status: "paid", mode: "Recorded", paidAt: "" } : null;
}

function confirmRentalPayment(roomKey, mode, tenantName, roomLabel) {
  var ok1 = confirm("Confirm 1/2: Mark " + tenantName + " (" + roomLabel + ") as PAID via " + mode + "?");
  if (!ok1) return;
  var ok2 = confirm("Confirm 2/2 (Final Check): Are you sure you received the " + mode + " payment from " + tenantName + "?");
  if (!ok2) return;
  var mk = getCurrentRentalMonthKey();
  var todayStr = formatDateISO(new Date());
  var payload = {
    status: "paid",
    mode: mode, // "Cash" or "Online"
    paidAt: todayStr,
    room: roomLabel,
    name: tenantName
  };
  if (!cloudRentalPayments[mk]) cloudRentalPayments[mk] = {};
  cloudRentalPayments[mk][roomKey] = payload;
  rentalPaymentsRef.child(mk + "/" + roomKey).set(payload);
  renderRentalsCalendar();
}

function revertRentalPayment(roomKey) {
  var mk = getCurrentRentalMonthKey();
  if (cloudRentalPayments[mk] && cloudRentalPayments[mk][roomKey]) {
    delete cloudRentalPayments[mk][roomKey];
  }
  rentalPaymentsRef.child(mk + "/" + roomKey).remove();
  renderRentalsCalendar();
}

function buildRentalReminderUrl(r, dueDay, monthName) {
  var phone = cleanPhoneNumber(r.phone || "");
  if (!phone) return "#";
  var fullPhone = phone.length === 10 ? "91" + phone : phone;
  var msg = "Hello " + r.name + ",\n\n" +
    "This is a gentle reminder for your monthly rent at *Ashish Guest House, Udaipur*.\n" +
    "• *Room No.:* " + r.room + "\n" +
    "• *Rent Month:* " + monthName + "\n" +
    "• *Monthly Rent:* " + r.rent + "\n" +
    "• *Due Date:* " + dueDay + " " + monthName + "\n\n" +
    "We strongly encourage *digital payment via UPI* for instant confirmation and receipts. Please complete the transfer via UPI and share the payment screenshot here so we can update your status immediately.\n\n" +
    "*Late Fee / Penalty Clause:* Kindly clear the rent on or before the due date. Delayed payments beyond 3 days past the due date may attract a late payment penalty as per house policy.\n\n" +
    "Thank you for your cooperation!\n" +
    "— Ashish Guest House, Udaipur";
  return "https://wa.me/" + fullPhone + "?text=" + encodeURIComponent(msg);
}

function renderRentalsCalendar() {
  var allRentals = RENTALS.GV.concat(RENTALS.UP);
  var now = new Date();
  var year = now.getFullYear();
  var month = now.getMonth();
  var monthKey = getCurrentRentalMonthKey();
  var monthName = now.toLocaleString("default", { month: "long", year: "numeric" });
  var firstDay = new Date(year, month, 1).getDay();
  var daysInMonth = new Date(year, month + 1, 0).getDate();

  var byDay = {};
  for (var i = 0; i < allRentals.length; i++) {
    var r = allRentals[i];
    var m = String(r.start || "").match(/^(\d{1,2})-/);
    var dueDay = m ? Math.min(daysInMonth, Math.max(1, parseInt(m[1], 10))) : 1;
    if (!byDay[dueDay]) byDay[dueDay] = [];
    byDay[dueDay].push(r);
  }

  var html = "<div class='rental-section-title'>Monthly Rentals Calendar &middot; " + monthName + "</div>" +
    "<div class='rental-calendar-grid'>" +
    "<div class='cal-day-hdr'>Sun</div><div class='cal-day-hdr'>Mon</div><div class='cal-day-hdr'>Tue</div>" +
    "<div class='cal-day-hdr'>Wed</div><div class='cal-day-hdr'>Thu</div><div class='cal-day-hdr'>Fri</div><div class='cal-day-hdr'>Sat</div>";

  for (var e = 0; e < firstDay; e++) html += "<div class='cal-cell' style='background:#fff;border:none;'></div>";
  for (var d = 1; d <= daysInMonth; d++) {
    var pills = "";
    if (byDay[d]) {
      for (var k = 0; k < byDay[d].length; k++) {
        var item = byDay[d][k];
        var payInfo = getRentalPaymentStatus(item, monthKey);
        var cls = payInfo ? "cal-pill paid" : "cal-pill";
        var href = (!payInfo && item.phone) ? buildRentalReminderUrl(item, d, monthName) : "#";
        pills += "<a class='" + cls + "' href='" + href + "'" + ((!payInfo && item.phone) ? " target='_blank'" : "") +
          " title='" + item.name + " - " + item.rent + (payInfo ? " (Paid: " + payInfo.mode + ")" : " (Pending)") + "'>" +
          item.room + " (" + item.name.split(" ")[0] + ")" + (payInfo ? " ✓" : "") + "</a>";
      }
    }
    html += "<div class='cal-cell'><div class='cal-date-num'>" + d + "</div>" + pills + "</div>";
  }
  html += "</div>";

  // Rentals Payment Confirmation Cards (Cash / Online + Detailed WhatsApp Reminder)
  var paidCount = 0;
  var cardsHtml = "";
  for (var idx = 0; idx < allRentals.length; idx++) {
    var rt = allRentals[idx];
    var rKey = getRentalKey(rt);
    var pStatus = getRentalPaymentStatus(rt, monthKey);
    if (pStatus) paidCount++;
    var m2 = String(rt.start || "").match(/^(\d{1,2})-/);
    var dueDay2 = m2 ? Math.min(daysInMonth, Math.max(1, parseInt(m2[1], 10))) : 1;
    var remUrl = buildRentalReminderUrl(rt, dueDay2, monthName);
    var safeName = String(rt.name || "").replace(/'/g, "");
    var safeRoom = String(rt.room || "").replace(/'/g, "");

    cardsHtml += "<div class='rental-card'>" +
      "<div class='rental-top'>" +
        "<span class='rental-room'>" + rt.room + "</span>" +
        "<span class='rental-amt'>" + rt.rent + "</span>" +
      "</div>" +
      "<div class='rental-name'>" + rt.name + "</div>" +
      "<div class='rental-meta'>Due: " + dueDay2 + " " + monthName + (rt.phone ? " &middot; " + rt.phone : "") + "</div>" +
      (pStatus
        ? "<span class='rental-status'>Paid &middot; " + pStatus.mode + (pStatus.paidAt ? " (" + pStatus.paidAt + ")" : "") + "</span>" +
          "<button class='btn-secondary' style='margin-top:6px;min-height:32px;padding:6px 10px;font-size:11px;' onclick=\"revertRentalPayment('" + rKey + "')\">Mark Pending</button>"
        : "<span class='rental-status pending'>Payment Pending</span>" +
          "<div class='rental-pay-actions'>" +
            "<button class='btn-primary' onclick=\"confirmRentalPayment('" + rKey + "','Cash','" + safeName + "','" + safeRoom + "')\">Paid (Cash)</button>" +
            "<button class='btn-primary' style='background:#0d9488;' onclick=\"confirmRentalPayment('" + rKey + "','Online','" + safeName + "','" + safeRoom + "')\">Paid (Online)</button>" +
          "</div>" +
          (rt.phone
            ? "<a class='btn-whatsapp' style='margin-top:6px;min-height:34px;padding:7px 10px;font-size:11px;' href='" + remUrl + "' target='_blank'>Send WhatsApp Reminder</a>"
            : "")) +
    "</div>";
  }

  html += "<div class='rental-section-title' style='display:flex;justify-content:space-between;align-items:center;'>" +
    "<span>Confirm Payments &amp; Send Reminders</span>" +
    "<span class='badge badge-cap'>" + paidCount + " / " + allRentals.length + " Paid</span></div>" +
    "<div class='rentals-grid'>" + cardsHtml + "</div>";

  document.getElementById("rentalsContainer").innerHTML = html;
}

