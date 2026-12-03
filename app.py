from typing import TYPE_CHECKING
import sys
import os

if TYPE_CHECKING:
    # Stubs for the language server; these are only used for static analysis.
    from werkzeug.utils import secure_filename  # type: ignore
    from flask import Flask, render_template, request, jsonify, session, redirect, url_for, flash  # type: ignore

# --- BEGIN CHANGES: detect stdlib shadowing and restore missing imports ---
# Check for common stdlib modules that must not be shadowed by project files.
project_root = os.path.abspath(os.path.dirname(__file__))

# Check only top-level project_root for files that would actually shadow stdlib modules.
shadow_candidates = []
for f in ("ast.py", "ast.pyc", "pkgutil.py", "pkgutil.pyc"):
    candidate = os.path.join(project_root, f)
    if os.path.isfile(candidate):
        shadow_candidates.append(candidate)
if shadow_candidates:
    print("Error: local file(s) found that shadow Python standard library modules:")
    for p in shadow_candidates:
        print("  -", p)
    print("Rename or remove these file(s) from the project folder and re-run the application.")
    sys.exit(1)
# --- END CHANGES ---

# --- BEGIN REPLACE: AST compatibility for Python 3.14+ (provide ast.Str compatible with Werkzeug) ---
import ast as _ast
if not hasattr(_ast, "Str"):
    # Werkzeug expects ast.Str nodes with a value (older code). Provide a small compatible class.
    # Subclass Constant so compiled AST has the required 'value' field.
    class Str(_ast.Constant):
        _fields = ('value',)
        def __init__(self, s):
            # Keep signature compatible: store value and provide .s for older code
            super().__init__(value=s)
            self.s = s
    _ast.Str = Str
# --- END REPLACE ---

# Ensure required imports are present (runtime)
from datetime import datetime, timedelta
import json
import hashlib
try:
    from werkzeug.utils import secure_filename
except Exception:
    # werkzeug may not be installed; print guidance and exit
    print("werkzeug is not available in this Python environment.")
    print(f'Install dependencies with: "{sys.executable}" -m pip install -r "{os.path.join(os.path.abspath(os.path.dirname(__file__)), "requirements.txt")}"')
    sys.exit(1)

# Require Flask to be installed. Do not attempt automatic installs here.
try:
    from flask import Flask, render_template, request, jsonify, session, redirect, url_for, flash, send_from_directory
except ModuleNotFoundError:
    print("Flask is not installed in this Python environment.")
    print("Install dependencies with:")
    print(f'  "{sys.executable}" -m pip install -r "{os.path.join(os.path.abspath(os.path.dirname(__file__)), "requirements.txt")}"')
    sys.exit(1)

# Create Flask app with explicit instance/template folders and disable automatic static route
# (static_folder=None prevents Flask from adding the automatic static URL rule that triggers Werkzeug's ast code path)
app = Flask(
    __name__,
    instance_path=project_root,
    static_folder=None,
    template_folder=os.path.join(project_root, 'templates'),
)
app.secret_key = 'tefeen_service_secret_key'

# Admin credentials (in production, use proper authentication)
ADMIN_USERNAME = 'admin'
ADMIN_PASSWORD = 'admin123'  # In production, use hashed passwords

