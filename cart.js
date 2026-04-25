document.addEventListener("DOMContentLoaded", () => {
  const CART_KEY = "swasthbazaar_cart";
  let appliedDiscount = 0;

  function getCart() {
    try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; }
    catch { return []; }
  }

  function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    updateCartBadge(cart);
  }

  function updateCartBadge(cart) {
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    document.querySelectorAll("#cart-count, .cart-count-badge").forEach((el) => {
      el.textContent = count;
    });
  }

  function renderCart() {
    const container = document.getElementById("cart-main");
    if (!container) return;

    const cart = getCart();

    if (cart.length === 0) {
      container.innerHTML = `
        <div class="empty-cart">
          <div class="empty-cart-icon">
            <i class="fas fa-shopping-cart"></i>
          </div>
          <h3>Your Cart is Empty</h3>
          <p>Looks like you haven't added any items to your cart yet.</p>
          <a href="index.html#products" class="button">
            <i class="fas fa-arrow-left"></i> Continue Shopping
          </a>
        </div>
      `;
      return;
    }

    const itemsHTML = cart.map((item, index) => `
      <div class="cart-item" data-index="${index}">
        <img src="${item.image || 'images/products/Medical Equipment.jpeg'}" alt="${item.name}" class="cart-item-image">
        <div class="cart-item-details">
          <h3 class="cart-item-title">${item.name}</h3>
          <div class="cart-item-price">₹${item.price.toLocaleString("en-IN")}</div>
          <p class="cart-item-seller"><i class="fas fa-store"></i> Seller: ${item.seller || "SwasthBazaar"}</p>
          <p class="cart-item-delivery"><i class="fas fa-truck"></i> Fast Delivery - Get it by Tomorrow</p>
          <div class="cart-item-actions">
            <div class="quantity-control">
              <button class="quantity-btn decrease-quantity" data-index="${index}"><i class="fas fa-minus"></i></button>
              <input type="text" class="quantity-input" value="${item.quantity}" readonly>
              <button class="quantity-btn increase-quantity" data-index="${index}"><i class="fas fa-plus"></i></button>
            </div>
            <button class="cart-item-remove" data-index="${index}"><i class="fas fa-trash"></i> Remove</button>
          </div>
        </div>
      </div>
    `).join("");

    const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const tax = subtotal * 0.18;
    const total = subtotal + tax - appliedDiscount;
    const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

    container.innerHTML = `
      <div class="cart-items">
        <div class="cart-header">
          <h2><i class="fas fa-shopping-cart"></i> Shopping Cart</h2>
          <span class="cart-count-label">${itemCount} Item${itemCount !== 1 ? "s" : ""}</span>
        </div>
        ${itemsHTML}
      </div>

      <div class="cart-summary">
        <h3><i class="fas fa-receipt"></i> Order Summary</h3>
        <div class="summary-row">
          <span class="summary-label">Subtotal (${itemCount} items)</span>
          <span class="summary-value summary-subtotal">₹${subtotal.toLocaleString("en-IN")}</span>
        </div>
        <div class="summary-row">
          <span class="summary-label">Shipping</span>
          <span class="summary-value summary-shipping" style="color: #28a745; font-weight: 600;">Free</span>
        </div>
        <div class="summary-row">
          <span class="summary-label">GST (18%)</span>
          <span class="summary-value summary-tax">₹${tax.toFixed(2)}</span>
        </div>
        ${appliedDiscount > 0 ? `
        <div class="summary-row discount-row">
          <span class="summary-label">Discount</span>
          <span class="summary-value discount" style="color: #28a745;">-₹${appliedDiscount.toLocaleString("en-IN")}</span>
        </div>` : ""}
        <div class="summary-row total">
          <span class="summary-label">Total</span>
          <span class="summary-value summary-total-value">₹${total.toFixed(2)}</span>
        </div>

        <div class="coupon-section">
          <h4><i class="fas fa-tag"></i> Apply Coupon</h4>
          <form class="coupon-form">
            <input type="text" class="coupon-input" placeholder="Enter coupon code">
            <button type="submit" class="coupon-btn">Apply</button>
          </form>
          <div class="coupon-hints">
            <small>Try: <strong>FIRST10</strong>, <strong>HEALTH20</strong>, or <strong>WELCOME15</strong></small>
          </div>
        </div>

        <a href="checkout.html" class="checkout-btn">
          Proceed to Checkout <i class="fas fa-arrow-right"></i>
        </a>

        <div class="cart-security">
          <p><i class="fas fa-lock"></i> Secure checkout with SSL encryption</p>
          <p><i class="fas fa-undo"></i> Easy 30-day returns</p>
        </div>
      </div>
    `;

    attachCartEvents();
  }

  function attachCartEvents() {
    // Decrease quantity
    document.querySelectorAll(".decrease-quantity").forEach((btn) => {
      btn.addEventListener("click", function () {
        const index = parseInt(this.dataset.index);
        const cart = getCart();
        if (cart[index] && cart[index].quantity > 1) {
          cart[index].quantity -= 1;
          saveCart(cart);
          renderCart();
        }
      });
    });

    // Increase quantity
    document.querySelectorAll(".increase-quantity").forEach((btn) => {
      btn.addEventListener("click", function () {
        const index = parseInt(this.dataset.index);
        const cart = getCart();
        if (cart[index]) {
          cart[index].quantity += 1;
          saveCart(cart);
          renderCart();
        }
      });
    });

    // Remove item
    document.querySelectorAll(".cart-item-remove").forEach((btn) => {
      btn.addEventListener("click", function () {
        const index = parseInt(this.dataset.index);
        const cartItem = this.closest(".cart-item");

        // Animate removal
        if (cartItem) {
          cartItem.style.opacity = "0";
          cartItem.style.transform = "translateX(20px)";
          cartItem.style.transition = "all 0.3s ease";
        }

        setTimeout(() => {
          const cart = getCart();
          const removed = cart.splice(index, 1);
          saveCart(cart);
          renderCart();

          if (removed[0] && window.showNotification) {
            window.showNotification(`${removed[0].name} removed from cart.`);
          }
        }, 300);
      });
    });

    // Coupon form
    const couponForm = document.querySelector(".coupon-form");
    if (couponForm) {
      couponForm.addEventListener("submit", function (e) {
        e.preventDefault();
        const input = this.querySelector(".coupon-input");
        const code = input.value.trim().toUpperCase();

        if (!code) {
          if (window.showNotification) window.showNotification("Please enter a coupon code", "error");
          return;
        }

        const coupons = {
          FIRST10: 500,
          HEALTH20: 1000,
          WELCOME15: 750,
        };

        if (coupons[code]) {
          appliedDiscount = coupons[code];
          input.value = "";
          renderCart();
          if (window.showNotification) {
            window.showNotification(`Coupon ${code} applied: ₹${appliedDiscount} off! 🎉`);
          }
        } else {
          if (window.showNotification) {
            window.showNotification("Invalid coupon code. Please try again.", "error");
          }
        }
      });
    }
  }

  // Initial render
  renderCart();
});
