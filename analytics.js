// =========================================================
// analytics.js — 2024–2026 Data, Chart.js Graphs & Forecast
// =========================================================

/* ADMIN ANALYTICS DATA (Jan 2024 - Dec 2026, from summarized accounts & expenses sheets) */
var INCOME_EXP_DATA = {"UP": [{"ym": "2024-01", "year": 2024, "m": 1, "month": "Jan 2024", "direct": 35700, "cash": 0, "online": 35700, "rent": 6500, "agoda": 0, "mmt": 0, "ota": 5774, "income": 47974, "light": 4328, "salary": 12000, "opExp": 21828, "misc": 0, "exp": 21828, "eglobe": 0, "ads": 3000, "maint": 2500}, {"ym": "2024-02", "year": 2024, "m": 2, "month": "Feb 2024", "direct": 29850, "cash": 0, "online": 29850, "rent": 6500, "agoda": 0, "mmt": 0, "ota": 5889, "income": 42239, "light": 0, "salary": 12000, "opExp": 14500, "misc": 0, "exp": 14500, "eglobe": 0, "ads": 0, "maint": 2500}, {"ym": "2024-03", "year": 2024, "m": 3, "month": "Mar 2024", "direct": 60950, "cash": 0, "online": 60950, "rent": 14500, "agoda": 0, "mmt": 0, "ota": 16924, "income": 92374, "light": 6308, "salary": 12000, "opExp": 23808, "misc": 0, "exp": 23808, "eglobe": 0, "ads": 3000, "maint": 2500}, {"ym": "2024-04", "year": 2024, "m": 4, "month": "Apr 2024", "direct": 19750, "cash": 0, "online": 19750, "rent": 16500, "agoda": 0, "mmt": 0, "ota": 6376, "income": 42626, "light": 0, "salary": 13000, "opExp": 15500, "misc": 0, "exp": 15500, "eglobe": 0, "ads": 0, "maint": 2500}, {"ym": "2024-05", "year": 2024, "m": 5, "month": "May 2024", "direct": 29100, "cash": 0, "online": 29100, "rent": 42000, "agoda": 0, "mmt": 0, "ota": 7177, "income": 78277, "light": 5843, "salary": 13000, "opExp": 24343, "misc": 0, "exp": 24343, "eglobe": 0, "ads": 3000, "maint": 2500}, {"ym": "2024-06", "year": 2024, "m": 6, "month": "Jun 2024", "direct": 29950, "cash": 0, "online": 29950, "rent": 28000, "agoda": 0, "mmt": 0, "ota": 513, "income": 58463, "light": 0, "salary": 13000, "opExp": 15500, "misc": 0, "exp": 15500, "eglobe": 0, "ads": 0, "maint": 2500}, {"ym": "2024-07", "year": 2024, "m": 7, "month": "Jul 2024", "direct": 43800, "cash": 0, "online": 43800, "rent": 48000, "agoda": 0, "mmt": 0, "ota": 1600, "income": 93400, "light": 12581, "salary": 13000, "opExp": 31081, "misc": 0, "exp": 31081, "eglobe": 0, "ads": 3000, "maint": 2500}, {"ym": "2024-08", "year": 2024, "m": 8, "month": "Aug 2024", "direct": 34050, "cash": 0, "online": 34050, "rent": 23000, "agoda": 0, "mmt": 0, "ota": 7030, "income": 64080, "light": 2156, "salary": 13000, "opExp": 17656, "misc": 0, "exp": 17656, "eglobe": 0, "ads": 0, "maint": 2500}, {"ym": "2024-09", "year": 2024, "m": 9, "month": "Sep 2024", "direct": 29280, "cash": 0, "online": 29280, "rent": 53500, "agoda": 0, "mmt": 0, "ota": 0, "income": 82780, "light": 17845, "salary": 13000, "opExp": 36345, "misc": 0, "exp": 36345, "eglobe": 0, "ads": 3000, "maint": 2500}, {"ym": "2024-10", "year": 2024, "m": 10, "month": "Oct 2024", "direct": 26781, "cash": 0, "online": 26781, "rent": 29500, "agoda": 0, "mmt": 0, "ota": 3309, "income": 59590, "light": 1267, "salary": 13000, "opExp": 16767, "misc": 0, "exp": 16767, "eglobe": 0, "ads": 0, "maint": 2500}, {"ym": "2024-11", "year": 2024, "m": 11, "month": "Nov 2024", "direct": 158727, "cash": 0, "online": 158727, "rent": 29500, "agoda": 0, "mmt": 0, "ota": 16777, "income": 205004, "light": 11342, "salary": 14000, "opExp": 30842, "misc": 0, "exp": 30842, "eglobe": 0, "ads": 3000, "maint": 2500}, {"ym": "2024-12", "year": 2024, "m": 12, "month": "Dec 2024", "direct": 120552, "cash": 0, "online": 120552, "rent": 13000, "agoda": 0, "mmt": 0, "ota": 13802, "income": 147354, "light": 1722, "salary": 14000, "opExp": 18222, "misc": 0, "exp": 18222, "eglobe": 0, "ads": 0, "maint": 2500}, {"ym": "2025-01", "year": 2025, "m": 1, "month": "Jan 2025", "direct": 47344, "cash": 0, "online": 47344, "rent": 6500, "agoda": 0, "mmt": 0, "ota": 1684, "income": 55528, "light": 1755, "salary": 14000, "opExp": 21255, "misc": 0, "exp": 21255, "eglobe": 0, "ads": 3000, "maint": 2500}, {"ym": "2025-02", "year": 2025, "m": 2, "month": "Feb 2025", "direct": 52250, "cash": 0, "online": 52250, "rent": 14000, "agoda": 0, "mmt": 0, "ota": 10609, "income": 76859, "light": 2411, "salary": 15000, "opExp": 19911, "misc": 0, "exp": 19911, "eglobe": 0, "ads": 0, "maint": 2500}, {"ym": "2025-03", "year": 2025, "m": 3, "month": "Mar 2025", "direct": 16100, "cash": 0, "online": 16100, "rent": 14000, "agoda": 0, "mmt": 0, "ota": 0, "income": 30100, "light": 1639, "salary": 15000, "opExp": 22139, "misc": 0, "exp": 22139, "eglobe": 0, "ads": 3000, "maint": 2500}, {"ym": "2025-04", "year": 2025, "m": 4, "month": "Apr 2025", "direct": 29600, "cash": 0, "online": 29600, "rent": 14000, "agoda": 0, "mmt": 0, "ota": 752, "income": 44352, "light": 1403, "salary": 15000, "opExp": 18903, "misc": 0, "exp": 18903, "eglobe": 0, "ads": 0, "maint": 2500}, {"ym": "2025-05", "year": 2025, "m": 5, "month": "May 2025", "direct": 34834, "cash": 0, "online": 34834, "rent": 24000, "agoda": 0, "mmt": 0, "ota": 0, "income": 58834, "light": 3087, "salary": 15000, "opExp": 23587, "misc": 0, "exp": 23587, "eglobe": 0, "ads": 3000, "maint": 2500}, {"ym": "2025-06", "year": 2025, "m": 6, "month": "Jun 2025", "direct": 54400, "cash": 0, "online": 54400, "rent": 21250, "agoda": 0, "mmt": 0, "ota": 784, "income": 76434, "light": 1596, "salary": 15000, "opExp": 19096, "misc": 0, "exp": 19096, "eglobe": 0, "ads": 0, "maint": 2500}, {"ym": "2025-07", "year": 2025, "m": 7, "month": "Jul 2025", "direct": 28100, "cash": 0, "online": 28100, "rent": 20500, "agoda": 0, "mmt": 0, "ota": 784, "income": 49384, "light": 3321, "salary": 15000, "opExp": 23821, "misc": 0, "exp": 23821, "eglobe": 0, "ads": 3000, "maint": 2500}, {"ym": "2025-08", "year": 2025, "m": 8, "month": "Aug 2025", "direct": 81200, "cash": 0, "online": 81200, "rent": 31000, "agoda": 0, "mmt": 0, "ota": 1965, "income": 114165, "light": 0, "salary": 15000, "opExp": 17500, "misc": 180000, "exp": 197500, "eglobe": 0, "ads": 0, "maint": 2500}, {"ym": "2025-09", "year": 2025, "m": 9, "month": "Sep 2025", "direct": 35200, "cash": 0, "online": 35200, "rent": 31500, "agoda": 0, "mmt": 0, "ota": 400, "income": 67100, "light": 1087, "salary": 15000, "opExp": 21587, "misc": 0, "exp": 21587, "eglobe": 0, "ads": 3000, "maint": 2500}, {"ym": "2025-10", "year": 2025, "m": 10, "month": "Oct 2025", "direct": 90350, "cash": 0, "online": 90350, "rent": 24000, "agoda": 0, "mmt": 0, "ota": 4580, "income": 118930, "light": 0, "salary": 21000, "opExp": 23500, "misc": 0, "exp": 23500, "eglobe": 0, "ads": 0, "maint": 2500}, {"ym": "2025-11", "year": 2025, "m": 11, "month": "Nov 2025", "direct": 48300, "cash": 0, "online": 48300, "rent": 13000, "agoda": 0, "mmt": 0, "ota": 0, "income": 61300, "light": 0, "salary": 30000, "opExp": 35500, "misc": 0, "exp": 35500, "eglobe": 0, "ads": 3000, "maint": 2500}, {"ym": "2025-12", "year": 2025, "m": 12, "month": "Dec 2025", "direct": 167100, "cash": 0, "online": 167100, "rent": 13000, "agoda": 0, "mmt": 0, "ota": 0, "income": 180100, "light": 0, "salary": 30000, "opExp": 32500, "misc": 0, "exp": 32500, "eglobe": 0, "ads": 0, "maint": 2500}, {"ym": "2026-01", "year": 2026, "m": 1, "month": "Jan 2026", "direct": 116470, "cash": 14950, "online": 101520, "rent": 6500, "agoda": 10319, "mmt": 11770, "ota": 22089, "income": 145059, "light": 0, "salary": 30000, "opExp": 35500, "misc": 0, "exp": 35500, "eglobe": 0, "ads": 3000, "maint": 2500}, {"ym": "2026-02", "year": 2026, "m": 2, "month": "Feb 2026", "direct": 80120, "cash": 12350, "online": 67770, "rent": 6500, "agoda": 15151, "mmt": 3738, "ota": 18889, "income": 105509, "light": 0, "salary": 30000, "opExp": 32500, "misc": 0, "exp": 32500, "eglobe": 0, "ads": 0, "maint": 2500}, {"ym": "2026-03", "year": 2026, "m": 3, "month": "Mar 2026", "direct": 66480, "cash": 19220, "online": 47260, "rent": 16500, "agoda": 5117, "mmt": 3822, "ota": 8939, "income": 91919, "light": 0, "salary": 30000, "opExp": 35500, "misc": 0, "exp": 35500, "eglobe": 0, "ads": 3000, "maint": 2500}, {"ym": "2026-04", "year": 2026, "m": 4, "month": "Apr 2026", "direct": 62100, "cash": 20250, "online": 41850, "rent": 13000, "agoda": 4095, "mmt": 1422, "ota": 5517, "income": 80617, "light": 0, "salary": 30000, "opExp": 32500, "misc": 0, "exp": 32500, "eglobe": 0, "ads": 0, "maint": 2500}, {"ym": "2026-05", "year": 2026, "m": 5, "month": "May 2026", "direct": 65200, "cash": 15400, "online": 49800, "rent": 13000, "agoda": 573, "mmt": 1015, "ota": 1588, "income": 79788, "light": 0, "salary": 30000, "opExp": 36916, "misc": 0, "exp": 36916, "eglobe": 1416, "ads": 3000, "maint": 2500}, {"ym": "2026-06", "year": 2026, "m": 6, "month": "Jun 2026", "direct": 96250, "cash": 22950, "online": 73300, "rent": 24000, "agoda": 1719, "mmt": 534, "ota": 2253, "income": 122503, "light": 0, "salary": 30000, "opExp": 33916, "misc": 1000000, "exp": 1033916, "eglobe": 1416, "ads": 0, "maint": 2500}, {"ym": "2026-07", "year": 2026, "m": 7, "month": "Jul 2026", "direct": 118700, "cash": 37700, "online": 81000, "rent": 23000, "agoda": 1147, "mmt": 763, "ota": 1910, "income": 143610, "light": 0, "salary": 30000, "opExp": 36916, "misc": 0, "exp": 36916, "eglobe": 1416, "ads": 3000, "maint": 2500}, {"ym": "2026-08", "year": 2026, "m": 8, "month": "Aug 2026", "direct": 109730, "cash": 25100, "online": 84630, "rent": 27500, "agoda": 4767, "mmt": 2126, "ota": 6893, "income": 144123, "light": 0, "salary": 30000, "opExp": 33916, "misc": 0, "exp": 33916, "eglobe": 1416, "ads": 0, "maint": 2500}, {"ym": "2026-09", "year": 2026, "m": 9, "month": "Sep 2026", "direct": 148428, "cash": 34900, "online": 113528, "rent": 17500, "agoda": 15266, "mmt": 11674, "ota": 26940, "income": 192868, "light": 0, "salary": 30000, "opExp": 36916, "misc": 0, "exp": 36916, "eglobe": 1416, "ads": 3000, "maint": 2500}, {"ym": "2026-10", "year": 2026, "m": 10, "month": "Oct 2026", "direct": 127250, "cash": 19550, "online": 107700, "rent": 17500, "agoda": 7792, "mmt": 3205, "ota": 10997, "income": 155747, "light": 0, "salary": 30000, "opExp": 33916, "misc": 0, "exp": 33916, "eglobe": 1416, "ads": 0, "maint": 2500}, {"ym": "2026-11", "year": 2026, "m": 11, "month": "Nov 2026", "direct": 154250, "cash": 21600, "online": 132650, "rent": 17500, "agoda": 3035, "mmt": 32123, "ota": 35158, "income": 206908, "light": 0, "salary": 30000, "opExp": 36916, "misc": 0, "exp": 36916, "eglobe": 1416, "ads": 3000, "maint": 2500}, {"ym": "2026-12", "year": 2026, "m": 12, "month": "Dec 2026", "direct": 231050, "cash": 8700, "online": 222350, "rent": 17500, "agoda": 19329, "mmt": 5722, "ota": 25051, "income": 273601, "light": 0, "salary": 30000, "opExp": 33916, "misc": 0, "exp": 33916, "eglobe": 1416, "ads": 0, "maint": 2500}], "GV": [{"ym": "2024-01", "year": 2024, "m": 1, "month": "Jan 2024", "direct": 39343, "cash": 0, "online": 39343, "rent": 58000, "agoda": 0, "mmt": 0, "ota": 8302, "income": 105645, "light": 0, "salary": 13000, "opExp": 13000, "misc": 0, "exp": 13000, "eglobe": 0, "ads": 0, "maint": 0}, {"ym": "2024-02", "year": 2024, "m": 2, "month": "Feb 2024", "direct": 5150, "cash": 0, "online": 5150, "rent": 42800, "agoda": 0, "mmt": 0, "ota": 4405, "income": 52355, "light": 0, "salary": 18320, "opExp": 18320, "misc": 0, "exp": 18320, "eglobe": 0, "ads": 0, "maint": 0}, {"ym": "2024-03", "year": 2024, "m": 3, "month": "Mar 2024", "direct": 3350, "cash": 0, "online": 3350, "rent": 50600, "agoda": 0, "mmt": 0, "ota": 7903, "income": 61853, "light": 0, "salary": 63000, "opExp": 63000, "misc": 0, "exp": 63000, "eglobe": 0, "ads": 0, "maint": 0}, {"ym": "2024-04", "year": 2024, "m": 4, "month": "Apr 2024", "direct": 14500, "cash": 0, "online": 14500, "rent": 49575, "agoda": 0, "mmt": 0, "ota": 2500, "income": 66575, "light": 0, "salary": 20617, "opExp": 20617, "misc": 0, "exp": 20617, "eglobe": 0, "ads": 0, "maint": 0}, {"ym": "2024-05", "year": 2024, "m": 5, "month": "May 2024", "direct": 18400, "cash": 0, "online": 18400, "rent": 52000, "agoda": 0, "mmt": 0, "ota": 0, "income": 70400, "light": 0, "salary": 13000, "opExp": 13000, "misc": 0, "exp": 13000, "eglobe": 0, "ads": 0, "maint": 0}, {"ym": "2024-06", "year": 2024, "m": 6, "month": "Jun 2024", "direct": 13400, "cash": 0, "online": 13400, "rent": 52300, "agoda": 0, "mmt": 0, "ota": 1169, "income": 66869, "light": 0, "salary": 20966, "opExp": 20966, "misc": 0, "exp": 20966, "eglobe": 0, "ads": 0, "maint": 0}, {"ym": "2024-07", "year": 2024, "m": 7, "month": "Jul 2024", "direct": 33375, "cash": 0, "online": 33375, "rent": 59000, "agoda": 0, "mmt": 0, "ota": 0, "income": 92375, "light": 0, "salary": 13000, "opExp": 13000, "misc": 0, "exp": 13000, "eglobe": 0, "ads": 0, "maint": 0}, {"ym": "2024-08", "year": 2024, "m": 8, "month": "Aug 2024", "direct": 21282, "cash": 0, "online": 21282, "rent": 86500, "agoda": 0, "mmt": 0, "ota": 989, "income": 108771, "light": 0, "salary": 24296, "opExp": 24296, "misc": 180000, "exp": 204296, "eglobe": 0, "ads": 0, "maint": 0}, {"ym": "2024-09", "year": 2024, "m": 9, "month": "Sep 2024", "direct": 14000, "cash": 0, "online": 14000, "rent": 72500, "agoda": 0, "mmt": 0, "ota": 1637, "income": 88137, "light": 0, "salary": 17000, "opExp": 17000, "misc": 0, "exp": 17000, "eglobe": 0, "ads": 0, "maint": 0}, {"ym": "2024-10", "year": 2024, "m": 10, "month": "Oct 2024", "direct": 13050, "cash": 0, "online": 13050, "rent": 76000, "agoda": 0, "mmt": 0, "ota": 0, "income": 89050, "light": 0, "salary": 26984, "opExp": 26984, "misc": 0, "exp": 26984, "eglobe": 0, "ads": 0, "maint": 0}, {"ym": "2024-11", "year": 2024, "m": 11, "month": "Nov 2024", "direct": 27200, "cash": 0, "online": 27200, "rent": 83000, "agoda": 0, "mmt": 0, "ota": 1602, "income": 111802, "light": 0, "salary": 14000, "opExp": 14000, "misc": 0, "exp": 14000, "eglobe": 0, "ads": 0, "maint": 0}, {"ym": "2024-12", "year": 2024, "m": 12, "month": "Dec 2024", "direct": 79325, "cash": 0, "online": 79325, "rent": 72657, "agoda": 0, "mmt": 0, "ota": 1950, "income": 153932, "light": 0, "salary": 25741, "opExp": 25741, "misc": 0, "exp": 25741, "eglobe": 0, "ads": 0, "maint": 0}, {"ym": "2025-01", "year": 2025, "m": 1, "month": "Jan 2025", "direct": 39430, "cash": 0, "online": 39430, "rent": 52500, "agoda": 0, "mmt": 0, "ota": 1183, "income": 93113, "light": 0, "salary": 23654, "opExp": 23654, "misc": 0, "exp": 23654, "eglobe": 0, "ads": 0, "maint": 0}, {"ym": "2025-02", "year": 2025, "m": 2, "month": "Feb 2025", "direct": 77000, "cash": 0, "online": 77000, "rent": 48000, "agoda": 0, "mmt": 0, "ota": 14204, "income": 139204, "light": 0, "salary": 19022, "opExp": 19022, "misc": 0, "exp": 19022, "eglobe": 0, "ads": 0, "maint": 0}, {"ym": "2025-03", "year": 2025, "m": 3, "month": "Mar 2025", "direct": 14100, "cash": 0, "online": 14100, "rent": 55500, "agoda": 0, "mmt": 0, "ota": 3520, "income": 73120, "light": 0, "salary": 19475, "opExp": 19475, "misc": 0, "exp": 19475, "eglobe": 0, "ads": 0, "maint": 0}, {"ym": "2025-04", "year": 2025, "m": 4, "month": "Apr 2025", "direct": 13850, "cash": 0, "online": 13850, "rent": 54500, "agoda": 0, "mmt": 0, "ota": 0, "income": 68350, "light": 0, "salary": 20239, "opExp": 20239, "misc": 0, "exp": 20239, "eglobe": 0, "ads": 0, "maint": 0}, {"ym": "2025-05", "year": 2025, "m": 5, "month": "May 2025", "direct": 30700, "cash": 0, "online": 30700, "rent": 73300, "agoda": 0, "mmt": 0, "ota": 347, "income": 104347, "light": 0, "salary": 21826, "opExp": 21826, "misc": 0, "exp": 21826, "eglobe": 0, "ads": 0, "maint": 0}, {"ym": "2025-06", "year": 2025, "m": 6, "month": "Jun 2025", "direct": 11900, "cash": 0, "online": 11900, "rent": 90300, "agoda": 0, "mmt": 0, "ota": 0, "income": 102200, "light": 0, "salary": 31226, "opExp": 31226, "misc": 0, "exp": 31226, "eglobe": 0, "ads": 0, "maint": 0}, {"ym": "2025-07", "year": 2025, "m": 7, "month": "Jul 2025", "direct": 9350, "cash": 0, "online": 9350, "rent": 87000, "agoda": 0, "mmt": 0, "ota": 0, "income": 96350, "light": 0, "salary": 22704, "opExp": 22704, "misc": 0, "exp": 22704, "eglobe": 0, "ads": 0, "maint": 0}, {"ym": "2025-08", "year": 2025, "m": 8, "month": "Aug 2025", "direct": 19550, "cash": 0, "online": 19550, "rent": 79500, "agoda": 0, "mmt": 0, "ota": 2086, "income": 101136, "light": 0, "salary": 16000, "opExp": 16000, "misc": 0, "exp": 16000, "eglobe": 0, "ads": 0, "maint": 0}, {"ym": "2025-09", "year": 2025, "m": 9, "month": "Sep 2025", "direct": 18150, "cash": 0, "online": 18150, "rent": 67000, "agoda": 0, "mmt": 0, "ota": 698, "income": 85848, "light": 0, "salary": 27417, "opExp": 27417, "misc": 0, "exp": 27417, "eglobe": 0, "ads": 0, "maint": 0}, {"ym": "2025-10", "year": 2025, "m": 10, "month": "Oct 2025", "direct": 83900, "cash": 0, "online": 83900, "rent": 52500, "agoda": 0, "mmt": 0, "ota": 7575, "income": 143975, "light": 0, "salary": 45000, "opExp": 45000, "misc": 0, "exp": 45000, "eglobe": 0, "ads": 0, "maint": 0}, {"ym": "2025-11", "year": 2025, "m": 11, "month": "Nov 2025", "direct": 20300, "cash": 0, "online": 20300, "rent": 61000, "agoda": 0, "mmt": 0, "ota": 0, "income": 81300, "light": 0, "salary": 17000, "opExp": 17000, "misc": 0, "exp": 17000, "eglobe": 0, "ads": 0, "maint": 0}, {"ym": "2025-12", "year": 2025, "m": 12, "month": "Dec 2025", "direct": 113400, "cash": 0, "online": 113400, "rent": 76500, "agoda": 0, "mmt": 0, "ota": 0, "income": 189900, "light": 0, "salary": 30000, "opExp": 30000, "misc": 0, "exp": 30000, "eglobe": 0, "ads": 0, "maint": 0}, {"ym": "2026-01", "year": 2026, "m": 1, "month": "Jan 2026", "direct": 116450, "cash": 31600, "online": 84850, "rent": 58000, "agoda": 0, "mmt": 3357, "ota": 3357, "income": 177807, "light": 0, "salary": 30000, "opExp": 30000, "misc": 0, "exp": 30000, "eglobe": 0, "ads": 0, "maint": 0}, {"ym": "2026-02", "year": 2026, "m": 2, "month": "Feb 2026", "direct": 59300, "cash": 11700, "online": 47600, "rent": 65500, "agoda": 0, "mmt": 0, "ota": 0, "income": 124800, "light": 0, "salary": 30000, "opExp": 30000, "misc": 0, "exp": 30000, "eglobe": 0, "ads": 0, "maint": 0}, {"ym": "2026-03", "year": 2026, "m": 3, "month": "Mar 2026", "direct": 75960, "cash": 22600, "online": 53360, "rent": 52500, "agoda": 0, "mmt": 2136, "ota": 2136, "income": 130596, "light": 0, "salary": 30000, "opExp": 30000, "misc": 0, "exp": 30000, "eglobe": 0, "ads": 0, "maint": 0}, {"ym": "2026-04", "year": 2026, "m": 4, "month": "Apr 2026", "direct": 77040, "cash": 20700, "online": 56340, "rent": 66000, "agoda": 0, "mmt": 0, "ota": 0, "income": 143040, "light": 0, "salary": 30000, "opExp": 30000, "misc": 0, "exp": 30000, "eglobe": 0, "ads": 0, "maint": 0}, {"ym": "2026-05", "year": 2026, "m": 5, "month": "May 2026", "direct": 57800, "cash": 4000, "online": 53800, "rent": 52000, "agoda": 0, "mmt": 0, "ota": 0, "income": 109800, "light": 0, "salary": 30000, "opExp": 30000, "misc": 0, "exp": 30000, "eglobe": 0, "ads": 0, "maint": 0}, {"ym": "2026-06", "year": 2026, "m": 6, "month": "Jun 2026", "direct": 21800, "cash": 0, "online": 21800, "rent": 41500, "agoda": 0, "mmt": 0, "ota": 0, "income": 63300, "light": 0, "salary": 30000, "opExp": 30000, "misc": 0, "exp": 30000, "eglobe": 0, "ads": 0, "maint": 0}, {"ym": "2026-07", "year": 2026, "m": 7, "month": "Jul 2026", "direct": 20100, "cash": 0, "online": 20100, "rent": 71500, "agoda": 0, "mmt": 0, "ota": 0, "income": 91600, "light": 0, "salary": 30000, "opExp": 30000, "misc": 0, "exp": 30000, "eglobe": 0, "ads": 0, "maint": 0}, {"ym": "2026-08", "year": 2026, "m": 8, "month": "Aug 2026", "direct": 30424, "cash": 0, "online": 30424, "rent": 66500, "agoda": 0, "mmt": 0, "ota": 0, "income": 96924, "light": 0, "salary": 30000, "opExp": 30000, "misc": 0, "exp": 30000, "eglobe": 0, "ads": 0, "maint": 0}, {"ym": "2026-09", "year": 2026, "m": 9, "month": "Sep 2026", "direct": 57342, "cash": 4250, "online": 53092, "rent": 91500, "agoda": 0, "mmt": 5036, "ota": 5036, "income": 153878, "light": 0, "salary": 30000, "opExp": 30000, "misc": 0, "exp": 30000, "eglobe": 0, "ads": 0, "maint": 0}, {"ym": "2026-10", "year": 2026, "m": 10, "month": "Oct 2026", "direct": 111823, "cash": 9750, "online": 102073, "rent": 58500, "agoda": 0, "mmt": 1831, "ota": 1831, "income": 172154, "light": 0, "salary": 30000, "opExp": 30000, "misc": 0, "exp": 30000, "eglobe": 0, "ads": 0, "maint": 0}, {"ym": "2026-11", "year": 2026, "m": 11, "month": "Nov 2026", "direct": 192264, "cash": 41300, "online": 150964, "rent": 71500, "agoda": 0, "mmt": 1146, "ota": 1146, "income": 264910, "light": 0, "salary": 30000, "opExp": 30000, "misc": 0, "exp": 30000, "eglobe": 0, "ads": 0, "maint": 0}, {"ym": "2026-12", "year": 2026, "m": 12, "month": "Dec 2026", "direct": 179850, "cash": 25900, "online": 153950, "rent": 31500, "agoda": 0, "mmt": 18236, "ota": 18236, "income": 229586, "light": 0, "salary": 30000, "opExp": 30000, "misc": 0, "exp": 30000, "eglobe": 0, "ads": 0, "maint": 0}]};

