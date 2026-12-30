var ADMIN_PIN = "IICE@123";
var ENQUIRY_WHATSAPP = "918955245078"; // +91 89552 45078
var STORAGE_KEY = "agh_v6_blocks";

// Replace with your exact Google Maps short links if desired
var PROPERTY_MAP_LINKS = {
  GV: "https://www.google.com/maps/search/?api=1&query=Ashish+Guest+House+Goverdhan+Vilas+Udaipur",
  UP: "https://www.google.com/maps/search/?api=1&query=Ashish+Guest+House+Udaipole+Udaipur"
};

var ROOMS = [
  // GOVERDHAN VILAS (13 rooms) - GV 101, 102, 103, 201, 202 have 3 adults occupancy
  { id: "GV-101", label: "GV 101", prop: "GV", propName: "Goverdhan Vilas", num: "101", bed: "Double Bed + Extra", capacity: 3, size: "140 sq ft", ac: "AC", attach: "Attached", mattress: "Extra Mattress", img: "gv101.jpg" },
  { id: "GV-102", label: "GV 102", prop: "GV", propName: "Goverdhan Vilas", num: "102", bed: "Double Bed + Extra", capacity: 3, size: "150 sq ft", ac: "AC", attach: "Attached", mattress: "Extra Mattress", img: "gv102.JPG" },
  { id: "GV-103", label: "GV 103", prop: "GV", propName: "Goverdhan Vilas", num: "103", bed: "Double Bed + Extra", capacity: 3, size: "150 sq ft", ac: "AC", attach: "Attached", mattress: "Extra Mattress", img: "gv103.JPG" },
  { id: "GV-201", label: "GV 201", prop: "GV", propName: "Goverdhan Vilas", num: "201", bed: "Double Bed + Extra", capacity: 3, size: "160 sq ft", ac: "AC", attach: "Attached", mattress: "Extra Mattress", img: "gv201.JPG" },
  { id: "GV-202", label: "GV 202", prop: "GV", propName: "Goverdhan Vilas", num: "202", bed: "Double Bed + Extra", capacity: 3, size: "150 sq ft", ac: "AC", attach: "Attached", mattress: "Extra Mattress", img: "gv202.png" },
  { id: "GV-203", label: "GV 203", prop: "GV", propName: "Goverdhan Vilas", num: "203", bed: "Double Bed", capacity: 2, size: "150 sq ft", ac: "AC", attach: "Attached", mattress: "No", img: "gv203.JPG" },
  { id: "GV-205", label: "GV 205", prop: "GV", propName: "Goverdhan Vilas", num: "205", bed: "Double Bed", capacity: 2, size: "150 sq ft", ac: "AC", attach: "Attached", mattress: "No", img: "gv205.JPG" },
  { id: "GV-209", label: "GV 209", prop: "GV", propName: "Goverdhan Vilas", num: "209", bed: "Single Bed", capacity: 1, size: "110 sq ft", ac: "Non-AC", attach: "Attached", mattress: "No", img: "gv204.JPG" },
  { id: "GV-212", label: "GV 212", prop: "GV", propName: "Goverdhan Vilas", num: "212", bed: "Double Bed", capacity: 2, size: "150 sq ft", ac: "AC", attach: "Attached", mattress: "No", img: "gv206.JPG" },
  { id: "GV-301", label: "GV 301", prop: "GV", propName: "Goverdhan Vilas", num: "301", bed: "Double Bed", capacity: 2, size: "160 sq ft", ac: "AC", attach: "Attached", mattress: "No", img: "gv304.jpeg" },
  { id: "GV-305", label: "GV 305", prop: "GV", propName: "Goverdhan Vilas", num: "305", bed: "Family Room", capacity: 4, size: "240 sq ft", ac: "AC", attach: "Attached", mattress: "Extra Mattress", img: "gv305.jpeg" },
  { id: "GV-308", label: "GV 308", prop: "GV", propName: "Goverdhan Vilas", num: "308", bed: "Double Bed", capacity: 2, size: "150 sq ft", ac: "AC", attach: "Attached", mattress: "No", img: "gv309.jpeg" },
  { id: "GV-310", label: "GV 310", prop: "GV", propName: "Goverdhan Vilas", num: "310", bed: "Single Bed", capacity: 1, size: "110 sq ft", ac: "Non-AC", attach: "Attached", mattress: "No", img: "gv310.jpeg" },

  // UDAIPOLE (10 daily rooms) - UP G1 and UP G2 accommodate 4 people
  { id: "UP-101", label: "UP 101", prop: "UP", propName: "Udaipole", num: "101", bed: "Double Bed", capacity: 2, size: "145 sq ft", ac: "AC", attach: "Attached", mattress: "No", img: "up101.JPG" },
  { id: "UP-103", label: "UP 103", prop: "UP", propName: "Udaipole", num: "103", bed: "Double Bed", capacity: 2, size: "140 sq ft", ac: "Non-AC", attach: "Attached", mattress: "No", img: "up103.jpeg" },
  { id: "UP-104", label: "UP 104", prop: "UP", propName: "Udaipole", num: "104", bed: "Double Bed", capacity: 2, size: "135 sq ft", ac: "Non-AC", attach: "Non-Attach", mattress: "No", img: "up104.JPG" },
  { id: "UP-201", label: "UP 201", prop: "UP", propName: "Udaipole", num: "201", bed: "Double Bed", capacity: 2, size: "150 sq ft", ac: "AC", attach: "Attached", mattress: "No", img: "up201.jpeg" },
  { id: "UP-202", label: "UP 202", prop: "UP", propName: "Udaipole", num: "202", bed: "Double Bed", capacity: 2, size: "150 sq ft", ac: "AC", attach: "Attached", mattress: "No", img: "up102.JPG" },
  { id: "UP-203", label: "UP 203", prop: "UP", propName: "Udaipole", num: "203", bed: "Double Bed", capacity: 2, size: "140 sq ft", ac: "Non-AC", attach: "Attached", mattress: "No", img: "up203.jpeg" },
  { id: "UP-204", label: "UP 204", prop: "UP", propName: "Udaipole", num: "204", bed: "Double Bed", capacity: 2, size: "140 sq ft", ac: "Non-AC", attach: "Attached", mattress: "No", img: "up204.jpeg" },
  { id: "UP-205", label: "UP 205", prop: "UP", propName: "Udaipole", num: "205", bed: "Double Bed", capacity: 2, size: "150 sq ft", ac: "AC", attach: "Attached", mattress: "No", img: "up205.jpeg" },
  { id: "UP-G1",  label: "UP G1",  prop: "UP", propName: "Udaipole", num: "G1",  bed: "Family Room (4 Bed)", capacity: 4, size: "155 sq ft", ac: "AC", attach: "Attached", mattress: "Extra Mattress", img: "up_g1.jpg" },
  { id: "UP-G2",  label: "UP G2",  prop: "UP", propName: "Udaipole", num: "G2",  bed: "Family Room (4 Bed)", capacity: 4, size: "155 sq ft", ac: "AC", attach: "Attached", mattress: "Extra Mattress", img: "up_g2.jpg" }
];

