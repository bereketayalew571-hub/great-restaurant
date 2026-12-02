const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const ORDERS_FILE = path.join(__dirname, "orders.json");

app.use(express.json());
app.use(express.static(__dirname));

function readOrders() {
  if (!fs.existsSync(ORDERS_FILE)) {
    fs.writeFileSync(ORDERS_FILE, "[]", "utf8");
  }
  const raw = fs.readFileSync(ORDERS_FILE, "utf8");
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function writeOrders(orders) {
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2), "utf8");
}

app.post("/api/orders", (req, res) => {
  const {
    customerName,
    phone,
    category,
    item,
    unitPrice,
    quantity,
    totalPrice,
    orderType,
    address,
    notes
  } = req.body;

  if (!customerName || !phone || !item || !address) {
    return res.status(400).json({ error: "እባክዎ ስም፣ ስልክ ቁጥር፣ ምርት እና አድራሻ በትክክል ያስገቡ።" });
  }

  const qty = Math.max(1, Number(quantity) || 1);
  const price = Math.max(0, Number(unitPrice) || 0);
  const computedTotal = Number(totalPrice) || price * qty;

  const orders = readOrders();
  const newOrder = {
    id: `GR-${Date.now().toString().slice(-6)}`,
    customerName: String(customerName).trim(),
    phone: String(phone).trim(),
    category: String(category || "Menu").trim(),
    item: String(item).trim(),
    unitPrice: price,
    quantity: qty,
    totalPrice: computedTotal,
    orderType: String(orderType || "Delivery").trim(),
    address: String(address).trim(),
    notes: String(notes || "").trim(),
    status: "Pending",
    adminNote: "",
    createdAt: new Date().toISOString()
  };

  orders.unshift(newOrder);
  writeOrders(orders);

  return res.status(201).json({ order: newOrder });
});

app.get("/api/orders", (req, res) => {
  const orders = readOrders();
  const phoneFilter = req.query.phone ? String(req.query.phone).trim() : "";

  if (phoneFilter) {
    const matched = orders.filter((o) => o.phone === phoneFilter);
    return res.json(matched);
  }

  return res.json(orders);
});

app.patch("/api/orders/:id", (req, res) => {
  const { id } = req.params;
  const { status, adminNote } = req.body;
  const allowedStatuses = ["Pending", "Approved", "Rejected"];

  if (status && !allowedStatuses.includes(status)) {
    return res.status(400).json({ error: "የተሳሳተ Status ነው።" });
  }

  const orders = readOrders();
  const index = orders.findIndex((o) => o.id === id);

  if (index === -1) {
    return res.status(404).json({ error: "ትዕዛዙ አልተገኘም።" });
  }

  if (status) orders[index].status = status;
  if (typeof adminNote === "string") orders[index].adminNote = adminNote.trim();
  orders[index].updatedAt = new Date().toISOString();

  writeOrders(orders);
  return res.json({ order: orders[index] });
});

app.listen(PORT, () => {
  console.log(`Great Restaurant server running at http://localhost:${PORT}`);
});