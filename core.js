// =========================================================
// core.js — Firebase Init, State, Helpers, Role Gate & Tabs
// =========================================================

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
    if (document.getElementById("checkinNoticeBar")) document.getElementById("checkinNoticeBar").classList.add("hidden");
    if (document.getElementById("tabInventory")) document.getElementById("tabInventory").classList.remove("hidden");
    if (document.getElementById("tabCheckins")) document.getElementById("tabCheckins").classList.remove("hidden");
    if (enquiriesTab) enquiriesTab.classList.remove("hidden");
    rentalsTab.classList.remove("hidden");
    reportsTab.classList.remove("hidden");
    if (analyticsTab) analyticsTab.classList.remove("hidden");
    occupiedWrap.classList.remove("hidden");
    todayCheckinsSec.classList.add("hidden");
    mainControlsWrap.classList.remove("hidden");
    if (document.getElementById("houseRulesCard")) document.getElementById("houseRulesCard").classList.add("hidden");
  } else if (currentRole === "staff") {
    document.getElementById("appShell").classList.remove("admin-mode");
    if (document.getElementById("checkinNoticeBar")) document.getElementById("checkinNoticeBar").classList.remove("hidden");
    if (document.getElementById("tabInventory")) document.getElementById("tabInventory").classList.add("hidden");
    if (document.getElementById("tabCheckins")) document.getElementById("tabCheckins").classList.add("hidden");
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
    if (document.getElementById("checkinNoticeBar")) document.getElementById("checkinNoticeBar").classList.remove("hidden");
    if (document.getElementById("tabInventory")) document.getElementById("tabInventory").classList.add("hidden");
    if (document.getElementById("tabCheckins")) document.getElementById("tabCheckins").classList.add("hidden");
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


/* FILTERS & TABS */
function syncCheckOutMin() {
  var checkIn = document.getElementById("checkIn").value;
  var checkOutEl = document.getElementById("checkOut");
  if (checkOutEl.value <= checkIn) checkOutEl.value = addDays(checkIn, 1);
}

/* QUICK DATE PRESETS & STEPPERS */
function setQuickDates(type, nights) {
  var base = new Date();
  if (type === "tomorrow") {
    base.setDate(base.getDate() + 1);
  } else if (type === "weekend") {
    var day = base.getDay(); // 0=Sun..6=Sat
    var daysUntilSat = (6 - day + 7) % 7;
    if (daysUntilSat === 0) daysUntilSat = 0;
    base.setDate(base.getDate() + daysUntilSat);
  }
  var ci = formatDateISO(base);
  var co = addDays(ci, nights || 1);
  document.getElementById("checkIn").value = ci;
  document.getElementById("checkOut").value = co;
  syncCheckOutMin();
  renderAll();
}

function stepField(id, delta) {
  var el = document.getElementById(id);
  if (!el) return;
  var cur = parseInt(el.value, 10) || 0;
  var minV = parseInt(el.min, 10) || 0;
  var maxV = parseInt(el.max, 10) || 100;
  var next = Math.max(minV, Math.min(maxV, cur + delta));
  el.value = next;
  enforceGuestRoomLogic();
  renderAll();
}

function submitSearch() { syncCheckOutMin(); renderAll(); }

function setTab(tab) {
  currentTab = tab;
  var ids = ["tabAll", "tabInventory", "tabCheckins", "tabEnquiries", "tabRentals", "tabReports", "tabAnalytics"];
  for (var i = 0; i < ids.length; i++) {
    var el = document.getElementById(ids[i]);
    if (el) el.classList.remove("active");
  }
  if (tab === "ALL" && document.getElementById("tabAll")) document.getElementById("tabAll").classList.add("active");
  if (tab === "INVENTORY" && document.getElementById("tabInventory")) document.getElementById("tabInventory").classList.add("active");
  if (tab === "CHECKINS" && document.getElementById("tabCheckins")) document.getElementById("tabCheckins").classList.add("active");
  if (tab === "ENQUIRIES" && document.getElementById("tabEnquiries")) document.getElementById("tabEnquiries").classList.add("active");
  if (tab === "RENTALS" && document.getElementById("tabRentals")) document.getElementById("tabRentals").classList.add("active");
  if (tab === "REPORTS" && document.getElementById("tabReports")) document.getElementById("tabReports").classList.add("active");
  if (tab === "ANALYTICS" && document.getElementById("tabAnalytics")) document.getElementById("tabAnalytics").classList.add("active");
  renderAll();
}


