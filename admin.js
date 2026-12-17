
/* =========================================
   KSTORE — ADMIN CONTROLLER
   Authentication, Products, Storage, Settings
========================================= */

const ADMIN_EMAIL = "kethleengimo1@gmail.com";
const IMAGE_BUCKET = "product-images";

const PRODUCT_CATEGORIES = [
    "Moda",
    "Calçado",
    "Acessórios",
    "Tecnologia",
    "Gaming"
];

// =========================================
// ELEMENTS
// =========================================

const loginSection = document.getElementById("loginSection");
const dashboardSection = document.getElementById("dashboardSection");

const loginForm = document.getElementById("loginForm");
const loginButton = document.getElementById("loginButton");
const loginMessage = document.getElementById("loginMessage");

const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");

const logoutButton = document.getElementById("logoutButton");

const productForm = document.getElementById("productForm");
const productFormContainer = document.getElementById("productFormContainer");

const showProductFormButton = document.getElementById("showProductForm");
const cancelProductFormButton = document.getElementById("cancelProductForm");
const cancelProductFormButton2 = document.getElementById("cancelProductForm2");

const productIdInput = document.getElementById("productId");
const productNameInput = document.getElementById("productName");
const productCategoryInput = document.getElementById("productCategory");
const productPriceInput = document.getElementById("productPrice");
const productDescriptionInput = document.getElementById("productDescription");
const productImageInput = document.getElementById("productImage");
const productAvailabilityInput = document.getElementById("productAvailability");
const minDaysInput = document.getElementById("minDays");
const maxDaysInput = document.getElementById("maxDays");
const productActiveInput = document.getElementById("productActive");

const preorderFields = document.getElementById("preorderFields");
const imagePreview = document.getElementById("imagePreview");

const productMessage = document.getElementById("productMessage");
const productCount = document.getElementById("productCount");
const adminProductsList = document.getElementById("adminProductsList");

const saveProductButton = document.getElementById("saveProductButton");
const refreshProductsButton = document.getElementById("refreshProducts");

const settingsForm = document.getElementById("settingsForm");
const storeWhatsappInput = document.getElementById("storeWhatsapp");
const settingsMessage = document.getElementById("settingsMessage");
const saveSettingsButton = document.getElementById("saveSettingsButton");


// =========================================
// DATA
// =========================================

let adminProducts = [];
let currentImageURL = "";


// =========================================
// HELPERS
// =========================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function formatPrice(value) {
    return Number(value).toLocaleString("pt-MZ") + " MT";
}

function showMessage(element, message, success = false) {
    if (!element) return;

    element.textContent = message;
    element.classList.toggle("success", success);
}

function setLoading(button, loading, loadingText, normalText) {
    if (!button) return;

    button.disabled = loading;
    button.textContent = loading ? loadingText : normalText;
}

function showDashboard() {
    loginSection.classList.add("hidden");
    dashboardSection.classList.remove("hidden");
}

function showLogin() {
    dashboardSection.classList.add("hidden");
    loginSection.classList.remove("hidden");
}


// =========================================
// AUTHENTICATION
// =========================================

async function verifyAdminSession() {
    try {
        const { data, error } = await supabaseClient.auth.getSession();

        if (error) throw error;

        const session = data.session;

        if (!session) {
            showLogin();
            return;
        }

        const userEmail = session.user.email?.toLowerCase();

        if (userEmail !== ADMIN_EMAIL.toLowerCase()) {
            await supabaseClient.auth.signOut();
            showLogin();

            showMessage(
                loginMessage,
                "Esta conta não tem autorização para aceder ao painel."
            );

            return;
        }

        showDashboard();
        await initializeDashboard();

    } catch (error) {
        console.error("KSTORE ADMIN: Erro de autenticação:", error);
        showLogin();

        showMessage(
            loginMessage,
            "Não foi possível verificar a sessão. Tenta novamente."
        );
    }
}


