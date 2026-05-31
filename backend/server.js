const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const fs = require("fs");
const path = require("path");
const multer = require("multer");
require("dotenv").config();

const {
  db,
  initDatabase,
  createLoyaltyId,
  createQrCodeData,
  createUniqueClientNumber,
  ensureUserFields,
  mapUser,
  mapUserWithPassword,
  mapProduct,
  mapOrder,
} = require("./database");

const app = express();

const PORT = process.env.PORT || 5000;
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";
const JWT_SECRET = process.env.JWT_SECRET || "bakery_super_secret_key_2026";

const UPLOADS_DIR =
  process.env.UPLOADS_DIR ||
  path.join(process.env.DATA_DIR || __dirname, "uploads");

const ORDER_STATUSES = [
  "new",
  "preparing",
  "ready",
  "in_transit",
  "delivered",
  "cancelled",
];

const PAYMENT_STATUSES = ["pending_payment", "paid", "failed"];

initDatabase();

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

app.use(
  cors({
    origin: FRONTEND_URL,
    credentials: true,
  })
);

app.use(express.json({ limit: "10mb" }));
app.use("/uploads", express.static(UPLOADS_DIR));

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },

  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || ".jpg");
    const fileName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, fileName);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) {
      return cb(new Error("Only image files are allowed"));
    }

    cb(null, true);
  },
});

function createToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
    },
    JWT_SECRET,
    {
      expiresIn: "7d",
    }
  );
}

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

function detectCardBrand(cardNumber) {
  const cleanNumber = String(cardNumber || "").replace(/\D/g, "");

  if (cleanNumber.startsWith("4")) {
    return "Visa";
  }

  if (/^5[1-5]/.test(cleanNumber) || /^2[2-7]/.test(cleanNumber)) {
    return "Mastercard";
  }

  return "Unknown";
}

function getImageUrl(req, filename) {
  return `${req.protocol}://${req.get("host")}/uploads/${filename}`;
}

function authRequired(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Authorization token is required",
    });
  }

  const token = authHeader.split(" ")[1];

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({
      message: "Invalid or expired token",
    });
  }
}

function adminRequired(req, res, next) {
  if (req.user.role !== "admin") {
    return res.status(403).json({
      message: "Admin access only",
    });
  }

  next();
}

app.get("/", (req, res) => {
  res.json({
    message: "Bakery API is running",
    project: "The aroma of fresh bread",
    database: "SQLite",
    location: "Kyiv, Ukraine",
    note: "Educational diploma project. Not a commercial website.",
  });
});

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    project: "The aroma of fresh bread",
    database: "SQLite",
    dataDir: process.env.DATA_DIR || path.join(__dirname, "data"),
    uploadsDir: UPLOADS_DIR,
    time: new Date().toISOString(),
  });
});

app.post(
  "/api/uploads/product",
  authRequired,
  adminRequired,
  upload.single("image"),
  (req, res) => {
    if (!req.file) {
      return res.status(400).json({
        message: "Image file is required",
      });
    }

    res.status(201).json({
      imageUrl: getImageUrl(req, req.file.filename),
    });
  }
);

app.post("/api/uploads/profile", authRequired, upload.single("image"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      message: "Image file is required",
    });
  }

  res.status(201).json({
    imageUrl: getImageUrl(req, req.file.filename),
  });
});

app.get("/api/products", (req, res) => {
  const products = db
    .prepare("SELECT * FROM products WHERE isActive = 1 ORDER BY id ASC")
    .all()
    .map(mapProduct);

  res.json(products);
});

app.get("/api/products/:id", (req, res) => {
  const product = db
    .prepare("SELECT * FROM products WHERE id = ? AND isActive = 1")
    .get(Number(req.params.id));

  if (!product) {
    return res.status(404).json({
      message: "Product not found",
    });
  }

  res.json(mapProduct(product));
});