// Seeded from your Dec 2026 - Jan 2027 CSV sheets
var SEED_BOOKINGS = {
  "2026-12-30": {
    "GV-102": "Ganesh 1800P 1800D",
    "GV-103": "Ganesh 1800P 1800D",
    "GV-201": "Hasmukh 2000P 2000D",
    "GV-202": "Rohan",
    "GV-203": "Jainam 3600P",
    "GV-205": "Biswajeet 1500P 1500D",
    "GV-301": "Akshay 1500P 1500D",
    "GV-305": "Narendra MMT",
    "UP-101": "Sonu Agoda",
    "UP-103": "Aditi 9000 Due",
    "UP-104": "Kamal MMT",
    "UP-201": "Aditi",
    "UP-203": "Aditi",
    "UP-204": "Aditi",
    "UP-205": "Aditi"
  },
  "2026-12-31": {
    "GV-101": "Anirudh 1000P 1400D",
    "GV-102": "Ganesh 1800P 1800D",
    "GV-103": "Ganesh 1800P 1800D",
    "GV-201": "Hasmukh 2000P 2000D",
    "GV-202": "Rohan MMT",
    "GV-203": "Sandeep Agoda",
    "GV-205": "Biswajeet 1500P 1500D",
    "GV-212": "Shivam 1000P",
    "GV-301": "Akshay 1500P 1500D",
    "GV-305": "Narendra MMT",
    "UP-101": "Sonu Agoda",
    "UP-103": "Shreedhar 3000P",
    "UP-104": "Kamal MMT",
    "UP-201": "Bijena Agoda",
    "UP-202": "Rohan 1500P",
    "UP-203": "Shreedhar 3000P"
  },
  "2027-01-01": {
    "GV-101": "Anirudh 1000P 1400D",
    "GV-203": "Sandeep Agoda",
    "GV-301": "Akshay 1500P 1500D",
    "UP-103": "Shreedhar 3000D",
    "UP-201": "Bijena Agoda",
    "UP-202": "Rohan 1500D",
    "UP-203": "Shreedhar 3000D",
    "UP-G1":  "Purva 1800P 1800D"
  },
  "2027-01-02": {
    "GV-101": "Deepak MMT",
    "GV-102": "Deepak MMT",
    "GV-103": "Pranjal MMT",
    "UP-G1":  "Purva"
  },
  "2027-01-03": {
    "GV-101": "Deepak MMT",
    "GV-102": "Deepak MMT",
    "UP-103": "Aakash 1500P 1500D",
    "UP-203": "Tushar 3500P 3500D",
    "UP-205": "Tushar"
  },
  "2027-01-04": {
    "UP-203": "Tushar",
    "UP-205": "Tushar",
    "UP-G2":  "Aakash 1500P 1500D"
  },
  "2027-01-05": {
    "UP-203": "Tushar",
    "UP-205": "Tushar",
    "UP-G1":  "Archna ji 2000P 2000D"
  },
  "2027-01-06": {
    "GV-310": "Ravi MMT"
  }
};