loginForm.addEventListener("submit", async event => {
    event.preventDefault();

    const email = emailInput.value.trim().toLowerCase();
    const password = passwordInput.value;

    showMessage(loginMessage, "");

    if (email !== ADMIN_EMAIL.toLowerCase()) {
        showMessage(
            loginMessage,
            "Este email não está autorizado a entrar."
        );
        return;
    }

    setLoading(
        loginButton,
        true,
        "A entrar...",
        "Entrar no painel"
    );

    try {
        const { data, error } = await supabaseClient.auth.signInWithPassword({
            email,
            password
        });

        if (error) throw error;

        if (
            !data.user ||
            data.user.email?.toLowerCase() !== ADMIN_EMAIL.toLowerCase()
        ) {
            await supabaseClient.auth.signOut();
            throw new Error("Conta não autorizada.");
        }

        showDashboard();
        await initializeDashboard();

    } catch (error) {
        console.error("KSTORE ADMIN: Login:", error);

        showMessage(
            loginMessage,
            error.message === "Invalid login credentials"
                ? "Email ou palavra-passe incorretos."
                : "Não foi possível entrar. Verifica os teus dados."
        );

    } finally {
        setLoading(
            loginButton,
            false,
            "A entrar...",
            "Entrar no painel"
        );
    }
});


logoutButton.addEventListener("click", async () => {
    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        alert("Não foi possível terminar a sessão.");
        return;
    }

    productForm.reset();
    showLogin();
    showMessage(loginMessage, "Sessão terminada.", true);
});


// =========================================
// DASHBOARD INITIALIZATION
// =========================================

async function initializeDashboard() {
    await Promise.all([
        loadAdminProducts(),
        loadStoreSettings()
    ]);

    console.log("KSTORE ADMIN: Painel iniciado.");
}


// =========================================
// NAVIGATION
// =========================================

document.querySelectorAll(".sidebar-link").forEach(button => {

    button.addEventListener("click", () => {

        const targetId = button.dataset.section;

        document.querySelectorAll(".admin-section").forEach(section => {
            section.classList.add("hidden");
        });

        document.getElementById(targetId)?.classList.remove("hidden");

        document.querySelectorAll(".sidebar-link").forEach(link => {
            link.classList.remove("active");
        });

        button.classList.add("active");
    });

});


// =========================================
// PRODUCT FORM
// =========================================

function openProductForm(product = null) {

    productForm.reset();

    productIdInput.value = "";
    currentImageURL = "";

    productActiveInput.checked = true;
    productAvailabilityInput.value = "available";

    minDaysInput.value = 7;
    maxDaysInput.value = 11;

    imagePreview.innerHTML = "";

    showMessage(productMessage, "");

    if (product) {

        document.getElementById("formTitle").textContent = "Editar produto";

        productIdInput.value = product.id;
        productNameInput.value = product.name;

        // Mantém a categoria antiga selecionada durante a edição.
        productCategoryInput.value = product.category;

        productPriceInput.value = product.price;
        productDescriptionInput.value = product.description || "";

        productAvailabilityInput.value =
            product.availability || "available";

        minDaysInput.value = product.min_days || 7;
        maxDaysInput.value = product.max_days || 11;

        productActiveInput.checked = product.active;

        currentImageURL = product.image_url || "";

        if (currentImageURL) {
            imagePreview.innerHTML = `
                <img src="${escapeHTML(currentImageURL)}" alt="Fotografia atual">
            `;
        }

    } else {

        document.getElementById("formTitle").textContent = "Adicionar produto";

    }

    updatePreorderFields();

    productFormContainer.classList.remove("hidden");

    productFormContainer.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}


function closeProductForm() {
    productFormContainer.classList.add("hidden");
    productForm.reset();
    currentImageURL = "";
    imagePreview.innerHTML = "";
    showMessage(productMessage, "");
}


showProductFormButton.addEventListener("click", () => {
    openProductForm();
});

cancelProductFormButton.addEventListener("click", closeProductForm);
cancelProductFormButton2.addEventListener("click", closeProductForm);


function updatePreorderFields() {
    preorderFields.classList.toggle(
        "hidden",
        productAvailabilityInput.value !== "preorder"
    );
}

productAvailabilityInput.addEventListener("change", updatePreorderFields);


// =========================================
// IMAGE PREVIEW
// =========================================

productImageInput.addEventListener("change", () => {

    const file = productImageInput.files[0];

    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        showMessage(productMessage, "Escolhe uma imagem JPG, PNG ou WEBP.");
        productImageInput.value = "";
        return;
    }

    if (file.size > 5 * 1024 * 1024) {
        showMessage(productMessage, "A imagem não pode ultrapassar 5 MB.");
        productImageInput.value = "";
        return;
    }

    const previewURL = URL.createObjectURL(file);

    imagePreview.innerHTML = `
        <img src="${previewURL}" alt="Pré-visualização da imagem">
    `;

    showMessage(productMessage, "");
});


// =========================================
// IMAGE UPLOAD — SUPABASE STORAGE
// =========================================