app.post("/api/auth/register", (req, res) => {
  const { name, email, password, phone } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({
      message: "Name, email and password are required",
    });
  }

  if (password.length < 6) {
    return res.status(400).json({
      message: "Password must be at least 6 characters",
    });
  }

  const normalizedEmail = normalizeEmail(email);

  const existingUser = db
    .prepare("SELECT * FROM users WHERE email = ?")
    .get(normalizedEmail);

  if (existingUser) {
    return res.status(409).json({
      message: "User with this email already exists",
    });
  }

  const now = new Date().toISOString();
  const passwordHash = bcrypt.hashSync(password, 10);
  const clientNumber = createUniqueClientNumber();

  const insertResult = db
    .prepare(
      `
      INSERT INTO users (
        name, email, username, passwordHash, phone, role, authProvider,
        profileGender, profileAge, profilePhoto, profileCity, profileAddress,
        profileNotes, loyaltyId, clientNumber, qrCodeData, createdAt
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `
    )
    .run(
      String(name).trim(),
      normalizedEmail,
      null,
      passwordHash,
      phone || "",
      "user",
      "local",
      "",
      "",
      "",
      "Київ",
      "",
      "",
      null,
      clientNumber,
      null,
      now
    );

  const userId = insertResult.lastInsertRowid;
  const loyaltyId = createLoyaltyId(userId);
  const qrCodeData = createQrCodeData(loyaltyId);

  db.prepare(
    `
    UPDATE users
    SET loyaltyId = ?, qrCodeData = ?
    WHERE id = ?
  `
  ).run(loyaltyId, qrCodeData, userId);

  const createdUser = db.prepare("SELECT * FROM users WHERE id = ?").get(userId);
  const safeUser = mapUser(createdUser);

  res.status(201).json({
    user: safeUser,
    token: createToken(safeUser),
  });
});

app.post("/api/auth/login", (req, res) => {
  const { emailOrUsername, password } = req.body;

  if (!emailOrUsername || !password) {
    return res.status(400).json({
      message: "Login and password are required",
    });
  }

  const login = String(emailOrUsername).trim().toLowerCase();

  const userRow = db
    .prepare(
      `
      SELECT *
      FROM users
      WHERE LOWER(email) = ? OR LOWER(username) = ?
      LIMIT 1
    `
    )
    .get(login, login);

  const userWithPassword = mapUserWithPassword(userRow);

  if (!userWithPassword || !userWithPassword.passwordHash) {
    return res.status(401).json({
      message: "Invalid login or password",
    });
  }

  const isPasswordValid = bcrypt.compareSync(
    password,
    userWithPassword.passwordHash
  );

  if (!isPasswordValid) {
    return res.status(401).json({
      message: "Invalid login or password",
    });
  }

  ensureUserFields(userWithPassword);

  const updatedUser = mapUser(
    db.prepare("SELECT * FROM users WHERE id = ?").get(userWithPassword.id)
  );

  res.json({
    user: updatedUser,
    token: createToken(updatedUser),
  });
});

app.get("/api/auth/me", authRequired, (req, res) => {
  const userRow = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id);

  if (!userRow) {
    return res.status(404).json({
      message: "User not found",
    });
  }

  ensureUserFields(userRow);

  const updatedUser = mapUser(
    db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id)
  );

  res.json(updatedUser);
});

app.patch("/api/profile", authRequired, (req, res) => {
  const { name, phone, gender, age, photo, city, address, notes } = req.body;

  const userRow = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id);

  if (!userRow) {
    return res.status(404).json({
      message: "User not found",
    });
  }

  db.prepare(
    `
    UPDATE users
    SET
      name = COALESCE(?, name),
      phone = COALESCE(?, phone),
      profileGender = COALESCE(?, profileGender),
      profileAge = COALESCE(?, profileAge),
      profilePhoto = COALESCE(?, profilePhoto),
      profileCity = COALESCE(?, profileCity),
      profileAddress = COALESCE(?, profileAddress),
      profileNotes = COALESCE(?, profileNotes)
    WHERE id = ?
  `
  ).run(
    name !== undefined ? String(name).trim() : null,
    phone !== undefined ? phone : null,
    gender !== undefined ? gender : null,
    age !== undefined ? age : null,
    photo !== undefined ? photo : null,
    city !== undefined ? city : null,
    address !== undefined ? address : null,
    notes !== undefined ? notes : null,
    req.user.id
  );

  const updatedUser = mapUser(
    db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id)
  );

  res.json(updatedUser);
});

