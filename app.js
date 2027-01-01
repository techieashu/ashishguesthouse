// Firebase Realtime Database Connection
var firebaseConfig = {
  databaseURL: "https://ashishguesthouse-6c75a-default-rtdb.asia-southeast1.firebasedatabase.app"
};
firebase.initializeApp(firebaseConfig);
var dbRef = firebase.database().ref("blocks");
var enquiriesRef = firebase.database().ref("enquiries");
var rentalPaymentsRef = firebase.database().ref("rentalPayments");
var cloudRentalPayments = {};

rentalPaymentsRef.on("value", function(snapshot) {
  cloudRentalPayments = snapshot.val() || {};
  if (currentRole === "admin" && currentTab === "RENTALS") renderRentalsCalendar();
});
var cloudEnquiries = {};
var activeEnquiryId = null;

enquiriesRef.on("value", function(snapshot) {
  cloudEnquiries = snapshot.val() || {};
  if (currentRole === "admin") renderPendingEnquiries();
});

var STAFF_PIN = "staff";
var currentRole = null; // "customer", "staff", or "admin"
var pendingPinRole = null;
var currentTab = "ALL";
var currentCheckinsDay = "today";
var activeModalRoomIds = []; // Supports single OR multi-room selection
var selectedRoomIds = [];    // Checkboxes on room cards (Admin)
var paymentPctMode = 50;     // 50, 100, or 'custom'
var lastReportGroups = [];
var lastCheckinGroups = [];   // Grouped reservations for search filtering
var activeCancelTarget = null; // { roomIds, dates, label }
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
  if (digits.length === 11 && digits.charAt(0) === "0") digits = digits.slice(1);
  if (digits.length === 12 && digits.slice(0, 2) === "91") digits = digits.slice(2);
  if (digits.length > 10) digits = digits.slice(-10);
  return digits;
}

function handlePhoneInput(el) {
  if (!el) return;
  var cleaned = cleanPhoneNumber(el.value);
  if (el.value !== cleaned) el.value = cleaned;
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

function getRoomObj(roomId) {
  for (var i = 0; i < ROOMS.length; i++) {
    if (ROOMS[i].id === roomId) return ROOMS[i];
  }
  return null;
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
  var saved = "";
  try { saved = localStorage.getItem("agh_saved_staff_pin") || ""; } catch (e) {}
  document.getElementById("pinInput").value = saved;
  document.getElementById("pinInput").focus();
}
function hideAdminPinBox() { pendingPinRole = null; document.getElementById("pinBox").classList.add("hidden"); }
function enterAsCustomer() { currentRole = "customer"; openApp(); }
function enterAsStaff() { showStaffPinBox(); }

function verifyPin() {
  var val = document.getElementById("pinInput").value;
  var remember = document.getElementById("rememberPinCheck") && document.getElementById("rememberPinCheck").checked;
  if (pendingPinRole === "admin" && val === ADMIN_PIN) {
    try { if (remember) localStorage.setItem("agh_saved_admin_pin", val); else localStorage.removeItem("agh_saved_admin_pin"); } catch (e) {}
    currentRole = "admin";
    openApp();
  } else if (pendingPinRole === "staff" && val.toLowerCase() === STAFF_PIN) {
    try { if (remember) localStorage.setItem("agh_saved_staff_pin", val); else localStorage.removeItem("agh_saved_staff_pin"); } catch (e) {}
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
  var enquiriesTab = document.getElementById("tabEnquiries");
  var rentalsTab = document.getElementById("tabRentals");
  var reportsTab = document.getElementById("tabReports");
  var analyticsTab = document.getElementById("tabAnalytics");
  var occupiedWrap = document.getElementById("adminShowOccupiedWrap");
  var todayCheckinsSec = document.getElementById("todayCheckinsSection");
  var mainControlsWrap = document.getElementById("mainControlsWrap");
  document.getElementById("showOccupied").checked = false;

  if (currentRole === "admin") {
    document.getElementById("appShell").classList.add("admin-mode");
    badge.textContent = "Admin Mode (Live Sync)";
    if (enquiriesTab) enquiriesTab.classList.remove("hidden");
    rentalsTab.classList.remove("hidden");
    reportsTab.classList.remove("hidden");
    if (analyticsTab) analyticsTab.classList.remove("hidden");
    occupiedWrap.classList.remove("hidden");
    todayCheckinsSec.classList.remove("hidden");
    mainControlsWrap.classList.remove("hidden");
    if (document.getElementById("houseRulesCard")) document.getElementById("houseRulesCard").classList.add("hidden");
  } else if (currentRole === "staff") {
    document.getElementById("appShell").classList.remove("admin-mode");
    badge.textContent = "Staff View (Yesterday / Today / Tomorrow)";
    if (enquiriesTab) enquiriesTab.classList.add("hidden");
    rentalsTab.classList.add("hidden");
    reportsTab.classList.add("hidden");
    if (analyticsTab) analyticsTab.classList.add("hidden");
    occupiedWrap.classList.add("hidden");
    todayCheckinsSec.classList.remove("hidden");
    mainControlsWrap.classList.add("hidden");
    if (document.getElementById("houseRulesCard")) document.getElementById("houseRulesCard").classList.add("hidden");
  } else {
    document.getElementById("appShell").classList.remove("admin-mode");
    badge.textContent = "Customer View";
    if (enquiriesTab) enquiriesTab.classList.add("hidden");
    rentalsTab.classList.add("hidden");
    reportsTab.classList.add("hidden");
    if (analyticsTab) analyticsTab.classList.add("hidden");
    occupiedWrap.classList.add("hidden");
    todayCheckinsSec.classList.add("hidden");
    mainControlsWrap.classList.remove("hidden");
    if (document.getElementById("houseRulesCard")) document.getElementById("houseRulesCard").classList.remove("hidden");
    if (currentTab === "RENTALS" || currentTab === "REPORTS") currentTab = "ALL";
  }
  renderAll();
}

function switchRole() {
  document.getElementById("appShell").classList.add("hidden");
  document.getElementById("roleGate").classList.remove("hidden");
  hideAdminPinBox();
}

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

/* FILTERS & TABS */
function syncCheckOutMin() {
  var checkIn = document.getElementById("checkIn").value;
  var checkOutEl = document.getElementById("checkOut");
  if (checkOutEl.value <= checkIn) checkOutEl.value = addDays(checkIn, 1);
}
function submitSearch() { syncCheckOutMin(); renderAll(); }

function setTab(tab) {
  currentTab = tab;
  var ids = ["tabAll", "tabGV", "tabUP", "tabEnquiries", "tabRentals", "tabReports", "tabAnalytics"];
  for (var i = 0; i < ids.length; i++) document.getElementById(ids[i]).classList.remove("active");
  if (tab === "ALL") document.getElementById("tabAll").classList.add("active");
  if (tab === "GV") document.getElementById("tabGV").classList.add("active");
  if (tab === "UP") document.getElementById("tabUP").classList.add("active");
  if (tab === "ENQUIRIES" && document.getElementById("tabEnquiries")) document.getElementById("tabEnquiries").classList.add("active");
  if (tab === "RENTALS") document.getElementById("tabRentals").classList.add("active");
  if (tab === "REPORTS") document.getElementById("tabReports").classList.add("active");
  if (tab === "ANALYTICS" && document.getElementById("tabAnalytics")) document.getElementById("tabAnalytics").classList.add("active");
  renderAll();
}


/* LOGICAL GUEST & ROOM VALIDATION (#2) */
function enforceGuestRoomLogic() {
  var adultsEl = document.getElementById("adults");
  var childEl = document.getElementById("children10");
  var roomsEl = document.getElementById("numRooms");
  if (!adultsEl || !childEl || !roomsEl) return;

  var adults = Math.max(1, parseInt(adultsEl.value, 10) || 1);
  var children = Math.max(0, parseInt(childEl.value, 10) || 0);
  var totalGuests = adults + children;
  var rooms = Math.max(1, parseInt(roomsEl.value, 10) || 1);

  // 1 adult/guest cannot book multiple rooms; cap rooms to total guests
  if (rooms > totalGuests) {
    rooms = totalGuests;
    roomsEl.value = rooms;
  }
  roomsEl.max = Math.min(25, totalGuests);
}

function handleMultiSelectAction() {
  if (currentRole === "admin") {
    openMultiRoomBlockModal();
    return;
  }
  // Customer multi-room WhatsApp enquiry
  if (selectedRoomIds.length === 0) return;
  var checkIn = document.getElementById("checkIn").value;
  var checkOut = document.getElementById("checkOut").value;
  var adults = document.getElementById("adults").value;
  var children10 = document.getElementById("children10").value;
  var roomObjs = selectedRoomIds.map(getRoomObj).filter(Boolean);
  var lines = roomObjs.map(function(rm) {
    return "• " + rm.label + " (" + rm.propName + " - " + rm.bed + ", " + rm.ac + ")" +
      (rm.mattress !== "No" ? " [Extra mattress ₹300]" : "");
  }).join("\n");

  var msg = "Hi Ashish Guest House, I want to enquire about these " + roomObjs.length + " rooms:\n" + lines +
    "\n• Check-in: " + checkIn + " (12:00 PM)" +
    "\n• Check-out: " + checkOut + " (11:00 AM)" +
    "\n• Guests: " + adults + " Adult(s)" + (parseInt(children10, 10) > 0 ? " + " + children10 + " Child(>10 yrs)" : "");
  window.open("https://wa.me/" + ENQUIRY_WHATSAPP + "?text=" + encodeURIComponent(msg), "_blank");
}

/* MULTI-ROOM SELECTION (#7) */
function toggleRoomSelection(roomId) {
  var idx = selectedRoomIds.indexOf(roomId);
  if (idx === -1) selectedRoomIds.push(roomId);
  else selectedRoomIds.splice(idx, 1);
  updateMultiSelectBar();
  renderAll();
}
function clearSelectedRooms() {
  selectedRoomIds = [];
  updateMultiSelectBar();
  renderAll();
}
function updateMultiSelectBar() {
  var bar = document.getElementById("multiSelectBar");
  var txt = document.getElementById("multiSelectText");
  if (!bar) return;
  if ((currentRole === "admin" || currentRole === "customer") && selectedRoomIds.length > 0 && currentTab !== "RENTALS" && currentTab !== "REPORTS") {
    var actionBtnEl = document.getElementById("multiSelectActionBtn");
    if (actionBtnEl) actionBtnEl.textContent = currentRole === "admin" ? "Block & Quote Selected" : "Enquire Selected on WhatsApp";
    bar.classList.remove("hidden");
    txt.innerHTML = "<strong>" + selectedRoomIds.length + "</strong> room(s) selected: " +
      selectedRoomIds.map(function(id) { return id.replace("-", " "); }).join(", ");
  } else {
    bar.classList.add("hidden");
  }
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
        (currentRole === "admin" ? "<button class='btn-danger' onclick=\"openCancelByIndex('checkin'," + i + ")\">Cancel</button>" : "") +
      "</div>" +
    "</div>";
  }
  listEl.innerHTML = html;
}

function renderAll() {
  if (currentRole === "staff") { renderTodayCheckins(); return; }
  if (currentRole === "admin") { renderTodayCheckins(); }
  updateMultiSelectBar();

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
  var enquiriesContainer = document.getElementById("enquiriesContainer");
  var rentalsContainer = document.getElementById("rentalsContainer");
  var reportsContainer = document.getElementById("reportsContainer");
  var analyticsContainer = document.getElementById("analyticsContainer");
  var statsBar = document.getElementById("statsBar");

  roomsContainer.classList.add("hidden");
  if (enquiriesContainer) enquiriesContainer.classList.add("hidden");
  rentalsContainer.classList.add("hidden");
  reportsContainer.classList.add("hidden");
  if (analyticsContainer) analyticsContainer.classList.add("hidden");
  statsBar.classList.add("hidden");

  if (currentTab === "ENQUIRIES" && currentRole === "admin") { if (enquiriesContainer) enquiriesContainer.classList.remove("hidden"); renderPendingEnquiries(); return; }
  if (currentTab === "RENTALS" && currentRole === "admin") { rentalsContainer.classList.remove("hidden"); renderRentalsCalendar(); return; }
  if (currentTab === "REPORTS" && currentRole === "admin") { reportsContainer.classList.remove("hidden"); loadReport("today"); return; }
  if (currentTab === "ANALYTICS" && currentRole === "admin") { if (analyticsContainer) analyticsContainer.classList.remove("hidden"); renderAnalytics(); return; }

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
    if (!note) { freeCount++; totalFreeBeds += r.capacity; }
    filtered.push({ room: r, note: note });
  }

  statsBar.textContent = isMultiRoomGroup
    ? freeCount + " available room(s) · Total free capacity: " + totalFreeBeds + " guests (requested: " + numRooms + " room(s), " + requiredBeds + " guests)"
    : (showOccupied ? filtered.length + " room(s) shown · " + freeCount + " available · " + (filtered.length - freeCount) + " occupied" : freeCount + " available room(s) for selected dates");

  if (filtered.length === 0) {
    roomsContainer.innerHTML = "<div class='rules-card'>No available rooms match <strong>" + requiredBeds + " person(s)</strong> for these dates.</div>";
    return;
  }

  var html = "";
  for (var j = 0; j < filtered.length; j++) {
    var item = filtered[j];
    var rm = item.room;
    var isBooked = Boolean(item.note);
    var isSelected = selectedRoomIds.indexOf(rm.id) !== -1;

    var actionBtn = "";
    if (currentRole === "admin") {
      actionBtn = "<button class='btn-primary' onclick=\"openBlockModal('" + rm.id + "')\">" +
        (isBooked ? "Manage / Cancel Room" : "Block & Send Quote") + "</button>";
    } else {
      var msg = "Hi Ashish Guest House, I want to enquire about " + rm.label + " (" + rm.propName + " - " +
        rm.bed + ", " + rm.ac + ") from " + checkIn + " (Check-in 12:00 PM) to " + checkOut +
        " (Check-out 11:00 AM) for " + adults + " adult(s)" +
        (children10 > 0 ? " + " + children10 + " child(>10 yrs)" : "") +
        (rm.mattress !== "No" ? ". (Extra mattress available: ₹300)" : ".");
      actionBtn = "<a class='btn-whatsapp' href='https://wa.me/" + ENQUIRY_WHATSAPP + "?text=" + encodeURIComponent(msg) + "' target='_blank'>Enquire on WhatsApp</a>";
    }

    var selectHtml = ((currentRole === "admin" || currentRole === "customer") && !isBooked)
      ? "<label class='select-room-label'><input type='checkbox' " + (isSelected ? "checked" : "") + " onchange=\"toggleRoomSelection('" + rm.id + "')\"> Select</label>"
      : "";

    html += "<div class='room-card" + (isSelected ? " selected" : "") + "'>" +
      "<div class='room-img-wrap'>" +
        "<img src='" + rm.img + "' alt='" + rm.label + "' loading='lazy'>" +
        "<span class='prop-pill'>" + rm.propName + "</span>" +
        "<span class='status-pill " + (isBooked ? "status-booked" : "status-free") + "'>" + (isBooked ? "Occupied" : "Available") + "</span>" +
        selectHtml +
      "</div>" +
      "<div class='room-body'>" +
        "<div class='room-title-row'><span class='room-title'>" + rm.label + "</span><span class='room-size'>" + rm.size + "</span></div>" +
        "<div class='badges'>" +
          "<span class='badge badge-cap'>Max " + rm.capacity + " Person (" + rm.bed + ")</span>" +
          "<span class='badge'>" + rm.ac + "</span>" +
          "<span class='badge'>" + rm.attach + "</span>" +
          (rm.mattress !== "No" ? "<span class='badge'>Extra Mattress (₹300)</span>" : "") +
        "</div>" +
        "<div class='room-price-row'><span class='room-price-val'>Approx. " + getApproxPriceInfo(rm).range + "</span><span class='room-price-note'>/ night</span></div>" +
        (currentRole === "admin" ? "<div class='admin-price-tip'><strong>Admin Tip:</strong> " + getApproxPriceInfo(rm).tip + "</div>" : "") +
        (isBooked && currentRole === "admin" ? "<div class='booking-note'><strong>Blocked:</strong> " + item.note + "</div>" : "") +
        actionBtn +
      "</div></div>";
  }
  roomsContainer.innerHTML = html;
}


