// Firebase Realtime Database Connection
var firebaseConfig = {
  databaseURL: "https://ashishguesthouse-6c75a-default-rtdb.asia-southeast1.firebasedatabase.app"
};
firebase.initializeApp(firebaseConfig);
var dbRef = firebase.database().ref("blocks");

var STAFF_PIN = "staff";
var currentRole = null; // "customer", "staff", or "admin"
var pendingPinRole = null; // "staff" or "admin"
var currentTab = "ALL";
var currentCheckinsDay = "today"; // "yesterday", "today", or "tomorrow"
var activeModalRoomId = null;
var cloudBlocks = {};

dbRef.on("value", function(snapshot) {
  cloudBlocks = snapshot.val() || {};
  saveLocalCache(cloudBlocks);
  if (currentRole) renderAll();
});

function saveLocalCache(data) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (e) {}
}

function loadBookings() {
  if (cloudBlocks && Object.keys(cloudBlocks).length > 0) return cloudBlocks;
  try {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { return {}; }
  return {};
}

/* REAL-TIME PHONE NUMBER CLEANER FOR WHATSAPP */
function cleanPhoneNumber(raw) {
  var digits = String(raw || "").replace(/\D/g, "");
  // Remove leading 0s (e.g., 09876543210 -> 9876543210)
  if (digits.length === 11 && digits.charAt(0) === "0") {
    digits = digits.slice(1);
  }
  // Remove leading 91 if user pasted +91 / 91 with a 10-digit Indian number
  if (digits.length === 12 && digits.slice(0, 2) === "91") {
    digits = digits.slice(2);
  }
  // Keep up to 10 digits for Indian mobile if pasted with extra formatting
  if (digits.length > 10) {
    digits = digits.slice(-10);
  }
  return digits;
}

function handlePhoneInput(el) {
  if (!el) return;
  var cleaned = cleanPhoneNumber(el.value);
  if (el.value !== cleaned) {
    el.value = cleaned;
  }
}

function formatDateISO(dateObj) {
  var y = dateObj.getFullYear();
  var m = String(dateObj.getMonth() + 1).padStart(2, "0");
  var d = String(dateObj.getDate()).padStart(2, "0");
  return y + "-" + m + "-" + d;
}

function addDays(dateStr, days) {
  var dt = new Date(dateStr + "T00:00:00");
  dt.setDate(dt.getDate() + days);
  return formatDateISO(dt);
}

function getDatesInRange(startStr, endStr) {
  var dates = [];
  var cur = new Date(startStr + "T00:00:00");
  var end = new Date(endStr + "T00:00:00");
  if (isNaN(cur.getTime()) || isNaN(end.getTime()) || end <= cur) return [startStr];
  while (cur < end) {
    dates.push(formatDateISO(cur));
    cur.setDate(cur.getDate() + 1);
  }
  return dates;
}

function getBookingNoteForRoom(roomId, dates) {
  var blocks = loadBookings();
  for (var i = 0; i < dates.length; i++) {
    var d = dates[i];
    if (blocks[d] && blocks[d][roomId]) return blocks[d][roomId];
    if (SEED_BOOKINGS[d] && SEED_BOOKINGS[d][roomId]) return SEED_BOOKINGS[d][roomId];
  }
  return null;
}

function getAvailableCountForDates(dates) {
  var free = 0;
  for (var i = 0; i < ROOMS.length; i++) {
    if (!getBookingNoteForRoom(ROOMS[i].id, dates)) free++;
  }
  return free;
}

/* ROLE GATE */
function showAdminPinBox() {
  pendingPinRole = "admin";
  document.getElementById("pinLabel").textContent = "Enter Admin Password";
  document.getElementById("pinSubmitBtn").textContent = "Unlock Admin";
  document.getElementById("pinBox").classList.remove("hidden");
  document.getElementById("pinError").classList.add("hidden");
  var saved = "";
  try { saved = localStorage.getItem("agh_saved_admin_pin") || ""; } catch (e) {}
  document.getElementById("pinInput").value = saved;
  document.getElementById("pinInput").focus();
}
function showStaffPinBox() {
  pendingPinRole = "staff";
  document.getElementById("pinLabel").textContent = "Enter Staff Password";
  document.getElementById("pinSubmitBtn").textContent = "Unlock Staff";
  document.getElementById("pinBox").classList.remove("hidden");
  document.getElementById("pinError").classList.add("hidden");
  document.getElementById("pinInput").value = "";
  document.getElementById("pinInput").focus();
}
function hideAdminPinBox() {
  pendingPinRole = null;
  document.getElementById("pinBox").classList.add("hidden");
}
function enterAsCustomer() { currentRole = "customer"; openApp(); }
function enterAsStaff() { showStaffPinBox(); }

function verifyPin() {
  var val = document.getElementById("pinInput").value;
  var remember = document.getElementById("rememberPinCheck") && document.getElementById("rememberPinCheck").checked;
  if (pendingPinRole === "admin" && val === ADMIN_PIN) {
    try {
      if (remember) localStorage.setItem("agh_saved_admin_pin", val);
      else localStorage.removeItem("agh_saved_admin_pin");
    } catch (e) {}
    currentRole = "admin";
    openApp();
  } else if (pendingPinRole === "staff" && val.toLowerCase() === STAFF_PIN) {
    try {
      if (remember) localStorage.setItem("agh_saved_staff_pin", val);
      else localStorage.removeItem("agh_saved_staff_pin");
    } catch (e) {}
    currentRole = "staff";
    openApp();
  } else {
    document.getElementById("pinError").classList.remove("hidden");
  }
}
function verifyAdminPin() { verifyPin(); }

function openApp() {
  document.getElementById("roleGate").classList.add("hidden");
  document.getElementById("appShell").classList.remove("hidden");
  var badge = document.getElementById("modeBadge");
  var rentalsTab = document.getElementById("tabRentals");
  var reportsTab = document.getElementById("tabReports");
  var occupiedWrap = document.getElementById("adminShowOccupiedWrap");
  var todayCheckinsSec = document.getElementById("todayCheckinsSection");
  var mainControlsWrap = document.getElementById("mainControlsWrap");
  document.getElementById("showOccupied").checked = false;

  if (currentRole === "admin") {
    badge.textContent = "Admin Mode (Live Sync)";
    rentalsTab.classList.remove("hidden");
    reportsTab.classList.remove("hidden");
    occupiedWrap.classList.remove("hidden");
    todayCheckinsSec.classList.remove("hidden");
    mainControlsWrap.classList.remove("hidden");
  } else if (currentRole === "staff") {
    badge.textContent = "Staff View (Yesterday / Today / Tomorrow)";
    rentalsTab.classList.add("hidden");
    reportsTab.classList.add("hidden");
    occupiedWrap.classList.add("hidden");
    todayCheckinsSec.classList.remove("hidden");
    mainControlsWrap.classList.add("hidden");
  } else {
    badge.textContent = "Customer View";
    rentalsTab.classList.add("hidden");
    reportsTab.classList.add("hidden");
    occupiedWrap.classList.add("hidden");
    todayCheckinsSec.classList.add("hidden");
    mainControlsWrap.classList.remove("hidden");
    if (currentTab === "RENTALS" || currentTab === "REPORTS") currentTab = "ALL";
  }
  renderAll();
}

function switchRole() {
  document.getElementById("appShell").classList.add("hidden");
  document.getElementById("roleGate").classList.remove("hidden");
  hideAdminPinBox();
}

/* FILTERS & TABS */
function syncCheckOutMin() {
  var checkIn = document.getElementById("checkIn").value;
  var checkOutEl = document.getElementById("checkOut");
  if (checkOutEl.value <= checkIn) checkOutEl.value = addDays(checkIn, 1);
}

function submitSearch() { syncCheckOutMin(); renderAll(); }

function setTab(tab) {
  currentTab = tab;
  var ids = ["tabAll", "tabGV", "tabUP", "tabRentals", "tabReports"];
  for (var i = 0; i < ids.length; i++) document.getElementById(ids[i]).classList.remove("active");
  if (tab === "ALL") document.getElementById("tabAll").classList.add("active");
  if (tab === "GV") document.getElementById("tabGV").classList.add("active");
  if (tab === "UP") document.getElementById("tabUP").classList.add("active");
  if (tab === "RENTALS") document.getElementById("tabRentals").classList.add("active");
  if (tab === "REPORTS") document.getElementById("tabReports").classList.add("active");
  renderAll();
}

function setCheckinsDay(day) {
  currentCheckinsDay = day;
  var ids = ["ciYesterday", "ciToday", "ciTomorrow"];
  for (var i = 0; i < ids.length; i++) {
    var el = document.getElementById(ids[i]);
    if (el) el.classList.remove("active");
  }
  if (day === "yesterday" && document.getElementById("ciYesterday")) document.getElementById("ciYesterday").classList.add("active");
  if (day === "today" && document.getElementById("ciToday")) document.getElementById("ciToday").classList.add("active");
  if (day === "tomorrow" && document.getElementById("ciTomorrow")) document.getElementById("ciTomorrow").classList.add("active");
  renderTodayCheckins();
}

function renderTodayCheckins() {
  var baseDate = formatDateISO(new Date());
  var targetDate = baseDate;
  var headingText = "Today's Check-ins";
  if (currentCheckinsDay === "yesterday") {
    targetDate = addDays(baseDate, -1);
    headingText = "Yesterday's Check-ins";
  } else if (currentCheckinsDay === "tomorrow") {
    targetDate = addDays(baseDate, 1);
    headingText = "Tomorrow's Check-ins";
  }

  var headingEl = document.getElementById("checkinsHeading");
  var dateEl = document.getElementById("todayCheckinsDate");
  var countEl = document.getElementById("todayCheckinsCount");
  var listEl = document.getElementById("todayCheckinsList");
  if (!listEl) return;

  if (headingEl) headingEl.textContent = headingText;
  if (dateEl) dateEl.textContent = "Date: " + targetDate;

  var blocks = loadBookings();
  var dayMap = {};
  if (SEED_BOOKINGS[targetDate]) {
    for (var sk in SEED_BOOKINGS[targetDate]) dayMap[sk] = SEED_BOOKINGS[targetDate][sk];
  }
  if (blocks[targetDate]) {
    for (var bk in blocks[targetDate]) dayMap[bk] = blocks[targetDate][bk];
  }

  var rows = [];
  for (var roomId in dayMap) {
    if (dayMap[roomId]) {
      var parsed = parseBookingNote(dayMap[roomId]);
      rows.push({
        roomId: roomId,
        roomLabel: roomId.replace("-", " "),
        name: parsed.name || dayMap[roomId],
        phone: parsed.phone || "",
        rawNote: dayMap[roomId]
      });
    }
  }
  rows.sort(function(a, b) { return a.roomId.localeCompare(b.roomId); });

  if (countEl) countEl.textContent = rows.length + " Check-in" + (rows.length === 1 ? "" : "s");

  if (rows.length === 0) {
    listEl.innerHTML = "<div class='today-checkins-sub'>No reservations for " + targetDate + ".</div>";
    return;
  }

  var html = "";
  for (var i = 0; i < rows.length; i++) {
    var row = rows[i];
    var phHtml = row.phone
      ? "<a href='tel:+91" + row.phone + "'>+91 " + row.phone + "</a>"
      : "No mobile on file";
    html += "<div class='checkin-row'>" +
      "<div class='checkin-row-main'>" +
        "<div class='checkin-room'>" + row.roomLabel + "</div>" +
        "<div class='checkin-name'>" + row.name + "</div>" +
        "<div class='checkin-phone'>Mobile: " + phHtml + "</div>" +
      "</div>" +
      "<button class='btn-secondary' onclick=\"openConfirmationForm('" + row.roomId + "','" + targetDate + "','" + row.rawNote.replace(/'/g, "") + "')\">Form</button>" +
    "</div>";
  }
  listEl.innerHTML = html;
}

function renderAll() {
  if (currentRole === "staff") {
    renderTodayCheckins();
    return;
  }
  if (currentRole === "admin") {
    renderTodayCheckins();
  }
  var checkIn = document.getElementById("checkIn").value;
  var checkOut = document.getElementById("checkOut").value;
  var numRooms = parseInt(document.getElementById("numRooms").value, 10) || 1;
  var adults = parseInt(document.getElementById("adults").value, 10) || 1;
  var children10 = parseInt(document.getElementById("children10").value, 10) || 0;
  var requiredBeds = adults + children10;
  var isMultiRoomGroup = (numRooms > 1 || requiredBeds > 4);
  var showAllCap = document.getElementById("showAllCapacities").checked;
  var showOccupied = currentRole === "admin" && document.getElementById("showOccupied").checked;

  var dates = getDatesInRange(checkIn, checkOut);
  document.getElementById("nightsBadge").textContent = dates.length + (dates.length === 1 ? " Night" : " Nights");
  document.getElementById("bedsBadge").textContent = isMultiRoomGroup
    ? "Need " + numRooms + " Room(s) · " + requiredBeds + " Guest(s)"
    : (showAllCap ? "Showing all capacities" : "Matching: " + requiredBeds + "-Person Rooms");

  var roomsContainer = document.getElementById("roomsContainer");
  var rentalsContainer = document.getElementById("rentalsContainer");
  var reportsContainer = document.getElementById("reportsContainer");
  var statsBar = document.getElementById("statsBar");

  roomsContainer.classList.add("hidden");
  rentalsContainer.classList.add("hidden");
  reportsContainer.classList.add("hidden");
  statsBar.classList.add("hidden");

  if (currentTab === "RENTALS" && currentRole === "admin") {
    rentalsContainer.classList.remove("hidden");
    renderRentals();
    return;
  }
  if (currentTab === "REPORTS" && currentRole === "admin") {
    reportsContainer.classList.remove("hidden");
    loadReport("today");
    return;
  }

  roomsContainer.classList.remove("hidden");
  statsBar.classList.remove("hidden");

  var filtered = [];
  var freeCount = 0;
  var totalFreeBeds = 0;
  for (var i = 0; i < ROOMS.length; i++) {
    var r = ROOMS[i];
    if (currentTab !== "ALL" && r.prop !== currentTab) continue;
    if (!isMultiRoomGroup && !showAllCap && r.capacity !== requiredBeds) continue;

    var note = getBookingNoteForRoom(r.id, dates);
    if (note && !showOccupied) continue;
    if (!note) {
      freeCount++;
      totalFreeBeds += r.capacity;
    }
    filtered.push({ room: r, note: note });
  }

  if (isMultiRoomGroup) {
    statsBar.textContent = freeCount + " available room(s) · Total free capacity: " + totalFreeBeds + " guests (requested: " + numRooms + " room(s), " + requiredBeds + " guests)";
  } else {
    statsBar.textContent = showOccupied
      ? filtered.length + " room(s) shown · " + freeCount + " available · " + (filtered.length - freeCount) + " occupied"
      : freeCount + " available room(s) for selected dates";
  }

  if (filtered.length === 0) {
    roomsContainer.innerHTML = "<div class='rules-card'>No available rooms match <strong>" + requiredBeds + " person(s)</strong> for these dates.</div>";
    return;
  }

  var html = "";
  for (var j = 0; j < filtered.length; j++) {
    var item = filtered[j];
    var rm = item.room;
    var isBooked = Boolean(item.note);

    var actionBtn = "";
    if (currentRole === "admin") {
      actionBtn = "<button class='btn-primary' onclick=\"openBlockModal('" + rm.id + "')\">" +
        (isBooked ? "Manage / Unblock Room" : "Block & Send Quote") + "</button>";
    } else {
      var msg = "Hi Ashish Guest House, I want to enquire about " + rm.label + " (" + rm.propName + " - " +
        rm.bed + ", " + rm.ac + ") from " + checkIn + " (Check-in 12:00 PM) to " + checkOut +
        " (Check-out 11:00 AM) for " + adults + " adult(s)" +
        (children10 > 0 ? " + " + children10 + " child(>10 yrs)" : "") +
        (rm.mattress !== "No" ? ". (Extra mattress available: ₹300)" : ".");
      actionBtn = "<a class='btn-whatsapp' href='https://wa.me/" + ENQUIRY_WHATSAPP + "?text=" + encodeURIComponent(msg) + "' target='_blank'>Enquire on WhatsApp</a>";
    }

    html += "<div class='room-card'>" +
      "<div class='room-img-wrap'>" +
        "<img src='" + rm.img + "' alt='" + rm.label + "' loading='lazy'>" +
        "<span class='prop-pill'>" + rm.propName + "</span>" +
        "<span class='status-pill " + (isBooked ? "status-booked" : "status-free") + "'>" + (isBooked ? "Occupied" : "Available") + "</span>" +
      "</div>" +
      "<div class='room-body'>" +
        "<div class='room-title-row'>" +
          "<span class='room-title'>" + rm.label + "</span>" +
          "<span class='room-size'>" + rm.size + "</span>" +
        "</div>" +
        "<div class='badges'>" +
          "<span class='badge badge-cap'>Max " + rm.capacity + " Person (" + rm.bed + ")</span>" +
          "<span class='badge'>" + rm.ac + "</span>" +
          "<span class='badge'>" + rm.attach + "</span>" +
          (rm.mattress !== "No" ? "<span class='badge'>Extra Mattress (₹300)</span>" : "") +
        "</div>" +
        (isBooked && currentRole === "admin" ? "<div class='booking-note'><strong>Blocked:</strong> " + item.note + "</div>" : "") +
        actionBtn +
      "</div>" +
    "</div>";
  }
  roomsContainer.innerHTML = html;
}

/* RENTALS */
function renderRentalCard(item, propName) {
  var phoneText = item.phone ? item.phone + (item.altPhone ? " / " + item.altPhone : "") : "No mobile on file";
  var statusClass = item.paid ? "rental-status" : "rental-status pending";
  var btnHtml = item.phone
    ? "<a class='btn-whatsapp' href='https://wa.me/91" + item.phone.replace(/\D/g, "") + "?text=" +
      encodeURIComponent("Hello " + item.name + ", friendly reminder for your monthly rent (" + item.rent + ") for " + item.room + " at Ashish Guest House (" + propName + ").") +
      "' target='_blank'>WhatsApp Reminder</a>"
    : "<button class='btn-secondary btn-disabled' disabled>No Mobile Number</button>";
  return "<div class='rental-card'>" +
    "<div class='rental-top'><span class='rental-room'>" + item.room + "</span><span class='rental-amt'>" + item.rent + "/mo</span></div>" +
    "<div class='rental-name'>" + item.name + "</div>" +
    "<div class='rental-meta'>Start: " + item.start + "<br>Ph: " + phoneText + "</div>" +
    "<div class='" + statusClass + "'>Dec: " + item.decStatus + "</div>" +
    btnHtml + "</div>";
}

function renderRentals() {
  var html = "<div class='rental-section-title'>Goverdhan Vilas (11 Monthly Rentals)</div><div class='rentals-grid'>";
  for (var i = 0; i < RENTALS.GV.length; i++) html += renderRentalCard(RENTALS.GV[i], "Goverdhan Vilas");
  html += "</div><div class='rental-section-title'>Udaipole (1 Monthly Rental)</div><div class='rentals-grid'>";
  for (var j = 0; j < RENTALS.UP.length; j++) html += renderRentalCard(RENTALS.UP[j], "Udaipole");
  html += "</div>";
  document.getElementById("rentalsContainer").innerHTML = html;
}

/* ADMIN REPORTING MODULE */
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

  var blocks = loadBookings();
  var rows = [];
  for (var dIdx = 0; dIdx < dates.length; dIdx++) {
    var dt = dates[dIdx];
    var dayMap = {};
    if (SEED_BOOKINGS[dt]) {
      for (var sk in SEED_BOOKINGS[dt]) dayMap[sk] = SEED_BOOKINGS[dt][sk];
    }
    if (blocks[dt]) {
      for (var bk in blocks[dt]) dayMap[bk] = blocks[dt][bk];
    }
    for (var roomId in dayMap) {
      if (dayMap[roomId]) rows.push({ date: dt, roomId: roomId, note: dayMap[roomId] });
    }
  }

  // Sort latest date first
  rows.sort(function(a, b) {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return a.roomId.localeCompare(b.roomId);
  });

  document.getElementById("reportSummary").textContent = rows.length + " reservation record(s) found";
  var listEl = document.getElementById("reportList");
  if (rows.length === 0) {
    listEl.innerHTML = "<div class='rules-card'>No bookings recorded for this period.</div>";
    return;
  }

  var html = "";
  for (var r = 0; r < rows.length; r++) {
    var row = rows[r];
    var rmLabel = row.roomId.replace("-", " ");
    html += "<div class='report-row'>" +
      "<div class='report-row-info'>" +
        "<div class='report-row-date'>" + row.date + " &middot; " + rmLabel + "</div>" +
        "<div>" + row.note + "</div>" +
      "</div>" +
      "<button class='btn-secondary' onclick=\"openConfirmationForm('" + row.roomId + "','" + row.date + "','" + row.note.replace(/'/g, "") + "')\">Booking Form</button>" +
    "</div>";
  }
  listEl.innerHTML = html;
}

