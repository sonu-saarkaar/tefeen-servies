// Main JavaScript file for Tefeen Service

// Global variables
let currentSlide = 0;
let cart = JSON.parse(localStorage.getItem('cart')) || [];
let slideInterval;

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

function initializeApp() {
    updateCurrentTime();
    initializeBannerSlider();
    initializeSearch();
    initializeFilters();
    initializeCart();
    initializeThaliBuilder();
    initializeThaliModal();
    initializeMakeThaliButtons();
    updateCartDisplay();
    
    // Update time every minute
    setInterval(updateCurrentTime, 60000);
}

// Time display functionality
function updateCurrentTime() {
    const now = new Date();
    const timeString = now.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });
    
    const timeElement = document.getElementById('currentTime');
    if (timeElement) {
        timeElement.textContent = timeString;
    }
}

// Banner slider functionality
function initializeBannerSlider() {
    const slides = document.querySelectorAll('.banner-slide');
    const dots = document.querySelectorAll('.dot');
    
    if (slides.length === 0) return;
    
    function showSlide(index) {
        slides.forEach((slide, i) => {
            slide.classList.toggle('active', i === index);
        });
        
        dots.forEach((dot, i) => {
            dot.classList.toggle('active', i === index);
        });
    }
    
    function nextSlide() {
        currentSlide = (currentSlide + 1) % slides.length;
        showSlide(currentSlide);
    }
    
    // Auto-advance slides every 5 seconds
    slideInterval = setInterval(nextSlide, 5000);
    
    // Manual slide control
    window.currentSlide = function(index) {
        currentSlide = index - 1;
        showSlide(currentSlide);
        clearInterval(slideInterval);
        slideInterval = setInterval(nextSlide, 5000);
    };
}

// Search functionality
function initializeSearch() {
    const searchInput = document.getElementById('searchInput');
    const searchButton = document.querySelector('.search-container button');
    
    if (searchInput) {
        searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                searchFood();
            }
        });
    }
    
    if (searchButton) {
        searchButton.addEventListener('click', searchFood);
    }
}

function searchFood() {
    const searchInput = document.getElementById('searchInput');
    const mealTypeFilter = document.getElementById('mealTypes');
    const vegFilter = document.getElementById('vegFilter');
    
    const query = searchInput ? searchInput.value : '';
    const mealType = mealTypeFilter ? mealTypeFilter.value : '';
    const veg = vegFilter ? vegFilter.value : '';
    
    // Build search URL
    const params = new URLSearchParams();
    if (query) params.append('q', query);
    if (mealType) params.append('meal_type', mealType);
    if (veg) params.append('veg', veg === 'veg');
    
    // Perform search
    fetch(`/search?${params.toString()}`)
        .then(response => response.json())
        .then(data => {
            displaySearchResults(data);
        })
        .catch(error => {
            console.error('Search error:', error);
        });
}

function displaySearchResults(results) {
    const foodGrid = document.getElementById('foodGrid');
    if (!foodGrid) return;
    
    foodGrid.innerHTML = '';
    
    if (results.length === 0) {
        foodGrid.innerHTML = '<p class="no-results">No food items found matching your search.</p>';
        return;
    }
    
    results.forEach(item => {
        const foodCard = createFoodCard(item);
        foodGrid.appendChild(foodCard);
    });
}

function createFoodCard(item) {
    const card = document.createElement('div');
    card.className = 'food-card';
    card.setAttribute('data-meal-type', item.meal_type);
    card.setAttribute('data-cuisine', item.cuisine_type || '');
    card.setAttribute('data-veg', item.is_veg.toString());
    
    card.innerHTML = `
        <div class="food-image">
            <img src="${item.image_url || '/static/images/food-placeholder.jpg'}" alt="${item.name}">
        </div>
        <div class="food-details">
            <h3 class="food-name">${item.name}</h3>
            <p class="food-description">${item.description}</p>
            <p class="food-size">Size: ${item.size}</p>
            <div class="food-price">
                <span class="price">₹${item.price}</span>
                <button class="add-to-cart" onclick="addToCart('${item._id}', '${item.name}', ${item.price})">
                    Add to Cart
                </button>
            </div>
        </div>
    `;
    
    // Leave full-card click alone; we'll rely on explicit button

    return card;
}