/* APPROXIMATE PRICING HELPER (Customer & Admin Room Cards) */
function getApproxPriceInfo(rm) {
  if (!rm) return { range: "₹1,500 – ₹2,000", tip: "Standard double rate" };
  if (rm.capacity >= 4) return { range: "₹3,000 – ₹4,000", tip: "Family room · +20–30% on weekends/holidays" };
  if (rm.capacity === 3 || rm.mattress !== "No") return { range: "₹2,000 – ₹2,500", tip: "Includes extra mattress option (+₹300)" };
  if (rm.capacity === 1 || rm.ac === "Non-AC" && rm.attach === "Non-Attach") return { range: "₹800 – ₹1,200", tip: "Budget / Single room" };
  return { range: "₹1,500 – ₹2,000", tip: "Standard double · adjust for peak demand" };
}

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

/* PAYMENT PERCENTAGE SELECTOR (#9) */
function setPaymentPct(mode) {
  paymentPctMode = mode;
  document.getElementById("pct50Btn").classList.remove("active");
  document.getElementById("pct100Btn").classList.remove("active");
  document.getElementById("pctCustomBtn").classList.remove("active");
  var customInput = document.getElementById("customPctInput");
  if (mode === 50) { document.getElementById("pct50Btn").classList.add("active"); customInput.classList.add("hidden"); }
  else if (mode === 100) { document.getElementById("pct100Btn").classList.add("active"); customInput.classList.add("hidden"); }
  else { document.getElementById("pctCustomBtn").classList.add("active"); customInput.classList.remove("hidden"); customInput.focus(); }
  updateAdvancePreview();
}
function getSelectedPct() {
  if (paymentPctMode === 100) return 100;
  if (paymentPctMode === "custom") {
    var v = parseFloat(document.getElementById("customPctInput").value);
    if (!isNaN(v) && v >= 1 && v <= 100) return v;
  }
  return 50;
}