// Key events from ashish_guest_house_2027_calendar.csv for Admin Negotiation Tooltips
var CALENDAR_EVENTS_2027 = {
  "2027-01-01": { event: "New Year", category: "Holiday", demand: "Medium" },
  "2027-01-08": { event: "Udaipur Tales (indicative)", category: "Udaipur event", demand: "High" },
  "2027-01-10": { event: "NIFT Entrance (verify)", category: "Student examination", demand: "Student demand" },
  "2027-01-20": { event: "JEE Main Session 1 (verify)", category: "Student examination", demand: "Student demand" },
  "2027-01-23": { event: "Republic Day long-weekend window", category: "Long weekend", demand: "High" },
  "2027-01-26": { event: "Republic Day", category: "National holiday", demand: "Medium" },
  "2027-01-31": { event: "Sainik School Entrance (verify)", category: "Student examination", demand: "Student demand" },
  "2027-02-07": { event: "CMAT (verify)", category: "Student examination", demand: "Student demand" },
  "2027-02-09": { event: "Udaipur World Music Festival", category: "Udaipur event", demand: "High" },
  "2027-02-16": { event: "CBSE board exam period", category: "Student examination", demand: "Student demand" },
  "2027-03-02": { event: "CUET PG exam period", category: "Student examination", demand: "Student demand" },
  "2027-03-20": { event: "Holi holiday window (provisional)", category: "Long weekend / festival", demand: "High" },
  "2027-03-23": { event: "Holi / Dhulandi (provisional)", category: "Festival", demand: "High" },
  "2027-03-26": { event: "Good Friday (provisional)", category: "Holiday", demand: "High" },
  "2027-04-02": { event: "JEE Main Session 2 (verify)", category: "Student examination", demand: "Student demand" },
  "2027-04-09": { event: "Mewar Festival (indicative)", category: "Udaipur event", demand: "Very high" },
  "2027-04-14": { event: "Ambedkar Jayanti", category: "Holiday", demand: "Medium" },
  "2027-04-15": { event: "Ram Navami (provisional)", category: "Holiday", demand: "Medium" },
  "2027-04-19": { event: "Mahavir Jayanti (provisional)", category: "Holiday", demand: "Medium" },
  "2027-05-01": { event: "Labour Day / MLSU exam period", category: "Holiday / exam", demand: "Student demand" },
  "2027-05-08": { event: "Parshuram Jayanti (provisional)", category: "Holiday", demand: "Medium" },
  "2027-05-15": { event: "Bakrid holiday window", category: "Festival / long weekend", demand: "High" },
  "2027-05-20": { event: "Buddha Purnima (provisional)", category: "Holiday", demand: "Medium" },
  "2027-06-05": { event: "Maharana Pratap Jayanti long weekend", category: "Rajasthan holiday", demand: "Medium" },
  "2027-06-16": { event: "Muharram (moon-dependent)", category: "Holiday", demand: "Medium" },
  "2027-07-05": { event: "Jagannath Rath Yatra", category: "Festival", demand: "Normal" },
  "2027-08-07": { event: "World Tribal Day long weekend", category: "Long weekend", demand: "Medium" },
  "2027-08-15": { event: "Independence Day", category: "National holiday", demand: "Medium" },
  "2027-08-17": { event: "Raksha Bandhan (provisional)", category: "Festival", demand: "Medium" },
  "2027-08-21": { event: "Janmashtami holiday window", category: "Long weekend / festival", demand: "High" },
  "2027-08-25": { event: "Janmashtami (provisional)", category: "Festival", demand: "Medium" },
  "2027-09-04": { event: "Ganesh Chaturthi (provisional)", category: "Festival", demand: "Medium" },
  "2027-09-10": { event: "Rajasthan holiday window", category: "Rajasthan holiday", demand: "Medium" },
  "2027-10-02": { event: "Gandhi Jayanti", category: "National holiday", demand: "Medium" },
  "2027-10-07": { event: "Dussehra period (provisional)", category: "Festival window", demand: "High" },
  "2027-10-09": { event: "Dussehra (provisional)", category: "Festival", demand: "High" },
  "2027-10-29": { event: "Diwali (provisional)", category: "Festival", demand: "Very high" },
  "2027-10-30": { event: "Govardhan Puja (provisional)", category: "Festival", demand: "Very high" },
  "2027-11-14": { event: "Guru Nanak Jayanti (provisional)", category: "Holiday", demand: "Medium" },
  "2027-12-21": { event: "Shilpgram Utsav expected window", category: "Udaipur event", demand: "High" },
  "2027-12-25": { event: "Christmas", category: "Holiday", demand: "High" },
  "2027-12-31": { event: "New Year's Eve", category: "Peak travel", demand: "Very high" }
};

