// حالة السلة (Cart State)
let cart = [];

// عناصر DOM الرئيسية
const productsGrid = document.getElementById('products-grid');
const cartIcon = document.getElementById('cart-icon');
const cartSidebar = document.getElementById('cart-sidebar');
const cartOverlay = document.getElementById('cart-overlay');
const closeCartBtn = document.getElementById('close-cart');
const cartItemsContainer = document.getElementById('cart-items');
const cartCountElements = document.querySelectorAll('.cart-count');
const cartTotalPriceEl = document.getElementById('cart-total-price');
const searchInput = document.getElementById('search-input');
const filterBtns = document.querySelectorAll('.filter-btn');
const themeToggle = document.getElementById('theme-toggle');
const menuToggle = document.getElementById('menu-toggle');
const navLinks = document.querySelector('.nav-links');
const toastContainer = document.getElementById('toast-container');

// تهيئة المتجر عند تحميل الصفحة
document.addEventListener('DOMContentLoaded', () => {
    // 1. استرجاع السمة المحفوظة
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);

    // 2. استرجاع السلة المحفوظة
    const savedCart = localStorage.getItem('cart');
    if (savedCart) {
        cart = JSON.parse(savedCart);
        updateCartUI();
    }

    // 3. عرض جميع المنتجات
    renderProducts(products);

    // 4. تفعيل الأسئلة الشائعة
    initFAQ();
});

// ==========================================
// عرض وفلترة المنتجات
// ==========================================
function renderProducts(productsToRender) {
    productsGrid.innerHTML = '';
    
    if (productsToRender.length === 0) {
        productsGrid.innerHTML = '<div style="grid-column: 1/-1; text-align:center; padding: 50px;">لا توجد منتجات مطابقة للبحث</div>';
        return;
    }

    productsToRender.forEach(product => {
        const productCard = document.createElement('div');
        productCard.className = 'product-card glass-card';
        
        let categoryName = '';
        if(product.category === 'electronics') categoryName = 'إلكترونيات';
        else if(product.category === 'clothing') categoryName = 'ملابس';
        else if(product.category === 'accessories') categoryName = 'إكسسوارات';

        productCard.innerHTML = `
            <div class="product-img-wrapper">
                <span class="product-category">${categoryName}</span>
                <img src="${product.image}" alt="${product.title}" class="product-img" loading="lazy">
            </div>
            <div class="product-info">
                <h3 class="product-title">${product.title}</h3>
                <p class="product-price">${product.price} ر.س</p>
                <button class="btn btn-primary add-to-cart-btn" onclick="addToCart(${product.id})">
                    <i class="fa-solid fa-cart-plus"></i> أضف للسلة
                </button>
            </div>
        `;
        productsGrid.appendChild(productCard);
    });
}

// الفلترة بالبحث
searchInput.addEventListener('input', (e) => {
    const searchTerm = e.target.value.toLowerCase();
    const activeCategory = document.querySelector('.filter-btn.active').dataset.filter;
    
    filterProducts(activeCategory, searchTerm);
});

// الفلترة بالتصنيف
filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        // تحديث الأزرار النشطة
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        const category = btn.dataset.filter;
        const searchTerm = searchInput.value.toLowerCase();
        
        filterProducts(category, searchTerm);
    });
});

function filterProducts(category, searchTerm) {
    let filtered = products;

    if (category !== 'all') {
        filtered = filtered.filter(p => p.category === category);
    }

    if (searchTerm) {
        filtered = filtered.filter(p => p.title.toLowerCase().includes(searchTerm));
    }

    renderProducts(filtered);
}

// ==========================================
// إدارة السلة (Cart Logic)
// ==========================================
function addToCart(productId) {
    const product = products.find(p => p.id === productId);
    if (!product) return;

    const existingItem = cart.find(item => item.id === productId);

    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({ ...product, quantity: 1 });
    }

    saveCart();
    updateCartUI();
    showToast(`تم إضافة ${product.title} للسلة بنجاح!`);
    
    // أنيميشن لأيقونة السلة
    cartIcon.style.transform = 'scale(1.2)';
    setTimeout(() => cartIcon.style.transform = 'scale(1)', 200);
}

function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    saveCart();
    updateCartUI();
}

function changeQuantity(productId, delta) {
    const item = cart.find(item => item.id === productId);
    if (!item) return;

    item.quantity += delta;
    
    if (item.quantity <= 0) {
        removeFromCart(productId);
    } else {
        saveCart();
        updateCartUI();
    }
}