# In-memory data storage (replaces MongoDB for demo purposes)
food_items_data = [
    # Lunch items
    {
        "_id": "lunch_1",
        "name": "Daal Kadhi",
        "description": "Best daal on platform",
        "size": "300 grams",
        "price": 120,
        "meal_type": "lunch",
        "cuisine_type": "punjabi",
        "is_veg": True,
        "image_url": "/static/images/food-placeholder.svg",
        "is_available": True,
        "created_at": datetime.now()
    },
    {
        "_id": "lunch_2",
        "name": "Rajma Chawal",
        "description": "Authentic Punjabi rajma with basmati rice",
        "size": "400 grams",
        "price": 150,
        "meal_type": "lunch",
        "cuisine_type": "punjabi",
        "is_veg": True,
        "image_url": "/static/images/food-placeholder.svg",
        "is_available": True,
        "created_at": datetime.now()
    },
    {
        "_id": "lunch_3",
        "name": "Chicken Biryani",
        "description": "Fragrant basmati rice with tender chicken",
        "size": "500 grams",
        "price": 200,
        "meal_type": "lunch",
        "cuisine_type": "north-indian",
        "is_veg": False,
        "image_url": "/static/images/food-placeholder.svg",
        "is_available": True,
        "created_at": datetime.now()
    },
    {
        "_id": "lunch_4",
        "name": "Sambar Rice",
        "description": "Traditional South Indian sambar with rice",
        "size": "350 grams",
        "price": 100,
        "meal_type": "lunch",
        "cuisine_type": "south-indian",
        "is_veg": True,
        "image_url": "/static/images/food-placeholder.svg",
        "is_available": True,
        "created_at": datetime.now()
    },
    {
        "_id": "lunch_5",
        "name": "Gujarati Thali",
        "description": "Complete Gujarati meal with roti, dal, sabzi",
        "size": "600 grams",
        "price": 180,
        "meal_type": "lunch",
        "cuisine_type": "gujarati",
        "is_veg": True,
        "image_url": "/static/images/food-placeholder.svg",
        "is_available": True,
        "created_at": datetime.now()
    },
    # Dinner items
    {
        "_id": "dinner_1",
        "name": "Butter Chicken",
        "description": "Creamy tomato-based chicken curry",
        "size": "400 grams",
        "price": 280,
        "meal_type": "dinner",
        "cuisine_type": "punjabi",
        "is_veg": False,
        "image_url": "/static/images/food-placeholder.svg",
        "is_available": True,
        "created_at": datetime.now()
    },
    {
        "_id": "dinner_2",
        "name": "Paneer Tikka Masala",
        "description": "Grilled paneer in rich tomato gravy",
        "size": "350 grams",
        "price": 200,
        "meal_type": "dinner",
        "cuisine_type": "punjabi",
        "is_veg": True,
        "image_url": "/static/images/food-placeholder.svg",
        "is_available": True,
        "created_at": datetime.now()
    },
    {
        "_id": "dinner_3",
        "name": "Hyderabadi Biryani",
        "description": "Aromatic basmati rice with marinated meat",
        "size": "500 grams",
        "price": 320,
        "meal_type": "dinner",
        "cuisine_type": "south-indian",
        "is_veg": False,
        "image_url": "/static/images/food-placeholder.svg",
        "is_available": True,
        "created_at": datetime.now()
    },
    {
        "_id": "dinner_4",
        "name": "Dal Makhani",
        "description": "Rich black lentils cooked with butter and cream",
        "size": "300 grams",
        "price": 180,
        "meal_type": "dinner",
        "cuisine_type": "punjabi",
        "is_veg": True,
        "image_url": "/static/images/food-placeholder.svg",
        "is_available": True,
        "created_at": datetime.now()
    },
    {
        "_id": "dinner_5",
        "name": "Tandoori Chicken",
        "description": "Marinated chicken cooked in tandoor",
        "size": "400 grams",
        "price": 300,
        "meal_type": "dinner",
        "cuisine_type": "punjabi",
        "is_veg": False,
        "image_url": "/static/images/food-placeholder.svg",
        "is_available": True,
        "created_at": datetime.now()
    }
]

orders_data = [
    {
        "_id": "order_1",
        "user_id": "user123",
        "user_name": "John Doe",
        "user_email": "john@example.com",
        "user_phone": "+91 9876543210",
        "order_items": [
            {"name": "Daal Kadhi", "price": 120, "quantity": 1},
            {"name": "Rajma Chawal", "price": 150, "quantity": 1}
        ],
        "total_amount": 270,
        "status": "delivered",
        "meal_type": "lunch",
        "created_at": datetime.now().replace(hour=12, minute=30),
        "estimated_delivery": datetime.now().replace(hour=13, minute=30),
        "delivery_address": "123 Main Street, City, State"
    },
    {
        "_id": "order_2",
        "user_id": "user123",
        "user_name": "John Doe",
        "user_email": "john@example.com",
        "user_phone": "+91 9876543210",
        "order_items": [
            {"name": "Butter Chicken", "price": 280, "quantity": 1},
            {"name": "Dal Makhani", "price": 180, "quantity": 1}
        ],
        "total_amount": 460,
        "status": "on-the-way",
        "meal_type": "dinner",
        "created_at": datetime.now().replace(hour=19, minute=15),
        "estimated_delivery": datetime.now().replace(hour=20, minute=15),
        "delivery_address": "123 Main Street, City, State"
    }
]

users_data = [
    {
        "_id": "user123",
        "name": "John Doe",
        "email": "john@example.com",
        "phone": "+91 9876543210",
        "preferences": {
            "veg": True,
            "favorite_cuisines": ["punjabi", "south-indian"],
            "allergies": []
        },
        "addresses": [
            {
                "type": "home",
                "address": "123 Main Street, City, State",
                "is_default": True
            }
        ],
        "created_at": datetime.now(),
        "total_orders": 2,
        "total_spent": 730
    }
]

