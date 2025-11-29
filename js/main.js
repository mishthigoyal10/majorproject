async function fetchJSON(url, options = {}) {
    const res = await fetch(url, options);
    if (!res.ok) throw new Error("Network error");
    return await res.json();
}



// ------------ CUSTOM GLOWCARE ALERT ------------
function glowcareAlert(message) {
    const modal = document.getElementById("system-alert");
    const text = document.getElementById("system-alert-text");
    const btn = document.getElementById("system-alert-btn");

    if (!modal || !text || !btn) return;

    text.textContent = message;
    modal.style.display = "flex";

    btn.onclick = () => {
        modal.style.display = "none";
    };
}





// --- Global cart state in frontend ---

let cart = []; // { product, quantity }


// Load saved cart
if (localStorage.getItem("glowcare-cart")) {
    try {
        cart = JSON.parse(localStorage.getItem("glowcare-cart")) || [];
    } catch {
        cart = [];
    }
}

// Save cart always
function saveCart() {
    localStorage.setItem("glowcare-cart", JSON.stringify(cart));
}


let routineGenerated = false;
let lastRoutineSkin = null;
let lastRoutineType = null;

/* Helper: find item index in cart */
function findCartItemIndex(productId) {
    return cart.findIndex((item) => item.product.id === productId);
}

function updateCartCountBadge() {
    const countElem = document.getElementById("cart-count");
    const total = cart.reduce((sum, item) => sum + item.quantity, 0);
    countElem.textContent = total;
}

// Render cart in drawer
function renderCartDrawer() {
    const container = document.getElementById("cart-items-container");
    const totalItemsElem = document.getElementById("cart-total-items");
    const totalPriceElem = document.getElementById("cart-total-price-drawer");

    if (cart.length === 0) {
        container.innerHTML = "<p style='font-size:0.85rem;color:#9ca3af;'>Your bag is empty. Add a product to start.</p>";
        totalItemsElem.textContent = "0";
        totalPriceElem.textContent = "₹0.00";
        return;
    }

    container.innerHTML = "";
    let totalItems = 0;
    let totalPrice = 0;

    cart.forEach((item) => {
        totalItems += item.quantity;
        totalPrice += item.product.price * item.quantity;

        const div = document.createElement("div");
        div.className = "cart-item";
        div.innerHTML = `
            <img src="${item.product.image_url}" alt="${item.product.name}" />
            <div>
                <div class="cart-item-name">${item.product.name}</div>
                <div class="cart-item-meta">${item.product.category} • Skin: ${item.product.skin_type}</div>
                <div class="cart-item-meta">₹${item.product.price.toFixed(2)}</div>
            </div>
            <div class="cart-item-actions">
                <div class="cart-qty-row">
                    <button class="cart-qty-btn" data-action="decrease" data-id="${item.product.id}">-</button>
                    <span class="cart-qty-value">${item.quantity}</span>
                    <button class="cart-qty-btn" data-action="increase" data-id="${item.product.id}">+</button>
                </div>
                <button class="cart-remove-btn" data-action="remove" data-id="${item.product.id}">
                    Remove
                </button>
            </div>
        `;
        container.appendChild(div);
    });

    totalItemsElem.textContent = totalItems;
    totalPriceElem.textContent = `₹${totalPrice.toFixed(2)}`;
}

// Build items payload for backend
function buildCartItemsPayload() {
    return cart.map((item) => ({
        product_id: item.product.id,
        quantity: item.quantity
    }));
}

// --- Products ---

async function loadProducts(skinType = "") {
    const grid = document.getElementById("products-grid");
    if (!grid) return;
    grid.innerHTML = "<p>Loading products...</p>";

    let url = "/api/products";
    if (skinType) {
        url += `?skin_type=${encodeURIComponent(skinType)}`;
    }

    try {
        const products = await fetchJSON(url);
        if (!products.length) {
            grid.innerHTML = "<p>No products found for this filter.</p>";
            return;
        }

        grid.innerHTML = "";
        products.forEach((p) => {
            const card = document.createElement("article");
            card.className = "product-card";

            // ensure equal button alignment
            card.style.display = "flex";
            card.style.flexDirection = "column";

            card.innerHTML = `
                <img src="${p.image_url}" alt="${p.name}" class="product-image" />
                <div class="product-name">${p.name}</div>
                <div class="product-meta-row">
                    <span class="product-tag">${p.category}</span>
                    <span class="product-price">₹${p.price.toFixed(2)}</span>
                </div>
                <p class="product-desc">${p.description}</p>
                <div class="product-meta-row">
                    <span class="product-tag">Skin: ${p.skin_type}</span>
                </div>
                <div class="product-actions-row">
    <button class="eye-btn" data-image="${p.image_url}">
        👁
    </button>

    <button class="primary-btn add-to-cart-btn"
            style="flex:1;"
            data-product='${JSON.stringify(p)}'>
        Add to bag
    </button>
</div>

            `;
            grid.appendChild(card);
        });
    } catch (err) {
        console.error(err);
        grid.innerHTML = "<p>Failed to load products.</p>";
    }
}

