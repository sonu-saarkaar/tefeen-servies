// Admin Panel JavaScript

document.addEventListener('DOMContentLoaded', function() {
    initializeAdmin();
});

function initializeAdmin() {
    initializeFilters();
    initializeTables();
    initializeForms();
}

// Filter functionality for food items
function initializeFilters() {
    const mealTypeFilter = document.getElementById('mealTypeFilter');
    const cuisineFilter = document.getElementById('cuisineFilter');
    const availabilityFilter = document.getElementById('availabilityFilter');
    
    if (mealTypeFilter) {
        mealTypeFilter.addEventListener('change', applyFilters);
    }
    
    if (cuisineFilter) {
        cuisineFilter.addEventListener('change', applyFilters);
    }
    
    if (availabilityFilter) {
        availabilityFilter.addEventListener('change', applyFilters);
    }
}

function applyFilters() {
    const mealTypeFilter = document.getElementById('mealTypeFilter');
    const cuisineFilter = document.getElementById('cuisineFilter');
    const availabilityFilter = document.getElementById('availabilityFilter');
    
    const selectedMealType = mealTypeFilter ? mealTypeFilter.value : '';
    const selectedCuisine = cuisineFilter ? cuisineFilter.value : '';
    const selectedAvailability = availabilityFilter ? availabilityFilter.value : '';
    
    const tableRows = document.querySelectorAll('.admin-table tbody tr');
    
    tableRows.forEach(row => {
        const mealType = row.getAttribute('data-meal-type');
        const cuisine = row.getAttribute('data-cuisine');
        const available = row.getAttribute('data-available');
        
        let showRow = true;
        
        if (selectedMealType && mealType !== selectedMealType) {
            showRow = false;
        }
        
        if (selectedCuisine && cuisine !== selectedCuisine) {
            showRow = false;
        }
        
        if (selectedAvailability) {
            const isAvailable = selectedAvailability === 'available';
            if (isAvailable && available !== 'True') {
                showRow = false;
            } else if (!isAvailable && available !== 'False') {
                showRow = false;
            }
        }
        
        row.style.display = showRow ? 'table-row' : 'none';
    });
}

// Table functionality
function initializeTables() {
    // Add sorting functionality to tables
    const tableHeaders = document.querySelectorAll('.admin-table th');
    
    tableHeaders.forEach(header => {
        header.style.cursor = 'pointer';
        header.addEventListener('click', function() {
            sortTable(this);
        });
    });
}

function sortTable(header) {
    const table = header.closest('table');
    const tbody = table.querySelector('tbody');
    const rows = Array.from(tbody.querySelectorAll('tr'));
    const columnIndex = Array.from(header.parentNode.children).indexOf(header);
    
    // Determine sort direction
    const isAscending = !header.classList.contains('sort-asc');
    
    // Clear existing sort classes
    header.parentNode.querySelectorAll('th').forEach(th => {
        th.classList.remove('sort-asc', 'sort-desc');
    });
    
    // Add sort class to current header
    header.classList.add(isAscending ? 'sort-asc' : 'sort-desc');
    
    // Sort rows
    rows.sort((a, b) => {
        const aValue = a.children[columnIndex].textContent.trim();
        const bValue = b.children[columnIndex].textContent.trim();
        
        // Try to parse as numbers
        const aNum = parseFloat(aValue);
        const bNum = parseFloat(bValue);
        
        if (!isNaN(aNum) && !isNaN(bNum)) {
            return isAscending ? aNum - bNum : bNum - aNum;
        }
        
        // Sort as strings
        return isAscending ? 
            aValue.localeCompare(bValue) : 
            bValue.localeCompare(aValue);
    });
    
    // Reorder rows in DOM
    rows.forEach(row => tbody.appendChild(row));
}

// Form functionality
function initializeForms() {
    // Add form validation
    const forms = document.querySelectorAll('.admin-form');
    
    forms.forEach(form => {
        form.addEventListener('submit', function(e) {
            if (!validateForm(this)) {
                e.preventDefault();
            }
        });
    });
    
    // Add image preview for food items
    const imageUrlInputs = document.querySelectorAll('input[name="image_url"]');
    
    imageUrlInputs.forEach(input => {
        input.addEventListener('blur', function() {
            previewImage(this.value);
        });
    });
}

