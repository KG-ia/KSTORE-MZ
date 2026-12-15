
/* =========================================
   KSTORE — STORE CONTROLLER
   Supabase, Products, Search, Cart, WhatsApp
========================================= */

const STORE_CONFIG = {
    whatsapp: "",
    currency: "MT"
};

// =========================================
// ELEMENTS
// =========================================

const productsGrid = document.getElementById("productsGrid");
const searchInput = document.getElementById("searchInput");
const searchButton = document.getElementById("searchButton");

const cartButton = document.getElementById("cartButton");
const cartDrawer = document.getElementById("cartDrawer");
const cartOverlay = document.getElementById("cartOverlay");
const closeCart = document.getElementById("closeCart");

const cartCount = document.getElementById("cartCount");
const cartItems = document.getElementById("cartItems");
const cartTotal = document.getElementById("cartTotal");

const checkoutButton = document.getElementById("checkoutButton");

const menuButton = document.getElementById("menuButton");
const navLinks = document.getElementById("navLinks");

const toast = document.getElementById("toast");

// =========================================
// DATA
// =========================================

let products = [];
let cart = [];

try {
    const savedCart = JSON.parse(localStorage.getItem("kstore_cart"));
    cart = Array.isArray(savedCart) ? savedCart : [];
} catch {
    cart = [];
}

let selectedCategory = "Todos";
let productsLoadError = false;

// =========================================
// HELPERS
// =========================================

function formatPrice(value) {
    return Number(value).toLocaleString("pt-MZ") + " MT";
}

function showToast(message) {
    if (!toast) return;

    toast.textContent = message;
    toast.classList.add("active");

    clearTimeout(showToast.timer);

    showToast.timer = setTimeout(() => {
        toast.classList.remove("active");
    }, 2800);
}