var currentAnalyticsProp = "ALL";
var currentAnalyticsYear = "2526";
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
  ["anYr2526", "anYrAll", "anYr2026", "anYr2025", "anYr2024"].forEach(function(id) {
    var el = document.getElementById(id);
    if (el) el.classList.remove("active");
  });
  var map = { "2526": "anYr2526", ALL: "anYrAll", 2026: "anYr2026", 2025: "anYr2025", 2024: "anYr2024" };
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
    : (currentAnalyticsYear === "2526"
        ? allRows.filter(function(r) { return r.year === 2025 || r.year === 2026; })
        : allRows.filter(function(r) { return r.year === currentAnalyticsYear; }));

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
  var proj2027OpEx = 720000 + (1416 * 12) + 18000 + 30000;
  if (currentAnalyticsProp === "GV") proj2027OpEx = 360000;
  if (currentAnalyticsProp === "UP") proj2027OpEx = 360000 + (1416 * 12) + 18000 + 30000;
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
    var yoyLimit = document.getElementById("yoyRangeSelect") ? parseInt(document.getElementById("yoyRangeSelect").value, 10) : 3;
    var show2024 = (currentAnalyticsYear === "ALL" || currentAnalyticsYear === 2024);
    var yt = "<table class='an-table'><thead><tr><th>Month</th>" + (show2024 ? "<th>2024</th>" : "") + "<th>2025</th><th>2026</th><th>25→26 %</th></tr></thead><tbody>";
    var startMo = Math.max(1, 13 - yoyLimit);
    for (var mo = startMo; mo <= 12; mo++) {
      var a = allRows.find(function(x) { return x.year === 2024 && x.m === mo; }) || { income: 0 };
      var b = allRows.find(function(x) { return x.year === 2025 && x.m === mo; }) || { income: 0 };
      var c = allRows.find(function(x) { return x.year === 2026 && x.m === mo; }) || { income: 0 };
      var growth = b.income > 0 ? (((c.income - b.income) / b.income) * 100).toFixed(0) : "0";
      var gColor = parseFloat(growth) >= 0 ? "color:#28734f;" : "color:#a9433c;";
      yt += "<tr><td>" + mLabels[mo - 1] + "</td>" + (show2024 ? "<td>" + formatINR(a.income) + "</td>" : "") + "<td>" + formatINR(b.income) + "</td>" +
        "<td style='font-weight:700;'>" + formatINR(c.income) + "</td>" +
        "<td style='font-weight:700;" + gColor + "'>" + (parseFloat(growth) >= 0 ? "+" : "") + growth + "%</td></tr>";
    }
    yt += "</tbody></table>";
    yoyEl.innerHTML = yt;
  }

  // Full Monthly Ledger Table (latest first)
  var tbl = "<table class='an-table'><thead><tr>" +
    "<th>Month</th><th>Direct</th><th>Rent</th><th>OTAs</th><th>Revenue</th><th>OpEx*</th><th>CapEx</th><th>" + (includeCapex ? "Net Profit" : "Op. Profit") + "</th><th>Margin</th>" +
    "</tr></thead><tbody>";
  var ledVal = document.getElementById("ledgerRangeSelect") ? document.getElementById("ledgerRangeSelect").value : "3";
  var ledLimit = ledVal === "all" ? rows.length : Math.min(rows.length, parseInt(ledVal, 10) || 3);
  var ledEnd = Math.max(0, rows.length - ledLimit);
  for (var t = rows.length - 1; t >= ledEnd; t--) {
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
