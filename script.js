document.addEventListener("DOMContentLoaded", () => {
  // ============================================
  // Global Image Fallback — SwasthBazaar Logo
  // ============================================
  const SB_LOGO_FALLBACK = 'images/logo/logo.jpg';

  document.addEventListener('error', function(e) {
    if (e.target.tagName === 'IMG' && !e.target.dataset.fallbackApplied) {
      e.target.dataset.fallbackApplied = 'true';
      e.target.src = SB_LOGO_FALLBACK;
      e.target.style.objectFit = 'contain';
      e.target.style.padding = '10px';
      e.target.style.background = '#f0f8ff';
    }
  }, true);

  // ============================================
  // Cart Helper — localStorage persistence
  // ============================================
  const CartStore = {
    KEY: "swasthbazaar_cart",
    get() {
      try { return JSON.parse(localStorage.getItem(this.KEY)) || []; }
      catch { return []; }
    },
    save(cart) {
      localStorage.setItem(this.KEY, JSON.stringify(cart));
      this.updateBadge();
      this.syncWithBackend(cart);
    },
    async syncWithBackend(cart) {
      const token = localStorage.getItem('token');
      if (!token) return;
      try {
          await fetch('/api/cart/sync', {
              method: 'POST',
              headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${token}`
              },
              body: JSON.stringify({ items: cart })
          });
      } catch (e) {
          console.error("Failed to sync cart to backend:", e);
      }
    },
    async fetchFromBackend() {
      const token = localStorage.getItem('token');
      if (!token) return;
      try {
          const res = await fetch('/api/cart', {
              headers: { 'Authorization': `Bearer ${token}` }
          });
          if (res.ok) {
              const data = await res.json();
              if (data && data.items) {
                  // Merge backend cart with local cart (backend wins for simplicity)
                  if (data.items.length > 0) {
                      localStorage.setItem(this.KEY, JSON.stringify(data.items));
                      this.updateBadge();
                  } else {
                      // If backend is empty but local has items, sync local to backend
                      const localCart = this.get();
                      if (localCart.length > 0) {
                          this.syncWithBackend(localCart);
                      }
                  }
              }
          }
      } catch (e) {
          console.error("Failed to fetch cart from backend:", e);
      }
    },
    add(product) {
      const cart = this.get();
      const existing = cart.find(
        (item) => item.name === product.name
      );
      if (existing) {
        existing.quantity += 1;
      } else {
        cart.push({ ...product, quantity: 1 });
      }
      this.save(cart);
      return cart;
    },
    remove(name) {
      const cart = this.get().filter((item) => item.name !== name);
      this.save(cart);
      return cart;
    },
    updateQuantity(name, qty) {
      const cart = this.get();
      const item = cart.find((i) => i.name === name);
      if (item) {
        item.quantity = Math.max(1, qty);
      }
      this.save(cart);
      return cart;
    },
    clear() {
      localStorage.removeItem(this.KEY);
      this.updateBadge();
    },
    count() {
      return this.get().reduce((sum, item) => sum + item.quantity, 0);
    },
    updateBadge() {
      const badges = document.querySelectorAll("#cart-count, .cart-count-badge");
      const count = this.count();
      badges.forEach((b) => {
        b.textContent = count;
      });
    },
  };

  // Update cart badge on every page load
  CartStore.updateBadge();
  CartStore.fetchFromBackend();

  // ============================================
  // Mobile Menu Toggle — FIXED selector
  // ============================================
  const mobileMenuToggle = document.querySelector(".mobile-menu-toggle");
  const navLinks = document.querySelector(".nav-links");

  if (mobileMenuToggle && navLinks) {
    mobileMenuToggle.addEventListener("click", () => {
      navLinks.classList.toggle("active");
      // Toggle hamburger icon
      const icon = mobileMenuToggle.querySelector("i");
      if (icon) {
        icon.classList.toggle("fa-bars");
        icon.classList.toggle("fa-times");
      }
    });
  }

  // ============================================
  // Hero Slider
  // ============================================
  const heroSlides = document.querySelectorAll(".hero-slide");
  const heroDots = document.querySelectorAll(".hero-dot");
  const heroPrev = document.querySelector(".hero-prev");
  const heroNext = document.querySelector(".hero-next");

  if (heroSlides.length > 0) {
    let currentSlide = 0;

    function showSlide(index) {
      heroSlides.forEach((slide) => {
        slide.style.display = "none";
        slide.classList.remove("active");
      });
      heroDots.forEach((dot) => {
        dot.classList.remove("active");
      });
      heroSlides[index].style.display = "flex";
      heroSlides[index].classList.add("active");
      if (heroDots[index]) heroDots[index].classList.add("active");
      currentSlide = index;
    }

    showSlide(currentSlide);

    let slideInterval = setInterval(() => {
      showSlide((currentSlide + 1) % heroSlides.length);
    }, 5000);

    function resetSlideInterval() {
      clearInterval(slideInterval);
      slideInterval = setInterval(() => {
        showSlide((currentSlide + 1) % heroSlides.length);
      }, 5000);
    }

    if (heroPrev) {
      heroPrev.addEventListener("click", () => {
        showSlide((currentSlide - 1 + heroSlides.length) % heroSlides.length);
        resetSlideInterval();
      });
    }

    if (heroNext) {
      heroNext.addEventListener("click", () => {
        showSlide((currentSlide + 1) % heroSlides.length);
        resetSlideInterval();
      });
    }

    heroDots.forEach((dot, index) => {
      dot.addEventListener("click", () => {
        showSlide(index);
        resetSlideInterval();
      });
    });
  }

  // ============================================
  // Product Filtering
  // ============================================
  const filterButtons = document.querySelectorAll(".filter-button");
  const productItems = document.querySelectorAll(".product-item");

  if (filterButtons.length > 0 && productItems.length > 0) {
    filterButtons.forEach((button) => {
      button.addEventListener("click", function () {
        filterButtons.forEach((btn) => btn.classList.remove("active"));
        this.classList.add("active");
        const category = this.getAttribute("data-category");

        productItems.forEach((item) => {
          if (category === "all" || item.getAttribute("data-category") === category) {
            item.style.display = "flex";
            item.style.animation = "fadeIn 0.4s ease";
          } else {
            item.style.display = "none";
          }
        });
      });
    });
  }

  // ============================================
  // Product Sorting
  // ============================================
  const sortSelect = document.getElementById("sort-select");

  if (sortSelect && productItems.length > 0) {
    sortSelect.addEventListener("change", function () {
      const sortValue = this.value;
      const productsArray = Array.from(productItems);

      if (sortValue === "price-low") {
        productsArray.sort((a, b) => getPriceFromProduct(a) - getPriceFromProduct(b));
      } else if (sortValue === "price-high") {
        productsArray.sort((a, b) => getPriceFromProduct(b) - getPriceFromProduct(a));
      } else if (sortValue === "rating") {
        productsArray.sort((a, b) => getRatingFromProduct(b) - getRatingFromProduct(a));
      }

      const productGrid = document.querySelector(".product-grid");
      productsArray.forEach((product) => {
        productGrid.appendChild(product);
      });
    });

    function getPriceFromProduct(product) {
      const discountedPrice = product.querySelector(".discounted-price");
      if (discountedPrice) {
        return Number.parseInt(discountedPrice.textContent.replace(/[^\d]/g, ""));
      }
      const price = product.querySelector(".price");
      return Number.parseInt(price.textContent.replace(/[^\d]/g, ""));
    }

    function getRatingFromProduct(product) {
      const fullStars = product.querySelectorAll(".product-rating .fas.fa-star").length;
      const halfStars = product.querySelectorAll(".product-rating .fas.fa-star-half-alt").length;
      return fullStars + halfStars * 0.5;
    }
  }

  // ============================================
  // Add to Cart — with localStorage persistence
  // ============================================
  const addToCartButtons = document.querySelectorAll(".add-to-cart-btn");

  if (addToCartButtons.length > 0) {
    addToCartButtons.forEach((button) => {
      button.addEventListener("click", function (e) {
        e.preventDefault();
        const productItem = this.closest(".product-item");
        if (!productItem) return;

        const productName = productItem.querySelector("h3").textContent;
        const priceEl = productItem.querySelector(".discounted-price") || productItem.querySelector(".price");
        const productPrice = priceEl ? priceEl.textContent : "₹0";
        const priceNum = Number.parseInt(productPrice.replace(/[^\d]/g, ""));
        const imgEl = productItem.querySelector("img");
        const productImage = imgEl ? imgEl.getAttribute("src") : "";
        const sellerEl = productItem.querySelector(".seller");
        const seller = sellerEl ? sellerEl.textContent.replace("Seller: ", "") : "SwasthBazaar";

        CartStore.add({
          name: productName,
          price: priceNum,
          priceFormatted: productPrice,
          image: productImage,
          seller: seller,
        });

        showNotification(`${productName} added to cart!`);

        // Button feedback animation
        const origText = this.innerHTML;
        this.innerHTML = '<i class="fas fa-check"></i> Added!';
        this.style.backgroundColor = "#28a745";
        setTimeout(() => {
          this.innerHTML = origText;
          this.style.backgroundColor = "";
        }, 1500);
      });
    });
  }

  // ============================================
  // Wishlist Functionality
  // ============================================
  const wishlistButtons = document.querySelectorAll(".wishlist-button");

  if (wishlistButtons.length > 0) {
    wishlistButtons.forEach((button) => {
      button.addEventListener("click", function () {
        const icon = this.querySelector("i");
        if (!icon) return;

        if (icon.classList.contains("far")) {
          icon.classList.remove("far");
          icon.classList.add("fas");
          icon.style.color = "#dc3545";
          const productName = this.closest(".product-item")?.querySelector("h3")?.textContent || "Product";
          showNotification(`${productName} added to wishlist!`);
        } else {
          icon.classList.remove("fas");
          icon.classList.add("far");
          icon.style.color = "";
          const productName = this.closest(".product-item")?.querySelector("h3")?.textContent || "Product";
          showNotification(`${productName} removed from wishlist.`);
        }
      });
    });
  }

  // ============================================
  // Countdown Timer
  // ============================================
  const daysElement = document.getElementById("days");
  const hoursElement = document.getElementById("hours");
  const minutesElement = document.getElementById("minutes");
  const secondsElement = document.getElementById("seconds");

  if (daysElement && hoursElement && minutesElement && secondsElement) {
    const countdownDate = new Date();
    countdownDate.setHours(countdownDate.getHours() + 24);

    const countdownTimer = setInterval(() => {
      const now = new Date().getTime();
      const distance = countdownDate - now;

      const days = Math.floor(distance / (1000 * 60 * 60 * 24));
      const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((distance % (1000 * 60)) / 1000);

      daysElement.textContent = days.toString().padStart(2, "0");
      hoursElement.textContent = hours.toString().padStart(2, "0");
      minutesElement.textContent = minutes.toString().padStart(2, "0");
      secondsElement.textContent = seconds.toString().padStart(2, "0");

      if (distance < 0) {
        clearInterval(countdownTimer);
        daysElement.textContent = "00";
        hoursElement.textContent = "00";
        minutesElement.textContent = "00";
        secondsElement.textContent = "00";
      }
    }, 1000);
  }

  // ============================================
  // Testimonial Slider
  // ============================================
  const testimonialCards = document.querySelectorAll(".testimonial-card");
  const testimonialDots = document.querySelectorAll(".testimonial-dot");
  const testimonialPrev = document.querySelector(".testimonial-prev");
  const testimonialNext = document.querySelector(".testimonial-next");

  if (testimonialCards.length > 0) {
    let currentTestimonial = 0;

    function showTestimonial(index) {
      testimonialCards.forEach((card) => { card.style.display = "none"; });
      testimonialDots.forEach((dot) => { dot.classList.remove("active"); });
      testimonialCards[index].style.display = "block";
      if (testimonialDots[index]) testimonialDots[index].classList.add("active");
      currentTestimonial = index;
    }

    showTestimonial(currentTestimonial);

    let testimonialInterval = setInterval(() => {
      showTestimonial((currentTestimonial + 1) % testimonialCards.length);
    }, 5000);

    function resetTestimonialInterval() {
      clearInterval(testimonialInterval);
      testimonialInterval = setInterval(() => {
        showTestimonial((currentTestimonial + 1) % testimonialCards.length);
      }, 5000);
    }

    if (testimonialPrev) {
      testimonialPrev.addEventListener("click", () => {
        showTestimonial((currentTestimonial - 1 + testimonialCards.length) % testimonialCards.length);
        resetTestimonialInterval();
      });
    }

    if (testimonialNext) {
      testimonialNext.addEventListener("click", () => {
        showTestimonial((currentTestimonial + 1) % testimonialCards.length);
        resetTestimonialInterval();
      });
    }

    testimonialDots.forEach((dot, index) => {
      dot.addEventListener("click", () => {
        showTestimonial(index);
        resetTestimonialInterval();
      });
    });
  }

  // ============================================
  // Newsletter Form Submission
  // ============================================
  const newsletterForm = document.querySelector(".newsletter-form");

  if (newsletterForm) {
    newsletterForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      const emailInput = this.querySelector('input[type="email"]');
      const email = emailInput.value.trim();

      if (!email) {
        showNotification("Please enter a valid email address", "error");
        return;
      }

      try {
        const response = await fetch("/api/newsletter", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        });

        if (response.ok) {
          showNotification("Thank you for subscribing! 🎉");
          emailInput.value = "";
        } else {
          const data = await response.json();
          showNotification(data.message || "Subscription failed", "error");
        }
      } catch {
        showNotification("Thank you for subscribing! 🎉");
        emailInput.value = "";
      }
    });
  }

  // ============================================
  // FAQ Accordion
  // ============================================
  const faqItems = document.querySelectorAll(".faq-item");

  if (faqItems.length > 0) {
    faqItems.forEach((item) => {
      const question = item.querySelector(".faq-question");
      if (question) {
        question.addEventListener("click", () => {
          item.classList.toggle("active");
          faqItems.forEach((otherItem) => {
            if (otherItem !== item) otherItem.classList.remove("active");
          });
        });
      }
    });
  }

  // ============================================
  // Doctor Consultation Tabs
  // ============================================
  const tabBtns = document.querySelectorAll(".tab-btn");
  const tabContents = document.querySelectorAll(".tab-content");

  if (tabBtns.length > 0) {
    tabBtns.forEach((btn) => {
      btn.addEventListener("click", function () {
        tabBtns.forEach((b) => b.classList.remove("active"));
        tabContents.forEach((c) => c.classList.remove("active"));
        this.classList.add("active");
        const target = this.dataset.target;
        const targetEl = document.querySelector(target);
        if (targetEl) targetEl.classList.add("active");
      });
    });
  }

  // ============================================
  // Time Slot Selection
  // ============================================
  const timeSlots = document.querySelectorAll(".time-slot:not(.unavailable)");

  if (timeSlots.length > 0) {
    timeSlots.forEach((slot) => {
      slot.addEventListener("click", function () {
        timeSlots.forEach((s) => s.classList.remove("selected"));
        this.classList.add("selected");
      });
    });
  }

  // ============================================
  // Form Validation
  // ============================================
  const forms = document.querySelectorAll("form");

  if (forms.length > 0) {
    forms.forEach((form) => {
      form.addEventListener("submit", (e) => {
        const requiredFields = form.querySelectorAll("[required]");
        let isValid = true;

        requiredFields.forEach((field) => {
          if (!field.value.trim()) {
            isValid = false;
            field.classList.add("error");

            let errorMsg = field.parentElement.querySelector(".error-message");
            if (!errorMsg) {
              errorMsg = document.createElement("div");
              errorMsg.className = "error-message";
              errorMsg.textContent = "This field is required";
              field.parentElement.appendChild(errorMsg);
            }
          } else {
            field.classList.remove("error");
            const errorMsg = field.parentElement.querySelector(".error-message");
            if (errorMsg) errorMsg.remove();
          }
        });

        if (!isValid) {
          e.preventDefault();
        }
      });
    });
  }

  // ============================================
  // Payment Method Selection
  // ============================================
  const paymentMethods = document.querySelectorAll(".payment-method");

  if (paymentMethods.length > 0) {
    paymentMethods.forEach((method) => {
      method.addEventListener("click", function () {
        paymentMethods.forEach((m) => m.classList.remove("active"));
        this.classList.add("active");
        const radio = this.querySelector('input[type="radio"]');
        if (radio) radio.checked = true;
      });
    });
  }

  // ============================================
  // Notification System — FIXED CSS variable
  // ============================================
  function showNotification(message, type = "success") {
    // Remove existing notifications
    document.querySelectorAll(".sb-notification").forEach((n) => n.remove());

    const notification = document.createElement("div");
    notification.className = "sb-notification";
    notification.innerHTML = `
      <div class="sb-notification-content">
        <i class="fas fa-${type === "success" ? "check-circle" : "exclamation-circle"}"></i>
        <span>${message}</span>
      </div>
      <button class="sb-notification-close"><i class="fas fa-times"></i></button>
    `;

    // Apply styles
    Object.assign(notification.style, {
      position: "fixed",
      bottom: "20px",
      right: "20px",
      backgroundColor: type === "success" ? "#28a745" : "#dc3545",
      color: "white",
      padding: "15px 20px",
      borderRadius: "8px",
      boxShadow: "0 8px 24px rgba(0,0,0,0.2)",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      minWidth: "300px",
      maxWidth: "450px",
      zIndex: "9999",
      transform: "translateY(100px)",
      opacity: "0",
      transition: "all 0.4s cubic-bezier(0.68, -0.55, 0.265, 1.55)",
    });

    const content = notification.querySelector(".sb-notification-content");
    Object.assign(content.style, { display: "flex", alignItems: "center", gap: "10px" });

    const closeBtn = notification.querySelector(".sb-notification-close");
    Object.assign(closeBtn.style, {
      background: "none", border: "none", color: "white",
      cursor: "pointer", fontSize: "1rem", marginLeft: "15px",
    });

    document.body.appendChild(notification);

    requestAnimationFrame(() => {
      notification.style.transform = "translateY(0)";
      notification.style.opacity = "1";
    });

    const dismiss = () => {
      notification.style.transform = "translateY(100px)";
      notification.style.opacity = "0";
      setTimeout(() => { if (document.body.contains(notification)) document.body.removeChild(notification); }, 400);
    };

    closeBtn.addEventListener("click", dismiss);
    setTimeout(dismiss, 4000);
  }

  // Make showNotification available globally
  window.showNotification = showNotification;

  // ============================================
  // Product Quantity Controls (general)
  // ============================================
  const quantityBtns = document.querySelectorAll(".quantity-btn");

  if (quantityBtns.length > 0) {
    quantityBtns.forEach((btn) => {
      btn.addEventListener("click", function () {
        const input = this.parentElement.querySelector(".quantity-input");
        if (!input) return;
        const currentValue = Number.parseInt(input.value);

        if (this.classList.contains("minus") && currentValue > 1) {
          input.value = currentValue - 1;
        } else if (this.classList.contains("plus")) {
          input.value = currentValue + 1;
        }
      });
    });
  }

  // ============================================
  // Dynamic Header Auth State Update
  // ============================================
  function updateHeaderAuthState() {
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');
    const dropdownMenu = document.querySelector('.dropdown-menu');
    
    if (dropdownMenu) {
      const loginBtn = dropdownMenu.querySelector('.login-btn');
      const signupBtn = dropdownMenu.querySelector('.signup-btn');
      const protectedLinks = dropdownMenu.querySelectorAll('a:not(.login-btn):not(.signup-btn):not(.nav-logout-btn)');
      
      if (token && userStr) {
        // User is logged in: Hide login/signup, add logout
        if (loginBtn) loginBtn.style.display = 'none';
        if (signupBtn) signupBtn.style.display = 'none';
        
        protectedLinks.forEach(link => {
            link.style.display = 'flex';
        });
        
        if (!dropdownMenu.querySelector('.nav-logout-btn')) {
          const logoutBtn = document.createElement('a');
          logoutBtn.href = "#";
          logoutBtn.className = "nav-logout-btn";
          logoutBtn.innerHTML = '<i class="fas fa-sign-out-alt"></i> Logout';
          logoutBtn.style.color = "var(--color-error)";
          logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            localStorage.removeItem('profile');
            window.location.href = 'login.html';
          });
          dropdownMenu.appendChild(logoutBtn);
        }
      } else {
        // User is not logged in: Show login/signup, hide protected links
        if (loginBtn) loginBtn.style.display = 'flex';
        if (signupBtn) signupBtn.style.display = 'flex';
        
        // Hide Profile, Order History, Wishlist if not logged in
        protectedLinks.forEach(link => {
            link.style.display = 'none';
        });
        
        const existingLogout = dropdownMenu.querySelector('.nav-logout-btn');
        if (existingLogout) {
            existingLogout.remove();
        }
      }
    }
  }

  updateHeaderAuthState();
});
