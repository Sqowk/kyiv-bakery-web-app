const Database = require("better-sqlite3");
const bcrypt = require("bcryptjs");
const fs = require("fs");
const path = require("path");

const DB_DIR = process.env.DATA_DIR || path.join(__dirname, "data");
const DB_FILE = path.join(DB_DIR, "bakery.db");

const ADMIN_USERNAME = "BohdanStudent";
const ADMIN_PASSWORD = "Bohdan2007";
const ADMIN_EMAIL = "admin@aroma-bakery.ua";

if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

const db = new Database(DB_FILE);

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

const starterProducts = [
  {
    name: "Французький багет",
    category: "Хліб",
    price: 45,
    image: "https://images.unsplash.com/photo-1549931319-a545dcf3bc73?w=900",
    description:
      "Класичний французький багет із хрусткою золотистою скоринкою та м’якою повітряною серединою. Добре підходить до сніданку, супів, сирів та домашніх бутербродів.",
    stock: 25,
    isActive: 1,
  },
  {
    name: "Пшеничний хліб",
    category: "Хліб",
    price: 38,
    image: "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=900",
    description:
      "Свіжий пшеничний хліб на кожен день. Має м’яку текстуру, приємний аромат і добре смакує як самостійно, так і з маслом, сиром або домашніми стравами.",
    stock: 30,
    isActive: 1,
  },
  {
    name: "Житній хліб",
    category: "Хліб",
    price: 42,
    image: "https://images.unsplash.com/photo-1589367920969-ab8e050bbb04?w=900",
    description:
      "Ароматний житній хліб із насиченим смаком та щільною структурою. Це хороший вибір для тих, хто любить більш виразний смак традиційної випічки.",
    stock: 24,
    isActive: 1,
  },
  {
    name: "Хліб з насінням",
    category: "Хліб",
    price: 58,
    image: "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=900",
    description:
      "Корисний хліб із насінням соняшника, льону та кунжуту. Має приємний горіховий присмак і добре підходить для тостів, сендвічів та легких сніданків.",
    stock: 20,
    isActive: 1,
  },
  {
    name: "Круасан з шоколадом",
    category: "Круасани",
    price: 65,
    image: "https://images.unsplash.com/photo-1623334044303-241021148842?w=900",
    description:
      "Ніжний листковий круасан із шоколадною начинкою. Має хрустку скоринку, м’яку серединку та насичений солодкий смак, який добре поєднується з кавою.",
    stock: 18,
    isActive: 1,
  },
  {
    name: "Круасан з мигдалем",
    category: "Круасани",
    price: 72,
    image: "https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=900",
    description:
      "Ароматний круасан із мигдалевим кремом та легкою солодкою ноткою. Ідеально підходить для ранкової кави або як десерт протягом дня.",
    stock: 15,
    isActive: 1,
  },
  {
    name: "Круасан з вишнею",
    category: "Круасани",
    price: 68,
    image: "https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=900",
    description:
      "Листковий круасан із вишневою начинкою. Поєднує ніжне тісто, легку кислинку ягід та приємний солодкий післясмак.",
    stock: 16,
    isActive: 1,
  },
  {
    name: "Круасан класичний",
    category: "Круасани",
    price: 52,
    image: "https://images.unsplash.com/photo-1623334044303-241021148842?w=900",
    description:
      "Класичний масляний круасан із тонкими шарами тіста та ніжним вершковим ароматом. Простий, але дуже смачний варіант до кави або чаю.",
    stock: 20,
    isActive: 1,
  },
  {
    name: "Булочка з корицею",
    category: "Булочки",
    price: 55,
    image: "https://images.unsplash.com/photo-1509365465985-25d11c17e812?w=900",
    description:
      "М’яка булочка з ароматною корицею та легкою глазур’ю. Має теплий домашній смак і добре підходить для солодкого перекусу.",
    stock: 22,
    isActive: 1,
  },
  {
    name: "Булочка з маком",
    category: "Булочки",
    price: 48,
    image: "https://images.unsplash.com/photo-1586444248902-2f64eddc13df?w=900",
    description:
      "Солодка булочка з насиченою маковою начинкою. Випікається до м’якої текстури та має приємний традиційний смак.",
    stock: 20,
    isActive: 1,
  },
  {
    name: "Булочка з родзинками",
    category: "Булочки",
    price: 46,
    image: "https://images.unsplash.com/photo-1586444248902-2f64eddc13df?w=900",
    description:
      "Пухка булочка з родзинками та легким ванільним ароматом. Добре смакує з чаєм, кавою або теплим молоком.",
    stock: 22,
    isActive: 1,
  },
  {
    name: "Сирна булочка",
    category: "Булочки",
    price: 52,
    image: "https://images.unsplash.com/photo-1509365465985-25d11c17e812?w=900",
    description:
      "Ніжна булочка із сирною начинкою. Має м’яке тісто, легку солодкість та приємний вершковий смак.",
    stock: 18,
    isActive: 1,
  },
  {
    name: "Чізкейк",
    category: "Десерти",
    price: 95,
    image: "https://images.unsplash.com/photo-1533134242443-d4fd215305ad?w=900",
    description:
      "Ніжний чізкейк на основі вершкового сиру з м’якою текстурою та збалансованим солодким смаком. Підходить для кави або святкового десерту.",
    stock: 12,
    isActive: 1,
  },
  {
    name: "Медовик",
    category: "Десерти",
    price: 110,
    image: "https://images.unsplash.com/photo-1606890737304-57a1ca8a5b62?w=900",
    description:
      "Класичний медовий торт із тонкими коржами та ніжним кремом. Має виразний медовий аромат і домашній смак.",
    stock: 10,
    isActive: 1,
  },
  {
    name: "Тірамісу",
    category: "Десерти",
    price: 105,
    image: "https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=900",
    description:
      "Десерт із кавовим смаком, ніжним кремом та легкою текстурою. Добре підходить для тих, хто любить не надто солодкі десерти.",
    stock: 10,
    isActive: 1,
  },
  {
    name: "Наполеон",
    category: "Десерти",
    price: 98,
    image: "https://images.unsplash.com/photo-1464195244916-405fa0a82545?w=900",
    description:
      "Листковий десерт із заварним кремом. Має ніжну структуру, хрусткі шари та класичний смак знайомий з дитинства.",
    stock: 12,
    isActive: 1,
  },
  {
    name: "Еклер ванільний",
    category: "Десерти",
    price: 62,
    image: "https://images.unsplash.com/photo-1488477181946-6428a0291777?w=900",
    description:
      "Заварне тістечко з ванільним кремом та м’якою глазур’ю. Легкий десерт для кави, чаю або невеликого солодкого перекусу.",
    stock: 20,
    isActive: 1,
  },
  {
    name: "Макарон фісташковий",
    category: "Десерти",
    price: 42,
    image: "https://images.unsplash.com/photo-1569864358642-9d1684040f43?w=900",
    description:
      "Невеликий французький десерт із фісташковим смаком. Має хрустку оболонку, ніжну серединку та гарний вигляд для подарункового набору.",
    stock: 30,
    isActive: 1,
  },
  {
    name: "Печиво шоколадне",
    category: "Печиво",
    price: 35,
    image: "https://images.unsplash.com/photo-1499636136210-6f4ee915583e?w=900",
    description:
      "Домашнє шоколадне печиво з насиченим смаком какао та хрусткими краями. Добре підходить до кави, молока або чаю.",
    stock: 35,
    isActive: 1,
  },
  {
    name: "Вівсяне печиво",
    category: "Печиво",
    price: 32,
    image: "https://images.unsplash.com/photo-1558961363-fa8fdf82db35?w=900",
    description:
      "Печиво з вівсяними пластівцями, легким ароматом ванілі та приємною текстурою. Хороший варіант для швидкого перекусу.",
    stock: 34,
    isActive: 1,
  },
  {
    name: "Капучино",
    category: "Напої",
    price: 60,
    image: "https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=900",
    description:
      "Класичний капучино з насиченим кавовим смаком та м’якою молочною пінкою. Добре поєднується з круасанами та десертами.",
    stock: 50,
    isActive: 1,
  },
  {
    name: "Лате",
    category: "Напої",
    price: 65,
    image: "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=900",
    description:
      "М’яка кава з молоком для спокійного ранку або перерви протягом дня. Має ніжний смак і легкий аромат кавових зерен.",
    stock: 50,
    isActive: 1,
  },
  {
    name: "Американо",
    category: "Напої",
    price: 45,
    image: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=900",
    description:
      "Класична чорна кава зі збалансованим смаком. Підійде тим, хто любить просту та насичену каву без молока.",
    stock: 50,
    isActive: 1,
  },
  {
    name: "Какао",
    category: "Напої",
    price: 58,
    image: "https://images.unsplash.com/photo-1517578239113-b03992dcdd25?w=900",
    description:
      "Теплий шоколадний напій із м’яким солодким смаком. Добре підходить до булочок, печива та зимового настрою.",
    stock: 40,
    isActive: 1,
  },
  {
    name: "Чай ягідний",
    category: "Напої",
    price: 48,
    image: "https://images.unsplash.com/photo-1564890369478-c89ca6d9cde9?w=900",
    description:
      "Ароматний ягідний чай із приємною кислинкою та насиченим фруктовим смаком. Добре підходить до десертів і легкої випічки.",
    stock: 40,
    isActive: 1,
  },
];