app.post("/api/orders", authRequired, (req, res) => {
  const { items, deliveryType, address, comment } = req.body;

  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({
      message: "Order items are required",
    });
  }

  if (deliveryType === "delivery" && !address) {
    return res.status(400).json({
      message: "Delivery address is required",
    });
  }

  const userRow = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id);
  const user = mapUser(userRow);

  if (!user) {
    return res.status(404).json({
      message: "User not found",
    });
  }

  const createOrderTransaction = db.transaction(() => {
    const orderItems = [];

    for (const cartItem of items) {
      const productRow = db
        .prepare("SELECT * FROM products WHERE id = ? AND isActive = 1")
        .get(Number(cartItem.productId));

      const product = mapProduct(productRow);

      if (!product) {
        const error = new Error(`Product with id ${cartItem.productId} not found`);
        error.status = 404;
        throw error;
      }

      const quantity = Number(cartItem.quantity);

      if (!quantity || quantity < 1) {
        const error = new Error("Invalid product quantity");
        error.status = 400;
        throw error;
      }

      if (Number(product.stock) <= 0) {
        const error = new Error(`${product.name} is out of stock`);
        error.status = 400;
        throw error;
      }

      if (quantity > Number(product.stock)) {
        const error = new Error(
          `Only ${product.stock} items available for ${product.name}`
        );
        error.status = 400;
        throw error;
      }

      db.prepare(
        `
        UPDATE products
        SET stock = stock - ?
        WHERE id = ?
      `
      ).run(quantity, product.id);

      orderItems.push({
        productId: product.id,
        name: product.name,
        price: product.price,
        quantity,
        image: product.image,
      });
    }

    const totalPrice = orderItems.reduce((sum, item) => {
      return sum + item.price * item.quantity;
    }, 0);

    const orderResult = db
      .prepare(
        `
        INSERT INTO orders (
          userId, customerName, email, phone, deliveryType, address, comment,
          totalPrice, paymentStatus, orderStatus, createdAt, paidAt, paymentInfo
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `
      )
      .run(
        user.id,
        user.name,
        user.email,
        user.phone || "",
        deliveryType || "delivery",
        address || "",
        comment || "",
        totalPrice,
        "pending_payment",
        "new",
        new Date().toISOString(),
        null,
        null
      );

    const orderId = orderResult.lastInsertRowid;

    const insertItem = db.prepare(
      `
      INSERT INTO order_items (
        orderId, productId, name, price, quantity, image
      )
      VALUES (?, ?, ?, ?, ?, ?)
    `
    );

    for (const item of orderItems) {
      insertItem.run(
        orderId,
        item.productId,
        item.name,
        item.price,
        item.quantity,
        item.image
      );
    }

    return orderId;
  });

  try {
    const orderId = createOrderTransaction();
    const orderRow = db.prepare("SELECT * FROM orders WHERE id = ?").get(orderId);

    res.status(201).json(mapOrder(orderRow));
  } catch (error) {
    res.status(error.status || 500).json({
      message: error.message || "Order creation error",
    });
  }
});

app.get("/api/orders/my", authRequired, (req, res) => {
  const orders = db
    .prepare(
      `
      SELECT *
      FROM orders
      WHERE userId = ?
      ORDER BY datetime(createdAt) DESC
    `
    )
    .all(req.user.id)
    .map(mapOrder);

  res.json(orders);
});