function saveCart() {
    localStorage.setItem("kstore_cart", JSON.stringify(cart));
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function safeImageURL(value) {
    if (!value) return "";

    try {
        const url = new URL(value);

        if (url.protocol === "https:" || url.protocol === "http:") {
            return url.href;
        }

        return "";
    } catch {
        return "";
    }
}

// =========================================
// SUPABASE — LOAD STORE SETTINGS
// =========================================

async function loadStoreSettings() {

    try {

        const { data, error } = await supabaseClient
            .from("store_settings")
            .select("whatsapp")
            .eq("id", 1)
            .maybeSingle();

        if (error) throw error;

        STORE_CONFIG.whatsapp = String(data?.whatsapp || "")
            .replace(/\D/g, "");

        console.log(
            "KSTORE: WhatsApp carregado:",
            STORE_CONFIG.whatsapp ? "Configurado" : "Não configurado"
        );

    } catch (error) {

        console.error(
            "KSTORE: Erro ao carregar WhatsApp:",
            error
        );

        STORE_CONFIG.whatsapp = "";

    }
}

// =========================================
// SUPABASE — LOAD PRODUCTS
// =========================================

async function loadProducts() {

    if (
        typeof supabaseClient === "undefined" ||
        !supabaseClient
    ) {
        console.error("KSTORE: Supabase não está configurado.");

        productsLoadError = true;
        renderProducts();

        showToast("Não foi possível ligar à base de dados.");
        return;
    }

    if (productsGrid) {
        productsGrid.innerHTML = `
            <div class="products-empty">
                <span>✦</span>
                <h3>A carregar produtos...</h3>
                <p>Estamos a preparar o catálogo KSTORE.</p>
            </div>
        `;
    }

    try {

        const { data, error } = await supabaseClient
            .from("products")
            .select("*")
            .eq("active", true)
            .order("created_at", { ascending: false });

        if (error) throw error;

        products = Array.isArray(data) ? data : [];
        productsLoadError = false;

        console.log("KSTORE: Produtos carregados:", products.length);

        renderProducts();

    } catch (error) {

        console.error("KSTORE: Erro ao carregar produtos:", error);

        products = [];
        productsLoadError = true;

        renderProducts();

        showToast("Erro ao carregar os produtos.");
    }
}

// =========================================
// PRODUCT RENDERING
// =========================================

function renderProducts() {

    if (!productsGrid) return;

    const search = searchInput
        ? searchInput.value.toLowerCase().trim()
        : "";

    if (productsLoadError) {

        productsGrid.innerHTML = `
            <div class="products-empty">
                <span>⚠</span>
                <h3>Não foi possível carregar o catálogo.</h3>
                <p>Verifica a ligação e tenta novamente.</p>
                <button class="glass-button" id="retryProducts">
                    Tentar novamente
                </button>
            </div>
        `;

        return;
    }

    const filteredProducts = products.filter(product => {

        const matchesCategory =
            selectedCategory === "Todos" ||
            product.category === selectedCategory;

        const matchesSearch =
            String(product.name || "").toLowerCase().includes(search) ||
            String(product.description || "").toLowerCase().includes(search);

        return matchesCategory && matchesSearch;
    });

    if (filteredProducts.length === 0) {

        productsGrid.innerHTML = `
            <div class="products-empty">
                <span>✦</span>
                <h3>${
                    products.length === 0
                        ? "Os produtos estão a caminho."
                        : "Nenhum produto encontrado."
                }</h3>
                <p>${
                    products.length === 0
                        ? "Em breve vais encontrar aqui o catálogo KSTORE."
                        : "Experimenta outra pesquisa ou categoria."
                }</p>
            </div>
        `;

        return;
    }

    productsGrid.innerHTML = filteredProducts.map(product => {

        const imageURL = safeImageURL(product.image_url);

        const availability =
            product.availability === "preorder"
                ? "Por encomenda · " +
                  Number(product.min_days || 7) + "–" +
                  Number(product.max_days || 11) + " dias"
                : "Entrega imediata";

        return `
            <article class="product-card">

                ${
                    imageURL
                        ? `
                            <img
                                class="product-image"
                                src="${escapeHTML(imageURL)}"
                                alt="${escapeHTML(product.name)}"
                                loading="lazy"
                            >
                        `
                        : `
                            <div class="product-image">
                                <span>✦</span>
                            </div>
                        `
                }

                <div class="product-info">

                    <span class="product-category">
                        ${escapeHTML(product.category)}
                    </span>

                    <h3>${escapeHTML(product.name)}</h3>

                    <p class="product-description">
                        ${escapeHTML(product.description || "")}
                    </p>

                    <div class="product-price">
                        ${formatPrice(product.price)}
                    </div>

                    <div class="product-availability">
                        ${availability}
                    </div>

                    <button
                        class="primary-button product-add"
                        data-add="${escapeHTML(product.id)}"
                        type="button"
                    >
                        Adicionar ao carrinho +
                    </button>

                </div>

            </article>
        `;

    }).join("");
}

// =========================================
// RETRY PRODUCT LOADING
// =========================================

if (productsGrid) {

    productsGrid.addEventListener("click", event => {

        if (event.target.closest("#retryProducts")) {
            loadProducts();
        }

    });

}

// =========================================
// CATEGORY FILTERS
// =========================================

function updateCategory(category) {

    selectedCategory = category;

    document.querySelectorAll(".filter-button").forEach(button => {

        button.classList.toggle(
            "active",
            button.dataset.category === category
        );

    });

    renderProducts();
}

document.querySelectorAll(".filter-button").forEach(button => {

    button.addEventListener("click", () => {
        updateCategory(button.dataset.category);
    });

});

document.querySelectorAll(".category-card").forEach(button => {

    button.addEventListener("click", () => {

        updateCategory(button.dataset.category);

        document.getElementById("produtos")?.scrollIntoView({
            behavior: "smooth"
        });

    });

});

// =========================================
// SEARCH
// =========================================

if (searchInput) {
    searchInput.addEventListener("input", renderProducts);
}

if (searchButton) {
    searchButton.addEventListener("click", renderProducts);
}

// =========================================
// ADD TO CART
// =========================================

if (productsGrid) {

    productsGrid.addEventListener("click", event => {

        const button = event.target.closest("[data-add]");

        if (!button) return;

        const productId = button.dataset.add;

        const product = products.find(item =>
            String(item.id) === String(productId)
        );

        if (!product) return;

        addToCart(product);

    });

}

function addToCart(product) {

    const existingItem = cart.find(item =>
        String(item.id) === String(product.id)
    );

    if (existingItem) {
        existingItem.quantity++;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: Number(product.price),
            image_url: product.image_url || "",
            availability: product.availability || "available",
            min_days: Number(product.min_days || 7),
            max_days: Number(product.max_days || 11),
            quantity: 1
        });
    }

    saveCart();
    renderCart();

    showToast("Produto adicionado ao carrinho!");
}

// =========================================
// CART DRAWER
// =========================================

function openCart() {

    if (!cartDrawer || !cartOverlay) return;

    cartDrawer.classList.add("active");
    cartOverlay.classList.add("active");
}

function closeCartDrawer() {

    if (!cartDrawer || !cartOverlay) return;

    cartDrawer.classList.remove("active");
    cartOverlay.classList.remove("active");
}

if (cartButton) {
    cartButton.addEventListener("click", openCart);
}