/* ADMIN BLOCK MODAL + 1-DAY PRIOR + INVENTORY TOOLTIPS */
function openBlockModal(roomId) {
  activeModalRoomId = roomId;
  var room = null;
  for (var i = 0; i < ROOMS.length; i++) {
    if (ROOMS[i].id === roomId) { room = ROOMS[i]; break; }
  }
  if (!room) return;

  var checkIn = document.getElementById("checkIn").value;
  var checkOut = document.getElementById("checkOut").value;
  var adults = document.getElementById("adults").value;
  var children10 = document.getElementById("children10").value;
  var dates = getDatesInRange(checkIn, checkOut);
  var existingNote = getBookingNoteForRoom(roomId, dates);

  document.getElementById("modalRoomTitle").textContent = room.label + " · " + room.propName;
  document.getElementById("modalPrefillSummary").innerHTML =
    "<strong>Check-in:</strong> " + checkIn + " (12:00 PM)<br>" +
    "<strong>Check-out:</strong> " + checkOut + " (11:00 AM)<br>" +
    "<strong>Room:</strong> " + room.bed + " · " + room.ac + " · " + room.size + "<br>" +
    "<strong>Guests:</strong> " + adults + " Adult(s)" + (parseInt(children10, 10) > 0 ? " + " + children10 + " Child(>10 yrs)" : "") +
    (room.mattress !== "No" ? "<br><strong>Extra Mattress:</strong> Available at ₹300 per mattress" : "");

  // Build Pricing Tips: Same-day event + 1-day-prior alert + Inventory-based suggestion
  var tips = [];
  for (var dIdx = 0; dIdx < dates.length; dIdx++) {
    var dt = dates[dIdx];
    var nextDt = addDays(dt, 1);
    if (CALENDAR_EVENTS_2027[dt]) {
      var ev = CALENDAR_EVENTS_2027[dt];
      tips.push("• <strong>" + dt + ":</strong> " + ev.event + " (" + ev.demand + ")");
    }
    if (CALENDAR_EVENTS_2027[nextDt]) {
      var nextEv = CALENDAR_EVENTS_2027[nextDt];
      tips.push("• <strong>Price Alert (1 day before " + nextEv.event + "):</strong> Guests start touring early — <strong>consider increasing price on " + dt + "</strong>.");
    }
  }

  var freeRoomsCount = getAvailableCountForDates(dates);
  var totalRoomsCount = ROOMS.length;
  if (freeRoomsCount >= Math.ceil(totalRoomsCount * 0.5)) {
    tips.push("• <strong>Inventory Tip (" + freeRoomsCount + "/" + totalRoomsCount + " free):</strong> High availability — <strong>consider reducing price slightly</strong> to fill rooms.");
  } else if (freeRoomsCount <= 5) {
    tips.push("• <strong>Inventory Tip (" + freeRoomsCount + "/" + totalRoomsCount + " free):</strong> Low inventory left — <strong>avoid giving discounts</strong> to customers.");
  }

  var tooltipEl = document.getElementById("demandTooltip");
  if (tips.length > 0) {
    tooltipEl.className = "demand-tooltip";
    tooltipEl.innerHTML = "<strong>Pricing &amp; Inventory Tips:</strong><br>" + tips.join("<br>");
    tooltipEl.classList.remove("hidden");
  } else {
    tooltipEl.className = "demand-tooltip normal";
    tooltipEl.innerHTML = "<strong>Pricing Tip:</strong> Normal demand (" + freeRoomsCount + "/" + totalRoomsCount + " rooms free).";
    tooltipEl.classList.remove("hidden");
  }

  var custPhoneEl = document.getElementById("custPhone");
  custPhoneEl.value = "";
  custPhoneEl.removeAttribute("maxlength");
  custPhoneEl.oninput = function() { handlePhoneInput(this); };
  custPhoneEl.onpaste = function() {
    var self = this;
    setTimeout(function() { handlePhoneInput(self); }, 0);
  };
  document.getElementById("negPrice").value = "";
  document.getElementById("guestName").value = "";
  document.getElementById("advancePreview").innerHTML = "50% Advance to Confirm: <strong>&#8377;--</strong>";

  var unblockBtn = document.getElementById("unblockBtn");
  if (existingNote) unblockBtn.classList.remove("hidden");
  else unblockBtn.classList.add("hidden");

  document.getElementById("blockModal").classList.remove("hidden");
}