app.patch("/api/orders/:id/pay", authRequired, (req, res) => {
  const { cardNumber, cardHolder, expiry } = req.body;

  const cleanCardNumber = String(cardNumber || "").replace(/\D/g, "");
  const cardBrand = detectCardBrand(cleanCardNumber);

  if (!cleanCardNumber || cleanCardNumber.length < 4) {
    return res.status(400).json({
      message: "Card number is required for demo payment",
    });
  }

  const orderRow = db
    .prepare("SELECT * FROM orders WHERE id = ? AND userId = ?")
    .get(Number(req.params.id), req.user.id);

  if (!orderRow) {
    return res.status(404).json({
      message: "Order not found",
    });
  }

  if (orderRow.paymentStatus === "paid") {
    return res.json({
      message: "Order already paid",
      order: mapOrder(orderRow),
    });
  }

  const paymentInfo = {
    demoPayment: true,
    cardBrand,
    cardLast4: cleanCardNumber.slice(-4),
    cardHolder: cardHolder || "",
    expiry: expiry || "",
    note: "Educational demo payment. Card data is not validated and full card number is not stored.",
  };

  db.prepare(
    `
    UPDATE orders
    SET
      paymentStatus = ?,
      orderStatus = ?,
      paidAt = ?,
      paymentInfo = ?
    WHERE id = ? AND userId = ?
  `
  ).run(
    "paid",
    "preparing",
    new Date().toISOString(),
    JSON.stringify(paymentInfo),
    Number(req.params.id),
    req.user.id
  );

  const updatedOrder = db
    .prepare("SELECT * FROM orders WHERE id = ?")
    .get(Number(req.params.id));

  res.json({
    message: "Demo payment successful",
    order: mapOrder(updatedOrder),
  });
});

app.get("/api/admin/dashboard", authRequired, adminRequired, (req, res) => {
  const ordersCount = db.prepare("SELECT COUNT(*) as count FROM orders").get().count;

  const paidOrdersCount = db
    .prepare("SELECT COUNT(*) as count FROM orders WHERE paymentStatus = ?")
    .get("paid").count;

  const usersCount = db.prepare("SELECT COUNT(*) as count FROM users").get().count;

  const productsCount = db
    .prepare("SELECT COUNT(*) as count FROM products")
    .get().count;

  const revenueResult = db
    .prepare(
      `
      SELECT COALESCE(SUM(totalPrice), 0) as revenue
      FROM orders
      WHERE paymentStatus = ?
    `
    )
    .get("paid");

  res.json({
    ordersCount,
    paidOrdersCount,
    usersCount,
    productsCount,
    revenue: revenueResult.revenue,
  });
});

app.get("/api/admin/orders", authRequired, adminRequired, (req, res) => {
  const orders = db
    .prepare(
      `
      SELECT *
      FROM orders
      ORDER BY datetime(createdAt) DESC
    `
    )
    .all()
    .map(mapOrder);

  res.json(orders);
});

app.patch("/api/admin/orders/:id/status", authRequired, adminRequired, (req, res) => {
  const { orderStatus, paymentStatus } = req.body;

  const orderRow = db
    .prepare("SELECT * FROM orders WHERE id = ?")
    .get(Number(req.params.id));

  if (!orderRow) {
    return res.status(404).json({
      message: "Order not found",
    });
  }

  let newOrderStatus = orderRow.orderStatus;
  let newPaymentStatus = orderRow.paymentStatus;
  let paidAt = orderRow.paidAt;

  if (orderStatus && ORDER_STATUSES.includes(orderStatus)) {
    newOrderStatus = orderStatus;
  }

  if (paymentStatus && PAYMENT_STATUSES.includes(paymentStatus)) {
    newPaymentStatus = paymentStatus;

    if (paymentStatus === "paid" && !paidAt) {
      paidAt = new Date().toISOString();
    }

    if (paymentStatus !== "paid") {
      paidAt = null;
    }
  }

  db.prepare(
    `
    UPDATE orders
    SET orderStatus = ?, paymentStatus = ?, paidAt = ?
    WHERE id = ?
  `
  ).run(newOrderStatus, newPaymentStatus, paidAt, Number(req.params.id));

  const updatedOrder = db
    .prepare("SELECT * FROM orders WHERE id = ?")
    .get(Number(req.params.id));

  res.json(mapOrder(updatedOrder));
});

app.get("/api/admin/products", authRequired, adminRequired, (req, res) => {
  const products = db
    .prepare("SELECT * FROM products ORDER BY id ASC")
    .all()
    .map(mapProduct);

  res.json(products);
});