// Updated from "16 Dec. _ Account for Staff - Rent goverdhan vilas.csv"
var RENTALS = {
  GV: [
    { room: "GV 204", name: "Suresh Agrawal", phone: "9908549653", start: "18-05-26", rent: "₹10,000", decStatus: "Pending", paid: false },
    { room: "GV 206", name: "Abhishek Arora", phone: "7976054046", altPhone: "9530088228", start: "29-07-25", rent: "₹3,500", decStatus: "Pending", paid: false },
    { room: "GV 207", name: "Vaibhav Patel", phone: "7014540135", start: "14-12-26", rent: "₹4,000", decStatus: "Pending", paid: false },
    { room: "GV 208", name: "Mitesh Jain", phone: "7339927549", altPhone: "8003908474", start: "18-08-25", rent: "₹5,000", decStatus: "Pending", paid: false },
    { room: "GV 211", name: "Aditya Abhishek", phone: "7014707593", altPhone: "9829780873", start: "23-09-25", rent: "₹4,500", decStatus: "Pending", paid: false },
    { room: "GV 302", name: "Chenaram Dangi", phone: "9414249696", start: "06-12-2026", rent: "₹6,000", decStatus: "Pending", paid: false },
    { room: "GV 303", name: "Amit Jain", phone: "9341066780", start: "29-10-22", rent: "₹3,500", decStatus: "Pending", paid: false },
    { room: "GV 304", name: "Kesav Somani", phone: "", start: "12-11-26", rent: "₹4,000", decStatus: "Paid ₹4,000 on 14-12-26", paid: true },
    { room: "GV 306", name: "Gokul", phone: "9303272171", start: "31-05-26", rent: "₹4,000", decStatus: "Pending", paid: false },
    { room: "GV 307", name: "Narayan Ji", phone: "9928612119", start: "01-04-19", rent: "₹4,000", decStatus: "Paid ₹4,000 on 14-12-26", paid: true },
    { room: "GV 309", name: "Nikhil Bansal", phone: "", start: "04-11-26", rent: "₹4,000", decStatus: "Paid ₹4,000 on 06-12-26", paid: true }
  ],
  UP: [
    { room: "UP 102", name: "Saket", phone: "", start: "-", rent: "₹6,500", decStatus: "Monthly Rental", paid: false }
  ]
};