// Filter functionality
function initializeFilters() {
    const mealTypeFilter = document.getElementById('mealTypes');
    const vegFilter = document.getElementById('vegFilter');
    
    if (mealTypeFilter) {
        mealTypeFilter.addEventListener('change', applyFilters);
    }
    
    if (vegFilter) {
        vegFilter.addEventListener('change', applyFilters);
    }
}

function applyFilters() {
    const mealTypeFilter = document.getElementById('mealTypes');
    const vegFilter = document.getElementById('vegFilter');
    const foodCards = document.querySelectorAll('.food-card');
    
    const selectedCuisine = mealTypeFilter ? mealTypeFilter.value : '';
    const selectedVeg = vegFilter ? vegFilter.value : '';
    
    foodCards.forEach(card => {
        const cardCuisine = card.getAttribute('data-cuisine');
        const cardVeg = card.getAttribute('data-veg');
        
        let showCard = true;
        
        if (selectedCuisine && cardCuisine !== selectedCuisine) {
            showCard = false;
        }
        
        if (selectedVeg) {
            const isVeg = selectedVeg === 'veg';
            if (isVeg && cardVeg !== 'true') {
                showCard = false;
            } else if (!isVeg && cardVeg !== 'false') {
                showCard = false;
            }
        }
        
        card.style.display = showCard ? 'block' : 'none';
    });

    // Update thali sabji recommendations too
    populateCurryChips();
}

// Profile menu functionality
function toggleProfileMenu() {
    const profileMenu = document.getElementById('profileMenu');
    if (profileMenu) {
        profileMenu.classList.toggle('show');
    }
}

// Close profile menu when clicking outside
document.addEventListener('click', function(e) {
    const profileMenu = document.getElementById('profileMenu');
    const profileContainer = document.querySelector('.profile-container');
    
    if (profileMenu && profileContainer && !profileContainer.contains(e.target)) {
        profileMenu.classList.remove('show');
    }
});

// Profile menu functions
function editProfile() {
    const mealType = document.body.classList.contains('orange-theme') ? 'lunch' : 'dinner';
    window.location.href = `/profile/edit?meal_type=${mealType}`;
    document.getElementById('profileMenu').classList.remove('show');
}

function foodPreferences() {
    const mealType = document.body.classList.contains('orange-theme') ? 'lunch' : 'dinner';
    window.location.href = `/profile/preferences?meal_type=${mealType}`;
    document.getElementById('profileMenu').classList.remove('show');
}

function viewOrders() {
    const mealType = document.body.classList.contains('orange-theme') ? 'lunch' : 'dinner';
    window.location.href = `/orders?meal_type=${mealType}`;
    document.getElementById('profileMenu').classList.remove('show');
}

function savedAddresses() {
    const mealType = document.body.classList.contains('orange-theme') ? 'lunch' : 'dinner';
    window.location.href = `/profile/addresses?meal_type=${mealType}`;
    document.getElementById('profileMenu').classList.remove('show');
}

function paymentMethods() {
    const mealType = document.body.classList.contains('orange-theme') ? 'lunch' : 'dinner';
    window.location.href = `/profile/payment?meal_type=${mealType}`;
    document.getElementById('profileMenu').classList.remove('show');
}

function logout() {
    if (confirm('Are you sure you want to logout?')) {
        alert('Logout functionality will be implemented');
        document.getElementById('profileMenu').classList.remove('show');
    }
}

// Cart functionality
function initializeCart() {
    // Load cart from localStorage
    cart = JSON.parse(localStorage.getItem('cart')) || [];
    updateCartDisplay();
}

function addToCart(itemId, itemName, price) {
    console.log('Adding to cart:', itemId, itemName, price);
    
    const existingItem = cart.find(item => item.id === itemId);
    
    if (existingItem) {
        existingItem.quantity += 1;
        console.log('Updated existing item quantity:', existingItem.quantity);
    } else {
        cart.push({
            id: itemId,
            name: itemName,
            price: price,
            quantity: 1,
            image_url: '/static/images/food-placeholder.svg'
        });
        console.log('Added new item to cart');
    }
    
    saveCart();
    updateCartDisplay();
    
    // Show success message
    showNotification(`${itemName} added to cart!`);
}