function closeBlockModal() {
  document.getElementById("blockModal").classList.add("hidden");
  activeModalRoomId = null;
}

function updateAdvancePreview() {
  var price = parseFloat(document.getElementById("negPrice").value);
  var el = document.getElementById("advancePreview");
  if (!isNaN(price) && price > 0) {
    el.innerHTML = "50% Advance to Confirm: <strong>&#8377;" + Math.round(price * 0.5) + "</strong> (Total: &#8377;" + price + ")";
  } else {
    el.innerHTML = "50% Advance to Confirm: <strong>&#8377;--</strong>";
  }
}

function saveCloudBlock(note) {
  var checkIn = document.getElementById("checkIn").value;
  var checkOut = document.getElementById("checkOut").value;
  var dates = getDatesInRange(checkIn, checkOut);
  var updates = {};
  for (var i = 0; i < dates.length; i++) {
    var d = dates[i];
    updates[d + "/" + activeModalRoomId] = note;
    if (!cloudBlocks[d]) cloudBlocks[d] = {};
    cloudBlocks[d][activeModalRoomId] = note;
  }
  saveLocalCache(cloudBlocks);
  dbRef.update(updates);
}

function blockRoomOnly() {
  var name = document.getElementById("guestName").value.trim() || "Blocked";
  var price = document.getElementById("negPrice").value.trim();
  var phone = cleanPhoneNumber(document.getElementById("custPhone").value);
  if (!phone || phone.length < 10) {
    alert("Please enter the customer's 10-digit mobile number before blocking the room.");
    document.getElementById("custPhone").focus();
    return;
  }
  var note = price ? name + " (₹" + price + ") | Ph: " + phone : name + " | Ph: " + phone;
  saveCloudBlock(note);
  closeBlockModal();
  renderAll();
}