function updateCartUI() {
    // تحديث عدد العناصر
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    cartCountElements.forEach(el => el.textContent = totalItems);

    // تحديث الإجمالي
    const totalPrice = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    cartTotalPriceEl.textContent = `${totalPrice.toFixed(2)} ر.س`;

    // تحديث قائمة المنتجات في السلة
    cartItemsContainer.innerHTML = '';

    if (cart.length === 0) {
        cartItemsContainer.innerHTML = '<div class="empty-cart-msg"><i class="fa-solid fa-cart-arrow-down fa-3x" style="color:var(--text-muted); margin-bottom:15px;"></i><br>السلة فارغة حالياً</div>';
        return;
    }

    cart.forEach(item => {
        const itemEl = document.createElement('div');
        itemEl.className = 'cart-item';
        itemEl.innerHTML = `
            <img src="${item.image}" alt="${item.title}" class="cart-item-img">
            <div class="cart-item-info">
                <div class="cart-item-title">${item.title}</div>
                <div class="cart-item-price">${item.price} ر.س</div>
                <div class="cart-item-controls">
                    <div class="qty-controls">
                        <button class="qty-btn" onclick="changeQuantity(${item.id}, -1)">-</button>
                        <span>${item.quantity}</span>
                        <button class="qty-btn" onclick="changeQuantity(${item.id}, 1)">+</button>
                    </div>
                    <button class="remove-item" onclick="removeFromCart(${item.id})">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
        cartItemsContainer.appendChild(itemEl);
    });
}

function saveCart() {
    localStorage.setItem('cart', JSON.stringify(cart));
}

// فتح وإغلاق السلة
cartIcon.addEventListener('click', () => {
    cartSidebar.classList.add('active');
    cartOverlay.classList.add('active');
});

function closeCart() {
    cartSidebar.classList.remove('active');
    cartOverlay.classList.remove('active');
}

closeCartBtn.addEventListener('click', closeCart);
cartOverlay.addEventListener('click', closeCart);

// ==========================================
// واجهة المستخدم والتفاعل (UI/UX)
// ==========================================

// التنبيهات (Toasts)
function showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<i class="fa-solid fa-check-circle"></i> <span>${message}</span>`;
    
    toastContainer.appendChild(toast);

    // إزالة التنبيه بعد انتهاء الأنيميشن
    setTimeout(() => {
        if(toast.parentElement) toast.remove();
    }, 3300);
}

// الأسئلة الشائعة (Accordion)
function initFAQ() {
    const faqItems = document.querySelectorAll('.faq-item');
    faqItems.forEach(item => {
        const btn = item.querySelector('.faq-question');
        const answer = item.querySelector('.faq-answer');
        
        btn.addEventListener('click', () => {
            const isActive = item.classList.contains('active');
            
            // إغلاق كل شيء آخر
            faqItems.forEach(i => {
                i.classList.remove('active');
                i.querySelector('.faq-answer').style.maxHeight = null;
            });

            if (!isActive) {
                item.classList.add('active');
                answer.style.maxHeight = answer.scrollHeight + "px";
            }
        });
    });
}

// المظهر (Dark/Light Mode)
themeToggle.addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeIcon(newTheme);
});

function updateThemeIcon(theme) {
    const icon = themeToggle.querySelector('i');
    if (theme === 'dark') {
        icon.className = 'fa-solid fa-sun';
        icon.style.color = '#fbbf24'; // أصفر للشمس
    } else {
        icon.className = 'fa-solid fa-moon';
        icon.style.color = '#1e293b'; // لون داكن للقمر
    }
}

// قائمة الجوال
menuToggle.addEventListener('click', () => {
    navLinks.classList.toggle('active');
});

// إغلاق قائمة الجوال عند النقر على أي رابط
document.querySelectorAll('.nav-links a').forEach(link => {
    link.addEventListener('click', () => {
        navLinks.classList.remove('active');
    });
});

// تفعيل روابط الـ Navbar أثناء التمرير (Scroll Spy)
window.addEventListener('scroll', () => {
    let current = '';
    const sections = document.querySelectorAll('section');
    
    sections.forEach(section => {
        const sectionTop = section.offsetTop;
        const sectionHeight = section.clientHeight;
        if (pageYOffset >= (sectionTop - sectionHeight / 3)) {
            current = section.getAttribute('id');
        }
    });

    document.querySelectorAll('.nav-links a').forEach(a => {
        a.classList.remove('active');
        if (a.getAttribute('href') === `#${current}`) {
            a.classList.add('active');
        }
    });
});

// نموذج التواصل
document.getElementById('contact-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    showToast('تم إرسال رسالتك بنجاح! سنتواصل معك قريباً.');
    e.target.reset();
});

// إتمام الطلب
document.getElementById('checkout-btn')?.addEventListener('click', () => {
    if (cart.length === 0) {
        showToast('السلة فارغة!');
        return;
    }
    showToast('جاري تحويلك لصفحة الدفع...');
    setTimeout(() => {
        cart = [];
        saveCart();
        updateCartUI();
        closeCart();
    }, 2000);
});

// إخفاء إعلان الفيديو بعد 10 ثواني
setTimeout(() => {
    const adBanner = document.getElementById('video-ad-banner');
    if (adBanner) {
        adBanner.style.opacity = '0';
        setTimeout(() => {
            adBanner.style.display = 'none';
        }, 500); // انتظر حتى ينتهي الأنيميشن
    }
}, 10000);
