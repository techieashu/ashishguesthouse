// Firebase Realtime Database Connection
var firebaseConfig = {
  databaseURL: "https://ashishguesthouse-6c75a-default-rtdb.asia-southeast1.firebasedatabase.app"
};
firebase.initializeApp(firebaseConfig);
var dbRef = firebase.database().ref("blocks");
var enquiriesRef = firebase.database().ref("enquiries");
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

/* RENTALS MONTHLY CALENDAR VIEW (#6) */
function renderRentalsCalendar() {
  var allRentals = RENTALS.GV.concat(RENTALS.UP);
  var now = new Date();
  var year = now.getFullYear();
  var month = now.getMonth();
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
        var cls = item.paid ? "cal-pill paid" : "cal-pill";
        var href = item.phone ? "https://wa.me/91" + cleanPhoneNumber(item.phone) + "?text=" + encodeURIComponent("Hello " + item.name + ", reminder for your monthly rent (" + item.rent + ") for " + item.room + " at Ashish Guest House.") : "#";
        pills += "<a class='" + cls + "' href='" + href + "'" + (item.phone ? " target='_blank'" : "") + " title='" + item.name + " - " + item.rent + "'>" + item.room + " (" + item.name.split(" ")[0] + ")</a>";
      }
    }
    html += "<div class='cal-cell'><div class='cal-date-num'>" + d + "</div>" + pills + "</div>";
  }
  html += "</div>";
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