offers_data = [
    {
        "_id": "offer_1",
        "title": "20% OFF First Order",
        "code": "WELCOME20",
        "discount_type": "percentage",
        "discount_value": 20,
        "min_order_amount": 0,
        "max_discount": 100,
        "valid_from": datetime.now(),
        "valid_until": datetime.now() + timedelta(days=30),
        "is_active": True,
        "usage_count": 0,
        "max_usage": 1000
    },
    {
        "_id": "offer_2",
        "title": "Free Delivery",
        "code": "FREEDEL",
        "discount_type": "fixed",
        "discount_value": 50,
        "min_order_amount": 299,
        "max_discount": 50,
        "valid_from": datetime.now(),
        "valid_until": datetime.now() + timedelta(days=15),
        "is_active": True,
        "usage_count": 0,
        "max_usage": 500
    }
]

# Thali Components Data - Items that can be added to customizable thali
thali_components_data = [
    {
        "_id": "thali_sabji_1",
        "name": "Aloo Bhujiya Sabji",
        "description": "Classic potato stir-fry with spices",
        "base_price": 30.00,
        "category": "Sabji",
        "is_customizable_quantity": False,
        "quantity_unit": None,
        "default_quantity": 1,
        "image_url": "/static/images/food-placeholder.svg",
        "is_veg": True,
        "is_available": True,
        "created_at": datetime.now()
    },
    {
        "_id": "thali_rice_1",
        "name": "Plain Rice",
        "description": "Steamed white basmati rice",
        "base_price": 20.00,  # Price per 100gm
        "category": "Rice",
        "is_customizable_quantity": True,
        "quantity_unit": "gm",
        "default_quantity": 100,
        "image_url": "/static/images/food-placeholder.svg",
        "is_veg": True,
        "is_available": True,
        "created_at": datetime.now()
    },
    {
        "_id": "thali_roti_1",
        "name": "Wheat Roti",
        "description": "Soft whole wheat flatbread",
        "base_price": 5.00,  # Price per piece
        "category": "Roti",
        "is_customizable_quantity": True,
        "quantity_unit": "pics",
        "default_quantity": 1,
        "image_url": "/static/images/food-placeholder.svg",
        "is_veg": True,
        "is_available": True,
        "created_at": datetime.now()
    },
    {
        "_id": "thali_daal_1",
        "name": "Daal Fry",
        "description": "Lentil curry tempered with spices",
        "base_price": 10.00,
        "category": "Daal",
        "is_customizable_quantity": False,
        "quantity_unit": None,
        "default_quantity": 1,
        "image_url": "/static/images/food-placeholder.svg",
        "is_veg": True,
        "is_available": True,
        "created_at": datetime.now()
    },
    {
        "_id": "thali_salad_1",
        "name": "Mixed Salad",
        "description": "Fresh cut vegetables with dressing",
        "base_price": 10.00,
        "category": "Salad",
        "is_customizable_quantity": False,
        "quantity_unit": None,
        "default_quantity": 1,
        "image_url": "/static/images/food-placeholder.svg",
        "is_veg": True,
        "is_available": True,
        "created_at": datetime.now()
    },
    {
        "_id": "thali_papad_1",
        "name": "Roasted Papad",
        "description": "Crispy lentil wafer",
        "base_price": 5.00,
        "category": "Side",
        "is_customizable_quantity": False,
        "quantity_unit": None,
        "default_quantity": 1,
        "image_url": "/static/images/food-placeholder.svg",
        "is_veg": True,
        "is_available": True,
        "created_at": datetime.now()
    }
]

UPLOAD_FOLDER = 'static/images/uploads'
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif'}
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

def allowed_file(filename):
    return '.' in filename and \
           filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@app.route('/')
def index():
    # Check if it's lunch or dinner time
    current_hour = datetime.now().hour
    if 10 <= current_hour < 15:
        meal_type = 'lunch'
        theme = 'orange'
    elif 18 <= current_hour < 23:
        meal_type = 'dinner'
        theme = 'dark'
    else:
        meal_type = 'lunch'  # Default to lunch
        theme = 'orange'
    
    # Get recommended food items
    food_items = [item for item in food_items_data if item['meal_type'] == meal_type]
    
    return render_template('index.html', 
                         meal_type=meal_type, 
                         theme=theme, 
                         food_items=food_items)

@app.route('/lunch')
def lunch():
    food_items = [item for item in food_items_data if item['meal_type'] == 'lunch']
    return render_template('index.html', 
                         meal_type='lunch', 
                         theme='orange', 
                         food_items=food_items)

@app.route('/dinner')
def dinner():
    food_items = [item for item in food_items_data if item['meal_type'] == 'dinner']
    return render_template('index.html', 
                         meal_type='dinner', 
                         theme='dark', 
                         food_items=food_items)