async function uploadProductImage(file) {

    if (!file) return currentImageURL;

    const safeName = file.name
        .toLowerCase()
        .replace(/[^a-z0-9.-]/g, "-");

    const filePath =
        Date.now() + "-" +
        crypto.randomUUID() + "-" +
        safeName;

    const { error } = await supabaseClient.storage
        .from(IMAGE_BUCKET)
        .upload(filePath, file, {
            cacheControl: "3600",
            upsert: false,
            contentType: file.type
        });

    if (error) throw error;

    const { data } = supabaseClient.storage
        .from(IMAGE_BUCKET)
        .getPublicUrl(filePath);

    return data.publicUrl;
}


// =========================================
// SAVE PRODUCT — INSERT / UPDATE
// =========================================

productForm.addEventListener("submit", async event => {

    event.preventDefault();

    showMessage(productMessage, "");

    const name = productNameInput.value.trim();
    const category = productCategoryInput.value;
    const price = Number(productPriceInput.value);

    const availability = productAvailabilityInput.value;

    const minDays = Number(minDaysInput.value);
    const maxDays = Number(maxDaysInput.value);

    // Validar as cinco categorias oficiais.
    if (
        !name ||
        !PRODUCT_CATEGORIES.includes(category) ||
        !Number.isFinite(price) ||
        price < 0
    ) {
        showMessage(
            productMessage,
            "Verifica o nome, categoria e preço."
        );
        return;
    }

    if (
        availability === "preorder" &&
        (
            !Number.isInteger(minDays) ||
            !Number.isInteger(maxDays) ||
            minDays < 1 ||
            maxDays < minDays
        )
    ) {
        showMessage(
            productMessage,
            "Verifica os dias: o máximo deve ser igual ou superior ao mínimo."
        );
        return;
    }

    const file = productImageInput.files[0];

    if (file && file.size > 5 * 1024 * 1024) {
        showMessage(productMessage, "A imagem não pode ultrapassar 5 MB.");
        return;
    }

    setLoading(
        saveProductButton,
        true,
        "A guardar...",
        "Guardar produto"
    );

    try {

        let imageURL = currentImageURL;

        if (file) {
            imageURL = await uploadProductImage(file);
        }

        const productData = {
            name,
            category,
            price,
            description: productDescriptionInput.value.trim(),
            image_url: imageURL || null,
            availability,
            min_days: availability === "preorder" ? minDays : null,
            max_days: availability === "preorder" ? maxDays : null,
            active: productActiveInput.checked
        };

        const productId = productIdInput.value;

        let result;

        if (productId) {

            result = await supabaseClient
                .from("products")
                .update(productData)
                .eq("id", productId);

        } else {

            result = await supabaseClient
                .from("products")
                .insert(productData);

        }

        if (result.error) throw result.error;

        showMessage(
            productMessage,
            productId
                ? "Produto atualizado com sucesso!"
                : "Produto adicionado com sucesso!",
            true
        );

        await loadAdminProducts();

        setTimeout(closeProductForm, 900);

    } catch (error) {

        console.error("KSTORE ADMIN: Erro ao guardar produto:", error);

        showMessage(
            productMessage,
            "Erro ao guardar produto: " + error.message
        );

    } finally {

        setLoading(
            saveProductButton,
            false,
            "A guardar...",
            "Guardar produto"
        );

    }

});


// =========================================
// LOAD ALL PRODUCTS
// =========================================

async function loadAdminProducts() {

    adminProductsList.innerHTML = `
        <p class="empty-message">A carregar produtos...</p>
    `;

    try {

        const { data, error } = await supabaseClient
            .from("products")
            .select("*")
            .order("created_at", { ascending: false });

        if (error) throw error;

        adminProducts = data || [];

        renderAdminProducts();

    } catch (error) {

        console.error("KSTORE ADMIN: Erro ao carregar produtos:", error);

        adminProductsList.innerHTML = `
            <p class="empty-message">
                Não foi possível carregar os produtos.
                Verifica as permissões do Supabase.
            </p>
        `;

        productCount.textContent = "Erro ao carregar catálogo.";
    }
}


// =========================================
// RENDER PRODUCTS
// =========================================