function validateForm(form) {
    const requiredFields = form.querySelectorAll('[required]');
    let isValid = true;
    
    requiredFields.forEach(field => {
        if (!field.value.trim()) {
            showFieldError(field, 'This field is required');
            isValid = false;
        } else {
            clearFieldError(field);
        }
    });
    
    // Validate price field
    const priceField = form.querySelector('input[name="price"]');
    if (priceField && priceField.value) {
        const price = parseFloat(priceField.value);
        if (isNaN(price) || price < 0) {
            showFieldError(priceField, 'Please enter a valid price');
            isValid = false;
        }
    }
    
    return isValid;
}

function showFieldError(field, message) {
    clearFieldError(field);
    
    const errorDiv = document.createElement('div');
    errorDiv.className = 'field-error';
    errorDiv.textContent = message;
    errorDiv.style.color = '#e74c3c';
    errorDiv.style.fontSize = '0.8rem';
    errorDiv.style.marginTop = '0.2rem';
    
    field.parentNode.appendChild(errorDiv);
    field.style.borderColor = '#e74c3c';
}

function clearFieldError(field) {
    const existingError = field.parentNode.querySelector('.field-error');
    if (existingError) {
        existingError.remove();
    }
    field.style.borderColor = '#ddd';
}

function previewImage(imageUrl) {
    if (!imageUrl) return;
    previewImageFromUrl(imageUrl);
}

function previewImageFromUrl(imageUrl) {
    if (!imageUrl) return;
    
    const previewContainer = document.getElementById('imagePreview') || document.getElementById('imagePreviewContainer');
    if (!previewContainer) return;
    
    // Clear existing preview
    previewContainer.innerHTML = '';
    
    // Create preview
    const preview = document.createElement('div');
    preview.className = 'image-preview';
    preview.style.cssText = `
        margin-top: 1rem;
        padding: 1rem;
        border: 1px solid #ddd;
        border-radius: 6px;
        background: #f8f9fa;
    `;
    
    const img = document.createElement('img');
    img.src = imageUrl;
    img.style.cssText = `
        max-width: 200px;
        max-height: 200px;
        border-radius: 4px;
        display: block;
    `;
    
    img.onerror = function() {
        preview.innerHTML = '<p style="color: #e74c3c;">Invalid image URL</p>';
    };
    
    preview.appendChild(img);
    previewContainer.appendChild(preview);
}

function handleImageUpload(input) {
    const file = input.files[0];
    if (!file) return;
    
    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
        showNotification('Please select a valid image file (JPG, PNG, or GIF)', 'error');
        input.value = '';
        return;
    }
    
    // Validate file size (max 5MB)
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
        showNotification('Image size should be less than 5MB', 'error');
        input.value = '';
        return;
    }
    
    // Show preview
    const reader = new FileReader();
    reader.onload = function(e) {
        const previewContainer = document.getElementById('imagePreview') || document.getElementById('imagePreviewContainer');
        if (!previewContainer) return;
        
        previewContainer.innerHTML = '';
        
        const preview = document.createElement('div');
        preview.className = 'image-preview';
        preview.style.cssText = `
            margin-top: 1rem;
            padding: 1rem;
            border: 1px solid #27ae60;
            border-radius: 6px;
            background: #f8f9fa;
        `;
        
        const img = document.createElement('img');
        img.src = e.target.result;
        img.style.cssText = `
            max-width: 200px;
            max-height: 200px;
            border-radius: 4px;
            display: block;
        `;
        
        const fileName = document.createElement('p');
        fileName.textContent = `Selected: ${file.name}`;
        fileName.style.cssText = `
            margin-top: 0.5rem;
            font-size: 0.9rem;
            color: #27ae60;
        `;
        
        preview.appendChild(img);
        preview.appendChild(fileName);
        previewContainer.appendChild(preview);
        
        // Clear URL input if file is selected
        const urlInput = document.getElementById('image_url');
        if (urlInput) {
            urlInput.value = '';
        }
    };
    
    reader.readAsDataURL(file);
}