if (closeCart) {
    closeCart.addEventListener("click", closeCartDrawer);
}

if (cartOverlay) {
    cartOverlay.addEventListener("click", closeCartDrawer);
}

// =========================================
// CART RENDERING
// =========================================

function renderCart() {

    if (!cartCount || !cartTotal || !cartItems) return;

    const totalQuantity = cart.reduce(
        (total, item) => total + Number(item.quantity || 0),
        0
    );

    const totalPrice = cart.reduce(
        (total, item) =>
            total + Number(item.price) * Number(item.quantity),
        0
    );

    cartCount.textContent = totalQuantity;
    cartTotal.textContent = formatPrice(totalPrice);

    if (cart.length === 0) {

        cartItems.innerHTML = `
            <div class="cart-empty">
                <span>🛒</span>
                <h3>O teu carrinho está vazio.</h3>
                <p>Adiciona produtos para começar.</p>
            </div>
        `;

        return;
    }

    cartItems.innerHTML = cart.map(item => `

        <div class="cart-product">

            <div class="cart-product-info">
                <h4>${escapeHTML(item.name)}</h4>
                <p>${formatPrice(item.price)}</p>
            </div>

            <div class="cart-product-actions">

                <button data-action="decrease" data-id="${escapeHTML(item.id)}" type="button">−</button>

                <span>${item.quantity}</span>

                <button data-action="increase" data-id="${escapeHTML(item.id)}" type="button">+</button>

                <button class="remove-cart-item" data-action="remove" data-id="${escapeHTML(item.id)}" type="button">✕</button>

            </div>

        </div>

    `).join("");
}

// =========================================
// CART QUANTITY CONTROLS
// =========================================

if (cartItems) {

    cartItems.addEventListener("click", event => {

        const button = event.target.closest("[data-action]");

        if (!button) return;

        const id = button.dataset.id;
        const action = button.dataset.action;

        const item = cart.find(product =>
            String(product.id) === String(id)
        );

        if (!item) return;

        if (action === "increase") {
            item.quantity++;
        }

        if (action === "decrease") {

            item.quantity--;

            if (item.quantity <= 0) {
                cart = cart.filter(product =>
                    String(product.id) !== String(id)
                );
            }

        }

        if (action === "remove") {
            cart = cart.filter(product =>
                String(product.id) !== String(id)
            );
        }

        saveCart();
        renderCart();

    });

}

// =========================================
// WHATSAPP CHECKOUT
// =========================================

if (checkoutButton) {
    checkoutButton.addEventListener("click", checkout);
}

async function checkout() {

    if (cart.length === 0) {
        showToast("O teu carrinho está vazio.");
        return;
    }

    // Buscar novamente as configurações mais recentes
    await loadStoreSettings();

    if (!/^258\d{9}$/.test(STORE_CONFIG.whatsapp)) {
        showToast("O WhatsApp da loja ainda não foi configurado.");
        return;
    }

    const total = cart.reduce(
        (sum, item) =>
            sum + Number(item.price) * Number(item.quantity),
        0
    );

    let message =
        "Olá, KSTORE! Gostaria de fazer esta encomenda:\n\n";

    cart.forEach((item, index) => {

        message += `${index + 1}. ${item.name}\n`;
        message += `Quantidade: ${item.quantity}\n`;
        message += `Preço: ${formatPrice(item.price)}\n`;

        if (item.availability === "preorder") {
            message +=
                `Disponibilidade: Por encomenda (${item.min_days}–${item.max_days} dias)\n`;
        } else {
            message += "Disponibilidade: Entrega imediata\n";
        }

        message += "\n";

    });

    message += `TOTAL: ${formatPrice(total)}\n\n`;

    message +=
        "Gostaria de confirmar a disponibilidade e os detalhes de pagamento e entrega. Obrigado!";

    const whatsappURL =
        "https://wa.me/" +
        STORE_CONFIG.whatsapp +
        "?text=" +
        encodeURIComponent(message);

    window.open(
        whatsappURL,
        "_blank",
        "noopener,noreferrer"
    );
}

// =========================================
// MOBILE MENU
// =========================================

if (menuButton && navLinks) {

    menuButton.addEventListener("click", () => {
        navLinks.classList.toggle("active");
    });

}

document.querySelectorAll(".nav-links a").forEach(link => {

    link.addEventListener("click", () => {

        if (navLinks) {
            navLinks.classList.remove("active");
        }

    });

});

// =========================================
// INITIALIZATION
// =========================================

renderCart();

loadStoreSettings();
loadProducts();

console.log("KSTORE inicializada com sucesso.");