@app.route('/search')
def search():
    query = request.args.get('q', '')
    meal_type = request.args.get('meal_type', '')
    veg_filter = request.args.get('veg', '')
    
    # Filter food items based on search criteria
    filtered_items = food_items_data
    
    if query:
        filtered_items = [item for item in filtered_items if query.lower() in item['name'].lower()]
    
    if meal_type:
        filtered_items = [item for item in filtered_items if item['meal_type'] == meal_type]
    
    if veg_filter:
        is_veg = veg_filter.lower() == 'true'
        filtered_items = [item for item in filtered_items if item['is_veg'] == is_veg]
    
    return jsonify(filtered_items)

@app.route('/cart')
def cart():
    meal_type = request.args.get('meal_type', 'lunch')
    theme = 'orange' if meal_type == 'lunch' else 'dark'
    return render_template('cart.html', meal_type=meal_type, theme=theme)

@app.route('/orders')
def orders():
    meal_type = request.args.get('meal_type', 'lunch')
    theme = 'orange' if meal_type == 'lunch' else 'dark'
    
    # Get user orders (in real app, would filter by user_id)
    orders = [order for order in orders_data if order['meal_type'] == meal_type]
    
    return render_template('orders.html', 
                         meal_type=meal_type, 
                         theme=theme, 
                         orders=orders)

@app.route('/api/add_to_cart', methods=['POST'])
def add_to_cart():
    data = request.json
    item_id = data.get('item_id')
    quantity = data.get('quantity', 1)
    
    # In a real app, you'd save to user's cart in database
    # For now, we'll return success and let frontend handle localStorage
    return jsonify({'success': True, 'message': 'Added to cart'})

@app.route('/api/place_order', methods=['POST'])
def place_order():
    data = request.json
    order_data = {
        'user_id': session.get('user_id', 'guest'),
        'order_items': data.get('items', []),
        'total_amount': data.get('total_amount', 0),
        'status': 'preparing',
        'meal_type': data.get('meal_type', 'lunch'),
        'created_at': datetime.now(),
        'estimated_delivery': datetime.now().replace(hour=datetime.now().hour + 1)
    }
    
    # Add to in-memory orders (in real app, would save to database)
    order_data['_id'] = f"order_{len(orders_data) + 1}"
    orders_data.append(order_data)
    
    return jsonify({'success': True, 'order_id': order_data['_id']})

def build_thali(preferences=None, meal_type='lunch', max_items=3):
    """
    Build a simple thali based on preferences (e.g. veg) and meal_type.
    Returns a list of order_items: [{'name','price','quantity'}...]
    """
    candidates = [item for item in food_items_data if item['meal_type'] == meal_type and item.get('is_available', True)]
    if preferences and preferences.get('veg'):
        candidates = [c for c in candidates if c.get('is_veg')]
    # Fallback to any candidates if none after filtering
    if not candidates:
        candidates = [item for item in food_items_data if item.get('is_available', True)]
    selected = candidates[:max_items]
    return [{'name': s['name'], 'price': s['price'], 'quantity': 1} for s in selected]

@app.route('/api/make_thali', methods=['POST'])
def make_thali():
    """
    Endpoint to create a 'Make My Thali' order.
    Accepts JSON:
      { "items": [ {name,price,quantity}, ... ] }
    or:
      { "preferences": {"veg": True, ...}, "meal_type": "lunch" }
    Returns created order_id and summary.
    """
    data = request.json or {}
    meal_type = data.get('meal_type', 'lunch')
    items = data.get('items')
    if not items:
        preferences = data.get('preferences', {})
        items = build_thali(preferences=preferences, meal_type=meal_type)

    # compute total
    total_amount = sum(it.get('price', 0) * it.get('quantity', 1) for it in items)

    order_data = {
        'user_id': session.get('user_id', 'guest'),
        'order_items': items,
        'total_amount': total_amount,
        'status': 'preparing',
        'meal_type': meal_type,
        'created_at': datetime.now(),
        'estimated_delivery': datetime.now() + timedelta(hours=1),
        'delivery_address': data.get('delivery_address', '')
    }

    order_data['_id'] = f"order_{len(orders_data) + 1}"
    orders_data.append(order_data)

    return jsonify({
        'success': True,
        'order_id': order_data['_id'],
        'items': items,
        'total_amount': total_amount
    })

# Admin Authentication
def admin_required(f):
    def decorated_function(*args, **kwargs):
        if not session.get('admin_logged_in'):
            return redirect(url_for('admin_login'))
        return f(*args, **kwargs)
    decorated_function.__name__ = f.__name__
    return decorated_function