// Order status update functionality
function updateOrderStatus(orderId, newStatus) {
    if (confirm(`Are you sure you want to update this order status to ${newStatus}?`)) {
        const form = document.createElement('form');
        form.method = 'POST';
        form.action = `/admin/orders/${orderId}/status`;
        
        const statusInput = document.createElement('input');
        statusInput.type = 'hidden';
        statusInput.name = 'status';
        statusInput.value = newStatus;
        
        form.appendChild(statusInput);
        document.body.appendChild(form);
        form.submit();
    }
}

// Search functionality
function initializeSearch() {
    const searchInputs = document.querySelectorAll('.search-input');
    
    searchInputs.forEach(input => {
        input.addEventListener('input', function() {
            const searchTerm = this.value.toLowerCase();
            const tableRows = document.querySelectorAll('.admin-table tbody tr');
            
            tableRows.forEach(row => {
                const text = row.textContent.toLowerCase();
                row.style.display = text.includes(searchTerm) ? 'table-row' : 'none';
            });
        });
    });
}

// Export functionality
function exportData(type) {
    const table = document.querySelector('.admin-table');
    if (!table) return;
    
    const rows = Array.from(table.querySelectorAll('tr'));
    const csvContent = rows.map(row => {
        const cells = Array.from(row.querySelectorAll('th, td'));
        return cells.map(cell => `"${cell.textContent.trim()}"`).join(',');
    }).join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${type}_export.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
}

// Bulk actions
function initializeBulkActions() {
    const selectAllCheckbox = document.querySelector('.select-all');
    const itemCheckboxes = document.querySelectorAll('.item-checkbox');
    const bulkActionBtn = document.querySelector('.bulk-action-btn');
    
    if (selectAllCheckbox) {
        selectAllCheckbox.addEventListener('change', function() {
            itemCheckboxes.forEach(checkbox => {
                checkbox.checked = this.checked;
            });
            updateBulkActionButton();
        });
    }
    
    itemCheckboxes.forEach(checkbox => {
        checkbox.addEventListener('change', updateBulkActionButton);
    });
    
    function updateBulkActionButton() {
        const checkedItems = document.querySelectorAll('.item-checkbox:checked');
        if (bulkActionBtn) {
            bulkActionBtn.disabled = checkedItems.length === 0;
            bulkActionBtn.textContent = `Apply to ${checkedItems.length} items`;
        }
    }
}

// Real-time updates (simulated)
function initializeRealTimeUpdates() {
    // Simulate real-time order updates
    setInterval(() => {
        updateOrderCounts();
    }, 30000); // Update every 30 seconds
}

function updateOrderCounts() {
    // This would typically make an AJAX request to get updated counts
    // For demo purposes, we'll just update the display
    const orderCounts = document.querySelectorAll('.order-count');
    orderCounts.forEach(count => {
        // Simulate count update
        const currentCount = parseInt(count.textContent);
        const newCount = currentCount + Math.floor(Math.random() * 3);
        count.textContent = newCount;
    });
}

// Notification system
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 1rem 2rem;
        border-radius: 6px;
        color: white;
        font-weight: 500;
        z-index: 10000;
        animation: slideIn 0.3s ease-out;
    `;
    
    switch (type) {
        case 'success':
            notification.style.background = '#27ae60';
            break;
        case 'error':
            notification.style.background = '#e74c3c';
            break;
        case 'warning':
            notification.style.background = '#f39c12';
            break;
        default:
            notification.style.background = '#3498db';
    }
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease-in';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 3000);
}

// Add CSS for animations
if (!document.getElementById('admin-animations')) {
    const style = document.createElement('style');
    style.id = 'admin-animations';
    style.textContent = `
        @keyframes slideIn {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }
        @keyframes slideOut {
            from { transform: translateX(0); opacity: 1; }
            to { transform: translateX(100%); opacity: 0; }
        }
        .sort-asc::after { content: ' ↑'; }
        .sort-desc::after { content: ' ↓'; }
    `;
    document.head.appendChild(style);
}