/* ADMIN BLOCK MODAL (SINGLE OR MULTI-ROOM) */
function openBlockModal(roomId) {
  activeModalRoomIds = [roomId];
  openBlockModalCore();
}
function openMultiRoomBlockModal() {
  if (selectedRoomIds.length === 0) return;
  activeModalRoomIds = selectedRoomIds.slice();
  openBlockModalCore();
}
function openBlockModalCore() {
  var checkIn = document.getElementById("checkIn").value;
  var checkOut = document.getElementById("checkOut").value;
  var adults = document.getElementById("adults").value;
  var children10 = document.getElementById("children10").value;
  var dates = getDatesInRange(checkIn, checkOut);

  var roomObjs = activeModalRoomIds.map(getRoomObj).filter(Boolean);
  var labels = roomObjs.map(function(rm) { return rm.label + " (" + rm.propName + ")"; }).join(", ");
  var anyExisting = activeModalRoomIds.some(function(id) { return Boolean(getBookingNoteForRoom(id, dates)); });
  var hasMattress = roomObjs.some(function(rm) { return rm.mattress !== "No"; });

  document.getElementById("modalRoomTitle").textContent = roomObjs.length > 1
    ? "Block & Quote " + roomObjs.length + " Rooms"
    : roomObjs[0].label + " · " + roomObjs[0].propName;

  document.getElementById("modalPrefillSummary").innerHTML =
    "<strong>Room(s):</strong> " + labels + "<br>" +
    "<strong>Check-in:</strong> " + checkIn + " (12:00 PM) &middot; <strong>Check-out:</strong> " + checkOut + " (11:00 AM)<br>" +
    "<strong>Guests:</strong> " + adults + " Adult(s)" + (parseInt(children10, 10) > 0 ? " + " + children10 + " Child(>10 yrs)" : "") +
    (hasMattress ? "<br><strong>Extra Mattress:</strong> Available at ₹300 per mattress" : "");

  var tips = [];
  for (var dIdx = 0; dIdx < dates.length; dIdx++) {
    var dt = dates[dIdx];
    var nextDt = addDays(dt, 1);
    if (CALENDAR_EVENTS_2027[dt]) tips.push("• <strong>" + dt + ":</strong> " + CALENDAR_EVENTS_2027[dt].event + " (" + CALENDAR_EVENTS_2027[dt].demand + ")");
    if (CALENDAR_EVENTS_2027[nextDt]) tips.push("• <strong>Price Alert (1 day before " + CALENDAR_EVENTS_2027[nextDt].event + "):</strong> Consider increasing price on " + dt + ".");
  }
  var freeRoomsCount = getAvailableCountForDates(dates);
  var tooltipEl = document.getElementById("demandTooltip");
  tooltipEl.className = tips.length > 0 ? "demand-tooltip" : "demand-tooltip normal";
  tooltipEl.innerHTML = tips.length > 0
    ? "<strong>Pricing &amp; Inventory Tips:</strong><br>" + tips.join("<br>")
    : "<strong>Pricing Tip:</strong> Normal demand (" + freeRoomsCount + "/" + ROOMS.length + " rooms free).";
  tooltipEl.classList.remove("hidden");

  var custPhoneEl = document.getElementById("custPhone");
  custPhoneEl.value = "";
  custPhoneEl.removeAttribute("maxlength");
  custPhoneEl.oninput = function() { handlePhoneInput(this); };
  custPhoneEl.onpaste = function() { var s = this; setTimeout(function() { handlePhoneInput(s); }, 0); };
  document.getElementById("negPrice").value = "";
  document.getElementById("guestName").value = "";
  activeEnquiryId = null;
  var pv = document.getElementById("paymentVerifiedCheck");
  if (pv) { pv.checked = false; toggleBlockConfirmBtn(); }
  setPaymentPct(50);

  var unblockBtn = document.getElementById("unblockBtn");
  if (anyExisting) unblockBtn.classList.remove("hidden"); else unblockBtn.classList.add("hidden");
  document.getElementById("blockModal").classList.remove("hidden");
}

function closeBlockModal() {
  document.getElementById("blockModal").classList.add("hidden");
  activeModalRoomIds = [];
}

function updateAdvancePreview() {
  var price = parseFloat(document.getElementById("negPrice").value);
  var pct = getSelectedPct();
  var el = document.getElementById("advancePreview");
  if (!isNaN(price) && price > 0) {
    var adv = Math.round(price * (pct / 100));
    el.innerHTML = (pct === 100 ? "Full Payment (100%): " : "Advance to Confirm (" + pct + "%): ") +
      "<strong>&#8377;" + adv + "</strong> (Due at check-in: &#8377;" + (price - adv) + ")";
  } else {
    el.innerHTML = "Advance to Confirm (" + pct + "%): <strong>&#8377;--</strong>";
  }
}

function saveCloudBlock(note) {
  var checkIn = document.getElementById("checkIn").value;
  var checkOut = document.getElementById("checkOut").value;
  var dates = getDatesInRange(checkIn, checkOut);
  var updates = {};
  for (var i = 0; i < dates.length; i++) {
    var d = dates[i];
    if (!cloudBlocks[d]) cloudBlocks[d] = {};
    for (var r = 0; r < activeModalRoomIds.length; r++) {
      var rid = activeModalRoomIds[r];
      updates[d + "/" + rid] = note;
      cloudBlocks[d][rid] = note;
    }
  }
  saveLocalCache(cloudBlocks);
  dbRef.update(updates);
}