# Admin Routes
@app.route('/admin/login', methods=['GET', 'POST'])
def admin_login():
    if request.method == 'POST':
        username = request.form['username']
        password = request.form['password']
        
        if username == ADMIN_USERNAME and password == ADMIN_PASSWORD:
            session['admin_logged_in'] = True
            return redirect(url_for('admin_dashboard'))
        else:
            flash('Invalid credentials', 'error')
    
    return render_template('admin/login.html')

@app.route('/admin/logout')
def admin_logout():
    session.pop('admin_logged_in', None)
    return redirect(url_for('admin_login'))

@app.route('/admin')
@admin_required
def admin_dashboard():
    # Calculate statistics
    total_orders = len(orders_data)
    total_users = len(users_data)
    total_food_items = len(food_items_data)
    total_revenue = sum(order['total_amount'] for order in orders_data)
    
    # Recent orders
    recent_orders = sorted(orders_data, key=lambda x: x['created_at'], reverse=True)[:5]
    
    # Popular food items
    food_popularity = {}
    for order in orders_data:
        for item in order['order_items']:
            food_popularity[item['name']] = food_popularity.get(item['name'], 0) + item['quantity']
    
    popular_foods = sorted(food_popularity.items(), key=lambda x: x[1], reverse=True)[:5]
    
    stats = {
        'total_orders': total_orders,
        'total_users': total_users,
        'total_food_items': total_food_items,
        'total_revenue': total_revenue,
        'recent_orders': recent_orders,
        'popular_foods': popular_foods
    }
    
    return render_template('admin/dashboard.html', stats=stats)

@app.route('/admin/food-items')
@admin_required
def admin_food_items():
    return render_template('admin/food_items.html', food_items=food_items_data)

@app.route('/admin/food-items/add', methods=['GET', 'POST'])
@admin_required
def admin_add_food_item():
    if request.method == 'POST':
        # Handle image upload
        image_url = request.form.get('image_url', '/static/images/food-placeholder.svg')
        
        if 'food_image' in request.files:
            file = request.files['food_image']
            if file and file.filename != '' and allowed_file(file.filename):
                filename = secure_filename(file.filename)
                # Add timestamp to make filename unique
                timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
                filename = f"{timestamp}_{filename}"
                save_path = os.path.join(project_root, app.config['UPLOAD_FOLDER'], filename)
                os.makedirs(os.path.join(project_root, app.config['UPLOAD_FOLDER']), exist_ok=True)
                file.save(save_path)
                image_url = f'/static/images/uploads/{filename}'
        
        new_item = {
            '_id': f"{request.form['meal_type']}_{len(food_items_data) + 1}",
            'name': request.form['name'],
            'description': request.form['description'],
            'size': request.form['size'],
            'price': float(request.form['price']),
            'meal_type': request.form['meal_type'],
            'cuisine_type': request.form['cuisine_type'],
            'is_veg': request.form.get('is_veg') == 'on',
            'image_url': image_url,
            'is_available': request.form.get('is_available') == 'on',
            'created_at': datetime.now()
        }
        food_items_data.append(new_item)
        flash('Food item added successfully!', 'success')
        return redirect(url_for('admin_food_items'))
    
    return render_template('admin/add_food_item.html')

@app.route('/admin/food-items/edit/<item_id>', methods=['GET', 'POST'])
@admin_required
def admin_edit_food_item(item_id):
    item = next((item for item in food_items_data if item['_id'] == item_id), None)
    if not item:
        flash('Food item not found!', 'error')
        return redirect(url_for('admin_food_items'))
    
    if request.method == 'POST':
        # Handle image upload - if new file is uploaded, use it; otherwise keep existing or use URL
        image_url = request.form.get('image_url', item.get('image_url', '/static/images/food-placeholder.svg'))
        
        if 'food_image' in request.files:
            file = request.files['food_image']
            if file and file.filename != '' and allowed_file(file.filename):
                filename = secure_filename(file.filename)
                # Add timestamp to make filename unique
                timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
                filename = f"{timestamp}_{filename}"
                save_path = os.path.join(project_root, app.config['UPLOAD_FOLDER'], filename)
                os.makedirs(os.path.join(project_root, app.config['UPLOAD_FOLDER']), exist_ok=True)
                file.save(save_path)
                image_url = f'/static/images/uploads/{filename}'
        
        item['name'] = request.form['name']
        item['description'] = request.form['description']
        item['size'] = request.form['size']
        item['price'] = float(request.form['price'])
        item['meal_type'] = request.form['meal_type']
        item['cuisine_type'] = request.form['cuisine_type']
        item['is_veg'] = request.form.get('is_veg') == 'on'
        item['image_url'] = image_url
        item['is_available'] = request.form.get('is_available') == 'on'
        
        flash('Food item updated successfully!', 'success')
        return redirect(url_for('admin_food_items'))
    
    return render_template('admin/edit_food_item.html', item=item)