function createLoyaltyId(userId) {
  return `AROMA-${String(userId).padStart(6, "0")}`;
}

function createQrCodeData(loyaltyId) {
  return `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(
    loyaltyId
  )}`;
}

function createClientNumber() {
  return String(Math.floor(100000000 + Math.random() * 900000000));
}

function createUniqueClientNumber(ignoreUserId = null) {
  let clientNumber = createClientNumber();
  let attempts = 0;

  while (attempts < 100) {
    const existingUser = db
      .prepare(
        `
        SELECT id
        FROM users
        WHERE clientNumber = ?
        LIMIT 1
      `
      )
      .get(clientNumber);

    if (!existingUser || existingUser.id === ignoreUserId) {
      return clientNumber;
    }

    clientNumber = createClientNumber();
    attempts += 1;
  }

  return String(Date.now()).slice(-9);
}

function hasColumn(tableName, columnName) {
  return db
    .prepare(`PRAGMA table_info(${tableName})`)
    .all()
    .some((column) => column.name === columnName);
}

function createTables() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      username TEXT UNIQUE,
      passwordHash TEXT NOT NULL,
      phone TEXT,
      role TEXT NOT NULL DEFAULT 'user',
      authProvider TEXT NOT NULL DEFAULT 'local',
      googleId TEXT,
      profileGender TEXT,
      profileAge TEXT,
      profilePhoto TEXT,
      profileCity TEXT DEFAULT 'Київ',
      profileAddress TEXT,
      profileNotes TEXT,
      loyaltyId TEXT UNIQUE,
      clientNumber TEXT UNIQUE,
      qrCodeData TEXT,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL,
      price REAL NOT NULL,
      image TEXT,
      description TEXT,
      stock INTEGER NOT NULL DEFAULT 0,
      isActive INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      customerName TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT,
      deliveryType TEXT NOT NULL,
      address TEXT,
      comment TEXT,
      totalPrice REAL NOT NULL,
      paymentStatus TEXT NOT NULL DEFAULT 'pending_payment',
      orderStatus TEXT NOT NULL DEFAULT 'new',
      createdAt TEXT NOT NULL,
      paidAt TEXT,
      paymentInfo TEXT,
      FOREIGN KEY (userId) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      orderId INTEGER NOT NULL,
      productId INTEGER NOT NULL,
      name TEXT NOT NULL,
      price REAL NOT NULL,
      quantity INTEGER NOT NULL,
      image TEXT,
      FOREIGN KEY (orderId) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (productId) REFERENCES products(id)
    );
  `);
}

function migrateTables() {
  if (!hasColumn("users", "clientNumber")) {
    db.exec(`ALTER TABLE users ADD COLUMN clientNumber TEXT;`);
  }

  if (!hasColumn("users", "qrCodeData")) {
    db.exec(`ALTER TABLE users ADD COLUMN qrCodeData TEXT;`);
  }
}

function seedAdmin() {
  const existingAdmin = db
    .prepare("SELECT * FROM users WHERE role = ? LIMIT 1")
    .get("admin");

  const now = new Date().toISOString();

  if (!existingAdmin) {
    const passwordHash = bcrypt.hashSync(ADMIN_PASSWORD, 10);
    const clientNumber = createUniqueClientNumber();

    const result = db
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
        "Адміністратор",
        ADMIN_EMAIL,
        ADMIN_USERNAME,
        passwordHash,
        "+380953908734",
        "admin",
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

    const realAdminId = result.lastInsertRowid;
    const loyaltyId = createLoyaltyId(realAdminId);

    db.prepare(
      `
      UPDATE users
      SET loyaltyId = ?, qrCodeData = ?
      WHERE id = ?
    `
    ).run(loyaltyId, createQrCodeData(loyaltyId), realAdminId);

    return;
  }

  const loyaltyId = existingAdmin.loyaltyId || createLoyaltyId(existingAdmin.id);
  const clientNumber =
    existingAdmin.clientNumber || createUniqueClientNumber(existingAdmin.id);

  db.prepare(
    `
    UPDATE users
    SET
      name = ?,
      email = ?,
      username = ?,
      passwordHash = ?,
      phone = ?,
      role = ?,
      authProvider = ?,
      loyaltyId = ?,
      clientNumber = ?,
      qrCodeData = ?
    WHERE id = ?
  `
  ).run(
    "Адміністратор",
    ADMIN_EMAIL,
    ADMIN_USERNAME,
    bcrypt.hashSync(ADMIN_PASSWORD, 10),
    "+380953908734",
    "admin",
    "local",
    loyaltyId,
    clientNumber,
    createQrCodeData(loyaltyId),
    existingAdmin.id
  );
}

function seedProducts() {
  const insertProduct = db.prepare(
    `
    INSERT INTO products (
      name, category, price, image, description, stock, isActive
    )
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `
  );

  const updateProduct = db.prepare(
    `
    UPDATE products
    SET
      category = ?,
      description = ?,
      image = COALESCE(NULLIF(image, ''), ?),
      price = COALESCE(price, ?),
      stock = COALESCE(stock, ?),
      isActive = COALESCE(isActive, 1)
    WHERE id = ?
  `
  );

  const findProduct = db.prepare("SELECT * FROM products WHERE name = ?");

  const transaction = db.transaction(() => {
    for (const product of starterProducts) {
      const existing = findProduct.get(product.name);

      if (!existing) {
        insertProduct.run(
          product.name,
          product.category,
          product.price,
          product.image,
          product.description,
          product.stock,
          product.isActive
        );
      } else {
        updateProduct.run(
          product.category,
          product.description,
          product.image,
          product.price,
          product.stock,
          existing.id
        );
      }
    }
  });

  transaction();
}

function ensureUserFields(user) {
  const loyaltyId = user.loyaltyId || createLoyaltyId(user.id);
  const clientNumber = user.clientNumber || createUniqueClientNumber(user.id);
  const qrCodeData = user.qrCodeData || createQrCodeData(loyaltyId);

  db.prepare(
    `
    UPDATE users
    SET
      profileCity = COALESCE(profileCity, 'Київ'),
      profileGender = COALESCE(profileGender, ''),
      profileAge = COALESCE(profileAge, ''),
      profilePhoto = COALESCE(profilePhoto, ''),
      profileAddress = COALESCE(profileAddress, ''),
      profileNotes = COALESCE(profileNotes, ''),
      loyaltyId = ?,
      clientNumber = ?,
      qrCodeData = ?
    WHERE id = ?
  `
  ).run(loyaltyId, clientNumber, qrCodeData, user.id);
}

function initDatabase() {
  createTables();
  migrateTables();
  seedAdmin();
  seedProducts();

  const users = db.prepare("SELECT * FROM users").all();

  for (const user of users) {
    ensureUserFields(user);
  }
}

function mapUser(row) {
  if (!row) return null;

  return {
    id: row.id,
    name: row.name,
    email: row.email,
    username: row.username,
    phone: row.phone || "",
    role: row.role,
    authProvider: row.authProvider,
    googleId: row.googleId,
    profile: {
      gender: row.profileGender || "",
      age: row.profileAge || "",
      photo: row.profilePhoto || "",
      city: row.profileCity || "Київ",
      address: row.profileAddress || "",
      notes: row.profileNotes || "",
    },
    loyaltyId: row.loyaltyId,
    clientNumber: row.clientNumber || String(row.id).padStart(9, "0").slice(-9),
    qrCodeData: row.qrCodeData,
    createdAt: row.createdAt,
  };
}

function mapUserWithPassword(row) {
  if (!row) return null;

  return {
    ...mapUser(row),
    passwordHash: row.passwordHash,
  };
}

function mapProduct(row) {
  if (!row) return null;

  return {
    id: row.id,
    name: row.name,
    category: row.category,
    price: row.price,
    image: row.image || "",
    description: row.description || "",
    stock: row.stock,
    isActive: Boolean(row.isActive),
  };
}

function mapOrder(row) {
  if (!row) return null;

  const items = db
    .prepare("SELECT * FROM order_items WHERE orderId = ? ORDER BY id ASC")
    .all(row.id)
    .map((item) => ({
      productId: item.productId,
      name: item.name,
      price: item.price,
      quantity: item.quantity,
      image: item.image || "",
    }));

  return {
    id: row.id,
    userId: row.userId,
    customerName: row.customerName,
    email: row.email,
    phone: row.phone || "",
    items,
    deliveryType: row.deliveryType,
    address: row.address || "",
    comment: row.comment || "",
    totalPrice: row.totalPrice,
    paymentStatus: row.paymentStatus,
    orderStatus: row.orderStatus,
    createdAt: row.createdAt,
    paidAt: row.paidAt,
    paymentInfo: row.paymentInfo ? JSON.parse(row.paymentInfo) : null,
  };
}

module.exports = {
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
};