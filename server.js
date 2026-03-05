const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

let donors = [];
let beneficiaries = [];
let laptops = [];
let maintenance = [];

let donorId = 1;
let beneficiaryId = 1;
let laptopId = 1;
let maintenanceId = 1;


app.get("/api/health", (req, res) => {
  res.json({ ok: true, message: "Backend is working " });
});


app.get("/api/donors", (req, res) => {
  res.json(donors);
});

app.post("/api/donors", (req, res) => {
  const { name, phone } = req.body;
  if (!name?.trim() || !phone?.trim()) {
    return res.status(400).json({ error: "name and phone are required" });
  }
  const newDonor = { id: donorId++, name: name.trim(), phone: phone.trim() };
  donors.push(newDonor);
  res.status(201).json(newDonor);
});


app.get("/api/beneficiaries", (req, res) => {
  res.json(beneficiaries);
});

app.post("/api/beneficiaries", (req, res) => {
  const { name, phone } = req.body;
  if (!name?.trim() || !phone?.trim()) {
    return res.status(400).json({ error: "name and phone are required" });
  }
  const newB = { id: beneficiaryId++, name: name.trim(), phone: phone.trim() };
  beneficiaries.push(newB);
  res.status(201).json(newB);
});

   
app.get("/api/laptops", (req, res) => {
  const withNames = laptops.map((l) => {
    const d = donors.find((x) => x.id === l.donorId) || null;
    const b = beneficiaries.find((x) => x.id === l.beneficiaryId) || null;
    return {
      ...l,
      donorName: d ? d.name : null,
      beneficiaryName: b ? b.name : null,
    };
  });
  res.json(withNames);
});

app.post("/api/laptops", (req, res) => {
  const { serial, brand } = req.body;
  if (!serial?.trim() || !brand?.trim()) {
    return res.status(400).json({ error: "serial and brand are required" });
  }

  const exists = laptops.some((l) => l.serial === serial.trim());
  if (exists) return res.status(409).json({ error: "serial already exists" });

  const newLaptop = {
    id: laptopId++,
    serial: serial.trim(),
    brand: brand.trim(),
    donorId: null,
    beneficiaryId: null,
    status: "Collected",
  };
  laptops.push(newLaptop);
  res.status(201).json(newLaptop);
});

app.patch("/api/laptops/:id/status", (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body;

  const allowed = ["Collected", "Assigned", "Delivered"];
  if (!allowed.includes(status)) return res.status(400).json({ error: "invalid status" });

  const l = laptops.find((x) => x.id === id);
  if (!l) return res.status(404).json({ error: "laptop not found" });

  l.status = status;
  res.json(l);
});


app.patch("/api/laptops/:id/assign", (req, res) => {
  const id = Number(req.params.id);
  const { donorId: dId, beneficiaryId: bId } = req.body;

  const l = laptops.find((x) => x.id === id);
  if (!l) return res.status(404).json({ error: "laptop not found" });

  const donorIdNum = dId ? Number(dId) : null;
  const benIdNum = bId ? Number(bId) : null;

  if (donorIdNum && !donors.some((d) => d.id === donorIdNum)) {
    return res.status(400).json({ error: "donorId not found" });
  }
  if (benIdNum && !beneficiaries.some((b) => b.id === benIdNum)) {
    return res.status(400).json({ error: "beneficiaryId not found" });
  }

  l.donorId = donorIdNum;
  l.beneficiaryId = benIdNum;

  if (l.donorId && l.beneficiaryId) l.status = "Assigned";

  res.json(l);
});


app.get("/api/maintenance", (req, res) => {
  const withLaptop = maintenance.map((m) => {
    const l = laptops.find((x) => x.id === m.laptopId);
    return {
      ...m,
      laptopSerial: l ? l.serial : null,
      laptopBrand: l ? l.brand : null,
    };
  });
  res.json(withLaptop);
});

app.post("/api/maintenance", (req, res) => {
  const { laptopId, storeName, storePhone, cost } = req.body;

  const lid = Number(laptopId);
  if (!lid || !storeName?.trim() || !storePhone?.trim() || cost === undefined) {
    return res.status(400).json({ error: "laptopId, storeName, storePhone, cost are required" });
  }

  const l = laptops.find((x) => x.id === lid);
  if (!l) return res.status(404).json({ error: "laptop not found" });

  const newRec = {
    id: maintenanceId++,
    laptopId: lid,
    storeName: storeName.trim(),
    storePhone: storePhone.trim(),
    cost: Number(cost),
  };

  maintenance.push(newRec);
  res.status(201).json(newRec);
});


app.get("/api/dashboard/summary", (req, res) => {
  const totalLaptops = laptops.length;
  const assignedCount = laptops.filter((l) => l.status === "Assigned").length;
  const undeliveredCount = laptops.filter((l) => l.status !== "Delivered").length;

  const undeliveredLaptops = laptops
    .filter((l) => l.status !== "Delivered")
    .map((l) => ({ serial: l.serial, brand: l.brand, status: l.status }));

  res.json({ totalLaptops, assignedCount, undeliveredCount, undeliveredLaptops });
});


app.listen(4000, () => {
  console.log("Server running on http://localhost:4000");
});