function renderAdminProducts() {

    productCount.textContent =
        adminProducts.length +
        (adminProducts.length === 1 ? " produto" : " produtos");

    if (adminProducts.length === 0) {

        adminProductsList.innerHTML = `
            <p class="empty-message">
                Ainda não existem produtos. Clica em "Adicionar produto" para começar.
            </p>
        `;

        return;
    }

    adminProductsList.innerHTML = adminProducts.map(product => {

        const image = product.image_url
            ? `
                <img
                    src="${escapeHTML(product.image_url)}"
                    alt="${escapeHTML(product.name)}"
                >
            `
            : `<div class="product-placeholder">✦</div>`;

        const availability =
            product.availability === "preorder"
                ? "Por encomenda"
                : "Entrega imediata";

        return `
            <article class="admin-product">

                ${image}

                <div class="admin-product-info">

                    <h4>${escapeHTML(product.name)}</h4>

                    <p>
                        ${formatPrice(product.price)}
                        · ${escapeHTML(product.category)}
                    </p>

                    <p>
                        ${availability}
                        · ${product.active ? "Visível" : "Oculto"}
                    </p>

                </div>

                <div class="admin-product-actions">

                    <button
                        type="button"
                        data-edit="${escapeHTML(product.id)}"
                    >
                        Editar
                    </button>

                    <button
                        type="button"
                        class="delete-button"
                        data-delete="${escapeHTML(product.id)}"
                    >
                        Eliminar
                    </button>

                </div>

            </article>
        `;

    }).join("");
}


// =========================================
// EDIT / DELETE PRODUCTS
// =========================================

adminProductsList.addEventListener("click", async event => {

    const editButton = event.target.closest("[data-edit]");
    const deleteButton = event.target.closest("[data-delete]");

    if (editButton) {

        const product = adminProducts.find(item =>
            String(item.id) === editButton.dataset.edit
        );

        if (product) openProductForm(product);

        return;
    }

    if (deleteButton) {

        const product = adminProducts.find(item =>
            String(item.id) === deleteButton.dataset.delete
        );

        if (!product) return;

        const confirmed = confirm(
            `Tens a certeza que queres eliminar "${product.name}"?`
        );

        if (!confirmed) return;

        deleteButton.disabled = true;
        deleteButton.textContent = "A eliminar...";

        try {

            const { error } = await supabaseClient
                .from("products")
                .delete()
                .eq("id", product.id);

            if (error) throw error;

            await loadAdminProducts();

            alert("Produto eliminado com sucesso!");

        } catch (error) {

            console.error("KSTORE ADMIN: Erro ao eliminar:", error);

            alert("Não foi possível eliminar o produto.");

            deleteButton.disabled = false;
            deleteButton.textContent = "Eliminar";
        }

    }

});


// =========================================
// REFRESH PRODUCTS
// =========================================

refreshProductsButton.addEventListener("click", loadAdminProducts);


// =========================================
// STORE SETTINGS — LOAD
// =========================================

async function loadStoreSettings() {

    try {

        const { data, error } = await supabaseClient
            .from("store_settings")
            .select("*")
            .eq("id", 1)
            .maybeSingle();

        if (error) throw error;

        storeWhatsappInput.value = data?.whatsapp || "";

    } catch (error) {

        console.error("KSTORE ADMIN: Erro nas configurações:", error);

        showMessage(
            settingsMessage,
            "Não foi possível carregar as configurações."
        );
    }
}


// =========================================
// STORE SETTINGS — SAVE
// =========================================

settingsForm.addEventListener("submit", async event => {

    event.preventDefault();

    const whatsapp = storeWhatsappInput.value.trim();

    if (whatsapp && !/^258\d{9}$/.test(whatsapp)) {

        showMessage(
            settingsMessage,
            "Usa o formato 258XXXXXXXXX."
        );

        return;
    }

    setLoading(
        saveSettingsButton,
        true,
        "A guardar...",
        "Guardar configurações"
    );

    try {

        const { error } = await supabaseClient
            .from("store_settings")
            .update({ whatsapp })
            .eq("id", 1);

        if (error) throw error;

        showMessage(
            settingsMessage,
            "Configurações guardadas com sucesso!",
            true
        );

    } catch (error) {

        console.error("KSTORE ADMIN: Erro ao guardar configurações:", error);

        showMessage(
            settingsMessage,
            "Não foi possível guardar: " + error.message
        );

    } finally {

        setLoading(
            saveSettingsButton,
            false,
            "A guardar...",
            "Guardar configurações"
        );

    }

});


// =========================================
// START
// =========================================

if (
    typeof supabaseClient === "undefined" ||
    !supabaseClient
) {
    showLogin();

    showMessage(
        loginMessage,
        "Erro: ligação ao Supabase não encontrada."
    );

} else {

    verifyAdminSession();

}