function blockRoomOnly() {
  var name = document.getElementById("guestName").value.trim() || "Blocked";
  var price = document.getElementById("negPrice").value.trim();
  var phone = cleanPhoneNumber(document.getElementById("custPhone").value);
  if (!phone || phone.length < 10) { alert("Please enter the customer's 10-digit mobile number before blocking."); document.getElementById("custPhone").focus(); return; }
  var pct = getSelectedPct();
  var adv = price ? Math.round(parseFloat(price) * (pct / 100)) : 0;
  var note = price ? name + " (₹" + price + " - Adv ₹" + adv + " pending) | Ph: " + phone : name + " | Ph: " + phone;
  saveCloudBlock(note);
  selectedRoomIds = [];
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
  var pct = getSelectedPct();
  var advance = Math.round(price * (pct / 100));
  var due = price - advance;
  var roomObjs = activeModalRoomIds.map(getRoomObj).filter(Boolean);
  var checkIn = document.getElementById("checkIn").value;
  var checkOut = document.getElementById("checkOut").value;
  var adults = document.getElementById("adults").value;
  var children10 = document.getElementById("children10").value;

  saveCloudBlock(guestName + " (₹" + price + " - Adv ₹" + advance + " pending) | Ph: " + rawPhone);

  var roomLines = roomObjs.map(function(rm) {
    return "• *" + rm.label + "* (" + rm.propName + " - " + rm.bed + ", " + rm.ac + ", " + rm.size + ")\n  Photo: https://ashishguesthouse.vercel.app/" + rm.img;
  }).join("\n");
  var hasMattress = roomObjs.some(function(rm) { return rm.mattress !== "No"; });
  var firstProp = roomObjs[0] ? roomObjs[0].prop : "GV";

  var msg = "Hello " + guestName + ",\n\n" +
    "Thank you for your enquiry at *Ashish Guest House, Udaipur*.\n" +
    "*Selected Room(s):*\n" + roomLines + "\n" +
    "• *Check-in:* " + checkIn + " at 12:00 PM\n" +
    "• *Check-out:* " + checkOut + " at 11:00 AM\n" +
    "• *Guests:* " + adults + " Adult(s)" + (parseInt(children10, 10) > 0 ? " + " + children10 + " Child(>10 yrs)" : "") + "\n" +
    "• *Total Price:* ₹" + price + "\n" +
    (hasMattress ? "• *Extra Mattress:* ₹300 (if needed)\n" : "") +
    "• *Google Maps Location:* " + PROPERTY_MAP_LINKS[firstProp] + "\n\n" +
    "To block and confirm, please pay *" + pct + "% (₹" + advance + ")*" + (due > 0 ? " (Balance at check-in: ₹" + due + ")" : " (Full payment)") +
    ". Without payment, the booking will not be counted.\n\n" +
    "_Note: Early check-in & late check-out are subject to availability. No alcohol and no smoking._";

  selectedRoomIds = [];
  window.open("https://wa.me/" + phone + "?text=" + encodeURIComponent(msg), "_blank");
  closeBlockModal();
  renderAll();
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
      policyNote;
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


/* 2-STEP ADMIN WORKFLOW: SEND QUOTE -> PENDING ENQUIRIES -> VERIFY PAYMENT & BLOCK */
function toggleBlockConfirmBtn() {
  var pv = document.getElementById("paymentVerifiedCheck");
  var btn = document.getElementById("confirmBlockBtn");
  if (!btn) return;
  if (pv && pv.checked) {
    btn.disabled = false;
    btn.classList.remove("btn-disabled");
  } else {
    btn.disabled = true;
    btn.classList.add("btn-disabled");
  }
}

function sendQuoteWithoutBlocking() {
  var rawPhone = cleanPhoneNumber(document.getElementById("custPhone").value);
  var priceStr = document.getElementById("negPrice").value.trim();
  var guestName = document.getElementById("guestName").value.trim() || "Guest";
  if (!rawPhone || rawPhone.length < 10) { alert("Please enter the customer's 10-digit WhatsApp number."); return; }
  if (!priceStr || parseFloat(priceStr) <= 0) { alert("Please enter the negotiated price before sending."); return; }

  var phone = rawPhone.length === 10 ? "91" + rawPhone : rawPhone;
  var price = parseFloat(priceStr);
  var pct = getSelectedPct();
  var advance = Math.round(price * (pct / 100));
  var due = price - advance;
  var roomObjs = activeModalRoomIds.map(getRoomObj).filter(Boolean);
  var checkIn = document.getElementById("checkIn").value;
  var checkOut = document.getElementById("checkOut").value;
  var adults = parseInt(document.getElementById("adults").value, 10) || 1;
  var children10 = parseInt(document.getElementById("children10").value, 10) || 0;

  // Save to Firebase "enquiries" WITHOUT blocking the room
  var enqKey = "enq_" + Date.now();
  var enqObj = {
    id: enqKey,
    name: guestName,
    phone: rawPhone,
    roomIds: activeModalRoomIds.slice(),
    roomLabels: roomObjs.map(function(rm) { return rm.label; }).join(", "),
    checkIn: checkIn,
    checkOut: checkOut,
    adults: adults,
    children: children10,
    price: price,
    pct: pct,
    advance: advance,
    due: due,
    createdAt: new Date().toISOString()
  };
  cloudEnquiries[enqKey] = enqObj;
  enquiriesRef.child(enqKey).set(enqObj);

  var roomLines = roomObjs.map(function(rm) {
    return "• *" + rm.label + "* (" + rm.propName + " - " + rm.bed + ", " + rm.ac + ", " + rm.size + ")\n  Photo: https://ashishguesthouse.vercel.app/" + rm.img;
  }).join("\n");
  var hasMattress = roomObjs.some(function(rm) { return rm.mattress !== "No"; });
  var firstProp = roomObjs[0] ? roomObjs[0].prop : "GV";

  var msg = "Hello " + guestName + ",\n\n" +
    "Thank you for your enquiry at *Ashish Guest House, Udaipur*.\n" +
    "*Selected Room(s):*\n" + roomLines + "\n" +
    "• *Check-in:* " + checkIn + " at 12:00 PM\n" +
    "• *Check-out:* " + checkOut + " at 11:00 AM\n" +
    "• *Guests:* " + adults + " Adult(s)" + (children10 > 0 ? " + " + children10 + " Child(>10 yrs)" : "") + "\n" +
    "• *Total Price:* ₹" + price + "\n" +
    (hasMattress ? "• *Extra Mattress:* ₹300 (if needed)\n" : "") +
    "• *Google Maps Location:* " + PROPERTY_MAP_LINKS[firstProp] + "\n\n" +
    "To block and confirm, please pay *" + pct + "% (₹" + advance + ")*" + (due > 0 ? " (Balance at check-in: ₹" + due + ")" : " (Full payment)") +
    ". Rooms are *not blocked* until payment is confirmed.\n\n" +
    "_Note: Early check-in & late check-out are subject to availability. No alcohol and no smoking._";

  selectedRoomIds = [];
  window.open("https://wa.me/" + phone + "?text=" + encodeURIComponent(msg), "_blank");
  closeBlockModal();
  renderAll();
}

function blockRoomAfterPayment() {
  var pv = document.getElementById("paymentVerifiedCheck");
  if (!pv || !pv.checked) {
    alert("Please verify and tick the Payment Received checkbox before blocking the room.");
    return;
  }
  var rawPhone = cleanPhoneNumber(document.getElementById("custPhone").value);
  var priceStr = document.getElementById("negPrice").value.trim();
  var guestName = document.getElementById("guestName").value.trim() || "Guest";
  if (!rawPhone || rawPhone.length < 10) { alert("Please enter the customer's 10-digit mobile number."); return; }
  if (!priceStr || parseFloat(priceStr) <= 0) { alert("Please enter the total price."); return; }

  var price = parseFloat(priceStr);
  var pct = getSelectedPct();
  var advance = Math.round(price * (pct / 100));
  var note = guestName + " (₹" + price + " - Adv ₹" + advance + " paid) | Ph: " + rawPhone;
  saveCloudBlock(note);

  if (activeEnquiryId) {
    delete cloudEnquiries[activeEnquiryId];
    enquiriesRef.child(activeEnquiryId).remove();
    activeEnquiryId = null;
  }
  selectedRoomIds = [];
  closeBlockModal();
  renderAll();
}

function renderPendingEnquiries() {
  var listEl = document.getElementById("enquiriesList");
  var badge = document.getElementById("enquiriesCountBadge");
  if (!listEl) return;

  var keys = Object.keys(cloudEnquiries || {});
  if (badge) badge.textContent = keys.length;
  if (keys.length === 0) {
    listEl.innerHTML = "<div class='rules-card'>No pending enquiries right now.</div>";
    return;
  }

  keys.sort(function(a, b) {
    return (cloudEnquiries[b].createdAt || "").localeCompare(cloudEnquiries[a].createdAt || "");
  });

  var html = "";
  for (var i = 0; i < keys.length; i++) {
    var enq = cloudEnquiries[keys[i]];
    html += "<div class='enquiry-card'>" +
      "<div class='report-row-info'>" +
        "<div class='report-row-date'>" + enq.checkIn + " → " + enq.checkOut + " &middot; " + enq.roomLabels + "</div>" +
        "<div><strong>" + enq.name + "</strong> · " + enq.phone + "</div>" +
        "<div style='font-size:12px;color:#475569;'>Quote: ₹" + enq.price + " · Adv (" + enq.pct + "%): ₹" + enq.advance + " · Due: ₹" + enq.due + "</div>" +
      "</div>" +
      "<div class='enquiry-card-actions'>" +
        "<button class='btn-primary' onclick=\"openEnquiryToConfirm('" + enq.id + "')\">Confirm</button>" +
        "<button class='btn-danger' onclick=\"deleteEnquiry('" + enq.id + "')\">Delete</button>" +
      "</div></div>";
  }
  listEl.innerHTML = html;
}

function openEnquiryToConfirm(enqId) {
  var enq = cloudEnquiries[enqId];
  if (!enq) return;
  activeEnquiryId = enqId;
  activeModalRoomIds = enq.roomIds ? enq.roomIds.slice() : [];
  document.getElementById("checkIn").value = enq.checkIn;
  document.getElementById("checkOut").value = enq.checkOut;
  openBlockModalCore();
  activeEnquiryId = enqId;
  document.getElementById("custPhone").value = enq.phone || "";
  document.getElementById("negPrice").value = enq.price || "";
  document.getElementById("guestName").value = enq.name || "";
  setPaymentPct(enq.pct === 100 ? 100 : (enq.pct === 50 ? 50 : "custom"));
  if (enq.pct !== 50 && enq.pct !== 100 && document.getElementById("customPctInput")) {
    document.getElementById("customPctInput").value = enq.pct;
  }
  updateAdvancePreview();
}

function deleteEnquiry(enqId) {
  delete cloudEnquiries[enqId];
  enquiriesRef.child(enqId).remove();
  renderPendingEnquiries();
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

/* ADMIN ANALYTICS DATA (Jan 2024 - Dec 2026, from summarized accounts & expenses sheets) */
var INCOME_EXP_DATA = {"UP": [{"ym": "2024-01", "year": 2024, "m": 1, "month": "Jan 2024", "direct": 35700, "cash": 0, "online": 35700, "rent": 6500, "agoda": 0, "mmt": 0, "ota": 5774, "income": 47974, "light": 4328, "salary": 12000, "opExp": 16328, "misc": 0, "exp": 16328}, {"ym": "2024-02", "year": 2024, "m": 2, "month": "Feb 2024", "direct": 29850, "cash": 0, "online": 29850, "rent": 6500, "agoda": 0, "mmt": 0, "ota": 5889, "income": 42239, "light": 0, "salary": 12000, "opExp": 12000, "misc": 0, "exp": 12000}, {"ym": "2024-03", "year": 2024, "m": 3, "month": "Mar 2024", "direct": 60950, "cash": 0, "online": 60950, "rent": 14500, "agoda": 0, "mmt": 0, "ota": 16924, "income": 92374, "light": 6308, "salary": 12000, "opExp": 18308, "misc": 0, "exp": 18308}, {"ym": "2024-04", "year": 2024, "m": 4, "month": "Apr 2024", "direct": 19750, "cash": 0, "online": 19750, "rent": 16500, "agoda": 0, "mmt": 0, "ota": 6376, "income": 42626, "light": 0, "salary": 13000, "opExp": 13000, "misc": 0, "exp": 13000}, {"ym": "2024-05", "year": 2024, "m": 5, "month": "May 2024", "direct": 29100, "cash": 0, "online": 29100, "rent": 42000, "agoda": 0, "mmt": 0, "ota": 7177, "income": 78277, "light": 5843, "salary": 13000, "opExp": 18843, "misc": 0, "exp": 18843}, {"ym": "2024-06", "year": 2024, "m": 6, "month": "Jun 2024", "direct": 29950, "cash": 0, "online": 29950, "rent": 28000, "agoda": 0, "mmt": 0, "ota": 513, "income": 58463, "light": 0, "salary": 13000, "opExp": 13000, "misc": 0, "exp": 13000}, {"ym": "2024-07", "year": 2024, "m": 7, "month": "Jul 2024", "direct": 43800, "cash": 0, "online": 43800, "rent": 48000, "agoda": 0, "mmt": 0, "ota": 1600, "income": 93400, "light": 12581, "salary": 13000, "opExp": 25581, "misc": 0, "exp": 25581}, {"ym": "2024-08", "year": 2024, "m": 8, "month": "Aug 2024", "direct": 34050, "cash": 0, "online": 34050, "rent": 23000, "agoda": 0, "mmt": 0, "ota": 7030, "income": 64080, "light": 2156, "salary": 13000, "opExp": 15156, "misc": 0, "exp": 15156}, {"ym": "2024-09", "year": 2024, "m": 9, "month": "Sep 2024", "direct": 29280, "cash": 0, "online": 29280, "rent": 53500, "agoda": 0, "mmt": 0, "ota": 0, "income": 82780, "light": 17845, "salary": 13000, "opExp": 30845, "misc": 0, "exp": 30845}, {"ym": "2024-10", "year": 2024, "m": 10, "month": "Oct 2024", "direct": 26781, "cash": 0, "online": 26781, "rent": 29500, "agoda": 0, "mmt": 0, "ota": 3309, "income": 59590, "light": 1267, "salary": 13000, "opExp": 14267, "misc": 0, "exp": 14267}, {"ym": "2024-11", "year": 2024, "m": 11, "month": "Nov 2024", "direct": 158727, "cash": 0, "online": 158727, "rent": 29500, "agoda": 0, "mmt": 0, "ota": 16777, "income": 205004, "light": 11342, "salary": 14000, "opExp": 25342, "misc": 0, "exp": 25342}, {"ym": "2024-12", "year": 2024, "m": 12, "month": "Dec 2024", "direct": 120552, "cash": 0, "online": 120552, "rent": 13000, "agoda": 0, "mmt": 0, "ota": 13802, "income": 147354, "light": 1722, "salary": 14000, "opExp": 15722, "misc": 0, "exp": 15722}, {"ym": "2025-01", "year": 2025, "m": 1, "month": "Jan 2025", "direct": 47344, "cash": 0, "online": 47344, "rent": 6500, "agoda": 0, "mmt": 0, "ota": 1684, "income": 55528, "light": 1755, "salary": 14000, "opExp": 15755, "misc": 0, "exp": 15755}, {"ym": "2025-02", "year": 2025, "m": 2, "month": "Feb 2025", "direct": 52250, "cash": 0, "online": 52250, "rent": 14000, "agoda": 0, "mmt": 0, "ota": 10609, "income": 76859, "light": 2411, "salary": 15000, "opExp": 17411, "misc": 0, "exp": 17411}, {"ym": "2025-03", "year": 2025, "m": 3, "month": "Mar 2025", "direct": 16100, "cash": 0, "online": 16100, "rent": 14000, "agoda": 0, "mmt": 0, "ota": 0, "income": 30100, "light": 1639, "salary": 15000, "opExp": 16639, "misc": 0, "exp": 16639}, {"ym": "2025-04", "year": 2025, "m": 4, "month": "Apr 2025", "direct": 29600, "cash": 0, "online": 29600, "rent": 14000, "agoda": 0, "mmt": 0, "ota": 752, "income": 44352, "light": 1403, "salary": 15000, "opExp": 16403, "misc": 0, "exp": 16403}, {"ym": "2025-05", "year": 2025, "m": 5, "month": "May 2025", "direct": 34834, "cash": 0, "online": 34834, "rent": 24000, "agoda": 0, "mmt": 0, "ota": 0, "income": 58834, "light": 3087, "salary": 15000, "opExp": 18087, "misc": 0, "exp": 18087}, {"ym": "2025-06", "year": 2025, "m": 6, "month": "Jun 2025", "direct": 54400, "cash": 0, "online": 54400, "rent": 21250, "agoda": 0, "mmt": 0, "ota": 784, "income": 76434, "light": 1596, "salary": 15000, "opExp": 16596, "misc": 0, "exp": 16596}, {"ym": "2025-07", "year": 2025, "m": 7, "month": "Jul 2025", "direct": 28100, "cash": 0, "online": 28100, "rent": 20500, "agoda": 0, "mmt": 0, "ota": 784, "income": 49384, "light": 3321, "salary": 15000, "opExp": 18321, "misc": 0, "exp": 18321}, {"ym": "2025-08", "year": 2025, "m": 8, "month": "Aug 2025", "direct": 81200, "cash": 0, "online": 81200, "rent": 31000, "agoda": 0, "mmt": 0, "ota": 1965, "income": 114165, "light": 0, "salary": 15000, "opExp": 15000, "misc": 180000, "exp": 195000}, {"ym": "2025-09", "year": 2025, "m": 9, "month": "Sep 2025", "direct": 35200, "cash": 0, "online": 35200, "rent": 31500, "agoda": 0, "mmt": 0, "ota": 400, "income": 67100, "light": 1087, "salary": 15000, "opExp": 16087, "misc": 0, "exp": 16087}, {"ym": "2025-10", "year": 2025, "m": 10, "month": "Oct 2025", "direct": 90350, "cash": 0, "online": 90350, "rent": 24000, "agoda": 0, "mmt": 0, "ota": 4580, "income": 118930, "light": 0, "salary": 21000, "opExp": 21000, "misc": 0, "exp": 21000}, {"ym": "2025-11", "year": 2025, "m": 11, "month": "Nov 2025", "direct": 48300, "cash": 0, "online": 48300, "rent": 13000, "agoda": 0, "mmt": 0, "ota": 0, "income": 61300, "light": 0, "salary": 30000, "opExp": 30000, "misc": 0, "exp": 30000}, {"ym": "2025-12", "year": 2025, "m": 12, "month": "Dec 2025", "direct": 167100, "cash": 0, "online": 167100, "rent": 13000, "agoda": 0, "mmt": 0, "ota": 0, "income": 180100, "light": 0, "salary": 30000, "opExp": 30000, "misc": 0, "exp": 30000}, {"ym": "2026-01", "year": 2026, "m": 1, "month": "Jan 2026", "direct": 116470, "cash": 14950, "online": 101520, "rent": 6500, "agoda": 10319, "mmt": 11770, "ota": 22089, "income": 145059, "light": 0, "salary": 30000, "opExp": 30000, "misc": 0, "exp": 30000}, {"ym": "2026-02", "year": 2026, "m": 2, "month": "Feb 2026", "direct": 80120, "cash": 12350, "online": 67770, "rent": 6500, "agoda": 15151, "mmt": 3738, "ota": 18889, "income": 105509, "light": 0, "salary": 30000, "opExp": 30000, "misc": 0, "exp": 30000}, {"ym": "2026-03", "year": 2026, "m": 3, "month": "Mar 2026", "direct": 66480, "cash": 19220, "online": 47260, "rent": 16500, "agoda": 5117, "mmt": 3822, "ota": 8939, "income": 91919, "light": 0, "salary": 30000, "opExp": 30000, "misc": 0, "exp": 30000}, {"ym": "2026-04", "year": 2026, "m": 4, "month": "Apr 2026", "direct": 62100, "cash": 20250, "online": 41850, "rent": 13000, "agoda": 4095, "mmt": 1422, "ota": 5517, "income": 80617, "light": 0, "salary": 30000, "opExp": 30000, "misc": 0, "exp": 30000}, {"ym": "2026-05", "year": 2026, "m": 5, "month": "May 2026", "direct": 65200, "cash": 15400, "online": 49800, "rent": 13000, "agoda": 573, "mmt": 1015, "ota": 1588, "income": 79788, "light": 0, "salary": 30000, "opExp": 30000, "misc": 0, "exp": 30000}, {"ym": "2026-06", "year": 2026, "m": 6, "month": "Jun 2026", "direct": 96250, "cash": 22950, "online": 73300, "rent": 24000, "agoda": 1719, "mmt": 534, "ota": 2253, "income": 122503, "light": 0, "salary": 30000, "opExp": 30000, "misc": 1000000, "exp": 1030000}, {"ym": "2026-07", "year": 2026, "m": 7, "month": "Jul 2026", "direct": 118700, "cash": 37700, "online": 81000, "rent": 23000, "agoda": 1147, "mmt": 763, "ota": 1910, "income": 143610, "light": 0, "salary": 30000, "opExp": 30000, "misc": 0, "exp": 30000}, {"ym": "2026-08", "year": 2026, "m": 8, "month": "Aug 2026", "direct": 109730, "cash": 25100, "online": 84630, "rent": 27500, "agoda": 4767, "mmt": 2126, "ota": 6893, "income": 144123, "light": 0, "salary": 30000, "opExp": 30000, "misc": 0, "exp": 30000}, {"ym": "2026-09", "year": 2026, "m": 9, "month": "Sep 2026", "direct": 148428, "cash": 34900, "online": 113528, "rent": 17500, "agoda": 15266, "mmt": 11674, "ota": 26940, "income": 192868, "light": 0, "salary": 30000, "opExp": 30000, "misc": 0, "exp": 30000}, {"ym": "2026-10", "year": 2026, "m": 10, "month": "Oct 2026", "direct": 127250, "cash": 19550, "online": 107700, "rent": 17500, "agoda": 7792, "mmt": 3205, "ota": 10997, "income": 155747, "light": 0, "salary": 30000, "opExp": 30000, "misc": 0, "exp": 30000}, {"ym": "2026-11", "year": 2026, "m": 11, "month": "Nov 2026", "direct": 154250, "cash": 21600, "online": 132650, "rent": 17500, "agoda": 3035, "mmt": 32123, "ota": 35158, "income": 206908, "light": 0, "salary": 30000, "opExp": 30000, "misc": 0, "exp": 30000}, {"ym": "2026-12", "year": 2026, "m": 12, "month": "Dec 2026", "direct": 231050, "cash": 8700, "online": 222350, "rent": 17500, "agoda": 19329, "mmt": 5722, "ota": 25051, "income": 273601, "light": 0, "salary": 30000, "opExp": 30000, "misc": 0, "exp": 30000}], "GV": [{"ym": "2024-01", "year": 2024, "m": 1, "month": "Jan 2024", "direct": 39343, "cash": 0, "online": 39343, "rent": 58000, "agoda": 0, "mmt": 0, "ota": 8302, "income": 105645, "light": 0, "salary": 13000, "opExp": 13000, "misc": 0, "exp": 13000}, {"ym": "2024-02", "year": 2024, "m": 2, "month": "Feb 2024", "direct": 5150, "cash": 0, "online": 5150, "rent": 42800, "agoda": 0, "mmt": 0, "ota": 4405, "income": 52355, "light": 0, "salary": 18320, "opExp": 18320, "misc": 0, "exp": 18320}, {"ym": "2024-03", "year": 2024, "m": 3, "month": "Mar 2024", "direct": 3350, "cash": 0, "online": 3350, "rent": 50600, "agoda": 0, "mmt": 0, "ota": 7903, "income": 61853, "light": 0, "salary": 63000, "opExp": 63000, "misc": 0, "exp": 63000}, {"ym": "2024-04", "year": 2024, "m": 4, "month": "Apr 2024", "direct": 14500, "cash": 0, "online": 14500, "rent": 49575, "agoda": 0, "mmt": 0, "ota": 2500, "income": 66575, "light": 0, "salary": 20617, "opExp": 20617, "misc": 0, "exp": 20617}, {"ym": "2024-05", "year": 2024, "m": 5, "month": "May 2024", "direct": 18400, "cash": 0, "online": 18400, "rent": 52000, "agoda": 0, "mmt": 0, "ota": 0, "income": 70400, "light": 0, "salary": 13000, "opExp": 13000, "misc": 0, "exp": 13000}, {"ym": "2024-06", "year": 2024, "m": 6, "month": "Jun 2024", "direct": 13400, "cash": 0, "online": 13400, "rent": 52300, "agoda": 0, "mmt": 0, "ota": 1169, "income": 66869, "light": 0, "salary": 20966, "opExp": 20966, "misc": 0, "exp": 20966}, {"ym": "2024-07", "year": 2024, "m": 7, "month": "Jul 2024", "direct": 33375, "cash": 0, "online": 33375, "rent": 59000, "agoda": 0, "mmt": 0, "ota": 0, "income": 92375, "light": 0, "salary": 13000, "opExp": 13000, "misc": 0, "exp": 13000}, {"ym": "2024-08", "year": 2024, "m": 8, "month": "Aug 2024", "direct": 21282, "cash": 0, "online": 21282, "rent": 86500, "agoda": 0, "mmt": 0, "ota": 989, "income": 108771, "light": 0, "salary": 24296, "opExp": 24296, "misc": 180000, "exp": 204296}, {"ym": "2024-09", "year": 2024, "m": 9, "month": "Sep 2024", "direct": 14000, "cash": 0, "online": 14000, "rent": 72500, "agoda": 0, "mmt": 0, "ota": 1637, "income": 88137, "light": 0, "salary": 17000, "opExp": 17000, "misc": 0, "exp": 17000}, {"ym": "2024-10", "year": 2024, "m": 10, "month": "Oct 2024", "direct": 13050, "cash": 0, "online": 13050, "rent": 76000, "agoda": 0, "mmt": 0, "ota": 0, "income": 89050, "light": 0, "salary": 26984, "opExp": 26984, "misc": 0, "exp": 26984}, {"ym": "2024-11", "year": 2024, "m": 11, "month": "Nov 2024", "direct": 27200, "cash": 0, "online": 27200, "rent": 83000, "agoda": 0, "mmt": 0, "ota": 1602, "income": 111802, "light": 0, "salary": 14000, "opExp": 14000, "misc": 0, "exp": 14000}, {"ym": "2024-12", "year": 2024, "m": 12, "month": "Dec 2024", "direct": 79325, "cash": 0, "online": 79325, "rent": 72657, "agoda": 0, "mmt": 0, "ota": 1950, "income": 153932, "light": 0, "salary": 25741, "opExp": 25741, "misc": 0, "exp": 25741}, {"ym": "2025-01", "year": 2025, "m": 1, "month": "Jan 2025", "direct": 39430, "cash": 0, "online": 39430, "rent": 52500, "agoda": 0, "mmt": 0, "ota": 1183, "income": 93113, "light": 0, "salary": 23654, "opExp": 23654, "misc": 0, "exp": 23654}, {"ym": "2025-02", "year": 2025, "m": 2, "month": "Feb 2025", "direct": 77000, "cash": 0, "online": 77000, "rent": 48000, "agoda": 0, "mmt": 0, "ota": 14204, "income": 139204, "light": 0, "salary": 19022, "opExp": 19022, "misc": 0, "exp": 19022}, {"ym": "2025-03", "year": 2025, "m": 3, "month": "Mar 2025", "direct": 14100, "cash": 0, "online": 14100, "rent": 55500, "agoda": 0, "mmt": 0, "ota": 3520, "income": 73120, "light": 0, "salary": 19475, "opExp": 19475, "misc": 0, "exp": 19475}, {"ym": "2025-04", "year": 2025, "m": 4, "month": "Apr 2025", "direct": 13850, "cash": 0, "online": 13850, "rent": 54500, "agoda": 0, "mmt": 0, "ota": 0, "income": 68350, "light": 0, "salary": 20239, "opExp": 20239, "misc": 0, "exp": 20239}, {"ym": "2025-05", "year": 2025, "m": 5, "month": "May 2025", "direct": 30700, "cash": 0, "online": 30700, "rent": 73300, "agoda": 0, "mmt": 0, "ota": 347, "income": 104347, "light": 0, "salary": 21826, "opExp": 21826, "misc": 0, "exp": 21826}, {"ym": "2025-06", "year": 2025, "m": 6, "month": "Jun 2025", "direct": 11900, "cash": 0, "online": 11900, "rent": 90300, "agoda": 0, "mmt": 0, "ota": 0, "income": 102200, "light": 0, "salary": 31226, "opExp": 31226, "misc": 0, "exp": 31226}, {"ym": "2025-07", "year": 2025, "m": 7, "month": "Jul 2025", "direct": 9350, "cash": 0, "online": 9350, "rent": 87000, "agoda": 0, "mmt": 0, "ota": 0, "income": 96350, "light": 0, "salary": 22704, "opExp": 22704, "misc": 0, "exp": 22704}, {"ym": "2025-08", "year": 2025, "m": 8, "month": "Aug 2025", "direct": 19550, "cash": 0, "online": 19550, "rent": 79500, "agoda": 0, "mmt": 0, "ota": 2086, "income": 101136, "light": 0, "salary": 16000, "opExp": 16000, "misc": 0, "exp": 16000}, {"ym": "2025-09", "year": 2025, "m": 9, "month": "Sep 2025", "direct": 18150, "cash": 0, "online": 18150, "rent": 67000, "agoda": 0, "mmt": 0, "ota": 698, "income": 85848, "light": 0, "salary": 27417, "opExp": 27417, "misc": 0, "exp": 27417}, {"ym": "2025-10", "year": 2025, "m": 10, "month": "Oct 2025", "direct": 83900, "cash": 0, "online": 83900, "rent": 52500, "agoda": 0, "mmt": 0, "ota": 7575, "income": 143975, "light": 0, "salary": 45000, "opExp": 45000, "misc": 0, "exp": 45000}, {"ym": "2025-11", "year": 2025, "m": 11, "month": "Nov 2025", "direct": 20300, "cash": 0, "online": 20300, "rent": 61000, "agoda": 0, "mmt": 0, "ota": 0, "income": 81300, "light": 0, "salary": 17000, "opExp": 17000, "misc": 0, "exp": 17000}, {"ym": "2025-12", "year": 2025, "m": 12, "month": "Dec 2025", "direct": 113400, "cash": 0, "online": 113400, "rent": 76500, "agoda": 0, "mmt": 0, "ota": 0, "income": 189900, "light": 0, "salary": 30000, "opExp": 30000, "misc": 0, "exp": 30000}, {"ym": "2026-01", "year": 2026, "m": 1, "month": "Jan 2026", "direct": 116450, "cash": 31600, "online": 84850, "rent": 58000, "agoda": 0, "mmt": 3357, "ota": 3357, "income": 177807, "light": 0, "salary": 30000, "opExp": 30000, "misc": 0, "exp": 30000}, {"ym": "2026-02", "year": 2026, "m": 2, "month": "Feb 2026", "direct": 59300, "cash": 11700, "online": 47600, "rent": 65500, "agoda": 0, "mmt": 0, "ota": 0, "income": 124800, "light": 0, "salary": 30000, "opExp": 30000, "misc": 0, "exp": 30000}, {"ym": "2026-03", "year": 2026, "m": 3, "month": "Mar 2026", "direct": 75960, "cash": 22600, "online": 53360, "rent": 52500, "agoda": 0, "mmt": 2136, "ota": 2136, "income": 130596, "light": 0, "salary": 30000, "opExp": 30000, "misc": 0, "exp": 30000}, {"ym": "2026-04", "year": 2026, "m": 4, "month": "Apr 2026", "direct": 77040, "cash": 20700, "online": 56340, "rent": 66000, "agoda": 0, "mmt": 0, "ota": 0, "income": 143040, "light": 0, "salary": 30000, "opExp": 30000, "misc": 0, "exp": 30000}, {"ym": "2026-05", "year": 2026, "m": 5, "month": "May 2026", "direct": 57800, "cash": 4000, "online": 53800, "rent": 52000, "agoda": 0, "mmt": 0, "ota": 0, "income": 109800, "light": 0, "salary": 30000, "opExp": 30000, "misc": 0, "exp": 30000}, {"ym": "2026-06", "year": 2026, "m": 6, "month": "Jun 2026", "direct": 21800, "cash": 0, "online": 21800, "rent": 41500, "agoda": 0, "mmt": 0, "ota": 0, "income": 63300, "light": 0, "salary": 30000, "opExp": 30000, "misc": 0, "exp": 30000}, {"ym": "2026-07", "year": 2026, "m": 7, "month": "Jul 2026", "direct": 20100, "cash": 0, "online": 20100, "rent": 71500, "agoda": 0, "mmt": 0, "ota": 0, "income": 91600, "light": 0, "salary": 30000, "opExp": 30000, "misc": 0, "exp": 30000}, {"ym": "2026-08", "year": 2026, "m": 8, "month": "Aug 2026", "direct": 30424, "cash": 0, "online": 30424, "rent": 66500, "agoda": 0, "mmt": 0, "ota": 0, "income": 96924, "light": 0, "salary": 30000, "opExp": 30000, "misc": 0, "exp": 30000}, {"ym": "2026-09", "year": 2026, "m": 9, "month": "Sep 2026", "direct": 57342, "cash": 4250, "online": 53092, "rent": 91500, "agoda": 0, "mmt": 5036, "ota": 5036, "income": 153878, "light": 0, "salary": 30000, "opExp": 30000, "misc": 0, "exp": 30000}, {"ym": "2026-10", "year": 2026, "m": 10, "month": "Oct 2026", "direct": 111823, "cash": 9750, "online": 102073, "rent": 58500, "agoda": 0, "mmt": 1831, "ota": 1831, "income": 172154, "light": 0, "salary": 30000, "opExp": 30000, "misc": 0, "exp": 30000}, {"ym": "2026-11", "year": 2026, "m": 11, "month": "Nov 2026", "direct": 192264, "cash": 41300, "online": 150964, "rent": 71500, "agoda": 0, "mmt": 1146, "ota": 1146, "income": 264910, "light": 0, "salary": 30000, "opExp": 30000, "misc": 0, "exp": 30000}, {"ym": "2026-12", "year": 2026, "m": 12, "month": "Dec 2026", "direct": 179850, "cash": 25900, "online": 153950, "rent": 31500, "agoda": 0, "mmt": 18236, "ota": 18236, "income": 229586, "light": 0, "salary": 30000, "opExp": 30000, "misc": 0, "exp": 30000}]};

var currentAnalyticsProp = "ALL";
var currentAnalyticsYear = "ALL";
var anCharts = { trend: null, yoy: null, channel: null, quarter: null };

function formatINR(num) {
  var n = Math.round(num || 0);
  var sign = n < 0 ? "-" : "";
  return sign + "₹" + Math.abs(n).toLocaleString("en-IN");
}
function formatShortINR(num) {
  var a = Math.abs(num || 0);
  var s = num < 0 ? "-" : "";
  if (a >= 100000) return s + "₹" + (a / 100000).toFixed(1) + "L";
  if (a >= 1000) return s + "₹" + (a / 1000).toFixed(0) + "k";
  return s + "₹" + Math.round(a);
}

function setAnalyticsProp(prop) {
  currentAnalyticsProp = prop;
  ["anAll", "anGV", "anUP"].forEach(function(id) {
    var el = document.getElementById(id);
    if (el) el.classList.remove("active");
  });
  var map = { ALL: "anAll", GV: "anGV", UP: "anUP" };
  if (document.getElementById(map[prop])) document.getElementById(map[prop]).classList.add("active");
  renderAnalytics();
}

function setAnalyticsYear(yr) {
  currentAnalyticsYear = yr;
  ["anYrAll", "anYr2026", "anYr2025", "anYr2024"].forEach(function(id) {
    var el = document.getElementById(id);
    if (el) el.classList.remove("active");
  });
  var map = { ALL: "anYrAll", 2026: "anYr2026", 2025: "anYr2025", 2024: "anYr2024" };
  if (document.getElementById(map[yr])) document.getElementById(map[yr]).classList.add("active");
  renderAnalytics();
}

function getPropRows(prop) {
  if (prop === "GV") return INCOME_EXP_DATA.GV.slice();
  if (prop === "UP") return INCOME_EXP_DATA.UP.slice();
  var out = [];
  for (var i = 0; i < INCOME_EXP_DATA.UP.length; i++) {
    var u = INCOME_EXP_DATA.UP[i];
    var g = INCOME_EXP_DATA.GV[i];
    out.push({
      ym: u.ym, year: u.year, m: u.m, month: u.month,
      direct: u.direct + g.direct,
      cash: u.cash + g.cash,
      online: u.online + g.online,
      rent: u.rent + g.rent,
      agoda: u.agoda + g.agoda,
      mmt: u.mmt + g.mmt,
      ota: u.ota + g.ota,
      income: u.income + g.income,
      light: u.light + g.light,
      salary: u.salary + g.salary,
      opExp: u.opExp + g.opExp,
      misc: u.misc + g.misc,
      exp: u.exp + g.exp
    });
  }
  return out;
}

function linearRegression(ys) {
  var n = ys.length;
  var sx = 0, sy = 0, sxy = 0, sxx = 0;
  for (var i = 0; i < n; i++) {
    sx += i; sy += ys[i]; sxy += i * ys[i]; sxx += i * i;
  }
  var slope = (n * sxy - sx * sy) / (n * sxx - sx * sx || 1);
  var intercept = (sy - slope * sx) / n;
  return { slope: slope, intercept: intercept };
}

function renderAnalytics() {
  var kpiEl = document.getElementById("analyticsKpis");
  var forecastEl = document.getElementById("anForecastBanner");
  var yoyEl = document.getElementById("yoyTableWrap");
  var tableEl = document.getElementById("analyticsTableWrap");
  if (!kpiEl || !tableEl) return;

  var includeCapex = document.getElementById("anIncludeCapex") && document.getElementById("anIncludeCapex").checked;
  var allRows = getPropRows(currentAnalyticsProp);
  var rows = currentAnalyticsYear === "ALL"
    ? allRows
    : allRows.filter(function(r) { return r.year === currentAnalyticsYear; });

  var totInc = 0, totOpEx = 0, totMisc = 0, totDirect = 0, totRent = 0, totOta = 0;
  var best = null, worst = null;
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    totInc += r.income;
    totOpEx += r.opExp;
    totMisc += r.misc;
    totDirect += r.direct;
    totRent += r.rent;
    totOta += r.ota;
    if (!best || r.income > best.income) best = r;
    if (!worst || r.income < worst.income) worst = r;
  }
  var opProfit = totInc - totOpEx;
  var netProfit = totInc - (totOpEx + totMisc);
  var shownExp = includeCapex ? (totOpEx + totMisc) : totOpEx;
  var shownProfit = includeCapex ? netProfit : opProfit;
  var margin = totInc > 0 ? ((shownProfit / totInc) * 100).toFixed(1) : "0.0";
  var avgInc = rows.length > 0 ? Math.round(totInc / rows.length) : 0;

  kpiEl.innerHTML =
    "<div class='kpi-card'><div class='kpi-label'>Total Revenue</div><div class='kpi-val'>" + formatINR(totInc) + "</div><div style='font-size:10.5px;color:var(--agh-muted);margin-top:2px;'>Avg " + formatINR(avgInc) + "/mo</div></div>" +
    "<div class='kpi-card'><div class='kpi-label'>" + (includeCapex ? "Total Exp (incl. CapEx)" : "Operating Expenses") + "</div><div class='kpi-val exp'>" + formatINR(shownExp) + "</div><div style='font-size:10.5px;color:var(--agh-muted);margin-top:2px;'>CapEx/MISC: " + formatINR(totMisc) + "</div></div>" +
    "<div class='kpi-card'><div class='kpi-label'>" + (includeCapex ? "Net Profit" : "Operating Profit") + "</div><div class='kpi-val profit'>" + formatINR(shownProfit) + "</div><div style='font-size:10.5px;color:var(--agh-muted);margin-top:2px;'>Margin: " + margin + "%</div></div>" +
    "<div class='kpi-card'><div class='kpi-label'>Best Month</div><div class='kpi-val' style='font-size:16px;'>" + (best ? best.month : "-") + "</div><div style='font-size:10.5px;color:#28734f;font-weight:700;margin-top:2px;'>" + (best ? formatINR(best.income) : "") + "</div></div>";

  // 2027 Forecast Banner (weighted YoY growth based on 2024->2025->2026)
  var rev24 = 0, rev25 = 0, rev26 = 0, op26 = 0;
  for (var k = 0; k < allRows.length; k++) {
    if (allRows[k].year === 2024) rev24 += allRows[k].income;
    if (allRows[k].year === 2025) rev25 += allRows[k].income;
    if (allRows[k].year === 2026) { rev26 += allRows[k].income; op26 += (allRows[k].income - allRows[k].opExp); }
  }
  var yoy2526 = rev25 > 0 ? ((rev26 - rev25) / rev25) * 100 : 0;
  // Conservative projection: blend recent trend capped between 5% and 25% growth
  var projGrowth = Math.max(0.05, Math.min(0.25, (yoy2526 / 100) * 0.45));
  var proj2027Rev = Math.round(rev26 * (1 + projGrowth));
  var proj2027OpEx = 720000;
  if (currentAnalyticsProp === "GV" || currentAnalyticsProp === "UP") proj2027OpEx = 360000;
  var proj2027Profit = proj2027Rev - proj2027OpEx;

  if (forecastEl) {
    forecastEl.innerHTML =
      "<div style='display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;'>" +
        "<div><div class='kpi-label'>2027 Full-Year Forecast (Trend-Adjusted)</div>" +
        "<div style='font-size:15px;font-weight:800;color:var(--agh-ink);margin-top:3px;'>Projected Revenue: <span style='color:var(--agh-green);'>" + formatINR(proj2027Rev) + "</span> &middot; Est. Op. Profit: <span style='color:#28734f;'>" + formatINR(proj2027Profit) + "</span></div></div>" +
        "<span class='badge badge-cap'>2026 YoY Growth: " + (yoy2526 >= 0 ? "+" : "") + yoy2526.toFixed(1) + "%</span>" +
      "</div>" +
      "<div style='font-size:11px;color:var(--agh-muted);margin-top:4px;'>Projection assumes a conservative <strong>+" + (projGrowth * 100).toFixed(1) + "%</strong> uplift over 2026 (" + formatINR(rev26) + ") with baseline OpEx of " + formatINR(proj2027OpEx) + "/yr.</div>";
  }

  // Charts via Chart.js
  if (typeof Chart !== "undefined") {
    var green = "#244b3d", gold = "#b28b4d", red = "#a9433c", sage = "#6f927f", lightGreen = "#95b0a0";

    // 1. Trend + Forecast Chart (always show all 36 months + 6-month 2027 projection)
    var incSeries = allRows.map(function(x) { return x.income; });
    var profSeries = allRows.map(function(x) { return x.income - (includeCapex ? x.exp : x.opExp); });
    var reg = linearRegression(incSeries);
    var labels = allRows.map(function(x) { return x.month.replace("20", "'"); });
    var trendLine = incSeries.map(function(_, idx) { return Math.max(0, Math.round(reg.intercept + reg.slope * idx)); });
    var forecastLabels = ["Jan '27", "Feb '27", "Mar '27", "Apr '27", "May '27", "Jun '27"];
    var fPad = new Array(incSeries.length - 1).fill(null);
    var fSeries = fPad.concat([incSeries[incSeries.length - 1]]);
    var allLabels = labels.concat(forecastLabels);
    for (var f = 1; f <= 6; f++) {
      // Seasonal base from same month in 2026 * (1 + projGrowth)
      var sameMo26 = allRows.filter(function(r) { return r.year === 2026 && r.m === f; })[0];
      var base = sameMo26 ? sameMo26.income : (reg.intercept + reg.slope * (incSeries.length + f));
      fSeries.push(Math.round(base * (1 + projGrowth)));
      trendLine.push(Math.max(0, Math.round(reg.intercept + reg.slope * (incSeries.length - 1 + f))));
    }

    if (anCharts.trend) anCharts.trend.destroy();
    anCharts.trend = new Chart(document.getElementById("anTrendChart"), {
      type: "line",
      data: {
        labels: allLabels,
        datasets: [
          { label: "Revenue", data: incSeries.concat(new Array(6).fill(null)), borderColor: green, backgroundColor: "rgba(36,75,61,0.12)", fill: true, tension: 0.3, pointRadius: 2.5 },
          { label: includeCapex ? "Net Profit" : "Operating Profit", data: profSeries.concat(new Array(6).fill(null)), borderColor: "#28734f", borderWidth: 2, tension: 0.3, pointRadius: 2 },
          { label: "Trend Line", data: trendLine, borderColor: gold, borderDash: [6, 5], borderWidth: 2, pointRadius: 0, fill: false },
          { label: "2027 Forecast", data: fSeries, borderColor: red, borderDash: [4, 4], borderWidth: 2, pointRadius: 3, fill: false }
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: { position: "bottom", labels: { boxWidth: 12, font: { size: 11 } } },
          tooltip: { callbacks: { label: function(c) { return c.dataset.label + ": " + formatINR(c.parsed.y); } } }
        },
        scales: {
          y: { ticks: { callback: formatShortINR, font: { size: 10 } }, grid: { color: "#eceae1" } },
          x: { ticks: { maxTicksLimit: 12, font: { size: 10 } }, grid: { display: false } }
        }
      }
    });

    // 2. YoY Grouped Bar Chart (Jan–Dec)
    var mNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    var y24 = [], y25 = [], y26 = [];
    for (var m = 1; m <= 12; m++) {
      var r24 = allRows.find(function(x) { return x.year === 2024 && x.m === m; });
      var r25 = allRows.find(function(x) { return x.year === 2025 && x.m === m; });
      var r26 = allRows.find(function(x) { return x.year === 2026 && x.m === m; });
      y24.push(r24 ? r24.income : 0);
      y25.push(r25 ? r25.income : 0);
      y26.push(r26 ? r26.income : 0);
    }
    if (anCharts.yoy) anCharts.yoy.destroy();
    anCharts.yoy = new Chart(document.getElementById("anYoyChart"), {
      type: "bar",
      data: {
        labels: mNames,
        datasets: [
          { label: "2024", data: y24, backgroundColor: "#c8d3cb", borderRadius: 4 },
          { label: "2025", data: y25, backgroundColor: gold, borderRadius: 4 },
          { label: "2026", data: y26, backgroundColor: green, borderRadius: 4 }
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: { position: "bottom", labels: { boxWidth: 12, font: { size: 11 } } },
          tooltip: { callbacks: { label: function(c) { return c.dataset.label + ": " + formatINR(c.parsed.y); } } }
        },
        scales: {
          y: { ticks: { callback: formatShortINR, font: { size: 10 } }, grid: { color: "#eceae1" } },
          x: { ticks: { font: { size: 10 } }, grid: { display: false } }
        }
      }
    });

    // 3. Revenue Mix Donut Chart
    if (anCharts.channel) anCharts.channel.destroy();
    anCharts.channel = new Chart(document.getElementById("anChannelChart"), {
      type: "doughnut",
      data: {
        labels: ["Direct (Cash + Online)", "Monthly Rent", "OTAs (Agoda + MMT)"],
        datasets: [{ data: [totDirect, totRent, totOta], backgroundColor: [green, gold, sage], borderWidth: 2, borderColor: "#fffefa" }]
      },
      options: {
        responsive: true, maintainAspectRatio: false, cutout: "58%",
        plugins: {
          legend: { position: "bottom", labels: { boxWidth: 12, font: { size: 11 } } },
          tooltip: {
            callbacks: {
              label: function(c) {
                var pct = totInc > 0 ? ((c.parsed / totInc) * 100).toFixed(1) : "0.0";
                return c.label + ": " + formatINR(c.parsed) + " (" + pct + "%)";
              }
            }
          }
        }
      }
    });

    // 4. Quarterly Seasonality Bar Chart
    var qTotals = [0, 0, 0, 0], qCounts = [0, 0, 0, 0];
    for (var qi = 0; qi < rows.length; qi++) {
      var qIdx = Math.floor((rows[qi].m - 1) / 3);
      qTotals[qIdx] += rows[qi].income;
      qCounts[qIdx]++;
    }
    var qAvg = qTotals.map(function(t, idx) { return qCounts[idx] > 0 ? Math.round(t / qCounts[idx]) : 0; });
    if (anCharts.quarter) anCharts.quarter.destroy();
    anCharts.quarter = new Chart(document.getElementById("anQuarterChart"), {
      type: "bar",
      data: {
        labels: ["Q1 (Jan–Mar)", "Q2 (Apr–Jun)", "Q3 (Jul–Sep)", "Q4 (Oct–Dec)"],
        datasets: [{ label: "Avg Monthly Revenue", data: qAvg, backgroundColor: [lightGreen, "#c8d3cb", sage, green], borderRadius: 6 }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: function(c) { return "Avg/mo: " + formatINR(c.parsed.y); } } }
        },
        scales: {
          y: { ticks: { callback: formatShortINR, font: { size: 10 } }, grid: { color: "#eceae1" } },
          x: { grid: { display: false } }
        }
      }
    });
  }

  // YoY Comparison Table (Jan–Dec)
  if (yoyEl) {
    var mLabels = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    var yt = "<table class='an-table'><thead><tr><th>Month</th><th>2024</th><th>2025</th><th>2026</th><th>25→26 %</th></tr></thead><tbody>";
    for (var mo = 1; mo <= 12; mo++) {
      var a = allRows.find(function(x) { return x.year === 2024 && x.m === mo; }) || { income: 0 };
      var b = allRows.find(function(x) { return x.year === 2025 && x.m === mo; }) || { income: 0 };
      var c = allRows.find(function(x) { return x.year === 2026 && x.m === mo; }) || { income: 0 };
      var growth = b.income > 0 ? (((c.income - b.income) / b.income) * 100).toFixed(0) : "0";
      var gColor = parseFloat(growth) >= 0 ? "color:#28734f;" : "color:#a9433c;";
      yt += "<tr><td>" + mLabels[mo - 1] + "</td><td>" + formatINR(a.income) + "</td><td>" + formatINR(b.income) + "</td>" +
        "<td style='font-weight:700;'>" + formatINR(c.income) + "</td>" +
        "<td style='font-weight:700;" + gColor + "'>" + (parseFloat(growth) >= 0 ? "+" : "") + growth + "%</td></tr>";
    }
    yt += "</tbody></table>";
    yoyEl.innerHTML = yt;
  }

  // Full Monthly Ledger Table (latest first)
  var tbl = "<table class='an-table'><thead><tr>" +
    "<th>Month</th><th>Direct</th><th>Rent</th><th>OTAs</th><th>Revenue</th><th>OpEx</th><th>CapEx</th><th>" + (includeCapex ? "Net Profit" : "Op. Profit") + "</th><th>Margin</th>" +
    "</tr></thead><tbody>";
  for (var t = rows.length - 1; t >= 0; t--) {
    var x = rows[t];
    var e = includeCapex ? x.exp : x.opExp;
    var p = x.income - e;
    var mg = x.income > 0 ? ((p / x.income) * 100).toFixed(0) + "%" : "0%";
    var pCol = p < 0 ? "color:#a9433c;" : "color:#28734f;";
    tbl += "<tr><td>" + x.month + "</td><td>" + formatINR(x.direct) + "</td><td>" + formatINR(x.rent) + "</td>" +
      "<td>" + formatINR(x.ota) + "</td><td style='font-weight:700;'>" + formatINR(x.income) + "</td>" +
      "<td>" + formatINR(x.opExp) + "</td><td>" + (x.misc ? formatINR(x.misc) : "-") + "</td>" +
      "<td style='font-weight:700;" + pCol + "'>" + formatINR(p) + "</td><td>" + mg + "</td></tr>";
  }
  tbl += "</tbody></table>";
  tableEl.innerHTML = tbl;
}