@app.route('/admin/food-items/delete/<item_id>')
@admin_required
def admin_delete_food_item(item_id):
    global food_items_data
    food_items_data = [item for item in food_items_data if item['_id'] != item_id]
    flash('Food item deleted successfully!', 'success')
    return redirect(url_for('admin_food_items'))

@app.route('/admin/orders')
@admin_required
def admin_orders():
    return render_template('admin/orders.html', orders=orders_data)

@app.route('/admin/orders/<order_id>/status', methods=['POST'])
@admin_required
def admin_update_order_status(order_id):
    order = next((order for order in orders_data if order['_id'] == order_id), None)
    if order:
        order['status'] = request.form['status']
        flash('Order status updated successfully!', 'success')
    else:
        flash('Order not found!', 'error')
    
    return redirect(url_for('admin_orders'))

@app.route('/admin/users')
@admin_required
def admin_users():
    return render_template('admin/users.html', users=users_data)

@app.route('/admin/offers')
@admin_required
def admin_offers():
    return render_template('admin/offers.html', offers=offers_data, datetime=datetime)

@app.route('/admin/offers/add', methods=['GET', 'POST'])
@admin_required
def admin_add_offer():
    if request.method == 'POST':
        new_offer = {
            '_id': f"offer_{len(offers_data) + 1}",
            'title': request.form['title'],
            'code': request.form['code'],
            'discount_type': request.form['discount_type'],
            'discount_value': float(request.form['discount_value']),
            'min_order_amount': float(request.form['min_order_amount']),
            'max_discount': float(request.form['max_discount']),
            'valid_from': datetime.strptime(request.form['valid_from'], '%Y-%m-%d'),
            'valid_until': datetime.strptime(request.form['valid_until'], '%Y-%m-%d'),
            'is_active': request.form.get('is_active') == 'on',
            'usage_count': 0,
            'max_usage': int(request.form['max_usage'])
        }
        offers_data.append(new_offer)
        flash('Offer added successfully!', 'success')
        return redirect(url_for('admin_offers'))
    
    return render_template('admin/add_offer.html')

@app.route('/admin/offers/edit/<offer_id>', methods=['GET', 'POST'])
@admin_required
def admin_edit_offer(offer_id):
    offer = next((offer for offer in offers_data if offer['_id'] == offer_id), None)
    if not offer:
        flash('Offer not found!', 'error')
        return redirect(url_for('admin_offers'))
    
    if request.method == 'POST':
        offer['title'] = request.form['title']
        offer['code'] = request.form['code']
        offer['discount_type'] = request.form['discount_type']
        offer['discount_value'] = float(request.form['discount_value'])
        offer['min_order_amount'] = float(request.form['min_order_amount'])
        offer['max_discount'] = float(request.form['max_discount'])
        offer['valid_from'] = datetime.strptime(request.form['valid_from'], '%Y-%m-%d')
        offer['valid_until'] = datetime.strptime(request.form['valid_until'], '%Y-%m-%d')
        offer['is_active'] = request.form.get('is_active') == 'on'
        offer['max_usage'] = int(request.form['max_usage'])
        
        flash('Offer updated successfully!', 'success')
        return redirect(url_for('admin_offers'))
    
    return render_template('admin/edit_offer.html', offer=offer)

@app.route('/admin/offers/delete/<offer_id>')
@admin_required
def admin_delete_offer(offer_id):
    global offers_data
    offers_data = [offer for offer in offers_data if offer['_id'] != offer_id]
    flash('Offer deleted successfully!', 'success')
    return redirect(url_for('admin_offers'))

@app.route('/admin/upload-image', methods=['POST'])
@admin_required
def admin_upload_image():
    if 'image' not in request.files:
        return jsonify({'success': False, 'message': 'No file part'}), 400
    file = request.files['image']
    if file.filename == '':
        return jsonify({'success': False, 'message': 'No selected file'}), 400
    if file and allowed_file(file.filename):
        filename = secure_filename(file.filename)
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        filename = f"{timestamp}_{filename}"
        save_path = os.path.join(project_root, app.config['UPLOAD_FOLDER'], filename)
        os.makedirs(os.path.join(project_root, app.config['UPLOAD_FOLDER']), exist_ok=True)
        file.save(save_path)
        image_url = f'/static/images/uploads/{filename}'
        return jsonify({'success': True, 'image_url': image_url})
    return jsonify({'success': False, 'message': 'Invalid file type'}), 400

# Thali Components Admin Routes
@app.route('/admin/thali-components')
@admin_required
def admin_thali_components():
    return render_template('admin/thali_components.html', components=thali_components_data)