function blockAndSendWhatsApp() {
  var rawPhone = cleanPhoneNumber(document.getElementById("custPhone").value);
  var priceStr = document.getElementById("negPrice").value.trim();
  var guestName = document.getElementById("guestName").value.trim() || "Guest";
  if (!rawPhone || rawPhone.length < 10) { alert("Please enter the customer's 10-digit WhatsApp number."); return; }
  if (!priceStr || parseFloat(priceStr) <= 0) { alert("Please enter the negotiated price before sending."); return; }

  var phone = rawPhone.length === 10 ? "91" + rawPhone : rawPhone;
  var price = parseFloat(priceStr);
  var advance = Math.round(price * 0.5);
  var room = null;
  for (var i = 0; i < ROOMS.length; i++) { if (ROOMS[i].id === activeModalRoomId) { room = ROOMS[i]; break; } }

  var checkIn = document.getElementById("checkIn").value;
  var checkOut = document.getElementById("checkOut").value;
  var adults = document.getElementById("adults").value;
  var children10 = document.getElementById("children10").value;

  saveCloudBlock(guestName + " (₹" + price + " - Adv ₹" + advance + " pending) | Ph: " + rawPhone);

  var msg = "Hello " + guestName + ",\n\n" +
    "Thank you for your enquiry at *Ashish Guest House, Udaipur*.\n" +
    "• *Property:* " + room.propName + "\n" +
    "• *Room:* " + room.label + " (" + room.bed + ", " + room.ac + ", " + room.size + ")\n" +
    "• *Check-in:* " + checkIn + " at 12:00 PM\n" +
    "• *Check-out:* " + checkOut + " at 11:00 AM\n" +
    "• *Guests:* " + adults + " Adult(s)" + (parseInt(children10, 10) > 0 ? " + " + children10 + " Child(>10 yrs)" : "") + "\n" +
    "• *Total Price:* ₹" + price + "\n" +
    (room.mattress !== "No" ? "• *Extra Mattress:* ₹300 (if needed)\n" : "") +
    "• *Room Photo:* https://ashishguesthouse.vercel.app/" + room.img + "\n" +
    "• *Google Maps Location:* " + PROPERTY_MAP_LINKS[room.prop] + "\n\n" +
    "To block and confirm this room, please pay *50% advance (₹" + advance + ")*. Without the advance payment, the booking will not be counted.\n\n" +
    "_Note: Early check-in & late check-out are subject to availability. No alcohol and no smoking._";

  window.open("https://wa.me/" + phone + "?text=" + encodeURIComponent(msg), "_blank");
  closeBlockModal();
  renderAll();
}