/* ADMIN ANALYTICS DATA (April 2023 - April 2026) */
var INCOME_EXP_DATA = {"UP": [{"month": "April 2023", "direct": 0, "online": 0, "rent": 0, "income": 0, "exp": 85500, "profit": -85500}, {"month": "May 2023", "direct": 0, "online": 0, "rent": 6500, "income": 6500, "exp": 14866, "profit": -8366}, {"month": "June 2023", "direct": 0, "online": 0, "rent": 6500, "income": 6500, "exp": 12000, "profit": -5500}, {"month": "July 2023", "direct": 0, "online": 0, "rent": 6500, "income": 6500, "exp": 17681, "profit": -11181}, {"month": "August 2023", "direct": 0, "online": 0, "rent": 6500, "income": 6500, "exp": 12000, "profit": -5500}, {"month": "September 2023", "direct": 0, "online": 0, "rent": 6500, "income": 6500, "exp": 24564, "profit": -18064}, {"month": "October 2023", "direct": 0, "online": 0, "rent": 6500, "income": 6500, "exp": 12000, "profit": -5500}, {"month": "November 2023", "direct": 16400, "online": 48124, "rent": 6500, "income": 71024, "exp": 56148, "profit": 14876}, {"month": "December 2023", "direct": 44600, "online": 11695, "rent": 6500, "income": 51100, "exp": 17500, "profit": 33600}, {"month": "January 2024", "direct": 35700, "online": 5774, "rent": 6500, "income": 42200, "exp": 16328, "profit": 25872}, {"month": "February 2024", "direct": 29850, "online": 5889, "rent": 6500, "income": 36350, "exp": 12000, "profit": 24350}, {"month": "March 2024", "direct": 60950, "online": 16924, "rent": 14500, "income": 75450, "exp": 18308, "profit": 57142}, {"month": "April 2024", "direct": 19750, "online": 6376, "rent": 16500, "income": 36250, "exp": 13000, "profit": 23250}, {"month": "May 2024", "direct": 29100, "online": 7177, "rent": 42000, "income": 71100, "exp": 18843, "profit": 52257}, {"month": "June 2024", "direct": 29950, "online": 513, "rent": 28000, "income": 57950, "exp": 13000, "profit": 44950}, {"month": "July 2024", "direct": 43800, "online": 1600, "rent": 48000, "income": 91800, "exp": 25581, "profit": 66219}, {"month": "Aug. 24", "direct": 27020, "online": 7030, "rent": 23000, "income": 57050, "exp": 15156, "profit": 41894}, {"month": "Sep. 24", "direct": 29280, "online": 0, "rent": 53500, "income": 82780, "exp": 31445, "profit": 51335}, {"month": "Oct. 24", "direct": 23472, "online": 3309, "rent": 29500, "income": 56281, "exp": 17267, "profit": 39014}, {"month": "Nov. 24", "direct": 141950, "online": 16777, "rent": 29500, "income": 188227, "exp": 25342, "profit": 162885}, {"month": "Dec. 24", "direct": 106750, "online": 13802, "rent": 13000, "income": 133552, "exp": 15722, "profit": 117830}, {"month": "Jan. 25", "direct": 47344, "online": 1684, "rent": 6500, "income": 55528, "exp": 15755, "profit": 39773}, {"month": "Feb. 25", "direct": 52250, "online": 10609, "rent": 14000, "income": 76859, "exp": 17411, "profit": 59448}, {"month": "Mar. 25", "direct": 16100, "online": 0, "rent": 14000, "income": 30100, "exp": 16639, "profit": 13461}, {"month": "Apr. 25", "direct": 29600, "online": 752, "rent": 14000, "income": 44352, "exp": 116403, "profit": -72051}, {"month": "May. 25", "direct": 34834, "online": 0, "rent": 24000, "income": 58834, "exp": 18087, "profit": 40747}, {"month": "Jun. 25", "direct": 54400, "online": 784, "rent": 21250, "income": 76434, "exp": 16596, "profit": 59838}, {"month": "Jul. 25", "direct": 28100, "online": 784, "rent": 20500, "income": 49384, "exp": 18321, "profit": 31063}, {"month": "Aug. 25", "direct": 81200, "online": 1965, "rent": 31000, "income": 114165, "exp": 15000, "profit": 99165}, {"month": "Sep. 25", "direct": 35200, "online": 400, "rent": 31500, "income": 67100, "exp": 16087, "profit": 51013}, {"month": "Oct. 25", "direct": 90350, "online": 4580, "rent": 24000, "income": 118930, "exp": 21000, "profit": 97930}, {"month": "Nov. 25", "direct": 48300, "online": 0, "rent": 13000, "income": 61300, "exp": 30000, "profit": 31300}, {"month": "Dec. 25", "direct": 167100, "online": 0, "rent": 13000, "income": 180100, "exp": 30000, "profit": 150100}, {"month": "Jan. 26", "direct": 116250, "online": 0, "rent": 0, "income": 116250, "exp": 0, "profit": 116250}, {"month": "Feb. 26", "direct": 42050, "online": 0, "rent": 0, "income": 42050, "exp": 0, "profit": 42050}, {"month": "Mar. 26", "direct": 142440, "online": 0, "rent": 0, "income": 142440, "exp": 0, "profit": 142440}, {"month": "Apr. 26", "direct": 0, "online": 0, "rent": 0, "income": 0, "exp": 0, "profit": 0}], "GV": [{"month": "April 2023", "direct": 0, "online": 0, "rent": 0, "income": 0, "exp": 0, "profit": 0}, {"month": "May 2023", "direct": 0, "online": 0, "rent": 0, "income": 0, "exp": 0, "profit": 0}, {"month": "June 2023", "direct": 19350, "online": 0, "rent": 0, "income": 19350, "exp": 19514, "profit": -164}, {"month": "July 2023", "direct": 5650, "online": 0, "rent": 68865, "income": 74515, "exp": 13000, "profit": 61515}, {"month": "August 2023", "direct": 21600, "online": 0, "rent": 73500, "income": 95100, "exp": 25472, "profit": 69628}, {"month": "September 2023", "direct": 6250, "online": 0, "rent": 73300, "income": 79550, "exp": 13000, "profit": 66550}, {"month": "October 2023", "direct": 10550, "online": 0, "rent": 81500, "income": 92050, "exp": 22599, "profit": 69451}, {"month": "November 2023", "direct": 34000, "online": 13107, "rent": 58800, "income": 105907, "exp": 13000, "profit": 92907}, {"month": "December 2023", "direct": 53800, "online": 14272, "rent": 56500, "income": 124572, "exp": 43761, "profit": 80811}, {"month": "January 2024", "direct": 39343, "online": 8302, "rent": 58000, "income": 105645, "exp": 13000, "profit": 92645}, {"month": "February 2024", "direct": 5150, "online": 4405, "rent": 42800, "income": 52355, "exp": 18320, "profit": 34035}, {"month": "March 2024", "direct": 3350, "online": 7903, "rent": 50600, "income": 61853, "exp": 63000, "profit": -1147}, {"month": "April 2024", "direct": 14500, "online": 2500, "rent": 49575, "income": 66575, "exp": 20617, "profit": 45958}, {"month": "May 2024", "direct": 18400, "online": 0, "rent": 52000, "income": 70400, "exp": 13000, "profit": 57400}, {"month": "June 2024", "direct": 13400, "online": 1169, "rent": 52300, "income": 66869, "exp": 20966, "profit": 45903}, {"month": "July 2024", "direct": 33375, "online": 0, "rent": 59000, "income": 92375, "exp": 13000, "profit": 79375}, {"month": "Aug. 24", "direct": 21282, "online": 989, "rent": 86500, "income": 108771, "exp": 24296, "profit": 84475}, {"month": "Sep. 24", "direct": 14000, "online": 1637, "rent": 72500, "income": 88137, "exp": 17000, "profit": 71137}, {"month": "Oct. 24", "direct": 13050, "online": 0, "rent": 76000, "income": 89050, "exp": 26984, "profit": 62066}, {"month": "Nov. 24", "direct": 27200, "online": 1602, "rent": 83000, "income": 111802, "exp": 14000, "profit": 97802}, {"month": "Dec. 24", "direct": 79325, "online": 1950, "rent": 72657, "income": 153932, "exp": 25741, "profit": 128191}, {"month": "Jan. 25", "direct": 39430, "online": 1183, "rent": 52500, "income": 93113, "exp": 23654, "profit": 69459}, {"month": "Feb. 25", "direct": 77000, "online": 14204, "rent": 48000, "income": 139204, "exp": 19022, "profit": 120182}, {"month": "Mar. 25", "direct": 14100, "online": 3520, "rent": 55500, "income": 73120, "exp": 19475, "profit": 53645}, {"month": "Apr. 25", "direct": 13850, "online": 0, "rent": 54500, "income": 68350, "exp": 20239, "profit": 48111}, {"month": "May. 25", "direct": 30700, "online": 347, "rent": 73300, "income": 104347, "exp": 21826, "profit": 82521}, {"month": "Jun. 25", "direct": 11900, "online": 0, "rent": 90300, "income": 102200, "exp": 31226, "profit": 70974}, {"month": "Jul. 25", "direct": 9350, "online": 0, "rent": 87000, "income": 96350, "exp": 22704, "profit": 73646}, {"month": "Aug. 25", "direct": 19550, "online": 2086, "rent": 79500, "income": 101136, "exp": 16000, "profit": 85136}, {"month": "Sep. 25", "direct": 18150, "online": 698, "rent": 67000, "income": 85848, "exp": 27417, "profit": 58431}, {"month": "Oct. 25", "direct": 83900, "online": 7575, "rent": 52500, "income": 143975, "exp": 45000, "profit": 98975}, {"month": "Nov. 25", "direct": 20300, "online": 0, "rent": 61000, "income": 81300, "exp": 17000, "profit": 64300}, {"month": "Dec. 25", "direct": 113400, "online": 0, "rent": 76500, "income": 189900, "exp": 0, "profit": 189900}, {"month": "Jan. 26", "direct": 0, "online": 0, "rent": 0, "income": 0, "exp": 0, "profit": 0}, {"month": "Feb. 26", "direct": 0, "online": 0, "rent": 0, "income": 0, "exp": 0, "profit": 0}, {"month": "Mar. 26", "direct": 0, "online": 0, "rent": 0, "income": 0, "exp": 0, "profit": 0}, {"month": "Apr. 26", "direct": 0, "online": 0, "rent": 0, "income": 0, "exp": 0, "profit": 0}]};