@app.route('/admin/thali-components/add', methods=['GET', 'POST'])
@admin_required
def admin_add_thali_component():
    if request.method == 'POST':
        # Handle image upload
        image_url = request.form.get('image_url', '/static/images/food-placeholder.svg')
        
        if 'component_image' in request.files:
            file = request.files['component_image']
            if file and file.filename != '' and allowed_file(file.filename):
                filename = secure_filename(file.filename)
                timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
                filename = f"{timestamp}_{filename}"
                save_path = os.path.join(project_root, app.config['UPLOAD_FOLDER'], filename)
                os.makedirs(os.path.join(project_root, app.config['UPLOAD_FOLDER']), exist_ok=True)
                file.save(save_path)
                image_url = f'/static/images/uploads/{filename}'
        
        new_component = {
            '_id': f"thali_{request.form['category'].lower()}_{len(thali_components_data) + 1}",
            'name': request.form['name'],
            'description': request.form['description'],
            'base_price': float(request.form['base_price']),
            'category': request.form['category'],
            'is_customizable_quantity': request.form.get('is_customizable_quantity') == 'on',
            'quantity_unit': request.form.get('quantity_unit') if request.form.get('is_customizable_quantity') == 'on' else None,
            'default_quantity': float(request.form.get('default_quantity', 1)) if request.form.get('is_customizable_quantity') == 'on' else 1,
            'image_url': image_url,
            'is_veg': request.form.get('is_veg') == 'on',
            'is_available': request.form.get('is_available') == 'on',
            'created_at': datetime.now()
        }
        thali_components_data.append(new_component)
        flash('Thali component added successfully!', 'success')
        return redirect(url_for('admin_thali_components'))
    
    return render_template('admin/add_thali_component.html')

@app.route('/admin/thali-components/edit/<component_id>', methods=['GET', 'POST'])
@admin_required
def admin_edit_thali_component(component_id):
    component = next((c for c in thali_components_data if c['_id'] == component_id), None)
    if not component:
        flash('Thali component not found!', 'error')
        return redirect(url_for('admin_thali_components'))
    
    if request.method == 'POST':
        # Handle image upload
        image_url = request.form.get('image_url', component.get('image_url', '/static/images/food-placeholder.svg'))
        
        if 'component_image' in request.files:
            file = request.files['component_image']
            if file and file.filename != '' and allowed_file(file.filename):
                filename = secure_filename(file.filename)
                timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
                filename = f"{timestamp}_{filename}"
                save_path = os.path.join(project_root, app.config['UPLOAD_FOLDER'], filename)
                os.makedirs(os.path.join(project_root, app.config['UPLOAD_FOLDER']), exist_ok=True)
                file.save(save_path)
                image_url = f'/static/images/uploads/{filename}'
        
        component['name'] = request.form['name']
        component['description'] = request.form['description']
        component['base_price'] = float(request.form['base_price'])
        component['category'] = request.form['category']
        component['is_customizable_quantity'] = request.form.get('is_customizable_quantity') == 'on'
        component['quantity_unit'] = request.form.get('quantity_unit') if request.form.get('is_customizable_quantity') == 'on' else None
        component['default_quantity'] = float(request.form.get('default_quantity', 1)) if request.form.get('is_customizable_quantity') == 'on' else 1
        component['image_url'] = image_url
        component['is_veg'] = request.form.get('is_veg') == 'on'
        component['is_available'] = request.form.get('is_available') == 'on'
        
        flash('Thali component updated successfully!', 'success')
        return redirect(url_for('admin_thali_components'))
    
    return render_template('admin/edit_thali_component.html', component=component)

@app.route('/admin/thali-components/delete/<component_id>')
@admin_required
def admin_delete_thali_component(component_id):
    global thali_components_data
    thali_components_data = [c for c in thali_components_data if c['_id'] != component_id]
    flash('Thali component deleted successfully!', 'success')
    return redirect(url_for('admin_thali_components'))

@app.route('/api/thali-components')
def api_thali_components():
    """API endpoint to get available thali components"""
    available_components = [c for c in thali_components_data if c.get('is_available', True)]
    return jsonify(available_components)

# Serve project static files via a simple route (works even when static_folder=None)
@app.route('/static/<path:filename>')
def static(filename):
    static_dir = os.path.join(project_root, 'static')
    return send_from_directory(static_dir, filename)