// --- Routine ---

function setRoutineToggle(activeButton) {
    document.querySelectorAll(".toggle-btn").forEach((btn) => {
        btn.classList.remove("toggle-btn-active");
    });
    activeButton.classList.add("toggle-btn-active");
}

async function generateRoutine() {
    const skinSelect = document.getElementById("routine-skin-type");
    const routineButtons = document.querySelectorAll(".toggle-btn");
    if (!skinSelect || !routineButtons.length) return;
    let routineType = "morning";

    routineButtons.forEach((btn) => {
        if (btn.classList.contains("toggle-btn-active")) {
            routineType = btn.dataset.routine;
        }
    });

    const url = `/api/routine?skin_type=${encodeURIComponent(
        skinSelect.value
    )}&routine_type=${encodeURIComponent(routineType)}`;

    try {
        const data = await fetchJSON(url);
        const stepsList = document.getElementById("routine-steps-list");
        if (!stepsList) return;
        stepsList.innerHTML = "";

        const cartItemsForEstimate = [];
        data.steps.forEach((p, index) => {
            const li = document.createElement("li");
            li.textContent = `${index + 1}. ${p.category}: ${p.name} (₹${p.price.toFixed(
                2
            )})`;
            stepsList.appendChild(li);
            cartItemsForEstimate.push({ product_id: p.id, quantity: 1 });
        });

        await updateCartEstimate(cartItemsForEstimate);
        updateHeroRoutinePreview(data.steps);

        // Mark current routine as generated
        routineGenerated = true;
        lastRoutineSkin = skinSelect.value;
        lastRoutineType = routineType;
    } catch (err) {
        console.error(err);
    }
}

async function updateCartEstimate(items) {
    const body = JSON.stringify({ items });

    try {
        const res = await fetchJSON("/api/cart/estimate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body
        });
        const meta = document.getElementById("routine-cart-meta");
        const count = document.getElementById("cart-items-count");
        const total = document.getElementById("cart-total-price");
        if (!meta || !count || !total) return;

        meta.textContent = "Estimated cart for your current routine:";
        count.textContent = `${res.total_items} items`;
        total.textContent = `₹${res.total_price.toFixed(2)}`;
    } catch (err) {
        console.error(err);
    }
}

function updateHeroRoutinePreview(steps) {
    const list = document.getElementById("hero-routine-preview");
    if (!list) return;
    list.innerHTML = "";
    steps.forEach((p) => {
        const li = document.createElement("li");
        li.innerHTML = `
            <span>${p.category}</span>
            <span>₹${p.price.toFixed(0)}</span>
        `;
        list.appendChild(li);
    });
}

// --- Cart drawer & checkout UI ---

function openCart() {
    const drawer = document.getElementById("cart-drawer");
    const backdrop = document.getElementById("backdrop");
    if (!drawer || !backdrop) return;
    drawer.classList.add("cart-drawer-open");
    backdrop.classList.add("backdrop-visible");
    renderCartDrawer();
}

function closeCart() {
    const drawer = document.getElementById("cart-drawer");
    const backdrop = document.getElementById("backdrop");
    if (!drawer || !backdrop) return;
    drawer.classList.remove("cart-drawer-open");
    backdrop.classList.remove("backdrop-visible");
}