function unblockCurrentRoom() {
  var checkIn = document.getElementById("checkIn").value;
  var checkOut = document.getElementById("checkOut").value;
  var dates = getDatesInRange(checkIn, checkOut);
  var updates = {};
  for (var i = 0; i < dates.length; i++) {
    var d = dates[i];
    updates[d + "/" + activeModalRoomId] = null;
    if (cloudBlocks[d] && cloudBlocks[d][activeModalRoomId]) delete cloudBlocks[d][activeModalRoomId];
    if (SEED_BOOKINGS[d] && SEED_BOOKINGS[d][activeModalRoomId]) delete SEED_BOOKINGS[d][activeModalRoomId];
  }
  saveLocalCache(cloudBlocks);
  dbRef.update(updates);
  closeBlockModal();
  renderAll();
}

/* PARSE BOOKING NOTE (e.g., 'Ganesh 1800P 1800D', 'Rahul (₹3000 - Adv ₹1500 pending)', 'Aditi 9000 Due', 'Sandeep Agoda') */
function parseBookingNote(note) {
  var raw = String(note || "").trim();
  var res = {
    name: raw,
    paid: "",
    due: "",
    total: "",
    isOnline: false
  };
  if (!raw) return res;

  // Extract phone saved as "| Ph: 9876543210"
  var phMatch = raw.match(/\|\s*Ph:\s*([\d\s+\-]+)/i);
  if (phMatch) {
    res.phone = cleanPhoneNumber(phMatch[1]);
    raw = raw.replace(phMatch[0], "").trim();
    res.name = raw;
  }

  // Detect online/OTA or advance payment
  if (/mmt|agoda|online|booking\.com|goibibo|airbnb|upi|razorpay|gpay|paytm|phonepe/i.test(raw)) {
    res.isOnline = true;
  }

  // Pattern 1: "Guest (₹3000 - Adv ₹1500 pending)" -> always show 50% Paid and 50% Due
  var advMatch = raw.match(/^(.*?)\s*\(\s*₹?([\d,]+)\s*-\s*Adv\s*₹?([\d,]+)\s*pending\s*\)/i);
  if (advMatch) {
    res.name = advMatch[1].trim() || "Guest";
    res.total = advMatch[2].replace(/,/g, "");
    var tot = parseFloat(res.total);
    if (!isNaN(tot) && tot > 0) {
      var half = Math.round(tot * 0.5);
      res.paid = String(half);
      res.due = String(tot - half);
    }
    res.isOnline = true;
    return res;
  }

  // Pattern 2: "Guest (₹3000)"
  var parenPrice = raw.match(/^(.*?)\s*\(\s*₹?([\d,]+)\s*\)/);
  if (parenPrice) {
    res.name = parenPrice[1].trim() || "Guest";
    res.total = parenPrice[2].replace(/,/g, "");
    return res;
  }

  // Pattern 3: CSV style "Ganesh 1800P 1800D" or "Jainam 3600P" or "Aditi 9000 Due"
  var paidMatch = raw.match(/([\d,]+)\s*P\b/i);
  var dueMatch = raw.match(/([\d,]+)\s*(?:D|Due)\b/i);
  if (paidMatch) {
    res.paid = paidMatch[1].replace(/,/g, "");
    res.isOnline = true;
  }
  if (dueMatch) {
    res.due = dueMatch[1].replace(/,/g, "");
  }
  if (paidMatch || dueMatch) {
    var totVal = (parseFloat(res.paid || 0) + parseFloat(res.due || 0));
    if (totVal > 0) res.total = String(totVal);
    res.name = raw
      .replace(/[\d,]+\s*P\b/gi, "")
      .replace(/[\d,]+\s*(?:D|Due)\b/gi, "")
      .replace(/\s+/g, " ")
      .trim() || "Guest";
    return res;
  }

  // Fallback mobile number for Kunal Ketan / Ketan Kunal if not stored in Firebase note yet
  if (!res.phone && /kunal|ketan/i.test(res.name)) {
    res.phone = "7698796829";
  }

  return res;
}

