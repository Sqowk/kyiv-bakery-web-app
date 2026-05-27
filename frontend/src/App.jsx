import React, { useEffect, useMemo, useRef, useState } from "react";
import "./App.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

function App() {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [activeCategory, setActiveCategory] = useState("Усі");
  const [search, setSearch] = useState("");
  const [isCartOpen, setIsCartOpen] = useState(false);

  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const [featuredToast, setFeaturedToast] = useState("");
  const [flyItem, setFlyItem] = useState(null);

  const cartButtonRef = useRef(null);
  const featuredAddButtonRef = useRef(null);

  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem("bakeryToken") || "");

  const [authMode, setAuthMode] = useState("login");
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authError, setAuthError] = useState("");

  const [loginForm, setLoginForm] = useState({
    emailOrUsername: "",
    password: "",
  });

  const [registerForm, setRegisterForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
  });

  const [checkoutForm, setCheckoutForm] = useState({
    deliveryType: "delivery",
    address: "",
    comment: "",
  });

  const [checkoutMessage, setCheckoutMessage] = useState("");
  const [page, setPage] = useState("home");

  const [adminOrders, setAdminOrders] = useState([]);
  const [adminProducts, setAdminProducts] = useState([]);
  const [adminUsers, setAdminUsers] = useState([]);

  const [myOrders, setMyOrders] = useState([]);
  const [lastOrder, setLastOrder] = useState(null);

  const [productForm, setProductForm] = useState({
    name: "",
    category: "",
    price: "",
    stock: "",
    image: "",
    description: "",
    isActive: true,
  });

  const [editingProductId, setEditingProductId] = useState(null);
  const [productMessage, setProductMessage] = useState("");
  const [productImageUploading, setProductImageUploading] = useState(false);

  const [profileForm, setProfileForm] = useState({
    name: "",
    phone: "",
    gender: "",
    age: "",
    photo: "",
    city: "Київ",
    address: "",
    notes: "",
  });

  const [profileMessage, setProfileMessage] = useState("");
  const [profilePhotoUploading, setProfilePhotoUploading] = useState(false);

  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [paymentOrder, setPaymentOrder] = useState(null);
  const [paymentError, setPaymentError] = useState("");
  const [paymentForm, setPaymentForm] = useState({
    cardNumber: "",
    cardHolder: "",
    expiry: "",
  });

  const formatPrice = (price) => `${Number(price).toFixed(0)} грн`;

  const getClientNumber = (userData) => {
    if (!userData) return "000000000";

    const rawValue =
      userData.clientNumber ||
      userData.loyaltyNumber ||
      userData.loyaltyId ||
      userData.id ||
      "0";

    const onlyDigits = String(rawValue).replace(/\D/g, "");

    if (!onlyDigits) {
      return String(userData.id || 0).padStart(9, "0").slice(-9);
    }

    return onlyDigits.padStart(9, "0").slice(-9);
  };

  const getTodayKey = () => {
    const now = new Date();

    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
      2,
      "0"
    )}-${String(now.getDate()).padStart(2, "0")}`;
  };

  const shuffleProducts = (items) => {
    const array = [...items];

    for (let i = array.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }

    return array;
  };

  const getDailyFeaturedProducts = (items) => {
    const availableProducts = items.filter(
      (item) => item.isActive !== false && Number(item.stock) > 0
    );

    if (!availableProducts.length) return [];

    const storageKey = "kyivBakeryFeaturedProducts";
    const todayKey = getTodayKey();

    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "null");

      if (saved?.dayKey === todayKey && Array.isArray(saved?.ids)) {
        const restoredProducts = saved.ids
          .map((id) => availableProducts.find((item) => item.id === id))
          .filter(Boolean);

        if (
          restoredProducts.length >= 3 ||
          restoredProducts.length === availableProducts.length
        ) {
          return restoredProducts;
        }
      }
    } catch {
      localStorage.removeItem(storageKey);
    }

    const targetCount =
      availableProducts.length >= 4 ? 4 : Math.min(3, availableProducts.length);

    const selectedProducts = shuffleProducts(availableProducts).slice(
      0,
      targetCount
    );

    localStorage.setItem(
      storageKey,
      JSON.stringify({
        dayKey: todayKey,
        ids: selectedProducts.map((item) => item.id),
      })
    );

    return selectedProducts;
  };

  const showFeaturedMessage = (message) => {
    setFeaturedToast(message);

    setTimeout(() => {
      setFeaturedToast("");
    }, 2400);
  };

  const triggerFlyToCart = () => {
    const startRect = featuredAddButtonRef.current?.getBoundingClientRect();
    const endRect = cartButtonRef.current?.getBoundingClientRect();

    if (!startRect || !endRect) return;

    setFlyItem({
      id: Date.now(),
      startX: startRect.left + startRect.width / 2,
      startY: startRect.top + startRect.height / 2,
      endX: endRect.left + endRect.width / 2,
      endY: endRect.top + endRect.height / 2,
    });

    setTimeout(() => {
      setFlyItem(null);
    }, 900);
  };

  const nextFeaturedProduct = () => {
    if (!featuredProducts.length) return;

    setFeaturedIndex((current) =>
      current === featuredProducts.length - 1 ? 0 : current + 1
    );
  };

  const prevFeaturedProduct = () => {
    if (!featuredProducts.length) return;

    setFeaturedIndex((current) =>
      current === 0 ? featuredProducts.length - 1 : current - 1
    );
  };

  const getCardBrand = (cardNumber) => {
    const cleanNumber = String(cardNumber || "").replace(/\D/g, "");

    if (cleanNumber.startsWith("4")) {
      return "Visa";
    }

    if (/^5[1-5]/.test(cleanNumber) || /^2[2-7]/.test(cleanNumber)) {
      return "Mastercard";
    }

    return "Невідомо";
  };

  const cardBrand = getCardBrand(paymentForm.cardNumber);

  const getOrderStatusLabel = (status) => {
    const labels = {
      new: "Нове замовлення",
      preparing: "Готується",
      ready: "Готове до видачі",
      in_transit: "В дорозі",
      delivered: "Доставлено",
      cancelled: "Скасовано",
    };

    return labels[status] || status;
  };

  const getPaymentStatusLabel = (status) => {
    const labels = {
      pending_payment: "Очікує оплату",
      paid: "Оплачено",
      failed: "Помилка оплати",
    };

    return labels[status] || status;
  };

  const fillProfileForm = (userData) => {
    setProfileForm({
      name: userData?.name || "",
      phone: userData?.phone || "",
      gender: userData?.profile?.gender || "",
      age: userData?.profile?.age || "",
      photo: userData?.profile?.photo || "",
      city: userData?.profile?.city || "Київ",
      address: userData?.profile?.address || "",
      notes: userData?.profile?.notes || "",
    });
  };

  useEffect(() => {
    loadProducts();
  }, []);

  useEffect(() => {
    if (!products.length) return;

    const selectedProducts = getDailyFeaturedProducts(products);
    setFeaturedProducts(selectedProducts);
    setFeaturedIndex(0);
  }, [products]);

  useEffect(() => {
    if (token) {
      loadMe();
    }
  }, [token]);

  const loadProducts = () => {
    fetch(`${API_URL}/api/products`)
      .then((response) => response.json())
      .then((data) => setProducts(data))
      .catch((error) => console.error("Помилка завантаження товарів:", error));
  };

  const loadMe = async () => {
    try {
      const response = await fetch(`${API_URL}/api/auth/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        logout();
        return;
      }

      const data = await response.json();
      setUser(data);
      fillProfileForm(data);
    } catch {
      logout();
    }
  };

  const activeFeaturedProduct = featuredProducts[featuredIndex] || null;

  const categories = useMemo(() => {
    return ["Усі", ...new Set(products.map((product) => product.category))];
  }, [products]);

  const filteredProducts = products.filter((product) => {
    const matchesCategory =
      activeCategory === "Усі" || product.category === activeCategory;

    const matchesSearch = product.name
      .toLowerCase()
      .includes(search.toLowerCase());

    return matchesCategory && matchesSearch;
  });

  const addToCart = (product, options = {}) => {
    if (Number(product.stock) <= 0) return;

    setCart((currentCart) => {
      const existingProduct = currentCart.find((item) => item.id === product.id);

      if (existingProduct) {
        if (existingProduct.quantity >= Number(product.stock)) {
          return currentCart;
        }

        return currentCart.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...currentCart, { ...product, quantity: 1 }];
    });

    if (options.openCart !== false) {
      setIsCartOpen(true);
    }

    if (options.fromFeatured) {
      triggerFlyToCart();
      showFeaturedMessage(
        `Дякуємо за вибір! «${product.name}» додано до кошика.`
      );
    }
  };

  const increaseQuantity = (id) => {
    setCart((currentCart) =>
      currentCart.map((item) => {
        if (item.id !== id) return item;

        if (item.quantity >= Number(item.stock)) {
          return item;
        }

        return { ...item, quantity: item.quantity + 1 };
      })
    );
  };

  const decreaseQuantity = (id) => {
    setCart((currentCart) =>
      currentCart
        .map((item) =>
          item.id === id ? { ...item, quantity: item.quantity - 1 } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (id) => {
    setCart((currentCart) => currentCart.filter((item) => item.id !== id));
  };

  const cartItemsCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const cartTotal = cart.reduce((sum, item) => {
    return sum + item.price * item.quantity;
  }, 0);

  const openLogin = () => {
    setAuthMode("login");
    setAuthError("");
    setIsAuthOpen(true);
  };

  const openRegister = () => {
    setAuthMode("register");
    setAuthError("");
    setIsAuthOpen(true);
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    setAuthError("");

    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(loginForm),
      });

      const data = await response.json();

      if (!response.ok) {
        setAuthError(data.message || "Помилка входу");
        return;
      }

      localStorage.setItem("bakeryToken", data.token);
      setToken(data.token);
      setUser(data.user);
      fillProfileForm(data.user);
      setIsAuthOpen(false);
      setLoginForm({ emailOrUsername: "", password: "" });

      if (data.user.role === "admin") {
        setPage("admin");
        loadAdminData(data.token);
      }
    } catch {
      setAuthError("Сервер не відповідає");
    }
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    setAuthError("");

    try {
      const response = await fetch(`${API_URL}/api/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(registerForm),
      });

      const data = await response.json();

      if (!response.ok) {
        setAuthError(data.message || "Помилка реєстрації");
        return;
      }

      localStorage.setItem("bakeryToken", data.token);
      setToken(data.token);
      setUser(data.user);
      fillProfileForm(data.user);
      setIsAuthOpen(false);

      setRegisterForm({
        name: "",
        email: "",
        phone: "",
        password: "",
      });
    } catch {
      setAuthError("Сервер не відповідає");
    }
  };

  const logout = () => {
    localStorage.removeItem("bakeryToken");
    setToken("");
    setUser(null);
    setPage("home");
    setMyOrders([]);
    setLastOrder(null);
  };

  const createOrder = async () => {
    setCheckoutMessage("");

    if (!user || !token) {
      setIsCartOpen(false);
      openLogin();
      return;
    }

    if (cart.length === 0) {
      setCheckoutMessage("Кошик порожній.");
      return;
    }

    if (checkoutForm.deliveryType === "delivery" && !checkoutForm.address) {
      setCheckoutMessage("Вкажіть адресу доставки.");
      return;
    }

    const orderItems = cart.map((item) => ({
      productId: item.id,
      quantity: item.quantity,
    }));

    try {
      const response = await fetch(`${API_URL}/api/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          items: orderItems,
          deliveryType: checkoutForm.deliveryType,
          address: checkoutForm.address,
          comment: checkoutForm.comment,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setCheckoutMessage(data.message || "Помилка оформлення замовлення.");
        return;
      }

      setCart([]);
      setLastOrder(data);
      loadProducts();
      loadMyOrders();

      setCheckoutForm({
        deliveryType: "delivery",
        address: "",
        comment: "",
      });

      setCheckoutMessage(
        `Замовлення №${data.id} створено. Статус: очікує оплату.`
      );

      openPaymentModal(data);

      if (user.role === "admin") {
        loadAdminData();
      }
    } catch {
      setCheckoutMessage("Сервер не відповідає.");
    }
  };

  const loadMyOrders = async () => {
    if (!token) return;

    try {
      const response = await fetch(`${API_URL}/api/orders/my`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setMyOrders(data);
      }
    } catch {
      console.error("My orders loading error");
    }
  };

  const openPaymentModal = (order) => {
    setPaymentOrder(order);
    setPaymentError("");
    setPaymentForm({
      cardNumber: "",
      cardHolder: user?.name || "",
      expiry: "",
    });
    setIsPaymentOpen(true);
  };

  const payOrder = async (orderId) => {
    setPaymentError("");

    if (
      !paymentForm.cardNumber ||
      paymentForm.cardNumber.replace(/\D/g, "").length < 4
    ) {
      setPaymentError("Введіть хоча б перші цифри тестової картки.");
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/orders/${orderId}/pay`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(paymentForm),
      });

      const data = await response.json();

      if (!response.ok) {
        setPaymentError(data.message || "Помилка тестової оплати.");
        return;
      }

      setLastOrder(data.order);
      setPaymentOrder(data.order);
      loadMyOrders();

      if (user?.role === "admin") {
        loadAdminData();
      }
    } catch {
      setPaymentError("Сервер не відповідає.");
    }
  };

  const openProfile = () => {
    setPage("profile");
    loadMyOrders();
    if (user) fillProfileForm(user);
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    setProfileMessage("");

    try {
      const response = await fetch(`${API_URL}/api/profile`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(profileForm),
      });

      const data = await response.json();

      if (!response.ok) {
        setProfileMessage(data.message || "Помилка збереження профілю.");
        return;
      }

      setUser(data);
      fillProfileForm(data);
      setProfileMessage("Профіль оновлено.");
    } catch {
      setProfileMessage("Сервер не відповідає.");
    }
  };

  const uploadProfilePhoto = async (file) => {
    if (!file) return;

    setProfilePhotoUploading(true);
    setProfileMessage("");

    const formData = new FormData();
    formData.append("image", file);

    try {
      const response = await fetch(`${API_URL}/api/uploads/profile`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        setProfileMessage(data.message || "Помилка завантаження фото.");
        return;
      }

      setProfileForm((current) => ({
        ...current,
        photo: data.imageUrl,
      }));
    } catch {
      setProfileMessage("Сервер не відповідає.");
    } finally {
      setProfilePhotoUploading(false);
    }
  };

  const loadAdminData = async (customToken = token) => {
    if (!customToken) return;

    try {
      const headers = {
        Authorization: `Bearer ${customToken}`,
      };

      const [ordersRes, productsRes, usersRes] = await Promise.all([
        fetch(`${API_URL}/api/admin/orders`, { headers }),
        fetch(`${API_URL}/api/admin/products`, { headers }),
        fetch(`${API_URL}/api/admin/users`, { headers }),
      ]);

      if (ordersRes.ok) setAdminOrders(await ordersRes.json());
      if (productsRes.ok) setAdminProducts(await productsRes.json());
      if (usersRes.ok) setAdminUsers(await usersRes.json());
    } catch {
      console.error("Admin data loading error");
    }
  };

  const updateOrderStatus = async (orderId, orderStatus) => {
    try {
      const response = await fetch(
        `${API_URL}/api/admin/orders/${orderId}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ orderStatus }),
        }
      );

      if (response.ok) {
        loadAdminData();
      }
    } catch {
      console.error("Order status update error");
    }
  };

  const updatePaymentStatus = async (orderId, paymentStatus) => {
    try {
      const response = await fetch(
        `${API_URL}/api/admin/orders/${orderId}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ paymentStatus }),
        }
      );

      if (response.ok) {
        loadAdminData();
      }
    } catch {
      console.error("Payment status update error");
    }
  };

  const resetProductForm = () => {
    setProductForm({
      name: "",
      category: "",
      price: "",
      stock: "",
      image: "",
      description: "",
      isActive: true,
    });

    setEditingProductId(null);
    setProductMessage("");
  };

  const uploadProductImage = async (file) => {
    if (!file) return;

    setProductImageUploading(true);
    setProductMessage("");

    const formData = new FormData();
    formData.append("image", file);

    try {
      const response = await fetch(`${API_URL}/api/uploads/product`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        setProductMessage(data.message || "Помилка завантаження фото.");
        return;
      }

      setProductForm((current) => ({
        ...current,
        image: data.imageUrl,
      }));

      setProductMessage("Фото завантажено.");
    } catch {
      setProductMessage("Сервер не відповідає.");
    } finally {
      setProductImageUploading(false);
    }
  };

  const saveProduct = async (event) => {
    event.preventDefault();
    setProductMessage("");

    if (!productForm.name || !productForm.category || !productForm.price) {
      setProductMessage("Назва, категорія та ціна є обов’язковими.");
      return;
    }

    const url = editingProductId
      ? `${API_URL}/api/admin/products/${editingProductId}`
      : `${API_URL}/api/admin/products`;

    const method = editingProductId ? "PATCH" : "POST";

    try {
      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...productForm,
          isActive: Boolean(productForm.isActive),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setProductMessage(data.message || "Помилка збереження товару.");
        return;
      }

      setProductMessage(
        editingProductId ? "Товар оновлено." : "Новий товар додано."
      );

      resetProductForm();
      loadAdminData();
      loadProducts();
    } catch {
      setProductMessage("Сервер не відповідає.");
    }
  };

  const editProduct = (product) => {
    setEditingProductId(product.id);

    setProductForm({
      name: product.name || "",
      category: product.category || "",
      price: product.price || "",
      stock: product.stock || "",
      image: product.image || "",
      description: product.description || "",
      isActive: product.isActive,
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const deleteProduct = async (productId) => {
    const confirmed = window.confirm("Приховати цей товар з каталогу?");

    if (!confirmed) return;

    try {
      const response = await fetch(`${API_URL}/api/admin/products/${productId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        loadAdminData();
        loadProducts();
      }
    } catch {
      console.error("Product delete error");
    }
  };

  const openAdmin = () => {
    setPage("admin");
    loadAdminData();
  };

  const renderStockBadge = (product) => {
    if (Number(product.stock) <= 0) {
      return <span className="stock-badge out">Немає в наявності</span>;
    }

    if (Number(product.stock) <= 5) {
      return <span className="stock-badge low">Залишилось: {product.stock}</span>;
    }

    return <span className="stock-badge in">Є в наявності</span>;
  };

  if (page === "profile") {
    const clientNumber = getClientNumber(user);

    return (
      <div className="app">
        <header className="header">
          <button className="logo logo-button" onClick={() => setPage("home")}>
            <span className="logo-icon">🥐</span>
            <span>Київська пекарня</span>
          </button>

          <div className="header-actions">
            <button className="ghost-button" onClick={() => setPage("home")}>
              На сайт
            </button>

            <button className="cart-button" onClick={logout}>
              Вийти
            </button>
          </div>
        </header>

        <section className="profile-page">
          <div className="profile-heading">
            <div>
              <p className="eyebrow">Особистий кабінет</p>
              <h1>Профіль клієнта</h1>
              <p>
                Тут користувач може зберігати інформацію про себе, переглядати
                історію замовлень та використовувати номер клієнта з баркодом.
              </p>
            </div>
          </div>

          <div className="profile-layout">
            <div className="loyalty-card">
              <div className="profile-avatar">
                {profileForm.photo ? (
                  <img src={profileForm.photo} alt="Фото профілю" />
                ) : (
                  <span>👤</span>
                )}
              </div>

              <h2>{user?.name}</h2>
              <p>{user?.email}</p>

              <div className="loyalty-id">
                <span>Номер клієнта</span>
                <strong>{clientNumber}</strong>
              </div>

              <ClientBarcode value={clientNumber} />

              <p className="demo-note">
                Баркод є навчальним елементом для демонстрації клієнтської
                картки у вебзастосунку.
              </p>
            </div>

            <form className="profile-form" onSubmit={saveProfile}>
              <label>
                Фото профілю
                <input
                  type="file"
                  accept="image/*"
                  onChange={(event) => uploadProfilePhoto(event.target.files[0])}
                />
              </label>

              {profilePhotoUploading && (
                <div className="checkout-message">Фото завантажується...</div>
              )}

              <label>
                Ім’я
                <input
                  type="text"
                  value={profileForm.name}
                  onChange={(event) =>
                    setProfileForm({ ...profileForm, name: event.target.value })
                  }
                />
              </label>

              <label>
                Телефон
                <input
                  type="text"
                  value={profileForm.phone}
                  onChange={(event) =>
                    setProfileForm({ ...profileForm, phone: event.target.value })
                  }
                  placeholder="+380 95 390 87 34"
                />
              </label>

              <label>
                Стать
                <select
                  value={profileForm.gender}
                  onChange={(event) =>
                    setProfileForm({ ...profileForm, gender: event.target.value })
                  }
                >
                  <option value="">Не вказано</option>
                  <option value="male">Чоловіча</option>
                  <option value="female">Жіноча</option>
                  <option value="other">Інше</option>
                </select>
              </label>

              <label>
                Вік
                <input
                  type="number"
                  value={profileForm.age}
                  onChange={(event) =>
                    setProfileForm({ ...profileForm, age: event.target.value })
                  }
                  placeholder="18"
                />
              </label>

              <label>
                Місто
                <input
                  type="text"
                  value={profileForm.city}
                  onChange={(event) =>
                    setProfileForm({ ...profileForm, city: event.target.value })
                  }
                />
              </label>

              <label className="profile-form-wide">
                Адреса
                <input
                  type="text"
                  value={profileForm.address}
                  onChange={(event) =>
                    setProfileForm({ ...profileForm, address: event.target.value })
                  }
                  placeholder="Київ, вул. Хрещатик, 10"
                />
              </label>

              <label className="profile-form-wide">
                Додаткова інформація
                <textarea
                  value={profileForm.notes}
                  onChange={(event) =>
                    setProfileForm({ ...profileForm, notes: event.target.value })
                  }
                  placeholder="Наприклад: залишити замовлення біля охорони"
                />
              </label>

              {profileMessage && (
                <div className="checkout-message">{profileMessage}</div>
              )}

              <button className="primary-admin-button" type="submit">
                Зберегти профіль
              </button>
            </form>
          </div>

          <div className="profile-orders-block">
            <div className="profile-heading">
              <div>
                <p className="eyebrow">Історія</p>
                <h1>Мої замовлення</h1>
                <p>
                  Тут показано всі замовлення користувача, їхній стан, оплату
                  та спосіб отримання.
                </p>
              </div>

              <button className="primary-admin-button" onClick={loadMyOrders}>
                Оновити замовлення
              </button>
            </div>

            {myOrders.length === 0 ? (
              <div className="profile-empty">
                <h2>Замовлень поки немає</h2>
                <p>Додайте товари в кошик і оформіть перше замовлення.</p>
              </div>
            ) : (
              <div className="profile-orders">
                {myOrders.map((order) => (
                  <div className="profile-order-card" key={order.id}>
                    <div className="profile-order-top">
                      <div>
                        <h2>Замовлення №{order.id}</h2>
                        <p>
                          Стан замовлення:{" "}
                          <strong>{getOrderStatusLabel(order.orderStatus)}</strong>
                        </p>
                        <p>
                          Стан оплати:{" "}
                          <strong>{getPaymentStatusLabel(order.paymentStatus)}</strong>
                        </p>
                        <p>
                          Отримання:{" "}
                          {order.deliveryType === "delivery"
                            ? "Доставка по Києву"
                            : "Самовивіз"}
                        </p>
                        <p>Адреса: {order.address || "—"}</p>
                      </div>

                      <strong className="profile-order-price">
                        {formatPrice(order.totalPrice)}
                      </strong>
                    </div>

                    <div className="profile-order-items">
                      {order.items.map((item) => (
                        <span key={`${order.id}-${item.productId}`}>
                          {item.name} × {item.quantity}
                        </span>
                      ))}
                    </div>

                    {order.paymentStatus !== "paid" && (
                      <button
                        className="checkout-button"
                        onClick={() => openPaymentModal(order)}
                      >
                        Оплатити тестово
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {isPaymentOpen && paymentOrder && (
          <PaymentModal
            order={paymentOrder}
            paymentForm={paymentForm}
            setPaymentForm={setPaymentForm}
            paymentError={paymentError}
            cardBrand={cardBrand}
            formatPrice={formatPrice}
            onClose={() => setIsPaymentOpen(false)}
            onPay={() => payOrder(paymentOrder.id)}
          />
        )}
      </div>
    );
  }

  if (page === "admin") {
    return (
      <div className="app">
        <header className="header">
          <button className="logo logo-button" onClick={() => setPage("home")}>
            <span className="logo-icon">🥐</span>
            <span>Київська пекарня</span>
          </button>

          <div className="header-actions">
            <button className="ghost-button" onClick={() => setPage("home")}>
              На сайт
            </button>

            <button className="cart-button" onClick={logout}>
              Вийти
            </button>
          </div>
        </header>

        {user?.role !== "admin" ? (
          <section className="admin-page">
            <h1>Доступ заборонено</h1>
            <p>Ця сторінка доступна тільки адміністратору.</p>
          </section>
        ) : (
          <section className="admin-page">
            <div className="admin-heading">
              <div>
                <p className="eyebrow">Адмін-панель</p>
                <h1>Керування пекарнею</h1>
                <p>
                  Адміністратор може додавати та редагувати товари, змінювати
                  наявність продукції, переглядати замовлення клієнтів і
                  оновлювати їхній стан.
                </p>
              </div>

              <button
                className="primary-admin-button"
                onClick={() => loadAdminData()}
              >
                Оновити дані
              </button>
            </div>

            <div className="admin-stats">
              <div>
                <strong>{adminOrders.length}</strong>
                <span>замовлень</span>
              </div>

              <div>
                <strong>{adminProducts.length}</strong>
                <span>товарів</span>
              </div>

              <div>
                <strong>{adminUsers.length}</strong>
                <span>користувачів</span>
              </div>
            </div>

            <div className="admin-section">
              <h2>{editingProductId ? "Редагувати товар" : "Додати товар"}</h2>

              <form className="product-form" onSubmit={saveProduct}>
                <label>
                  Назва товару
                  <input
                    type="text"
                    value={productForm.name}
                    onChange={(event) =>
                      setProductForm({
                        ...productForm,
                        name: event.target.value,
                      })
                    }
                    placeholder="Наприклад: Круасан з вишнею"
                  />
                </label>

                <label>
                  Категорія
                  <input
                    type="text"
                    value={productForm.category}
                    onChange={(event) =>
                      setProductForm({
                        ...productForm,
                        category: event.target.value,
                      })
                    }
                    placeholder="Хліб, Круасани, Булочки, Десерти, Напої"
                  />
                </label>

                <label>
                  Ціна, грн
                  <input
                    type="number"
                    value={productForm.price}
                    onChange={(event) =>
                      setProductForm({
                        ...productForm,
                        price: event.target.value,
                      })
                    }
                    placeholder="75"
                  />
                </label>

                <label>
                  Кількість
                  <input
                    type="number"
                    value={productForm.stock}
                    onChange={(event) =>
                      setProductForm({
                        ...productForm,
                        stock: event.target.value,
                      })
                    }
                    placeholder="20"
                  />
                </label>

                <label className="product-form-wide">
                  Посилання на фото
                  <input
                    type="text"
                    value={productForm.image}
                    onChange={(event) =>
                      setProductForm({
                        ...productForm,
                        image: event.target.value,
                      })
                    }
                    placeholder="https://..."
                  />
                </label>

                <label className="product-form-wide">
                  Прикріпити фото з комп’ютера
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(event) => uploadProductImage(event.target.files[0])}
                  />
                </label>

                {productImageUploading && (
                  <div className="product-message">Фото завантажується...</div>
                )}

                {productForm.image && (
                  <div className="product-form-preview">
                    <img src={productForm.image} alt="Попередній перегляд" />
                  </div>
                )}

                <label className="product-form-wide">
                  Опис
                  <textarea
                    value={productForm.description}
                    onChange={(event) =>
                      setProductForm({
                        ...productForm,
                        description: event.target.value,
                      })
                    }
                    placeholder="Короткий опис товару"
                  />
                </label>

                <label className="product-checkbox">
                  <input
                    type="checkbox"
                    checked={productForm.isActive}
                    onChange={(event) =>
                      setProductForm({
                        ...productForm,
                        isActive: event.target.checked,
                      })
                    }
                  />
                  Показувати товар на сайті
                </label>

                {productMessage && (
                  <div className="product-message">{productMessage}</div>
                )}

                <div className="product-form-actions">
                  <button type="submit" className="primary-admin-button">
                    {editingProductId ? "Зберегти зміни" : "Додати товар"}
                  </button>

                  {editingProductId && (
                    <button
                      type="button"
                      className="secondary-admin-button"
                      onClick={resetProductForm}
                    >
                      Скасувати
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className="admin-section">
              <h2>Реальні замовлення</h2>

              {adminOrders.length === 0 ? (
                <p className="admin-empty">Замовлень поки немає.</p>
              ) : (
                <div className="admin-orders">
                  {adminOrders.map((order) => (
                    <div className="admin-order-card" key={order.id}>
                      <div className="admin-order-top">
                        <div>
                          <h3>Замовлення №{order.id}</h3>
                          <p>
                            {order.customerName} / {order.email}
                          </p>
                          <p>Телефон: {order.phone || "не вказано"}</p>
                          <p>
                            Доставка:{" "}
                            {order.deliveryType === "delivery"
                              ? "доставка"
                              : "самовивіз"}
                          </p>
                          <p>Адреса: {order.address || "—"}</p>
                          <p>Коментар: {order.comment || "—"}</p>
                        </div>

                        <div className="admin-order-price">
                          {formatPrice(order.totalPrice)}
                        </div>
                      </div>

                      <div className="admin-order-items">
                        {order.items.map((item) => (
                          <span key={`${order.id}-${item.productId}`}>
                            {item.name} × {item.quantity}
                          </span>
                        ))}
                      </div>

                      <div className="admin-controls">
                        <label>
                          Стан замовлення
                          <select
                            value={order.orderStatus}
                            onChange={(event) =>
                              updateOrderStatus(order.id, event.target.value)
                            }
                          >
                            <option value="new">Нове</option>
                            <option value="preparing">Готується</option>
                            <option value="ready">Готове</option>
                            <option value="in_transit">В дорозі</option>
                            <option value="delivered">Доставлено</option>
                            <option value="cancelled">Скасовано</option>
                          </select>
                        </label>

                        <label>
                          Стан оплати
                          <select
                            value={order.paymentStatus}
                            onChange={(event) =>
                              updatePaymentStatus(order.id, event.target.value)
                            }
                          >
                            <option value="pending_payment">Очікує оплату</option>
                            <option value="paid">Оплачено</option>
                            <option value="failed">Помилка оплати</option>
                          </select>
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="admin-section">
              <h2>Товари</h2>

              <div className="admin-products-grid">
                {adminProducts.map((product) => (
                  <div className="admin-product-card" key={product.id}>
                    <img src={product.image} alt={product.name} />

                    <div>
                      <h3>{product.name}</h3>
                      <p>{product.description}</p>

                      <div className="admin-product-meta">
                        <span>{product.category}</span>
                        <span>{formatPrice(product.price)}</span>
                        <span>stock: {product.stock}</span>
                        <span>{product.isActive ? "active" : "hidden"}</span>
                        <span>
                          {Number(product.stock) > 0
                            ? "є в наявності"
                            : "немає в наявності"}
                        </span>
                      </div>

                      <div className="admin-product-actions">
                        <button onClick={() => editProduct(product)}>
                          Редагувати
                        </button>

                        {product.isActive && (
                          <button
                            className="danger-button"
                            onClick={() => deleteProduct(product.id)}
                          >
                            Приховати
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="admin-section">
              <h2>Користувачі</h2>

              <div className="admin-table">
                {adminUsers.map((item) => (
                  <div className="admin-table-row" key={item.id}>
                    <span>{item.name}</span>
                    <span>{item.email}</span>
                    <span>{item.role}</span>
                    <span>{getClientNumber(item)}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </div>
    );
  }

  return (
    <div className="app">
      <header className="header">
        <button className="logo logo-button" onClick={() => setPage("home")}>
          <span className="logo-icon">🥐</span>
          <span>Київська пекарня</span>
        </button>

        <nav className="nav">
          <a href="#home">Головна</a>
          <a href="#catalog">Каталог</a>
          <a href="#about">Історія</a>
          <a href="#delivery">Замовлення</a>
          <a href="#contacts">Контакти</a>
        </nav>

        <div className="header-actions">
          {user ? (
            <>
              <button className="ghost-button" onClick={openProfile}>
                {user.role === "admin" ? "Admin" : user.name}
              </button>

              {user.role === "admin" && (
                <button className="ghost-button" onClick={openAdmin}>
                  Адмін-панель
                </button>
              )}

              {user.role !== "admin" && (
                <button className="ghost-button" onClick={openProfile}>
                  Мої замовлення
                </button>
              )}

              <button className="ghost-button" onClick={logout}>
                Вийти
              </button>
            </>
          ) : (
            <button className="ghost-button" onClick={openLogin}>
              Увійти
            </button>
          )}

          <button
            ref={cartButtonRef}
            className="cart-button"
            onClick={() => setIsCartOpen(true)}
          >
            Кошик
            <span>{cartItemsCount}</span>
          </button>
        </div>
      </header>

      <main>
        <section className="hero" id="home">
          <div className="hero-content">
            <p className="eyebrow">Київська пекарня</p>

            <h1>Місце, де аромат свіжого хліба починає день</h1>

            <p className="hero-text">
              «Київська пекарня» — це навчальний вебзастосунок для закладу, який
              поєднує атмосферу маленької міської пекарні та зручність
              онлайн-замовлень. За легендою проєкту, пекарня починалася з
              невеликої майстерні у Києві, де щодня випікали хліб для сусідів,
              а з часом перетворилася на сучасний сервіс із каталогом, кошиком,
              кабінетом клієнта та адмін-панеллю.
            </p>

            <div className="hero-actions">
              <a href="#catalog" className="primary-link">
                Перейти до каталогу
              </a>

              {!user && (
                <button
                  className="secondary-link button-link"
                  onClick={openRegister}
                >
                  Створити акаунт
                </button>
              )}
            </div>

            <div className="hero-badges">
              <span>🥐 Топові продукти дня</span>
              <span>🚚 Доставка по Києву</span>
              <span>🎫 Номер клієнта і баркод</span>
            </div>

            <div className="hero-stats">
              <div>
                <strong>25+</strong>
                <span>позицій у каталозі</span>
              </div>

              <div>
                <strong>UAH</strong>
                <span>ціни у гривнях</span>
              </div>

              <div>
                <strong>Demo</strong>
                <span>навчальна оплата</span>
              </div>
            </div>
          </div>

          <div className="hero-image-wrap featured-hero-wrap">
            {activeFeaturedProduct ? (
              <div className="featured-showcase">
                <div className="featured-showcase-top">
                  <div>
                    <p className="eyebrow">Топові продукти сьогодні</p>
                    <h3>{activeFeaturedProduct.name}</h3>
                  </div>

                  <div className="featured-carousel-nav">
                    <button type="button" onClick={prevFeaturedProduct}>
                      ←
                    </button>

                    <span>
                      {featuredIndex + 1} / {featuredProducts.length}
                    </span>

                    <button type="button" onClick={nextFeaturedProduct}>
                      →
                    </button>
                  </div>
                </div>

                <div className="featured-showcase-card">
                  <div className="featured-showcase-image">
                    <img
                      src={activeFeaturedProduct.image}
                      alt={activeFeaturedProduct.name}
                    />
                  </div>

                  <div className="featured-showcase-content">
                    {renderStockBadge(activeFeaturedProduct)}

                    <p>{activeFeaturedProduct.description}</p>

                    <div className="featured-showcase-actions">
                      <strong>{formatPrice(activeFeaturedProduct.price)}</strong>

                      <button
                        ref={featuredAddButtonRef}
                        type="button"
                        onClick={() =>
                          addToCart(activeFeaturedProduct, {
                            fromFeatured: true,
                            openCart: false,
                          })
                        }
                      >
                        Додати у кошик
                      </button>
                    </div>
                  </div>
                </div>

                <div className="featured-thumbnails">
                  {featuredProducts.map((item, index) => (
                    <button
                      key={item.id}
                      type="button"
                      className={featuredIndex === index ? "active" : ""}
                      onClick={() => setFeaturedIndex(index)}
                    >
                      <img src={item.image} alt={item.name} />
                      <span>{item.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="featured-placeholder">
                <p className="eyebrow">Топові продукти сьогодні</p>
                <h3>Сьогоднішні рекомендації завантажуються</h3>
                <p>Зараз підберемо найкращі позиції для цього дня.</p>
              </div>
            )}
          </div>
        </section>

        <section className="features">
          <div className="feature-card">
            <span>🥖</span>
            <h3>Свіжа продукція</h3>
            <p>
              У каталозі представлені хліб, круасани, булочки, десерти, печиво
              та напої. Для кожного товару показано опис, ціну та наявність.
            </p>
          </div>

          <div className="feature-card">
            <span>🚚</span>
            <h3>Доставка і самовивіз</h3>
            <p>
              Клієнт може обрати доставку по Києву або самовивіз. Адреса та
              коментар до замовлення зберігаються в системі.
            </p>
          </div>

          <div className="feature-card">
            <span>👤</span>
            <h3>Особистий кабінет</h3>
            <p>
              Користувач має профіль, історію замовлень, унікальний номер
              клієнта та демонстраційний баркод.
            </p>
          </div>
        </section>

        <section className="catalog-section" id="catalog">
          <div className="section-heading">
            <p className="eyebrow">Каталог</p>
            <h2>Продукція пекарні</h2>
            <span>
              Оберіть категорію або знайдіть товар через пошук. Усі ціни
              вказані у гривнях, а наявність товару оновлюється після
              оформлення замовлення.
            </span>
          </div>

          <div className="catalog-controls">
            <div className="search-box">
              <span>🔎</span>
              <input
                type="text"
                placeholder="Пошук товару..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <div className="category-list">
              {categories.map((category) => (
                <button
                  key={category}
                  className={activeCategory === category ? "active" : ""}
                  onClick={() => setActiveCategory(category)}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>

          <div className="products-grid">
            {filteredProducts.length === 0 ? (
              <div className="empty-products">
                <h3>Товарів не знайдено</h3>
                <p>Спробуйте змінити категорію або пошуковий запит.</p>
              </div>
            ) : (
              filteredProducts.map((product) => (
                <article className="product-card" key={product.id}>
                  <div className="product-image">
                    <img src={product.image} alt={product.name} />
                    <span>{product.category}</span>
                  </div>

                  <div className="product-content">
                    <div className="product-title-row">
                      <h3>{product.name}</h3>
                      {renderStockBadge(product)}
                    </div>

                    <p className="product-description">{product.description}</p>

                    <div className="product-extra">
                      <span>{product.category}</span>
                      <span>
                        {Number(product.stock) > 0
                          ? `Доступно: ${product.stock}`
                          : "0 шт"}
                      </span>
                    </div>

                    <div className="product-footer">
                      <strong>{formatPrice(product.price)}</strong>

                      <button
                        disabled={Number(product.stock) <= 0}
                        onClick={() => addToCart(product)}
                      >
                        {Number(product.stock) <= 0 ? "Немає" : "Додати"}
                      </button>
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>

        <section className="about-section" id="about">
          <div>
            <p className="eyebrow">Історія закладу</p>
            <h2>Від маленької пекарської майстерні до сучасного вебсервісу</h2>
          </div>

          <div className="about-text">
            <p>
              За концепцією дипломного проєкту, «Київська пекарня» почалася як
              невеликий сімейний заклад, де головною ідеєю було готувати хліб і
              випічку так, щоб клієнт відчував домашній смак та турботу.
              Основою асортименту стали класичний хліб, круасани, булочки,
              десерти та гарячі напої.
            </p>

            <p>
              З розвитком закладу виникла потреба у зручному онлайн-сервісі.
              Саме тому у вебзастосунку реалізовано каталог продукції, кошик,
              реєстрацію користувачів, особистий кабінет, тестову оплату,
              історію замовлень і панель адміністратора.
            </p>

            <p>
              Адміністратор може додавати нові товари, редагувати назву, опис,
              ціну, кількість, фото та статус наявності. Також у панелі видно
              замовлення клієнтів і можна змінювати їхній стан: нове,
              готується, в дорозі, доставлено або скасовано.
            </p>

            <p className="study-note">
              Навчальний матеріал. Даний сайт не носить комерційної ідеї та не
              приймає реальні платежі.
            </p>
          </div>
        </section>

        <section className="delivery-section" id="delivery">
          <div className="section-heading">
            <p className="eyebrow">Замовлення</p>
            <h2>Зручна схема покупки для клієнта</h2>
            <span>
              Клієнт обирає товар, додає його до кошика, вказує спосіб
              отримання, проходить навчальну оплату та бачить стан замовлення у
              профілі.
            </span>
          </div>

          <div className="delivery-grid">
            <div className="delivery-card">
              <h3>1. Вибір товарів</h3>
              <p>
                У каталозі показано фото, опис, ціну та наявність кожної
                позиції. Якщо товару немає в наявності, його не можна додати до
                кошика.
              </p>
            </div>

            <div className="delivery-card">
              <h3>2. Оформлення</h3>
              <p>
                Клієнт обирає доставку по Києву або самовивіз, вводить адресу,
                телефон та коментар до замовлення.
              </p>
            </div>

            <div className="delivery-card">
              <h3>3. Стан замовлення</h3>
              <p>
                Після оформлення замовлення з’являється в адмін-панелі. Клієнт
                у профілі бачить, чи замовлення нове, готується, в дорозі,
                доставлене або скасоване.
              </p>
            </div>
          </div>
        </section>
      </main>

      <aside className={`cart-sidebar ${isCartOpen ? "open" : ""}`}>
        <div className="cart-header">
          <div>
            <p className="eyebrow">Кошик</p>
            <h2>Ваше замовлення</h2>
          </div>

          <button className="close-button" onClick={() => setIsCartOpen(false)}>
            ×
          </button>
        </div>

        {cart.length === 0 ? (
          <div className="empty-cart">
            <span>🛒</span>
            <h3>Кошик порожній</h3>
            <p>Додайте товари з каталогу, щоб оформити замовлення.</p>
          </div>
        ) : (
          <>
            <div className="cart-items">
              {cart.map((item) => (
                <div className="cart-item" key={item.id}>
                  <img src={item.image} alt={item.name} />

                  <div className="cart-item-info">
                    <h4>{item.name}</h4>
                    <p>{formatPrice(item.price)}</p>

                    <div className="quantity-controls">
                      <button onClick={() => decreaseQuantity(item.id)}>−</button>
                      <span>{item.quantity}</span>
                      <button onClick={() => increaseQuantity(item.id)}>+</button>

                      <button
                        className="remove-button"
                        onClick={() => removeFromCart(item.id)}
                      >
                        Видалити
                      </button>
                    </div>

                    <small>Доступно: {item.stock}</small>
                  </div>
                </div>
              ))}
            </div>

            <div className="checkout-form">
              <label>
                Спосіб отримання
                <select
                  value={checkoutForm.deliveryType}
                  onChange={(event) =>
                    setCheckoutForm({
                      ...checkoutForm,
                      deliveryType: event.target.value,
                    })
                  }
                >
                  <option value="delivery">Доставка по Києву</option>
                  <option value="pickup">Самовивіз</option>
                </select>
              </label>

              {checkoutForm.deliveryType === "delivery" && (
                <label>
                  Адреса доставки
                  <input
                    type="text"
                    placeholder="Наприклад: Київ, вул. Хрещатик, 10"
                    value={checkoutForm.address}
                    onChange={(event) =>
                      setCheckoutForm({
                        ...checkoutForm,
                        address: event.target.value,
                      })
                    }
                  />
                </label>
              )}

              <label>
                Коментар
                <textarea
                  placeholder="Коментар до замовлення"
                  value={checkoutForm.comment}
                  onChange={(event) =>
                    setCheckoutForm({
                      ...checkoutForm,
                      comment: event.target.value,
                    })
                  }
                />
              </label>

              {checkoutMessage && (
                <div className="checkout-message">{checkoutMessage}</div>
              )}
            </div>

            <div className="cart-summary">
              <div>
                <span>Разом:</span>
                <strong>{formatPrice(cartTotal)}</strong>
              </div>

              <button className="checkout-button" onClick={createOrder}>
                Оформити замовлення
              </button>
            </div>
          </>
        )}
      </aside>

      {isCartOpen && (
        <div className="overlay" onClick={() => setIsCartOpen(false)} />
      )}

      {isAuthOpen && (
        <div className="auth-overlay">
          <div className="auth-modal">
            <button className="auth-close" onClick={() => setIsAuthOpen(false)}>
              ×
            </button>

            {authMode === "login" ? (
              <>
                <p className="eyebrow">Вхід</p>
                <h2>Увійти в акаунт</h2>

                <form onSubmit={handleLogin} className="auth-form">
                  <label>
                    Email або логін
                    <input
                      type="text"
                      value={loginForm.emailOrUsername}
                      onChange={(event) =>
                        setLoginForm({
                          ...loginForm,
                          emailOrUsername: event.target.value,
                        })
                      }
                      placeholder="Email або логін"
                    />
                  </label>

                  <label>
                    Пароль
                    <input
                      type="password"
                      value={loginForm.password}
                      onChange={(event) =>
                        setLoginForm({
                          ...loginForm,
                          password: event.target.value,
                        })
                      }
                      placeholder="Ваш пароль"
                    />
                  </label>

                  {authError && <div className="auth-error">{authError}</div>}

                  <button type="submit" className="auth-submit">
                    Увійти
                  </button>
                </form>

                <button className="auth-switch" onClick={openRegister}>
                  Немає акаунта? Зареєструватися
                </button>
              </>
            ) : (
              <>
                <p className="eyebrow">Реєстрація</p>
                <h2>Створити акаунт</h2>

                <form onSubmit={handleRegister} className="auth-form">
                  <label>
                    Ім’я
                    <input
                      type="text"
                      value={registerForm.name}
                      onChange={(event) =>
                        setRegisterForm({
                          ...registerForm,
                          name: event.target.value,
                        })
                      }
                      placeholder="Ваше ім’я"
                    />
                  </label>

                  <label>
                    Email
                    <input
                      type="email"
                      value={registerForm.email}
                      onChange={(event) =>
                        setRegisterForm({
                          ...registerForm,
                          email: event.target.value,
                        })
                      }
                      placeholder="example@gmail.com"
                    />
                  </label>

                  <label>
                    Телефон
                    <input
                      type="text"
                      value={registerForm.phone}
                      onChange={(event) =>
                        setRegisterForm({
                          ...registerForm,
                          phone: event.target.value,
                        })
                      }
                      placeholder="+380 95 390 87 34"
                    />
                  </label>

                  <label>
                    Пароль
                    <input
                      type="password"
                      value={registerForm.password}
                      onChange={(event) =>
                        setRegisterForm({
                          ...registerForm,
                          password: event.target.value,
                        })
                      }
                      placeholder="Придумайте пароль"
                    />
                  </label>

                  {authError && <div className="auth-error">{authError}</div>}

                  <button type="submit" className="auth-submit">
                    Зареєструватися
                  </button>
                </form>

                <button className="auth-switch" onClick={openLogin}>
                  Вже є акаунт? Увійти
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {isPaymentOpen && paymentOrder && (
        <PaymentModal
          order={paymentOrder}
          paymentForm={paymentForm}
          setPaymentForm={setPaymentForm}
          paymentError={paymentError}
          cardBrand={cardBrand}
          formatPrice={formatPrice}
          onClose={() => setIsPaymentOpen(false)}
          onPay={() => payOrder(paymentOrder.id)}
        />
      )}

      {flyItem && (
        <div
          className="fly-to-cart"
          style={{
            "--start-x": `${flyItem.startX}px`,
            "--start-y": `${flyItem.startY}px`,
            "--end-x": `${flyItem.endX}px`,
            "--end-y": `${flyItem.endY}px`,
          }}
        >
          🥐
        </div>
      )}

      {featuredToast && <div className="featured-toast">{featuredToast}</div>}

      <footer className="footer" id="contacts">
        <div>
          <h3>Київська пекарня</h3>
          <p>
            Навчальний вебзастосунок пекарні з каталогом, кошиком,
            користувачами, адмін-панеллю, SQLite-базою даних та тестовою
            оплатою.
          </p>
        </div>

        <div>
          <p>Email: info@kyiv-bakery.ua</p>
          <p>Телефон: 095 390 87 34</p>
          <p>Адреса: м. Київ, вул. Хрещатик, 24</p>

          <p className="footer-note">
            Навчальний матеріал. Даний сайт не носить комерційної ідеї та не
            приймає реальні платежі.
          </p>

          <p className="footer-author">
            © Тетерук Богдан, ІПЗ-556, студент 4 курсу. Дипломна робота,
            навчальний проєкт. Авторська розробка.
          </p>
        </div>
      </footer>
    </div>
  );
}

function ClientBarcode({ value }) {
  const digits = String(value || "000000000")
    .replace(/\D/g, "")
    .padStart(9, "0")
    .slice(-9);

  const bars = digits.split("").flatMap((digit, index) => {
    const number = Number(digit);
    const firstWidth = number % 2 === 0 ? 2 : 4;
    const secondWidth = number >= 5 ? 3 : 1;

    return [
      {
        key: `${index}-a`,
        width: firstWidth,
        height: 54 + (number % 3) * 10,
      },
      {
        key: `${index}-b`,
        width: secondWidth,
        height: 68 - (number % 3) * 8,
      },
    ];
  });

  return (
    <div className="client-barcode-wrap">
      <div className="client-barcode">
        {bars.map((bar) => (
          <span
            key={bar.key}
            style={{
              width: `${bar.width}px`,
              height: `${bar.height}px`,
            }}
          />
        ))}
      </div>

      <div className="client-barcode-number">{digits}</div>
    </div>
  );
}

function PaymentModal({
  order,
  paymentForm,
  setPaymentForm,
  paymentError,
  cardBrand,
  formatPrice,
  onClose,
  onPay,
}) {
  return (
    <div className="auth-overlay">
      <div className="auth-modal payment-modal">
        <button className="auth-close" onClick={onClose}>
          ×
        </button>

        <p className="eyebrow">Навчальна оплата</p>
        <h2>Оплата замовлення №{order.id}</h2>

        <div className="payment-total">
          <span>До оплати:</span>
          <strong>{formatPrice(order.totalPrice)}</strong>
        </div>

        <div className="card-brand-box">
          <span className={cardBrand === "Visa" ? "brand visa" : "brand"}>
            VISA
          </span>

          <span
            className={cardBrand === "Mastercard" ? "brand mastercard" : "brand"}
          >
            Mastercard
          </span>

          <p>Визначено: {cardBrand}</p>
        </div>

        <form className="auth-form" onSubmit={(event) => event.preventDefault()}>
          <label>
            Номер картки
            <input
              type="text"
              inputMode="numeric"
              value={paymentForm.cardNumber}
              onChange={(event) =>
                setPaymentForm({
                  ...paymentForm,
                  cardNumber: event.target.value,
                })
              }
              placeholder="Наприклад: 4111 або 5555"
            />
          </label>

          <label>
            Ім’я власника
            <input
              type="text"
              value={paymentForm.cardHolder}
              onChange={(event) =>
                setPaymentForm({
                  ...paymentForm,
                  cardHolder: event.target.value,
                })
              }
              placeholder="BOHDAN TETERUK"
            />
          </label>

          <label>
            Термін дії
            <input
              type="text"
              value={paymentForm.expiry}
              onChange={(event) =>
                setPaymentForm({
                  ...paymentForm,
                  expiry: event.target.value,
                })
              }
              placeholder="12/30"
            />
          </label>

          {paymentError && <div className="auth-error">{paymentError}</div>}

          {order.paymentStatus === "paid" ? (
            <div className="checkout-message">
              Замовлення вже оплачено у тестовому режимі.
            </div>
          ) : (
            <button type="button" className="auth-submit" onClick={onPay}>
              Оплатити тестово
            </button>
          )}
        </form>

        <p className="payment-demo-text">
          Це навчальна форма оплати. Дані картки не перевіряються, реальні
          платежі не проводяться, повний номер картки не зберігається.
        </p>
      </div>
    </div>
  );
}

export default App;