# User Profile Routes
@app.route('/profile')
def profile():
    # Get current user (in real app, would get from session)
    user_id = session.get('user_id', 'user123')  # Default to demo user
    user = next((user for user in users_data if user['_id'] == user_id), None)
    
    if not user:
        flash('User not found!', 'error')
        return redirect(url_for('index'))
    
    meal_type = request.args.get('meal_type', 'lunch')
    theme = 'orange' if meal_type == 'lunch' else 'dark'
    
    return render_template('profile.html', user=user, meal_type=meal_type, theme=theme)

@app.route('/profile/edit', methods=['GET', 'POST'])
def edit_profile():
    user_id = session.get('user_id', 'user123')
    user = next((user for user in users_data if user['_id'] == user_id), None)
    
    if not user:
        flash('User not found!', 'error')
        return redirect(url_for('index'))
    
    if request.method == 'POST':
        # Update user information
        user['name'] = request.form['name']
        user['email'] = request.form['email']
        user['phone'] = request.form['phone']
        
        flash('Profile updated successfully!', 'success')
        return redirect(url_for('profile'))
    
    meal_type = request.args.get('meal_type', 'lunch')
    theme = 'orange' if meal_type == 'lunch' else 'dark'
    
    return render_template('edit_profile.html', user=user, meal_type=meal_type, theme=theme)

@app.route('/profile/preferences', methods=['GET', 'POST'])
def profile_preferences():
    user_id = session.get('user_id', 'user123')
    user = next((user for user in users_data if user['_id'] == user_id), None)
    
    if not user:
        flash('User not found!', 'error')
        return redirect(url_for('index'))
    
    if request.method == 'POST':
        # Update preferences
        user['preferences']['veg'] = request.form.get('veg') == 'on'
        user['preferences']['favorite_cuisines'] = request.form.getlist('favorite_cuisines')
        user['preferences']['allergies'] = request.form.get('allergies', '').split(',') if request.form.get('allergies') else []
        
        flash('Preferences updated successfully!', 'success')
        return redirect(url_for('profile'))
    
    meal_type = request.args.get('meal_type', 'lunch')
    theme = 'orange' if meal_type == 'lunch' else 'dark'
    
    return render_template('profile_preferences.html', user=user, meal_type=meal_type, theme=theme)

@app.route('/profile/addresses', methods=['GET', 'POST'])
def profile_addresses():
    user_id = session.get('user_id', 'user123')
    user = next((user for user in users_data if user['_id'] == user_id), None)
    
    if not user:
        flash('User not found!', 'error')
        return redirect(url_for('index'))
    
    if request.method == 'POST':
        # Add new address
        new_address = {
            'type': request.form['address_type'],
            'address': request.form['address'],
            'is_default': request.form.get('is_default') == 'on'
        }
        
        # If this is set as default, unset others
        if new_address['is_default']:
            for addr in user['addresses']:
                addr['is_default'] = False
        
        user['addresses'].append(new_address)
        flash('Address added successfully!', 'success')
        return redirect(url_for('profile_addresses'))
    
    meal_type = request.args.get('meal_type', 'lunch')
    theme = 'orange' if meal_type == 'lunch' else 'dark'
    
    return render_template('profile_addresses.html', user=user, meal_type=meal_type, theme=theme)

@app.route('/profile/addresses/delete/<int:address_index>')
def delete_address(address_index):
    user_id = session.get('user_id', 'user123')
    user = next((user for user in users_data if user['_id'] == user_id), None)
    
    if not user:
        flash('User not found!', 'error')
        return redirect(url_for('index'))
    
    if 0 <= address_index < len(user['addresses']):
        user['addresses'].pop(address_index)
        flash('Address deleted successfully!', 'success')
    else:
        flash('Address not found!', 'error')
    
    return redirect(url_for('profile_addresses'))

@app.route('/profile/payment')
def profile_payment():
    user_id = session.get('user_id', 'user123')
    user = next((user for user in users_data if user['_id'] == user_id), None)
    
    if not user:
        flash('User not found!', 'error')
        return redirect(url_for('index'))
    
    meal_type = request.args.get('meal_type', 'lunch')
    theme = 'orange' if meal_type == 'lunch' else 'dark'
    
    return render_template('profile_payment.html', user=user, meal_type=meal_type, theme=theme)

if __name__ == "__main__":
    # Use explicit defaults so server binds to localhost and is visible in the browser.
    host = os.environ.get("HOST", "127.0.0.1")
    port = int(os.environ.get("PORT", 5000))
    debug = os.environ.get("FLASK_DEBUG", "1") == "1"

    print(f"Starting Flask app on http://{host}:{port} (debug={debug})")
    try:
        # Disable the reloader to avoid child-process confusion on some Windows setups.
        app.run(debug=debug, host=host, port=port, use_reloader=False)
    except Exception as e:
        print("Failed to start Flask app:", e, file=sys.stderr)
        sys.exit(1)
