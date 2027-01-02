// =========================================================
// availability.js — Search, Room Grid, Quotes & Enquiries
// =========================================================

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


function renderAll() {
  var todayCheckinsSec = document.getElementById("todayCheckinsSection");
  var searchCard = document.getElementById("availabilitySearchCard");
  if (currentRole === "staff") {
    if (todayCheckinsSec) todayCheckinsSec.classList.remove("hidden");
    renderTodayCheckins();
    return;
  }
  if (todayCheckinsSec) todayCheckinsSec.classList.add("hidden");
  if (searchCard) {
    if (currentTab === "ALL") searchCard.classList.remove("hidden");
    else searchCard.classList.add("hidden");
  }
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
  var inventoryContainer = document.getElementById("inventoryContainer");
  var enquiriesContainer = document.getElementById("enquiriesContainer");
  var rentalsContainer = document.getElementById("rentalsContainer");
  var reportsContainer = document.getElementById("reportsContainer");
  var analyticsContainer = document.getElementById("analyticsContainer");
  var statsBar = document.getElementById("statsBar");

  roomsContainer.classList.add("hidden");
  if (inventoryContainer) inventoryContainer.classList.add("hidden");
  if (enquiriesContainer) enquiriesContainer.classList.add("hidden");
  rentalsContainer.classList.add("hidden");
  reportsContainer.classList.add("hidden");
  if (analyticsContainer) analyticsContainer.classList.add("hidden");
  statsBar.classList.add("hidden");

  if (currentTab === "INVENTORY" && currentRole === "admin") { if (inventoryContainer) inventoryContainer.classList.remove("hidden"); renderInventoryGrid(); return; }
  if (currentTab === "CHECKINS" && currentRole === "admin") { if (todayCheckinsSec) todayCheckinsSec.classList.remove("hidden"); renderTodayCheckins(); return; }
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
  // Prioritise Udaipole (UP) first due to prime location
  filtered.sort(function(a, b) {
    if (a.room.prop === b.room.prop) return 0;
    return a.room.prop === "UP" ? -1 : 1;
  });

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




/* PEN & PAPER INVENTORY TABLE (LAST 3 DAYS + TODAY + NEXT 7 DAYS) */
function renderInventoryGrid() {
  var el = document.getElementById("inventoryContainer");
  if (!el) return;
  var todayStr = formatDateISO(new Date());
  var dates = [];
  for (var d = -3; d <= 7; d++) {
    dates.push(addDays(todayStr, d));
  }
  var blocks = loadBookings();

  function buildTable(propCode, propTitle) {
    var propRooms = ROOMS.filter(function(r) { return r.prop === propCode; });
    var h = "<div class='inv-prop-card'>" +
      "<div class='inv-prop-title'><span>" + propTitle + "</span><span class='badge badge-cap'>" + propRooms.length + " Rooms</span></div>" +
      "<div class='inv-table-wrap'><table class='inv-table'><thead><tr><th>Date</th>";
    for (var i = 0; i < propRooms.length; i++) {
      h += "<th>" + propRooms[i].id.replace(propCode + "-", "") + "</th>";
    }
    h += "</tr></thead><tbody>";

    for (var rIdx = 0; rIdx < dates.length; rIdx++) {
      var dt = dates[rIdx];
      var isToday = dt === todayStr;
      var shortDt = dt.slice(5); // MM-DD
      h += "<tr class='" + (isToday ? "inv-today" : "") + "'><td class='inv-date-col'>" + shortDt + (isToday ? " ★" : "") + "</td>";
      for (var c = 0; c < propRooms.length; c++) {
        var rid = propRooms[c].id;
        var note = (blocks[dt] && blocks[dt][rid]) || (SEED_BOOKINGS[dt] && SEED_BOOKINGS[dt][rid]) || "";
        if (note) {
          var parsed = parseBookingNote(note);
          var shortName = (parsed.name || "Booked").split(" ")[0].slice(0, 8);
          h += "<td class='inv-cell-booked' title='" + note.replace(/'/g, "") + "'>" + shortName + "</td>";
        } else {
          h += "<td class='inv-cell-free'>✓</td>";
        }
      }
      h += "</tr>";
    }
    h += "</tbody></table></div></div>";
    return h;
  }

  // Udaipole comes FIRST, then Goverdhan Vilas
  el.innerHTML = buildTable("UP", "Udaipole (UP)") + buildTable("GV", "Goverdhan Vilas (GV)");
}