function removeFromCart(itemId) {
    cart = cart.filter(item => item.id !== itemId);
    saveCart();
    updateCartDisplay();
}

function updateQuantity(itemId, change) {
    const item = cart.find(item => item.id === itemId);
    if (item) {
        item.quantity += change;
        if (item.quantity <= 0) {
            removeFromCart(itemId);
        } else {
            saveCart();
            updateCartDisplay();
        }
    }
}

function saveCart() {
    localStorage.setItem('cart', JSON.stringify(cart));
}

function updateCartDisplay() {
    console.log('Updating cart display, cart contents:', cart);
    
    const cartCount = document.getElementById('cartCount');
    const cartItems = document.getElementById('cartItems');
    const cartTotal = document.getElementById('cartTotal');
    
    console.log('Cart elements found:', {
        cartCount: !!cartCount,
        cartItems: !!cartItems,
        cartTotal: !!cartTotal
    });
    
    // Update cart count
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    if (cartCount) {
        cartCount.textContent = totalItems;
        console.log('Updated cart count to:', totalItems);
    }
    
    // Update cart items
    if (cartItems) {
        cartItems.innerHTML = '';
        
        if (cart.length === 0) {
            cartItems.innerHTML = '<p class="empty-cart">Your cart is empty</p>';
            console.log('Cart is empty, showing empty message');
        } else {
            cart.forEach(item => {
                const cartItem = document.createElement('div');
                cartItem.className = 'cart-item';
                cartItem.innerHTML = `
                    <div class="cart-item-info">
                        <h4>${item.name}</h4>
                        <p>₹${item.price} each</p>
                    </div>
                    <div class="cart-item-controls">
                        <button class="quantity-btn" onclick="updateQuantity('${item.id}', -1)">-</button>
                        <span class="quantity">${item.quantity}</span>
                        <button class="quantity-btn" onclick="updateQuantity('${item.id}', 1)">+</button>
                    </div>
                `;
                cartItems.appendChild(cartItem);
                console.log('Added cart item to display:', item.name);
            });
        }
    }
    
    // Update cart total
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    if (cartTotal) {
        cartTotal.textContent = total;
        console.log('Updated cart total to:', total);
    }
}

function toggleCart() {
    const cartSidebar = document.getElementById('cartSidebar');
    if (cartSidebar) {
        cartSidebar.classList.toggle('open');
        return;
    }
    // If sidebar not present (e.g., on cart page), navigate to cart
    const mealType = document.body.classList.contains('orange-theme') ? 'lunch' : 'dinner';
    window.location.href = `/cart?meal_type=${mealType}`;
}

function goToCart() {
    // Check URL first for meal type
    const currentPath = window.location.pathname;
    let mealType = 'lunch'; // default
    
    if (currentPath.includes('/lunch') || currentPath === '/lunch') {
        mealType = 'lunch';
    } else if (currentPath.includes('/dinner') || currentPath === '/dinner') {
        mealType = 'dinner';
    } else {
        // Fallback to theme class detection
        mealType = document.body.classList.contains('orange-theme') ? 'lunch' : 'dinner';
    }
    
    window.location.href = `/cart?meal_type=${mealType}`;
}

function closeCart() {
    const cartSidebar = document.getElementById('cartSidebar');
    if (cartSidebar) {
        cartSidebar.classList.remove('open');
    }
}

function checkout() {
    if (cart.length === 0) {
        alert('Your cart is empty!');
        return;
    }
    
    const mealType = window.location.pathname.includes('dinner') ? 'dinner' : 'lunch';
    
    const orderData = {
        items: cart,
        total_amount: cart.reduce((sum, item) => sum + (item.price * item.quantity), 0),
        meal_type: mealType
    };
    
    fetch('/api/place_order', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(orderData)
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            // Clear cart
            cart = [];
            saveCart();
            updateCartDisplay();
            closeCart();
            
            // Redirect to orders page
            window.location.href = `/orders?meal_type=${mealType}`;
        } else {
            alert('Failed to place order. Please try again.');
        }
    })
    .catch(error => {
        console.error('Checkout error:', error);
        alert('Failed to place order. Please try again.');
    });
}