function openCheckoutModal() {


const payBtn = document.getElementById("checkout-pay-btn");

if (payBtn) {
    payBtn.style.display = "block";  // show again
    payBtn.disabled = false;         // re-enable
}



    if (cart.length === 0) return;

    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    const totalPrice = cart.reduce(
        (sum, item) => sum + item.product.price * item.quantity,
        0
    );

    const itemsElem = document.getElementById("checkout-items-count");
    const amountElem = document.getElementById("checkout-amount");
    const summaryText = document.getElementById("checkout-summary-text");
    const anim = document.getElementById("payment-animation");
    const success = document.getElementById("payment-success");
    const modal = document.getElementById("checkout-modal");
    const backdrop = document.getElementById("backdrop");

    if (!itemsElem || !amountElem || !summaryText || !anim || !success || !modal || !backdrop) return;

    itemsElem.textContent = totalItems;
    amountElem.textContent = `₹${totalPrice.toFixed(2)}`;
    summaryText.textContent = "Review your items and confirm your order.";

    anim.style.display = "none";
    success.style.display = "none";

    modal.classList.add("checkout-modal-open");
    backdrop.classList.add("backdrop-visible");
}

function closeCheckoutModal() {
    const modal = document.getElementById("checkout-modal");
    const backdrop = document.getElementById("backdrop");
    if (!modal || !backdrop) return;
    modal.classList.remove("checkout-modal-open");
    backdrop.classList.remove("backdrop-visible");
}

// Fake payment flow
async function startPayment() {
    if (cart.length === 0) return;

    const payBtn = document.getElementById("checkout-pay-btn");
    const anim = document.getElementById("payment-animation");
    const success = document.getElementById("payment-success");
    const statusText = document.getElementById("payment-status-text");
    const orderIdElem = document.getElementById("payment-order-id");
    const refStatus = document.getElementById("referral-status");
    const addressInput = document.getElementById("checkout-address-input");

    if (!payBtn || !anim || !success || !statusText || !orderIdElem) return;

    const address = addressInput ? addressInput.value.trim() : "";

    // ✅ FIRST CHECK ADDRESS (NO SPINNER HERE)
    if (!address) {
        if (refStatus) {
            refStatus.style.color = "#ef4444";
            refStatus.textContent = "⚠ Please enter your delivery address before proceeding.";
        }
        return;
    }

    // ✅ ONLY NOW START LOADING
    payBtn.disabled = true;
    anim.style.display = "flex";
    success.style.display = "none";

    if (refStatus) {
        refStatus.style.color = "#9ca3af";
        refStatus.textContent = "Have a referral code? Use it to get 15% off.";
    }

    const itemsPayload = buildCartItemsPayload();
    const referralCodeInput = document.getElementById("referral-code-input");
    const referralCode = referralCodeInput ? referralCodeInput.value.trim() : "";

    try {
        const res = await fetchJSON("/api/checkout", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                items: itemsPayload,
                referral_code: referralCode,
                address: address
            })
        });

        if (res.status && res.status === "error") {
            anim.style.display = "none";
            statusText.textContent = res.message || "Payment failed.";

            if (refStatus && res.message) {
                refStatus.style.color = "#ef4444";
                refStatus.textContent = res.message;
            }

            payBtn.disabled = false;
            return;
        }

        setTimeout(() => {
            anim.style.display = "none";
            success.style.display = "flex";

            document.getElementById("payment-success-text").textContent =
                "Payment successful ✨";

            let message = `Order ID: ${res.order_id} • Amount: ₹${res.total_price.toFixed(2)}`;

            if (res.discount_applied && res.discount_applied > 0) {
                message += " • 15% referral discount applied";
            }

            orderIdElem.textContent = message;

            // ✅ HIDE PAY BUTTON AFTER SUCCESS
            payBtn.style.display = "none";

            // Clear cart
            cart = [];
            updateCartCountBadge();
            renderCartDrawer();
            saveCart();

        }, 1200);

    } catch (err) {
        console.error(err);

        anim.style.display = "none";
        statusText.textContent = "Payment failed. Please try again.";
        payBtn.disabled = false;
    }
}

// --- Event wiring ---