/* PRINTABLE BOOKING CONFIRMATION FORM + WHATSAPP SEND (CUSTOMER & STAFF) */
var activeConfirmForm = {};

function openConfirmationFormFromModal() {
  var checkIn = document.getElementById("checkIn").value;
  var checkOut = document.getElementById("checkOut").value;
  var name = document.getElementById("guestName").value.trim() || "";
  var price = document.getElementById("negPrice").value.trim();
  var phone = cleanPhoneNumber(document.getElementById("custPhone").value);
  var adults = parseInt(document.getElementById("adults").value, 10) || 0;
  var children = parseInt(document.getElementById("children10").value, 10) || 0;
  openConfirmationForm(activeModalRoomId, checkIn, name, phone, price, checkOut, adults, children);
}

function openConfirmationForm(roomId, checkInDate, guestInfo, phone, price, checkOutDateOverride, adultsCount, childrenCount) {
  var rmLabel = roomId ? roomId.replace("-", " ") : "";
  var regNo = ""; // Left empty for staff to add manually offline
  var checkOutDate = checkOutDateOverride || (checkInDate ? addDays(checkInDate, 1) : "");
  // Parse paid/due/name/phone/online status out of raw report note
  var parsed = parseBookingNote(guestInfo);
  var cleanPh = cleanPhoneNumber(phone || parsed.phone || "");
  var displayName = parsed.name || guestInfo || "";
  var displayTotal = price || parsed.total || "";
  var totalNum = parseFloat(displayTotal);
  var paidVal = parsed.paid || "";
  var dueVal = parsed.due || "";
  if (!isNaN(totalNum) && totalNum > 0 && !paidVal && !dueVal) {
    paidVal = String(Math.round(totalNum * 0.5));
    dueVal = String(totalNum - Math.round(totalNum * 0.5));
  }
  var isOnline = Boolean(parsed.isOnline || paidVal);
  var paymentReceivedAlready = Boolean(paidVal || dueVal);

  // Look up room capacity to fill No. of Guest when called from Reports
  var rmObj = null;
  for (var i = 0; i < ROOMS.length; i++) {
    if (ROOMS[i].id === roomId) { rmObj = ROOMS[i]; break; }
  }
  var totalAdults = (typeof adultsCount === "number" && adultsCount > 0) ? adultsCount : (rmObj ? rmObj.capacity : 2);
  var totalChildren = (typeof childrenCount === "number" && childrenCount >= 0) ? childrenCount : 0;
  var totalGuestsCount = totalAdults + totalChildren;

  activeConfirmForm = {
    regNo: regNo,
    roomId: roomId,
    roomLabel: rmLabel,
    checkIn: checkInDate || "",
    checkOut: checkOutDate || "",
    guestName: displayName || "Guest",
    phone: cleanPh,
    price: displayTotal,
    paid: paidVal,
    due: dueVal
  };

  var onlineBox = isOnline ? "&#9745;" : "&#9744;";
  var disabledAttr = paymentReceivedAlready ? "" : " disabled";
  var checkedAttr = paymentReceivedAlready ? " checked" : "";

  var html = "<table class='agh-form-table'>" +
    "<tr><th colspan='4' class='agh-form-title'>Ashish Guest House - Booking Form</th><td class='agh-label'>Reg. No.</td><td style='min-width:85px;'>&nbsp;</td></tr>" +
    "<tr><td class='agh-label'>Name</td><td colspan='2'>" + displayName + "</td><td class='agh-label'>Age: &nbsp;&nbsp;&nbsp;&nbsp;</td><td class='agh-label'>Room No.</td><td>" + rmLabel + "</td></tr>" +
    "<tr><td class='agh-label'>Check-In</td><td>Date: " + (checkInDate || "") + "</td><td colspan='2'>Time: &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</td><td class='agh-label'>Purpose of Visit</td><td></td></tr>" +
    "<tr><td class='agh-label'>Mode of Arrival</td><td></td><td class='agh-label'>Coming From</td><td></td><td class='agh-label'>Going To</td><td></td></tr>" +
    "<tr><td class='agh-label'>ID Proof (Aadhar No.)</td><td colspan='5'></td></tr>" +
    "<tr><td class='agh-label'>No. of Guest (" + totalGuestsCount + ")</td><td>Male: &nbsp;&nbsp;</td><td>Female: &nbsp;&nbsp;</td><td colspan='3'>Children: &nbsp;&nbsp;</td></tr>" +
    "<tr><td class='agh-label'>Full Address (postal)</td><td colspan='5' style='height:38px;'></td></tr>" +
    "<tr><td class='agh-label'>Mobile No.</td><td colspan='2'>" + (cleanPh || "") + "</td><td class='agh-label'>Alternate No.</td><td colspan='2'></td></tr>" +
    "<tr><td class='agh-label'>Amount</td><td>" + (displayTotal ? "₹" + displayTotal : "") + "</td>" +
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
    "<tr><td class='agh-label'>Check-Out</td><td>Date: " + checkOutDate + "</td><td colspan='2'>Time: &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</td><td class='agh-label'>Guest Signature</td><td></td></tr>" +
  "</table>";

  document.getElementById("printableBookingForm").innerHTML = html;
  document.getElementById("confirmFormModal").classList.remove("hidden");
}