// Notification system
function showNotification(message) {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.textContent = message;
    
    // Style the notification
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #4CAF50;
        color: white;
        padding: 1rem 2rem;
        border-radius: 8px;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2);
        z-index: 10000;
        animation: slideIn 0.3s ease-out;
    `;
    
    // Add animation keyframes
    if (!document.getElementById('notification-styles')) {
        const style = document.createElement('style');
        style.id = 'notification-styles';
        style.textContent = `
            @keyframes slideIn {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
            @keyframes slideOut {
                from { transform: translateX(0); opacity: 1; }
                to { transform: translateX(100%); opacity: 0; }
            }
        `;
        document.head.appendChild(style);
    }
    
    document.body.appendChild(notification);
    
    // Remove notification after 3 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease-in';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 3000);
}

// Location functionality
function updateLocation() {
    const locationInput = document.getElementById('userLocation');
    if (locationInput) {
        locationInput.addEventListener('blur', function() {
            const newLocation = this.value;
            if (newLocation && newLocation !== 'User Location') {
                localStorage.setItem('userLocation', newLocation);
                showNotification(`Location updated to: ${newLocation}`);
            }
        });
    }
}

// Initialize location functionality
document.addEventListener('DOMContentLoaded', function() {
    updateLocation();
    
    // Load saved location
    const savedLocation = localStorage.getItem('userLocation');
    const locationInput = document.getElementById('userLocation');
    if (savedLocation && locationInput) {
        locationInput.value = savedLocation;
    }
});

// Responsive design helpers
function handleResize() {
    const cartSidebar = document.getElementById('cartSidebar');
    if (window.innerWidth <= 768 && cartSidebar) {
        cartSidebar.style.width = '100%';
        cartSidebar.style.right = '-100%';
    } else if (cartSidebar) {
        cartSidebar.style.width = '400px';
        cartSidebar.style.right = '-400px';
    }
}

window.addEventListener('resize', handleResize);
handleResize(); // Initial call

// Thali Builder
let thaliComponents = [];
let thaliState = {
    name: 'Our 1st Thali',
    items: {}, // { componentId: { component, quantity, price } }
    selectedSabji: null, // Special sabji item
    total: 0
};

function initializeThaliBuilder() {
    // Load thali components from API
    loadThaliComponents();
    
    // Thali name input
    const nameEl = document.getElementById('thaliName');
    const nameDisplay = document.getElementById('thaliNameDisplay');
    const saveBtn = document.getElementById('saveThaliBtn');

    if (nameEl) {
        nameEl.addEventListener('input', function() {
            thaliState.name = this.value || 'Our 1st Thali';
            if (nameDisplay) {
                nameDisplay.textContent = thaliState.name;
            }
        });
    }
    
    if (saveBtn) {
        saveBtn.addEventListener('click', saveThaliToCart);
    }
    
    const addToCartBtn = document.getElementById('addToCartBtn');
    if (addToCartBtn) {
        addToCartBtn.addEventListener('click', addThaliToCart);
    }
}

function loadThaliComponents() {
    return fetch('/api/thali-components')
        .then(response => response.json())
        .then(components => {
            thaliComponents = components;
            renderThaliItems();
            return components;
        })
        .catch(error => {
            console.error('Error loading thali components:', error);
            return [];
        });
}

function renderThaliItems() {
    const itemsList = document.getElementById('thaliItemsList');
    if (!itemsList) return;
    
    itemsList.innerHTML = '';
    
    // Filter out sabji items (they're handled separately)
    const otherComponents = thaliComponents.filter(c => c.category !== 'Sabji');
    
    otherComponents.forEach(component => {
        const itemRow = createThaliItemRow(component);
        itemsList.appendChild(itemRow);
    });
    
    // Render sabji selector if needed
    renderSabjiSelector();
    
    // Update selected sabji display
    updateSelectedSabjiDisplay();
}

function createThaliItemRow(component) {
    const row = document.createElement('div');
    row.className = 'thali-item-row';
    row.setAttribute('data-component-id', component._id);
    
    const isSelected = thaliState.items[component._id] !== undefined;
    const currentQuantity = isSelected ? thaliState.items[component._id].quantity : (component.default_quantity || 0);
    
    let controlsHTML = '';
    if (component.is_customizable_quantity) {
        const maxValue = component.quantity_unit === 'gm' ? 500 : component.quantity_unit === 'pics' ? 10 : 5;
        controlsHTML = `
            <div class="quantity-slider-container">
                <input type="range" class="quantity-slider" 
                       min="0" max="${maxValue}" 
                       value="${currentQuantity}"
                       oninput="updateThaliQuantity('${component._id}', this.value, '${component.quantity_unit}')">
                <span class="quantity-display">${currentQuantity}${component.quantity_unit || ''}</span>
            </div>
        `;
    } else {
        controlsHTML = `
            <div class="quantity-stepper">
                <button class="stepper-btn-small" onclick="toggleThaliItem('${component._id}')">
                    ${isSelected ? '-' : '+'}
                </button>
            </div>
        `;
    }
    
    const price = calculateItemPrice(component, currentQuantity);
    
    row.innerHTML = `
        <div class="thali-item-info">
            <span class="thali-item-name ${isSelected ? 'selected' : ''}">${component.name}</span>
            <span class="thali-item-price">${component.description} - ₹${component.base_price}${component.is_customizable_quantity ? ` per ${component.quantity_unit || 'unit'}` : ''}</span>
        </div>
        <div class="thali-item-controls">
            ${controlsHTML}
        </div>
        <div class="thali-item-price-display">
            = ₹${price.toFixed(2)}
        </div>
    `;
    
    return row;
}

function calculateItemPrice(component, quantity) {
    if (!quantity || quantity == 0) return 0;
    
    if (component.is_customizable_quantity) {
        if (component.quantity_unit === 'gm') {
            return (component.base_price / 100) * quantity;
        } else {
            return component.base_price * quantity;
        }
    } else {
        return component.base_price;
    }
}

function updateThaliQuantity(componentId, quantity, unit) {
    const component = thaliComponents.find(c => c._id === componentId);
    if (!component) return;
    
    quantity = parseFloat(quantity) || 0;
    
    if (quantity > 0) {
        const price = calculateItemPrice(component, quantity);
        thaliState.items[componentId] = {
            component: component,
            quantity: quantity,
            price: price
        };
    } else {
        delete thaliState.items[componentId];
        // If it was sabji, clear it
        if (thaliState.selectedSabji === componentId) {
            thaliState.selectedSabji = null;
        }
    }
    
    updateThaliTotal();
    renderThaliItems();
    updateThaliVisual();
}

function toggleThaliItem(componentId) {
    const component = thaliComponents.find(c => c._id === componentId);
    if (!component) return;
    
    // Don't allow toggling sabji this way (use selectSabji instead)
    if (component.category === 'Sabji') {
        selectSabji(componentId);
        return;
    }
    
    if (thaliState.items[componentId]) {
        delete thaliState.items[componentId];
    } else {
        const quantity = component.default_quantity || 1;
        const price = calculateItemPrice(component, quantity);
        thaliState.items[componentId] = {
            component: component,
            quantity: quantity,
            price: price
        };
    }
    
    updateThaliTotal();
    renderThaliItems();
    updateThaliVisual();
}

function updateThaliTotal() {
    let total = 0;
    Object.values(thaliState.items).forEach(item => {
        total += item.price;
    });
    thaliState.total = total;
    
    const totalEl = document.getElementById('thaliTotal');
    if (totalEl) {
        totalEl.textContent = total.toFixed(2);
    }
}

function updateThaliVisual() {
    const plateCircle = document.getElementById('thaliPlateCircle');
    if (!plateCircle) return;
    
    // Clear existing compartments
    plateCircle.innerHTML = '';
    
    // Get all selected items (excluding sabji for center)
    const selectedItems = Object.values(thaliState.items).filter(item => item.component.category !== 'Sabji');
    const sabjiItem = thaliState.selectedSabji ? thaliState.items[thaliState.selectedSabji] : null;
    
    // Create center compartment for sabji if selected
    if (sabjiItem) {
        const centerComp = createThaliCompartment(sabjiItem, 'center', 0);
        plateCircle.appendChild(centerComp);
    } else {
        // Empty center if no sabji
        const centerComp = document.createElement('div');
        centerComp.className = 'thali-compartment thali-center empty';
        plateCircle.appendChild(centerComp);
    }
    
    // Create dynamic compartments for other items
    const itemCount = selectedItems.length;
    if (itemCount > 0) {
        selectedItems.forEach((item, index) => {
            // Start angle offset to distribute items evenly around the plate
            const angleStep = 360 / itemCount;
            const angle = (angleStep * index) - 90; // Start from top (-90 degrees)
            const comp = createThaliCompartment(item, 'peripheral', angle, index, itemCount);
            plateCircle.appendChild(comp);
        });
    }
    
    // Show/hide action buttons based on completion
    const actionButtons = document.getElementById('thaliActionButtons');
    if (actionButtons) {
        const hasSabji = sabjiItem !== null;
        const hasOtherItems = selectedItems.length > 0;
        actionButtons.style.display = (hasSabji && hasOtherItems) ? 'block' : 'none';
    }
}

function createThaliCompartment(item, position, angle, index, totalItems) {
    const comp = document.createElement('div');
    comp.className = `thali-compartment ${position} filled`;
    
    if (position === 'center') {
        comp.style.cssText = `
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            width: 35%;
            height: 35%;
            border-radius: 50%;
            background: rgba(255, 255, 255, 0.95);
            border: 3px solid #e74c3c;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            overflow: hidden;
            z-index: 10;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        `;
    } else {
        // Calculate position for peripheral items - adjust radius based on item count
        let radius = 35;
        if (totalItems === 1) radius = 0; // Center if only one
        else if (totalItems === 2) radius = 30;
        else if (totalItems <= 4) radius = 35;
        else radius = 38;
        
        const radian = (angle * Math.PI) / 180;
        const x = 50 + radius * Math.cos(radian);
        const y = 50 + radius * Math.sin(radian);
        
        // Adjust size based on item count
        let size = '25%';
        if (totalItems === 1) size = '35%';
        else if (totalItems === 2) size = '30%';
        else if (totalItems <= 4) size = '25%';
        else if (totalItems <= 6) size = '22%';
        else size = '18%';
        
        comp.style.cssText = `
            position: absolute;
            top: ${y}%;
            left: ${x}%;
            transform: translate(-50%, -50%);
            width: ${size};
            height: ${size};
            border-radius: 8px;
            background: rgba(255, 255, 255, 0.95);
            border: 2px solid #ff6b35;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            overflow: hidden;
            z-index: 5;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        `;
    }
    
    // Add image
    const img = document.createElement('img');
    img.src = item.component.image_url || '/static/images/food-placeholder.svg';
    img.alt = item.component.name;
    img.style.cssText = `
        width: 100%;
        height: 70%;
        object-fit: cover;
    `;
    img.onerror = function() {
        this.src = '/static/images/food-placeholder.svg';
    };
    
    // Add label
    const label = document.createElement('span');
    label.className = 'comp-label';
    label.textContent = item.component.name;
    label.style.cssText = `
        font-size: 0.7rem;
        font-weight: 600;
        color: #333;
        text-align: center;
        padding: 0.2rem;
        background: rgba(255, 255, 255, 0.9);
        width: 100%;
    `;
    
    // Add remove button
    const removeBtn = document.createElement('button');
    removeBtn.className = 'comp-remove-btn';
    removeBtn.innerHTML = '<i class="fas fa-times"></i>';
    removeBtn.style.cssText = `
        position: absolute;
        top: 2px;
        right: 2px;
        width: 20px;
        height: 20px;
        border-radius: 50%;
        background: #e74c3c;
        color: white;
        border: none;
        cursor: pointer;
        font-size: 0.7rem;
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 15;
    `;
    removeBtn.onclick = function(e) {
        e.stopPropagation();
        removeThaliItem(item.component._id);
    };
    
    comp.appendChild(img);
    comp.appendChild(label);
    comp.appendChild(removeBtn);
    
    return comp;
}

function removeThaliItem(componentId) {
    if (thaliState.selectedSabji === componentId) {
        thaliState.selectedSabji = null;
    }
    delete thaliState.items[componentId];
    updateThaliTotal();
    renderThaliItems();
    updateThaliVisual();
}

function renderSabjiSelector() {
    const sabjiOptionsList = document.getElementById('sabjiOptionsList');
    if (!sabjiOptionsList) return;
    
    const sabjiComponents = thaliComponents.filter(c => c.category === 'Sabji');
    sabjiOptionsList.innerHTML = '';
    
    sabjiComponents.forEach(sabji => {
        const option = document.createElement('div');
        option.className = 'sabji-option-card';
        option.innerHTML = `
            <img src="${sabji.image_url || '/static/images/food-placeholder.svg'}" 
                 alt="${sabji.name}" 
                 onerror="this.src='/static/images/food-placeholder.svg'">
            <div class="sabji-option-info">
                <h4>${sabji.name}</h4>
                <p>${sabji.description}</p>
                <span class="sabji-price">₹${sabji.base_price}</span>
            </div>
            <button class="select-sabji-btn" onclick="selectSabji('${sabji._id}')">
                Select
            </button>
        `;
        sabjiOptionsList.appendChild(option);
    });
}

function updateSelectedSabjiDisplay() {
    const selectedSabjiSection = document.getElementById('selectedSabjiSection');
    const selectedSabjiCard = document.getElementById('selectedSabjiCard');
    
    if (!selectedSabjiSection || !selectedSabjiCard) return;
    
    if (thaliState.selectedSabji && thaliState.items[thaliState.selectedSabji]) {
        const sabjiItem = thaliState.items[thaliState.selectedSabji];
        selectedSabjiSection.style.display = 'block';
        selectedSabjiCard.innerHTML = `
            <div class="sabji-card-content">
                <img src="${sabjiItem.component.image_url || '/static/images/food-placeholder.svg'}" 
                     alt="${sabjiItem.component.name}"
                     onerror="this.src='/static/images/food-placeholder.svg'">
                <div class="sabji-card-info">
                    <h4>${sabjiItem.component.name}</h4>
                    <p>${sabjiItem.component.description}</p>
                    <span class="sabji-card-price">= ₹${sabjiItem.price.toFixed(2)}</span>
                </div>
            </div>
        `;
    } else {
        selectedSabjiSection.style.display = 'none';
    }
}

function showSabjiSelector() {
    const sabjiSelectorSection = document.getElementById('sabjiSelectorSection');
    if (sabjiSelectorSection) {
        sabjiSelectorSection.style.display = sabjiSelectorSection.style.display === 'none' ? 'block' : 'none';
    }
}

function selectSabji(componentId) {
    const component = thaliComponents.find(c => c._id === componentId);
    if (!component) return;
    
    // Remove previous sabji if any
    if (thaliState.selectedSabji) {
        delete thaliState.items[thaliState.selectedSabji];
    }
    
    // Add new sabji
    const quantity = component.default_quantity || 1;
    const price = calculateItemPrice(component, quantity);
    thaliState.items[componentId] = {
        component: component,
        quantity: quantity,
        price: price
    };
    thaliState.selectedSabji = componentId;
    
    // Hide selector
    const sabjiSelectorSection = document.getElementById('sabjiSelectorSection');
    if (sabjiSelectorSection) {
        sabjiSelectorSection.style.display = 'none';
    }
    
    updateThaliTotal();
    updateSelectedSabjiDisplay();
    updateThaliVisual();
}

window.showSabjiSelector = showSabjiSelector;
window.selectSabji = selectSabji;

function saveThaliToCart() {
    if (!thaliState.selectedSabji || Object.keys(thaliState.items).length < 2) {
        showNotification('Please select a sabji and at least one other item to complete your thali', 'error');
        return;
    }
    
    const itemId = `thali_${Date.now()}`;
    const thaliItem = {
        id: itemId,
        name: thaliState.name,
        price: thaliState.total,
        quantity: 1,
        type: 'custom_thali',
        items: thaliState.items,
        selectedSabji: thaliState.selectedSabji
    };
    
    cart.push(thaliItem);
    saveCart();
    updateCartDisplay();
    
    // Close modal
    const modal = document.getElementById('thaliModal');
    if (modal) {
        modal.classList.remove('open');
    }
    
    showNotification('Your thali has been added to cart!');
    
    // Reset thali state
    resetThaliState();
}

function addThaliToCart() {
    saveThaliToCart();
}

function resetThaliState() {
    thaliState = {
        name: 'Our 1st Thali',
        items: {},
        selectedSabji: null,
        total: 0
    };
    const nameEl = document.getElementById('thaliName');
    if (nameEl) nameEl.value = 'Our 1st Thali';
    const nameDisplay = document.getElementById('thaliNameDisplay');
    if (nameDisplay) nameDisplay.textContent = 'Our 1st Thali';
    renderThaliItems();
    updateThaliTotal();
    updateThaliVisual();
}

window.addThaliToCart = addThaliToCart;

// Helper function
function clamp(val, min, max) {
    return Math.max(min, Math.min(max, isNaN(val) ? 0 : val));
}

// Modal integration
function initializeThaliModal() {
    const modal = document.getElementById('thaliModal');
    const closeBtn = document.getElementById('closeThaliModal');
    if (!modal || !closeBtn) return;
    closeBtn.addEventListener('click', () => {
        modal.classList.remove('open');
    });
    modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.remove('open');
    });
}

function openThaliModalWithSabji(name, cuisine, isVeg) {
    const modal = document.getElementById('thaliModal');
    if (!modal) return;
    
    // Load components if not already loaded
    if (thaliComponents.length === 0) {
        loadThaliComponents().then(() => {
            preselectSabji(name);
            modal.classList.add('open');
            renderThaliItems();
        });
        return;
    }
    
    preselectSabji(name);
    modal.classList.add('open');
    renderThaliItems();
}

function preselectSabji(name) {
    // Find matching sabji component
    const sabjiComponent = thaliComponents.find(c => {
        if (c.category !== 'Sabji') return false;
        const componentName = c.name.toLowerCase();
        const searchName = name.toLowerCase();
        return componentName.includes(searchName) || searchName.includes(componentName);
    });
    
    if (sabjiComponent) {
        const quantity = sabjiComponent.default_quantity || 1;
        const price = calculateItemPrice(sabjiComponent, quantity);
        thaliState.items[sabjiComponent._id] = {
            component: sabjiComponent,
            quantity: quantity,
            price: price
        };
        thaliState.selectedSabji = sabjiComponent._id;
        updateThaliTotal();
        updateSelectedSabjiDisplay();
        updateThaliVisual();
    } else {
        // If no exact match, show sabji selector
        const sabjiSelectorSection = document.getElementById('sabjiSelectorSection');
        if (sabjiSelectorSection) {
            sabjiSelectorSection.style.display = 'block';
        }
        // Also show message to select sabji
        showNotification('Please select a sabji to start building your thali', 'info');
    }
}

function initializeMakeThaliButtons() {
    document.addEventListener('click', function(e) {
        const btn = e.target.closest('.make-thali');
        if (!btn) return;
        const name = btn.getAttribute('data-name');
        const cuisine = btn.getAttribute('data-cuisine');
        const isVeg = btn.getAttribute('data-veg') === 'true';
        openThaliModalWithSabji(name, cuisine, isVeg);
        e.stopPropagation();
    });
}

// Make functions global for inline event handlers
window.updateThaliQuantity = updateThaliQuantity;
window.toggleThaliItem = toggleThaliItem;

function openThaliModal() {
    const modal = document.getElementById('thaliModal');
    if (!modal) return;
    
    // Load components if not already loaded
    if (thaliComponents.length === 0) {
        loadThaliComponents().then(() => {
            resetThaliState();
            // Show sabji selector if no sabji selected
            const sabjiSelectorSection = document.getElementById('sabjiSelectorSection');
            if (sabjiSelectorSection && !thaliState.selectedSabji) {
                sabjiSelectorSection.style.display = 'block';
            }
            modal.classList.add('open');
        });
        return;
    }
    
    resetThaliState();
    // Show sabji selector if no sabji selected
    const sabjiSelectorSection = document.getElementById('sabjiSelectorSection');
    if (sabjiSelectorSection && !thaliState.selectedSabji) {
        sabjiSelectorSection.style.display = 'block';
    }
    modal.classList.add('open');
}

window.openThaliModal = openThaliModal;
