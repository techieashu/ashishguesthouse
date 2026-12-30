// Firebase Realtime Database Connection
var firebaseConfig = {
  databaseURL: "https://ashishguesthouse-6c75a-default-rtdb.asia-southeast1.firebasedatabase.app"
};
firebase.initializeApp(firebaseConfig);
var dbRef = firebase.database().ref("blocks");

var currentRole = null; // "customer" or "admin"
var currentTab = "ALL";
var activeModalRoomId = null;
var cloudBlocks = {};

// Listen for real-time updates from Firebase
dbRef.on("value", function(snapshot) {
  cloudBlocks = snapshot.val() || {};
  saveLocalCache(cloudBlocks);
  if (currentRole) {
    renderAll();
  }
});

function saveLocalCache(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    // ignore storage errors
  }
}

function loadBookings() {
  if (cloudBlocks && Object.keys(cloudBlocks).length > 0) {
    return cloudBlocks;
  }
  try {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    return {};
  }
  return {};
}

function getDatesInRange(startStr, endStr) {
  var dates = [];
  var cur = new Date(startStr + "T00:00:00");
  var end = new Date(endStr + "T00:00:00");
  if (isNaN(cur.getTime()) || isNaN(end.getTime()) || end <= cur) {
    return [startStr];
  }
  while (cur < end) {
    var y = cur.getFullYear();
    var m = String(cur.getMonth() + 1).padStart(2, "0");
    var d = String(cur.getDate()).padStart(2, "0");
    dates.push(y + "-" + m + "-" + d);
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

/* ROLE GATE */
function showAdminPinBox() {
  document.getElementById("pinBox").classList.remove("hidden");
  document.getElementById("pinError").classList.add("hidden");
  document.getElementById("pinInput").value = "";
  document.getElementById("pinInput").focus();
}

function hideAdminPinBox() {
  document.getElementById("pinBox").classList.add("hidden");
}

function enterAsCustomer() {
  currentRole = "customer";
  openApp();
}

function verifyAdminPin() {
  var val = document.getElementById("pinInput").value;
  if (val === ADMIN_PIN) {
    currentRole = "admin";
    openApp();
  } else {
    document.getElementById("pinError").classList.remove("hidden");
  }
}

function openApp() {
  document.getElementById("roleGate").classList.add("hidden");
  document.getElementById("appShell").classList.remove("hidden");
  var badge = document.getElementById("modeBadge");
  var rentalsTab = document.getElementById("tabRentals");
  var occupiedWrap = document.getElementById("adminShowOccupiedWrap");
  var showOccupied = document.getElementById("showOccupied");

  showOccupied.checked = false;

  if (currentRole === "admin") {
    badge.textContent = "Admin Mode (Live Sync)";
    rentalsTab.classList.remove("hidden");
    occupiedWrap.classList.remove("hidden");
  } else {
    badge.textContent = "Customer View";
    rentalsTab.classList.add("hidden");
    occupiedWrap.classList.add("hidden");
    if (currentTab === "RENTALS") currentTab = "ALL";
  }
  renderAll();
}

function switchRole() {
  document.getElementById("appShell").classList.add("hidden");
  document.getElementById("roleGate").classList.remove("hidden");
  hideAdminPinBox();
}

/* FILTERS & SUBMIT */
function syncCheckOutMin() {
  var checkIn = document.getElementById("checkIn").value;
  var checkOutEl = document.getElementById("checkOut");
  if (checkOutEl.value <= checkIn) {
    var nextDay = new Date(checkIn + "T00:00:00");
    nextDay.setDate(nextDay.getDate() + 1);
    var y = nextDay.getFullYear();
    var m = String(nextDay.getMonth() + 1).padStart(2, "0");
    var d = String(nextDay.getDate()).padStart(2, "0");
    checkOutEl.value = y + "-" + m + "-" + d;
  }
}

function submitSearch() {
  syncCheckOutMin();
  renderAll();
}

function setTab(tab) {
  currentTab = tab;
  var ids = ["tabAll", "tabGV", "tabUP", "tabRentals"];
  for (var i = 0; i < ids.length; i++) {
    document.getElementById(ids[i]).classList.remove("active");
  }
  if (tab === "ALL") document.getElementById("tabAll").classList.add("active");
  if (tab === "GV") document.getElementById("tabGV").classList.add("active");
  if (tab === "UP") document.getElementById("tabUP").classList.add("active");
  if (tab === "RENTALS") document.getElementById("tabRentals").classList.add("active");
  renderAll();
}

function renderAll() {
  var checkIn = document.getElementById("checkIn").value;
  var checkOut = document.getElementById("checkOut").value;
  var adults = parseInt(document.getElementById("adults").value, 10) || 1;
  var children10 = parseInt(document.getElementById("children10").value, 10) || 0;
  var requiredBeds = adults + children10;
  var showAllCap = document.getElementById("showAllCapacities").checked;
  var showOccupied = currentRole === "admin" && document.getElementById("showOccupied").checked;

  var dates = getDatesInRange(checkIn, checkOut);
  document.getElementById("nightsBadge").textContent = dates.length + (dates.length === 1 ? " Night" : " Nights");
  document.getElementById("bedsBadge").textContent = showAllCap
    ? "Showing all room capacities"
    : "Matching: " + requiredBeds + "-Person Rooms";

  var roomsContainer = document.getElementById("roomsContainer");
  var rentalsContainer = document.getElementById("rentalsContainer");
  var statsBar = document.getElementById("statsBar");

  if (currentTab === "RENTALS" && currentRole === "admin") {
    roomsContainer.classList.add("hidden");
    statsBar.classList.add("hidden");
    rentalsContainer.classList.remove("hidden");
    renderRentals();
    return;
  }

  roomsContainer.classList.remove("hidden");
  statsBar.classList.remove("hidden");
  rentalsContainer.classList.add("hidden");

  var filtered = [];
  var freeCount = 0;
  for (var i = 0; i < ROOMS.length; i++) {
    var r = ROOMS[i];
    if (currentTab !== "ALL" && r.prop !== currentTab) continue;
    if (!showAllCap && r.capacity !== requiredBeds) continue;

    var note = getBookingNoteForRoom(r.id, dates);
    if (note && !showOccupied) continue;
    if (!note) freeCount++;
    filtered.push({ room: r, note: note });
  }

  statsBar.textContent = showOccupied
    ? filtered.length + " room(s) shown · " + freeCount + " available · " + (filtered.length - freeCount) + " occupied"
    : freeCount + " available room(s) for selected dates";

  if (filtered.length === 0) {
    roomsContainer.innerHTML = "<div class='rules-card'>No available rooms match <strong>" + requiredBeds + " person(s)</strong> for these dates. Try toggling <em>Show all capacities</em>" + (currentRole === "admin" ? " or <em>Show occupied too</em>" : "") + ".</div>";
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
        (children10 > 0 ? " + " + children10 + " child(>10 yrs)" : "") + ".";
      var waUrl = "https://wa.me/" + ENQUIRY_WHATSAPP + "?text=" + encodeURIComponent(msg);
      actionBtn = "<a class='btn-whatsapp' href='" + waUrl + "' target='_blank'>Enquire on WhatsApp</a>";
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
          (rm.mattress !== "No" ? "<span class='badge'>" + rm.mattress + "</span>" : "") +
        "</div>" +
        (isBooked && currentRole === "admin" ? "<div class='booking-note'><strong>Blocked:</strong> " + item.note + "</div>" : "") +
        actionBtn +
      "</div>" +
    "</div>";
  }
  roomsContainer.innerHTML = html;
}

function renderRentalCard(item, propName) {
  var phoneText = item.phone ? item.phone + (item.altPhone ? " / " + item.altPhone : "") : "No mobile on file";
  var statusClass = item.paid ? "rental-status" : "rental-status pending";
  var btnHtml = "";
  if (item.phone) {
    var msg = encodeURIComponent("Hello " + item.name + ", friendly reminder for your monthly rent (" + item.rent + ") for " + item.room + " at Ashish Guest House (" + propName + ").");
    btnHtml = "<a class='btn-whatsapp' href='https://wa.me/91" + item.phone.replace(/\D/g, "") + "?text=" + msg + "' target='_blank'>WhatsApp Reminder</a>";
  } else {
    btnHtml = "<button class='btn-secondary btn-disabled' disabled>No Mobile Number</button>";
  }
  return "<div class='rental-card'>" +
    "<div class='rental-top'>" +
      "<span class='rental-room'>" + item.room + "</span>" +
      "<span class='rental-amt'>" + item.rent + "/mo</span>" +
    "</div>" +
    "<div class='rental-name'>" + item.name + "</div>" +
    "<div class='rental-meta'>Start: " + item.start + "<br>Ph: " + phoneText + "</div>" +
    "<div class='" + statusClass + "'>Dec: " + item.decStatus + "</div>" +
    btnHtml +
  "</div>";
}

function renderRentals() {
  var html = "<div class='rental-section-title'>Goverdhan Vilas (11 Monthly Rentals)</div><div class='rentals-grid'>";
  for (var i = 0; i < RENTALS.GV.length; i++) {
    html += renderRentalCard(RENTALS.GV[i], "Goverdhan Vilas");
  }
  html += "</div><div class='rental-section-title'>Udaipole (1 Monthly Rental)</div><div class='rentals-grid'>";
  for (var j = 0; j < RENTALS.UP.length; j++) {
    html += renderRentalCard(RENTALS.UP[j], "Udaipole");
  }
  html += "</div>";
  document.getElementById("rentalsContainer").innerHTML = html;
}

/* ADMIN BLOCK & WHATSAPP QUOTE MODAL */
function openBlockModal(roomId) {
  activeModalRoomId = roomId;
  var room = null;
  for (var i = 0; i < ROOMS.length; i++) {
    if (ROOMS[i].id === roomId) {
      room = ROOMS[i];
      break;
    }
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
    "<strong>Guests:</strong> " + adults + " Adult(s)" + (parseInt(children10, 10) > 0 ? " + " + children10 + " Child(>10 yrs)" : "");

  var tooltipEl = document.getElementById("demandTooltip");
  var eventsFound = [];
  for (var dIdx = 0; dIdx < dates.length; dIdx++) {
    var dt = dates[dIdx];
    if (CALENDAR_EVENTS_2027[dt]) {
      var ev = CALENDAR_EVENTS_2027[dt];
      eventsFound.push("• <strong>" + dt + ":</strong> " + ev.event + " (" + ev.category + " — Demand: " + ev.demand + ")");
    }
  }
  if (eventsFound.length > 0) {
    tooltipEl.className = "demand-tooltip";
    tooltipEl.innerHTML = "<strong>Pricing Tip (2027 Demand Calendar):</strong><br>" + eventsFound.join("<br>");
    tooltipEl.classList.remove("hidden");
  } else {
    tooltipEl.className = "demand-tooltip normal";
    tooltipEl.innerHTML = "<strong>Pricing Tip:</strong> Normal demand dates — no major holiday, long weekend, or exam flagged in your 2027 calendar.";
    tooltipEl.classList.remove("hidden");
  }

  document.getElementById("custPhone").value = "";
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
    var adv = Math.round(price * 0.5);
    el.innerHTML = "50% Advance to Confirm: <strong>&#8377;" + adv + "</strong> (Total: &#8377;" + price + ")";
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
  var note = price ? name + " (₹" + price + ")" : name;
  saveCloudBlock(note);
  closeBlockModal();
  renderAll();
}

function blockAndSendWhatsApp() {
  var rawPhone = document.getElementById("custPhone").value.replace(/\D/g, "");
  var priceStr = document.getElementById("negPrice").value.trim();
  var guestName = document.getElementById("guestName").value.trim() || "Guest";

  if (!rawPhone || rawPhone.length < 10) {
    alert("Please enter the customer's 10-digit WhatsApp number.");
    return;
  }
  if (!priceStr || parseFloat(priceStr) <= 0) {
    alert("Please enter the negotiated price before sending.");
    return;
  }

  var phone = rawPhone.length === 10 ? "91" + rawPhone : rawPhone;
  var price = parseFloat(priceStr);
  var advance = Math.round(price * 0.5);

  var room = null;
  for (var i = 0; i < ROOMS.length; i++) {
    if (ROOMS[i].id === activeModalRoomId) {
      room = ROOMS[i];
      break;
    }
  }
  var checkIn = document.getElementById("checkIn").value;
  var checkOut = document.getElementById("checkOut").value;
  var adults = document.getElementById("adults").value;
  var children10 = document.getElementById("children10").value;
  var mapLink = PROPERTY_MAP_LINKS[room.prop];

  saveCloudBlock(guestName + " (₹" + price + " - Adv ₹" + advance + " pending)");

  var msg = "Hello " + guestName + ",\n\n" +
    "Thank you for your enquiry at *Ashish Guest House, Udaipur*.\n" +
    "• *Property:* " + room.propName + "\n" +
    "• *Room:* " + room.label + " (" + room.bed + ", " + room.ac + ", " + room.size + ")\n" +
    "• *Check-in:* " + checkIn + " at 12:00 PM\n" +
    "• *Check-out:* " + checkOut + " at 11:00 AM\n" +
    "• *Guests:* " + adults + " Adult(s)" + (parseInt(children10, 10) > 0 ? " + " + children10 + " Child(>10 yrs)" : "") + "\n" +
    "• *Total Price:* ₹" + price + "\n" +
    "• *Google Maps Location:* " + mapLink + "\n\n" +
    "To block and confirm this room, please pay *50% advance (₹" + advance + ")*. Without the advance payment, the booking will not be counted.\n\n" +
    "Please reply once the advance is sent.";

  var waUrl = "https://wa.me/" + phone + "?text=" + encodeURIComponent(msg);
  window.open(waUrl, "_blank");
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