function sendBookingFormWhatsApp(target) {
  var f = activeConfirmForm;
  if (!f || !f.roomId) return;

  var advText = "";
  var totalPrice = parseFloat(f.price);
  if (!isNaN(totalPrice) && totalPrice > 0) {
    var adv = Math.round(totalPrice * 0.5);
    advText = "• *Total Amount:* ₹" + totalPrice + "\n• *50% Advance Paid:* ₹" + adv + " (Balance at check-in: ₹" + (totalPrice - adv) + ")\n";
  }

  var msg = "";
  var targetPhone = "";

  if (target === "customer") {
    targetPhone = f.phone ? (f.phone.length === 10 ? "91" + f.phone : f.phone) : "";
    if (!targetPhone || targetPhone.length < 10) {
      var entered = prompt("Enter customer 10-digit WhatsApp number:");
      if (!entered) return;
      var cleaned = cleanPhoneNumber(entered);
      if (cleaned.length < 10) {
        alert("Please enter a valid 10-digit mobile number.");
        return;
      }
      targetPhone = "91" + cleaned;
      activeConfirmForm.phone = cleaned;
    }
    msg = "*BOOKING CONFIRMED — Ashish Guest House, Udaipur*\n\n" +
      (f.regNo ? "• *Reg. No.:* " + f.regNo + "\n" : "• *Reg. No.:* \n") +
      "• *Guest Name:* " + f.guestName + "\n" +
      "• *Room No.:* " + f.roomLabel + "\n" +
      "• *Check-In:* " + f.checkIn + " (12:00 PM)\n" +
      "• *Check-Out:* " + f.checkOut + " (11:00 AM)\n" +
      advText + "\n" +
      "Thank you for your payment! Your booking is confirmed. Please keep this message handy at check-in.";
  } else {
    // Staff entry WhatsApp (+91 89552 45078)
    targetPhone = ENQUIRY_WHATSAPP;
    msg = "*NEW CONFIRMED ENTRY — Ashish Guest House*\n\n" +
      (f.regNo ? "• *Reg. No.:* " + f.regNo + "\n" : "• *Reg. No.:* \n") +
      "• *Guest Name:* " + f.guestName + "\n" +
      "• *Customer Mobile:* " + (f.phone || "Not provided") + "\n" +
      "• *Room No.:* " + f.roomLabel + "\n" +
      "• *Check-In:* " + f.checkIn + " (12:00 PM)\n" +
      "• *Check-Out:* " + f.checkOut + " (11:00 AM)\n" +
      advText + "\n" +
      "Please update the guest register entry upon arrival.";
  }

  window.open("https://wa.me/" + targetPhone + "?text=" + encodeURIComponent(msg), "_blank");
}

function toggleBookingFormPaymentFields() {
  var isReceived = document.getElementById("bfPaymentReceived").checked;
  var paidEl = document.getElementById("bfPaidInput");
  var dueEl = document.getElementById("bfDueInput");
  paidEl.disabled = !isReceived;
  dueEl.disabled = !isReceived;
  if (isReceived && !paidEl.value && activeConfirmForm && activeConfirmForm.price) {
    var total = parseFloat(activeConfirmForm.price);
    if (!isNaN(total) && total > 0) {
      var adv = Math.round(total * 0.5);
      paidEl.value = adv;
      dueEl.value = total - adv;
    }
  }
}

function updateBookingFormDue() {
  var paidEl = document.getElementById("bfPaidInput");
  var dueEl = document.getElementById("bfDueInput");
  var total = parseFloat(activeConfirmForm && activeConfirmForm.price);
  var paid = parseFloat(paidEl.value);
  if (!isNaN(total) && total > 0 && !isNaN(paid)) {
    dueEl.value = Math.max(0, total - paid);
  }
}

function closeConfirmationForm() {
  document.getElementById("confirmFormModal").classList.add("hidden");
}
