var ADMIN_PIN = "IICE@123";
var ENQUIRY_WHATSAPP = "918955245078"; // +91 89552 45078
var STORAGE_KEY = "agh_v5_blocks";

var ROOMS = [
  // GOVERDHAN VILAS (13 rooms)
  { id: "GV-101", prop: "GV", propName: "Goverdhan Vilas", num: "101", bed: "Double Bed", capacity: 2, size: "140 sq ft", ac: "AC", attach: "Attached", mattress: "No", img: "gv101.jpg" },
  { id: "GV-102", prop: "GV", propName: "Goverdhan Vilas", num: "102", bed: "Double Bed", capacity: 2, size: "150 sq ft", ac: "AC", attach: "Attached", mattress: "No", img: "gv102.JPG" },
  { id: "GV-103", prop: "GV", propName: "Goverdhan Vilas", num: "103", bed: "Double Bed", capacity: 2, size: "150 sq ft", ac: "AC", attach: "Attached", mattress: "No", img: "gv103.JPG" },
  { id: "GV-201", prop: "GV", propName: "Goverdhan Vilas", num: "201", bed: "Double Bed", capacity: 2, size: "160 sq ft", ac: "AC", attach: "Attached", mattress: "No", img: "gv201.JPG" },
  { id: "GV-202", prop: "GV", propName: "Goverdhan Vilas", num: "202", bed: "Double Bed", capacity: 2, size: "150 sq ft", ac: "AC", attach: "Attached", mattress: "No", img: "gv202.png" },
  { id: "GV-203", prop: "GV", propName: "Goverdhan Vilas", num: "203", bed: "Double Bed", capacity: 2, size: "150 sq ft", ac: "AC", attach: "Attached", mattress: "No", img: "gv203.JPG" },
  { id: "GV-205", prop: "GV", propName: "Goverdhan Vilas", num: "205", bed: "Double Bed", capacity: 2, size: "150 sq ft", ac: "AC", attach: "Attached", mattress: "No", img: "gv205.JPG" },
  { id: "GV-209", prop: "GV", propName: "Goverdhan Vilas", num: "209", bed: "Single Bed", capacity: 1, size: "110 sq ft", ac: "Non-AC", attach: "Attached", mattress: "No", img: "gv204.JPG" },
  { id: "GV-212", prop: "GV", propName: "Goverdhan Vilas", num: "212", bed: "Double Bed", capacity: 2, size: "150 sq ft", ac: "AC", attach: "Attached", mattress: "No", img: "gv206.JPG" },
  { id: "GV-301", prop: "GV", propName: "Goverdhan Vilas", num: "301", bed: "Double Bed", capacity: 2, size: "160 sq ft", ac: "AC", attach: "Attached", mattress: "No", img: "gv304.jpeg" },
  { id: "GV-305", prop: "GV", propName: "Goverdhan Vilas", num: "305", bed: "Family Room", capacity: 4, size: "240 sq ft", ac: "AC", attach: "Attached", mattress: "Extra Mattress", img: "gv305.jpeg" },
  { id: "GV-308", prop: "GV", propName: "Goverdhan Vilas", num: "308", bed: "Double Bed", capacity: 2, size: "150 sq ft", ac: "AC", attach: "Attached", mattress: "No", img: "gv309.jpeg" },
  { id: "GV-310", prop: "GV", propName: "Goverdhan Vilas", num: "310", bed: "Single Bed", capacity: 1, size: "110 sq ft", ac: "Non-AC", attach: "Attached", mattress: "No", img: "gv310.jpeg" },

  // UDAIPOLE (10 daily rooms)
  { id: "UP-101", prop: "UP", propName: "Udaipole", num: "101", bed: "Double Bed", capacity: 2, size: "145 sq ft", ac: "AC", attach: "Attached", mattress: "No", img: "up101.JPG" },
  { id: "UP-103", prop: "UP", propName: "Udaipole", num: "103", bed: "Double Bed", capacity: 2, size: "140 sq ft", ac: "Non-AC", attach: "Attached", mattress: "No", img: "up103.jpeg" },
  { id: "UP-104", prop: "UP", propName: "Udaipole", num: "104", bed: "Double Bed", capacity: 2, size: "135 sq ft", ac: "Non-AC", attach: "Non-Attach", mattress: "No", img: "up104.JPG" },
  { id: "UP-201", prop: "UP", propName: "Udaipole", num: "201", bed: "Double Bed", capacity: 2, size: "150 sq ft", ac: "AC", attach: "Attached", mattress: "No", img: "up201.jpeg" },
  { id: "UP-202", prop: "UP", propName: "Udaipole", num: "202", bed: "Double Bed", capacity: 2, size: "150 sq ft", ac: "AC", attach: "Attached", mattress: "No", img: "up102.JPG" },
  { id: "UP-203", prop: "UP", propName: "Udaipole", num: "203", bed: "Double Bed", capacity: 2, size: "140 sq ft", ac: "Non-AC", attach: "Attached", mattress: "No", img: "up203.jpeg" },
  { id: "UP-204", prop: "UP", propName: "Udaipole", num: "204", bed: "Double Bed", capacity: 2, size: "140 sq ft", ac: "Non-AC", attach: "Attached", mattress: "No", img: "up204.jpeg" },
  { id: "UP-205", prop: "UP", propName: "Udaipole", num: "205", bed: "Double Bed", capacity: 2, size: "150 sq ft", ac: "AC", attach: "Attached", mattress: "No", img: "up205.jpeg" },
  { id: "UP-G1",  prop: "UP", propName: "Udaipole", num: "G1",  bed: "Double Bed", capacity: 2, size: "155 sq ft", ac: "AC", attach: "Attached", mattress: "No", img: "up_g1.jpg" },
  { id: "UP-G2",  prop: "UP", propName: "Udaipole", num: "G2",  bed: "Double Bed", capacity: 2, size: "155 sq ft", ac: "AC", attach: "Attached", mattress: "No", img: "up_g2.jpg" }
];

// Seeded directly from your Dec 2026 - Jan 2027 CSV sheets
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

var RENTALS = {
  GV: [
    { room: "GV Rental 1", name: "Tenant 1", rent: "Monthly", phone: "" },
    { room: "GV Rental 2", name: "Tenant 2", rent: "Monthly", phone: "" },
    { room: "GV Rental 3", name: "Tenant 3", rent: "Monthly", phone: "" },
    { room: "GV Rental 4", name: "Tenant 4", rent: "Monthly", phone: "" },
    { room: "GV Rental 5", name: "Tenant 5", rent: "Monthly", phone: "" },
    { room: "GV Rental 6", name: "Tenant 6", rent: "Monthly", phone: "" },
    { room: "GV Rental 7", name: "Tenant 7", rent: "Monthly", phone: "" },
    { room: "GV Rental 8", name: "Tenant 8", rent: "Monthly", phone: "" },
    { room: "GV Rental 9", name: "Tenant 9", rent: "Monthly", phone: "" },
    { room: "GV Rental 10", name: "Tenant 10", rent: "Monthly", phone: "" },
    { room: "GV Rental 11", name: "Tenant 11", rent: "Monthly", phone: "" }
  ],
  UP: [
    { room: "Room 102", name: "Saket", rent: "₹6,500/month", phone: "" }
  ]
};