var currentAnalyticsProp = "ALL";

function formatINR(num) {
  var n = Math.round(num || 0);
  var sign = n < 0 ? "-" : "";
  return sign + "₹" + Math.abs(n).toLocaleString("en-IN");
}

function setAnalyticsProp(prop) {
  currentAnalyticsProp = prop;
  var ids = ["anAll", "anGV", "anUP"];
  for (var i = 0; i < ids.length; i++) {
    var el = document.getElementById(ids[i]);
    if (el) el.classList.remove("active");
  }
  if (prop === "ALL" && document.getElementById("anAll")) document.getElementById("anAll").classList.add("active");
  if (prop === "GV" && document.getElementById("anGV")) document.getElementById("anGV").classList.add("active");
  if (prop === "UP" && document.getElementById("anUP")) document.getElementById("anUP").classList.add("active");
  renderAnalytics();
}

function renderAnalytics() {
  var kpiEl = document.getElementById("analyticsKpis");
  var capexEl = document.getElementById("capexTrackerCard");
  var yoyEl = document.getElementById("yoyTableWrap");
  var chartEl = document.getElementById("analyticsChart");
  var tableEl = document.getElementById("analyticsTableWrap");
  if (!kpiEl || !chartEl || !tableEl) return;

  var rows = [];
  if (currentAnalyticsProp === "GV") rows = INCOME_EXP_DATA.GV.slice();
  else if (currentAnalyticsProp === "UP") rows = INCOME_EXP_DATA.UP.slice();
  else {
    var len = Math.max(INCOME_EXP_DATA.GV.length, INCOME_EXP_DATA.UP.length);
    for (var i = 0; i < len; i++) {
      var g = INCOME_EXP_DATA.GV[i] || { month: "", direct: 0, online: 0, rent: 0, income: 0, exp: 0, profit: 0 };
      var u = INCOME_EXP_DATA.UP[i] || { month: "", direct: 0, online: 0, rent: 0, income: 0, exp: 0, profit: 0 };
      var inc = g.income + u.income;
      var exp = g.exp + u.exp;
      // If income exists but expenses are blank/0 (e.g. Jan-Mar 2026), estimate baseline ₹65,000 (4 staff x 15k + 5k light)
      var estExp = (exp === 0 && inc > 0) ? 65000 : exp;
      rows.push({
        month: g.month || u.month,
        direct: g.direct + u.direct,
        online: g.online + u.online,
        rent: g.rent + u.rent,
        income: inc,
        exp: exp,
        estExp: estExp,
        profit: inc - estExp,
        isEst: (exp === 0 && inc > 0)
      });
    }
  }

  var totInc = 0, totExp = 0, totProf = 0, nonZeroMonths = 0;
  for (var j = 0; j < rows.length; j++) {
    var rExp = rows[j].estExp !== undefined ? rows[j].estExp : rows[j].exp;
    var rProf = rows[j].income - rExp;
    totInc += rows[j].income;
    totExp += rExp;
    totProf += rProf;
    if (rows[j].income > 0 || rExp > 0) nonZeroMonths++;
  }
  var margin = totInc > 0 ? ((totProf / totInc) * 100).toFixed(1) : "0.0";
  var avgProf = nonZeroMonths > 0 ? Math.round(totProf / nonZeroMonths) : 0;

  kpiEl.innerHTML =
    "<div class='kpi-card'><div class='kpi-label'>Total Income</div><div class='kpi-val'>" + formatINR(totInc) + "</div></div>" +
    "<div class='kpi-card'><div class='kpi-label'>Operating Expenses</div><div class='kpi-val exp'>" + formatINR(totExp) + "</div></div>" +
    "<div class='kpi-card'><div class='kpi-label'>Operating Profit</div><div class='kpi-val profit'>" + formatINR(totProf) + "</div></div>" +
    "<div class='kpi-card'><div class='kpi-label'>Margin / Avg Profit</div><div class='kpi-val'>" + margin + "% <span style='font-size:11px;color:#64748b;font-weight:600;'>(" + formatINR(avgProf) + "/mo)</span></div></div>";

  // CapEx Recovery Tracker (₹5L Solar + ₹10L Construction = ₹15L)
  if (capexEl) {
    var CAPEX_TOTAL = 1500000;
    var recPct = Math.min(100, Math.max(0, Math.round((totProf / CAPEX_TOTAL) * 100)));
    var netAfterCapex = totProf - CAPEX_TOTAL;
    capexEl.innerHTML =
      "<div style='display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;'>" +
        "<div style='font-size:13px;font-weight:700;color:#0f172a;'>CapEx Recovery Tracker (₹5L Solar + ₹10L Construction = ₹15,00,000)</div>" +
        "<span class='badge badge-cap'>" + recPct + "% Covered</span>" +
      "</div>" +
      "<div class='an-bar-track' style='height:12px;margin-bottom:6px;'><div class='an-bar-fill profit' style='width:" + recPct + "%;'></div></div>" +
      "<div style='font-size:12px;color:#475569;'>Cumulative Operating Profit: <strong>" + formatINR(totProf) + "</strong> &middot; " +
      (netAfterCapex >= 0 ? "<span style='color:#16a34a;font-weight:700;'>Surplus after CapEx: " + formatINR(netAfterCapex) + "</span>" : "Remaining to recover: <strong>" + formatINR(Math.abs(netAfterCapex)) + "</strong>") + "</div>";
  }

  // Month-by-Month YoY Comparison (April -> March)
  if (yoyEl) {
    var pair = document.getElementById("yoyPairSelect") ? document.getElementById("yoyPairSelect").value : "25-24";
    var curStart = pair === "25-24" ? 24 : 12; // index 24 = Apr 25, index 12 = Apr 24
    var prevStart = pair === "25-24" ? 12 : 0; // index 12 = Apr 24, index 0 = Apr 23
    var curLabel = pair === "25-24" ? "FY 25–26" : "FY 24–25";
    var prevLabel = pair === "25-24" ? "FY 24–25" : "FY 23–24";

    var yt = "<table class='an-table'><thead><tr>" +
      "<th>Month</th><th>" + prevLabel + " Rev</th><th>" + curLabel + " Rev</th><th>Rev Δ</th>" +
      "<th>" + prevLabel + " Profit</th><th>" + curLabel + " Profit</th><th>Profit Δ</th>" +
      "</tr></thead><tbody>";
    for (var mIdx = 0; mIdx < 12; mIdx++) {
      var pr = rows[prevStart + mIdx];
      var cr = rows[curStart + mIdx];
      if (!pr || !cr) continue;
      var mName = (cr.month || pr.month).split(/[\s.]+/)[0];
      var prProf = pr.income - (pr.estExp !== undefined ? pr.estExp : pr.exp);
      var crProf = cr.income - (cr.estExp !== undefined ? cr.estExp : cr.exp);
      var revDiff = cr.income - pr.income;
      var profDiff = crProf - prProf;
      var revColor = revDiff >= 0 ? "color:#16a34a;" : "color:#dc2626;";
      var profColor = profDiff >= 0 ? "color:#16a34a;" : "color:#dc2626;";
      yt += "<tr><td>" + mName + (cr.isEst ? "*" : "") + "</td>" +
        "<td>" + formatINR(pr.income) + "</td><td style='font-weight:700;'>" + formatINR(cr.income) + "</td>" +
        "<td style='font-weight:700;" + revColor + "'>" + (revDiff >= 0 ? "+" : "") + formatINR(revDiff) + "</td>" +
        "<td>" + formatINR(prProf) + "</td><td style='font-weight:700;'>" + formatINR(crProf) + "</td>" +
        "<td style='font-weight:700;" + profColor + "'>" + (profDiff >= 0 ? "+" : "") + formatINR(profDiff) + "</td></tr>";
    }
    yt += "</tbody></table><div style='font-size:10.5px;color:#64748b;padding:6px 8px;'>*Estimated ₹65,000/mo baseline (4 staff × ₹15k + ₹5k electricity) applied where sheet expenses are ₹0.</div>";
    yoyEl.innerHTML = yt;
  }

  // Bar chart for last 12 active months
  var activeRows = rows.filter(function(r) { return r.income > 0 || (r.estExp || r.exp) > 0; }).slice(-12);
  var maxInc = 1;
  for (var m = 0; m < activeRows.length; m++) {
    if (activeRows[m].income > maxInc) maxInc = activeRows[m].income;
  }
  var chartHtml = "<div style='font-size:12px;font-weight:700;color:#0f172a;margin-bottom:8px;'>Last 12 Active Months (Revenue Bar)</div>";
  for (var c = 0; c < activeRows.length; c++) {
    var rr = activeRows[c];
    var pct = Math.max(2, Math.round((rr.income / maxInc) * 100));
    chartHtml += "<div class='an-bar-row'>" +
      "<div>" + rr.month + "</div>" +
      "<div class='an-bar-track'><div class='an-bar-fill' style='width:" + pct + "%;'></div></div>" +
      "<div style='text-align:right;font-weight:700;'>" + formatINR(rr.income) + "</div>" +
    "</div>";
  }
  chartEl.innerHTML = chartHtml;

  // Monthly Breakdown Table (latest first)
  var tbl = "<table class='an-table'><thead><tr>" +
    "<th>Month</th><th>Direct</th><th>Online</th><th>Rent</th><th>Income</th><th>Expenses</th><th>Profit</th>" +
    "</tr></thead><tbody>";
  for (var t = rows.length - 1; t >= 0; t--) {
    var x = rows[t];
    var xExp = x.estExp !== undefined ? x.estExp : x.exp;
    var xProf = x.income - xExp;
    if (x.income === 0 && xExp === 0) continue;
    var pColor = xProf < 0 ? "color:#dc2626;" : "color:#16a34a;";
    tbl += "<tr><td>" + x.month + (x.isEst ? "*" : "") + "</td><td>" + formatINR(x.direct) + "</td><td>" + formatINR(x.online) + "</td>" +
      "<td>" + formatINR(x.rent) + "</td><td style='font-weight:700;'>" + formatINR(x.income) + "</td>" +
      "<td>" + formatINR(xExp) + "</td><td style='font-weight:700;" + pColor + "'>" + formatINR(xProf) + "</td></tr>";
  }
  tbl += "</tbody></table>";
  tableEl.innerHTML = tbl;
}