document.addEventListener("DOMContentLoaded", () => {
    // Initial products load
    loadProducts();

    // Filter products
    const filterBtn = document.getElementById("filter-products-btn");
    const skinSelect = document.getElementById("skin-type-select");
    if (filterBtn && skinSelect) {
        filterBtn.addEventListener("click", () => {
            loadProducts(skinSelect.value);
        });
    }

    // Shop all products button
    const shopAllBtn = document.getElementById("shop-all-products-btn");
    if (shopAllBtn) {
        shopAllBtn.addEventListener("click", () => {
            const productsSection = document.getElementById("products");
            if (productsSection) {
                productsSection.scrollIntoView({ behavior: "smooth" });
            }
        });
    }

    // Delegate add-to-cart clicks
    const productsGrid = document.getElementById("products-grid");
    if (productsGrid) {
        productsGrid.addEventListener("click", (e) => {
            const btn = e.target.closest(".add-to-cart-btn");
            if (!btn) return;
            const p = JSON.parse(btn.getAttribute("data-product"));

            const idx = findCartItemIndex(p.id);
            if (idx === -1) {
                cart.push({ product: p, quantity: 1 });
            } else {
                cart[idx].quantity += 1;
            }
            updateCartCountBadge();
            renderCartDrawer();
            saveCart();

            openCart();
        });
    }

    // Routine toggle buttons
    document.querySelectorAll(".toggle-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            setRoutineToggle(btn);
            routineGenerated = false;
        });
    });

    // Generate routine
    const routineBtn = document.getElementById("generate-routine-btn");
    if (routineBtn) {
        routineBtn.addEventListener("click", generateRoutine);
    }

    const heroBuildBtn = document.getElementById("hero-build-btn");
    if (heroBuildBtn) {
        heroBuildBtn.addEventListener("click", () => {
            const routineSection = document.getElementById("routine");
            if (routineSection) {
                routineSection.scrollIntoView({ behavior: "smooth" });
            }
            generateRoutine();
        });
    }

    // Changing routine skin type should reset generated flag
    const routineSkinSelect = document.getElementById("routine-skin-type");
    if (routineSkinSelect) {
        routineSkinSelect.addEventListener("change", () => {
            routineGenerated = false;
        });
    }

    // Simple default hero routine on load
    generateRoutine();

    function addRoutineToCart() {
        const stepsList = document.getElementById("routine-steps-list");

        // Prevent adding if routine not generated for current settings
        if (!routineGenerated || !stepsList || stepsList.children.length === 0) {
    const cartMeta = document.getElementById("routine-cart-meta");

    if (cartMeta) {
        cartMeta.style.color = "#f87171";
        cartMeta.textContent = "⚠️ Please generate your routine first before adding it to the bag.";
    }

    return;
}

        // Get routine products again from backend
        const skinSelect = document.getElementById("routine-skin-type");
        const routineButtons = document.querySelectorAll(".toggle-btn");
        let routineType = "morning";

        routineButtons.forEach((btn) => {
            if (btn.classList.contains("toggle-btn-active")) {
                routineType = btn.dataset.routine;
            }
        });

        const url = `/api/routine?skin_type=${encodeURIComponent(
            skinSelect.value
        )}&routine_type=${encodeURIComponent(routineType)}`;

        fetchJSON(url).then((data) => {
            data.steps.forEach((p) => {
                const idx = findCartItemIndex(p.id);

                if (idx === -1) {
                    cart.push({ product: p, quantity: 1 });
                } else {
                    cart[idx].quantity += 1;
                }
            });

            updateCartCountBadge();
            renderCartDrawer();
            saveCart();

            openCart();  // open bag automatically
        });
    }

    // Cart drawer open/close
    const cartToggleBtn = document.getElementById("cart-toggle-btn");
    const cartCloseBtn = document.getElementById("cart-close-btn");
    const backdrop = document.getElementById("backdrop");

    if (cartToggleBtn) cartToggleBtn.addEventListener("click", openCart);
    if (cartCloseBtn) cartCloseBtn.addEventListener("click", closeCart);
    if (backdrop) {
        backdrop.addEventListener("click", () => {
            closeCart();
            closeCheckoutModal();
        });
    }

    // Cart quantity and remove actions (event delegation)
    const cartItemsContainer = document.getElementById("cart-items-container");
    if (cartItemsContainer) {
        cartItemsContainer.addEventListener("click", (e) => {
            const btn = e.target.closest("button");
            if (!btn) return;
            const id = parseInt(btn.getAttribute("data-id"), 10);
            const action = btn.getAttribute("data-action");
            const idx = findCartItemIndex(id);
            if (idx === -1) return;

            if (action === "increase") {
                cart[idx].quantity += 1;
            } else if (action === "decrease") {
                cart[idx].quantity = Math.max(1, cart[idx].quantity - 1);
            } else if (action === "remove") {
                cart.splice(idx, 1);
            }

            updateCartCountBadge();
            renderCartDrawer();
            saveCart();

        });
    }

    // Checkout open / close
    const checkoutCloseBtn = document.getElementById("checkout-close-btn");

    const cartCheckoutBtn = document.getElementById("cart-checkout-btn");