app.post("/api/admin/products", authRequired, adminRequired, (req, res) => {
  const { name, category, price, image, description, stock, isActive } = req.body;

  if (!name || !category || !price) {
    return res.status(400).json({
      message: "Name, category and price are required",
    });
  }

  const existingProduct = db
    .prepare("SELECT * FROM products WHERE name = ?")
    .get(String(name).trim());

  if (existingProduct) {
    return res.status(409).json({
      message: "Product with this name already exists",
    });
  }

  const result = db
    .prepare(
      `
      INSERT INTO products (
        name, category, price, image, description, stock, isActive
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `
    )
    .run(
      String(name).trim(),
      String(category).trim(),
      Number(price),
      image || "",
      description || "",
      Number(stock || 0),
      isActive === false ? 0 : 1
    );

  const createdProduct = db
    .prepare("SELECT * FROM products WHERE id = ?")
    .get(result.lastInsertRowid);

  res.status(201).json(mapProduct(createdProduct));
});

app.patch("/api/admin/products/:id", authRequired, adminRequired, (req, res) => {
  const productRow = db
    .prepare("SELECT * FROM products WHERE id = ?")
    .get(Number(req.params.id));

  if (!productRow) {
    return res.status(404).json({
      message: "Product not found",
    });
  }

  const currentProduct = mapProduct(productRow);

  const updatedProduct = {
    name:
      req.body.name !== undefined
        ? String(req.body.name).trim()
        : currentProduct.name,
    category:
      req.body.category !== undefined
        ? String(req.body.category).trim()
        : currentProduct.category,
    price:
      req.body.price !== undefined ? Number(req.body.price) : currentProduct.price,
    image: req.body.image !== undefined ? req.body.image : currentProduct.image,
    description:
      req.body.description !== undefined
        ? req.body.description
        : currentProduct.description,
    stock:
      req.body.stock !== undefined ? Number(req.body.stock) : currentProduct.stock,
    isActive:
      req.body.isActive !== undefined
        ? req.body.isActive
          ? 1
          : 0
        : currentProduct.isActive
          ? 1
          : 0,
  };

  db.prepare(
    `
    UPDATE products
    SET
      name = ?,
      category = ?,
      price = ?,
      image = ?,
      description = ?,
      stock = ?,
      isActive = ?
    WHERE id = ?
  `
  ).run(
    updatedProduct.name,
    updatedProduct.category,
    updatedProduct.price,
    updatedProduct.image,
    updatedProduct.description,
    updatedProduct.stock,
    updatedProduct.isActive,
    Number(req.params.id)
  );

  const product = db
    .prepare("SELECT * FROM products WHERE id = ?")
    .get(Number(req.params.id));

  res.json(mapProduct(product));
});

app.delete("/api/admin/products/:id", authRequired, adminRequired, (req, res) => {
  const productRow = db
    .prepare("SELECT * FROM products WHERE id = ?")
    .get(Number(req.params.id));

  if (!productRow) {
    return res.status(404).json({
      message: "Product not found",
    });
  }

  db.prepare("UPDATE products SET isActive = 0 WHERE id = ?").run(
    Number(req.params.id)
  );

  const hiddenProduct = db
    .prepare("SELECT * FROM products WHERE id = ?")
    .get(Number(req.params.id));

  res.json({
    message: "Product hidden",
    product: mapProduct(hiddenProduct),
  });
});

app.get("/api/admin/users", authRequired, adminRequired, (req, res) => {
  const users = db
    .prepare("SELECT * FROM users ORDER BY id ASC")
    .all()
    .map(mapUser);

  res.json(users);
});

app.use((req, res) => {
  res.status(404).json({
    message: "Route not found",
  });
});

app.use((err, req, res, next) => {
  console.error(err);

  res.status(500).json({
    message: err.message || "Internal server error",
  });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Bakery API is running on http://localhost:${PORT}`);
  console.log("Project: The aroma of fresh bread");
  console.log("Database: SQLite");
  console.log(`Data directory: ${process.env.DATA_DIR || path.join(__dirname, "data")}`);
  console.log(`Uploads directory: ${UPLOADS_DIR}`);
  console.log("Location: Kyiv, Ukraine");
  console.log("Admin login: BohdanStudent");
  console.log("Admin password: Bohdan2007");
});