if (cartCheckoutBtn) {
    cartCheckoutBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (cart.length === 0) {
            glowcareAlert("Your bag is empty. Add products to continue.");

            return;
        }
        openCheckoutModal();
    });
}

    if (checkoutCloseBtn) {
        checkoutCloseBtn.addEventListener("click", closeCheckoutModal);
    }

    // Payment
    const checkoutPayBtn = document.getElementById("checkout-pay-btn");
    if (checkoutPayBtn) {
        checkoutPayBtn.addEventListener("click", startPayment);
    }

    // Add full routine to bag
    const addRoutineBtn = document.getElementById("add-routine-to-cart-btn");
    if (addRoutineBtn) {
        addRoutineBtn.addEventListener("click", addRoutineToCart);
    }
});



// ======================================
//        GLOWCARE - SKIN QUIZ
// ======================================

const quizBtn = document.getElementById("start-skin-quiz");
const quizModal = document.getElementById("quiz-modal");
const quizQuestion = document.getElementById("quiz-question");
const quizYes = document.getElementById("quiz-yes");
const quizNo = document.getElementById("quiz-no");
const quizBox = document.getElementById("quiz-box");
const quizResult = document.getElementById("quiz-result");
const quizProgress = document.getElementById("quiz-progress-bar");
const quizSkinText = document.getElementById("quiz-skin-type");
const quizConfirm = document.getElementById("quiz-confirm");
const quizCancel = document.getElementById("quiz-cancel");

let currentQuestion = 0;

let skinScore = {
    dry: 0,
    oily: 0,
    sensitive: 0,
    normal: 0
};

const quizQuestions = [
    { q: "Does your skin feel tight after washing?", type: "dry" },
    { q: "Does your skin look shiny within 2 hours?", type: "oily" },
    { q: "Do you often notice irritation or redness?", type: "sensitive" },
    { q: "Are your pores visibly large?", type: "oily" },
    { q: "Does your face feel rough or flaky?", type: "dry" },
    { q: "Does your skin react to new products?", type: "sensitive" },
    { q: "Is your skin usually balanced and comfortable?", type: "normal" },
    { q: "Does your T-zone feel oilier than your cheeks?", type: "oily" }
];

// Open quiz
if (quizBtn) {
    quizBtn.addEventListener("click", () => {
        quizModal.style.display = "flex";
        currentQuestion = 0;

        skinScore = {
            dry: 0,
            oily: 0,
            sensitive: 0,
            normal: 0
        };

        quizBox.style.display = "block";
        quizResult.style.display = "none";
        updateQuizUI();
    });
}

// Update question + progress
function updateQuizUI() {
    if (!quizQuestion) return;

    quizQuestion.textContent = quizQuestions[currentQuestion].q;

    const progress = (currentQuestion / quizQuestions.length) * 100;
    quizProgress.style.width = `${progress}%`;
}

// Answer handler
function handleQuizAnswer(answer) {

    if (answer === "yes") {
        const target = quizQuestions[currentQuestion].type;
        skinScore[target]++;
    }

    currentQuestion++;

    if (currentQuestion < quizQuestions.length) {
        updateQuizUI();
    } else {
        finishQuiz();
    }
}

// Yes / No buttons
if (quizYes) quizYes.addEventListener("click", () => handleQuizAnswer("yes"));
if (quizNo) quizNo.addEventListener("click", () => handleQuizAnswer("no"));

// Finish quiz
function finishQuiz() {

    quizProgress.style.width = "100%";

    quizBox.style.display = "none";
    quizResult.style.display = "block";

    let finalSkinType = Object.keys(skinScore).reduce((a, b) => {
    return skinScore[a] > skinScore[b] ? a : b;
}).replace(/^\w/, c => c.toUpperCase());


    quizSkinText.textContent = "Your detected skin type is: " + finalSkinType.toUpperCase();
}

// Cancel button
if (quizCancel) {
    quizCancel.addEventListener("click", () => {
        quizModal.style.display = "none";
    });
}

// Confirm + update profile
if (quizConfirm) {
    quizConfirm.addEventListener("click", async () => {

        let finalSkinType = Object.keys(skinScore).reduce((a, b) => {
            return skinScore[a] > skinScore[b] ? a : b;
        });

        try {
            const response = await fetch("/api/update-profile", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    skin: finalSkinType,
                    name: null
                })
            });

            if (response.ok) {
                quizModal.style.display = "none";
                location.reload();
            }

        } catch (err) {
            console.error(err);
        }
    });
}


// ================================
// FORCE FIX: ADD FULL ROUTINE TO BAG
// ================================

window.addEventListener("load", () => {
    const addRoutineBtn = document.getElementById("add-routine-to-cart-btn");

    if (addRoutineBtn) {
        addRoutineBtn.onclick = async function () {

            if (!routineGenerated) {
                glowcareAlert("Please generate your routine before adding it to your bag.");

                return;
            }

            const skinSelect = document.getElementById("routine-skin-type");
            const routineButtons = document.querySelectorAll(".toggle-btn");
            let routineType = "morning";

            routineButtons.forEach((btn) => {
                if (btn.classList.contains("toggle-btn-active")) {
                    routineType = btn.dataset.routine;
                }
            });

            const url = `/api/routine?skin_type=${encodeURIComponent(
                skinSelect.value
            )}&routine_type=${encodeURIComponent(routineType)}`;

            try {
                const data = await fetchJSON(url);

                data.steps.forEach((p) => {
                    const idx = findCartItemIndex(p.id);

                    if (idx === -1) {
                        cart.push({ product: p, quantity: 1 });
                    } else {
                        cart[idx].quantity += 1;
                    }
                });

                updateCartCountBadge();
                renderCartDrawer();
                saveCart();
                openCart();

            } catch {
                alert("Routine could not be added. Try again.");
            }
        };
    }
});



// ================================
// FORCE FIX: CHECKOUT BUTTON
// ================================

window.addEventListener("load", () => {
    const checkoutBtn = document.getElementById("cart-checkout-btn");

    if (checkoutBtn) {
        checkoutBtn.onclick = function (e) {
            e.stopPropagation();

            if (cart.length === 0) {
    const summaryText = document.getElementById("checkout-summary-text");

    if (summaryText) {
        summaryText.style.color = "#f87171";
        summaryText.textContent = "⚠️ Your bag is empty. Please add products first.";
    }

    return;
}


            const modal = document.getElementById("checkout-modal");
            const backdrop = document.getElementById("backdrop");

            if (modal && backdrop) {
                modal.classList.add("checkout-modal-open");
                backdrop.classList.add("backdrop-visible");
            }
        };
    }
});


// Restore cart on refresh
window.addEventListener("load", () => {
    if (localStorage.getItem("glowcare-cart")) {
        try {
            cart = JSON.parse(localStorage.getItem("glowcare-cart")) || [];
            updateCartCountBadge();
            renderCartDrawer();
        } catch {
            cart = [];
        }
    }
});


// ========== FORCE CHECKOUT BUTTON TO WORK ==========
document.addEventListener("click", function(e) {
    const checkoutBtn = e.target.closest("#cart-checkout-btn");
    if(checkoutBtn){
        e.preventDefault();
        e.stopPropagation();

        console.log("✅ Checkout button clicked");

        if (typeof openCheckoutModal === "function") {
            openCheckoutModal();
        } else {
            console.error("❌ openCheckoutModal is not defined");
        }
    }
});

// ================================
// IMAGE PREVIEW + ZOOM FEATURE (SAFE VERSION)
// ================================

document.addEventListener("DOMContentLoaded", function () {

    const previewModal = document.getElementById("image-preview-modal");
    const previewImage = document.getElementById("preview-image");
    const previewClose = document.getElementById("preview-close-btn");

    if (!previewModal || !previewImage || !previewClose) {
        console.log("Preview elements not found on this page ✅");
        return;
    }

    // Open preview when eye icon is clicked (delegation)
    document.addEventListener("click", function (e) {
        const eye = e.target.closest(".eye-btn");
        if (!eye) return;

        const imgUrl = eye.getAttribute("data-image");
        if (!imgUrl) return;

        previewImage.src = imgUrl;
        previewImage.classList.remove("zoomed");
        previewModal.style.display = "flex";
    });

    // Close preview
    previewClose.addEventListener("click", () => {
        previewModal.style.display = "none";
        previewImage.classList.remove("zoomed");
    });

    // Close by clicking outside image
    previewModal.addEventListener("click", (e) => {
        if (e.target === previewModal) {
            previewModal.style.display = "none";
            previewImage.classList.remove("zoomed");
        }
    });

    // Zoom in/out on image click
    previewImage.addEventListener("click", () => {
        previewImage.classList.toggle("zoomed");
    });

});
