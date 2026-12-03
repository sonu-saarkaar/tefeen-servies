from typing import TYPE_CHECKING
import sys
import os

if TYPE_CHECKING:
    # Stubs for the language server; these are only used for static analysis.
    from werkzeug.utils import secure_filename  # type: ignore
    from flask import Flask, render_template, request, jsonify, session, redirect, url_for, flash  # type: ignore

# --- BEGIN CHANGES: detect stdlib shadowing and restore missing imports ---
# Check for common stdlib modules that must not be shadowed by project files.
backend_dir = os.path.abspath(os.path.dirname(__file__))
project_root = os.path.abspath(os.path.join(backend_dir, '..'))
frontend_dir = os.path.join(project_root, 'frontend')
if project_root not in sys.path:
    sys.path.insert(0, project_root)

# Check only top-level import roots for files that would actually shadow stdlib modules.
shadow_candidates = []
for check_dir in (backend_dir, project_root):
    for f in ("ast.py", "ast.pyc", "pkgutil.py", "pkgutil.pyc"):
        candidate = os.path.join(check_dir, f)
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
import queue
import threading
try:
    from werkzeug.utils import secure_filename
except Exception:
    # werkzeug may not be installed; print guidance and exit
    print("werkzeug is not available in this Python environment.")
    print(f'Install dependencies with: "{sys.executable}" -m pip install -r "{os.path.join(os.path.abspath(os.path.dirname(__file__)), "requirements.txt")}"')
    sys.exit(1)

# Require Flask to be installed. Do not attempt automatic installs here.
try:
    from flask import Flask, render_template, request, jsonify, session, redirect, url_for, flash, send_from_directory, Response
except ModuleNotFoundError:
    print("Flask is not installed in this Python environment.")
    print("Install dependencies with:")
    print(f'  "{sys.executable}" -m pip install -r "{os.path.join(os.path.abspath(os.path.dirname(__file__)), "requirements.txt")}"')
    sys.exit(1)

import hmac
import base64
import urllib.request
import urllib.error
from itsdangerous import URLSafeTimedSerializer, BadSignature, SignatureExpired

from database import (
    get_db_path,
    load_all_data,
    save_all_data,
    save_home_config,
    upsert_record,
    delete_record,
    is_s3_configured,
    upload_bytes_to_s3,
    sync_project_assets_to_s3,
)


def _load_dotenv(env_path: str) -> None:
    """Load key=value pairs from a .env file into os.environ if not already set."""
    if not os.path.isfile(env_path):
        return
    try:
        with open(env_path, 'r', encoding='utf-8') as f:
            for raw_line in f:
                line = raw_line.strip()
                if not line or line.startswith('#') or '=' not in line:
                    continue
                key, value = line.split('=', 1)
                key = key.strip()
                value = value.strip()
                if len(value) >= 2 and ((value[0] == value[-1] == '"') or (value[0] == value[-1] == "'")):
                    value = value[1:-1]
                if key:
                    os.environ.setdefault(key, value)
    except Exception as exc:
        print(f"Warning: failed to read .env file: {exc}", file=sys.stderr)


_load_dotenv(os.path.join(backend_dir, '.env'))
_load_dotenv(os.path.join(project_root, '.env'))

from werkzeug.middleware.proxy_fix import ProxyFix

# Create Flask app with explicit instance/template folders and disable automatic static route
# (static_folder=None prevents Flask from adding the automatic static URL rule that triggers Werkzeug's ast code path)
app = Flask(
    __name__,
    instance_path=backend_dir,
    static_folder=None,
    template_folder=os.path.join(frontend_dir, 'templates'),
)
app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1, x_host=1, x_prefix=1)
app.secret_key = os.environ.get('FLASK_SECRET_KEY') or os.urandom(32).hex()
app.config['MAX_CONTENT_LENGTH'] = int(os.environ.get('MAX_UPLOAD_MB', '16')) * 1024 * 1024
app.config['SESSION_COOKIE_HTTPONLY'] = True
app.config['SESSION_COOKIE_SAMESITE'] = 'Lax'
app.config['PERMANENT_SESSION_LIFETIME'] = timedelta(hours=12)

# Admin credentials (must be configured via .env / environment variables)
ADMIN_USERNAME = os.environ.get('ADMIN_USERNAME', '').strip()
ADMIN_PASSWORD = os.environ.get('ADMIN_PASSWORD', '')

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
        "show_on_home": True,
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
        "show_on_home": True,
        "usage_count": 0,
        "max_usage": 500
    }
]

home_screen_config = {
    "meal_mode_override": "auto",  # "auto" | "lunch" | "dinner"
    "default_home_mode": "meal",   # "meal" | "thali" | "antykitch"
    "instant_delivery_enabled": True,
    "offers_section_title": "Special Offers for You",
    "sections": {
        "show_header": True,
        "show_banner": True,
        "show_announcements": True,
        "show_search": True,
        "show_filters": True,
        "show_all_filter": True,
        "show_veg_filter": True,
        "show_non_veg_filter": True,
        "show_under150_filter": True,
        "show_mode_switch": True,
        "show_offers_strip": True,
        "show_thali_cta": True,
        "show_menu_grid": True,
    },
    "enabled_modes": {
        "thali": True,
        "meal": True,
        "antykitch": True,
    },
    "mode_labels": {
        "thali": "🍴 Make My Thali",
        "meal_lunch": "☀️ Lunch",
        "meal_dinner": "🌙 Dinner",
        "antykitch": "🍲 Antykitch",
    },
    "theme_colors": {
        "lunch": {
            "popsheet_bg": "#FF924C",
            "popsheet_text": "#FFFFFF",
            "primary": "#FF6B35",
            "secondary": "#F7931E",
            "banner_bg": "#FF7A3D",
            "gradient_start": "#FF9A56",
            "gradient_mid": "#FFAD56",
            "gradient_end": "#FFC947",
            "card_bg": "#FFFFFF",
            "nav_bg": "#FFFFFF",
        },
        "dinner": {
            "popsheet_bg": "#1A1A2E",
            "popsheet_text": "#FFFFFF",
            "primary": "#6366F1",
            "secondary": "#8B5CF6",
            "banner_bg": "#26345A",
            "gradient_start": "#1A1A2E",
            "gradient_mid": "#16213E",
            "gradient_end": "#0F3460",
            "card_bg": "#1E2746",
            "nav_bg": "#12182E",
        },
    },
    "visible_categories": [
        "thali", "bihari", "biryani-rice", "punjabi",
        "north-indian", "south-indian", "gujarati"
    ],
    "banners": {
        "lunch": {
            "pill": "LUNCH SPECIAL",
            "title": "Tefeen Service",
            "subtitle": "Fresh Home-Style Indian Meals",
            "hours": "12:00 PM - 2:00 PM",
            "cta_text": "Order Now",
            "poster_url": "/static/images/lunch-banner.svg",
        },
        "dinner": {
            "pill": "DINNER SPECIAL",
            "title": "Tefeen Service",
            "subtitle": "Premium Indian Cuisine Delivered Fresh",
            "hours": "8:00 PM - 10:00 PM",
            "cta_text": "Order Now",
            "poster_url": "/static/images/dinner-banner.svg",
        },
    },
    "announcements": [
        {
            "id": "ann_1",
            "icon": "🍽️",
            "text": "Lunch Delivery: 12:00 PM - 2:00 PM | Dinner Delivery: 8:00 PM - 10:00 PM",
            "is_active": True,
        },
        {
            "id": "ann_2",
            "icon": "⚡",
            "text": "Instant Delivery Available - Get your food in 30 minutes!",
            "is_active": True,
        },
        {
            "id": "ann_3",
            "icon": "🎉",
            "text": "New User? Get 20% off on your first order with code WELCOME20",
            "is_active": True,
        },
    ],
    "updated_at": datetime.now(),
}


def _store_uploaded_image(file_storage, folder="menus"):
    """Upload image to S3 bucket when configured; otherwise save to local uploads folder."""
    filename = secure_filename(file_storage.filename)
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    stamped = f"{timestamp}_{filename}"
    raw_bytes = file_storage.read()
    s3_url = upload_bytes_to_s3(
        data=raw_bytes,
        filename=stamped,
        folder=folder,
        content_type=getattr(file_storage, "mimetype", None),
        use_unique_name=False,
    )
    if s3_url:
        return s3_url
    upload_dir = os.path.join(frontend_dir, "static", "images", "uploads")
    os.makedirs(upload_dir, exist_ok=True)
    save_path = os.path.join(upload_dir, stamped)
    with open(save_path, "wb") as f:
        f.write(raw_bytes)
    return f"/static/images/uploads/{stamped}"

_admin_subscribers = []
_admin_subscribers_lock = threading.Lock()


def _broadcast_admin_event(event_type, payload=None):
    """Push a real-time SSE event to all connected admin dashboard/order clients."""
    message = {
        "type": event_type,
        "timestamp": datetime.now().isoformat(),
        "payload": _serialize_doc(payload or {}),
    }
    encoded = f"event: {event_type}\ndata: {json.dumps(message)}\n\n"
    with _admin_subscribers_lock:
        dead = []
        for q in _admin_subscribers:
            try:
                q.put_nowait(encoded)
            except Exception:
                dead.append(q)
        for q in dead:
            _admin_subscribers.remove(q)


def _resolve_meal_type():
    """Return active meal_type respecting admin override or current hour (Lunch: 1 AM - 3 PM, Dinner: 3 PM - 1 AM)."""
    override = home_screen_config.get("meal_mode_override", "auto")
    if override in ("lunch", "dinner"):
        return override
    current_hour = datetime.now().hour
    return "lunch" if 1 <= current_hour < 15 else "dinner"


def _build_admin_snapshot():
    """Build complete real-time snapshot for Admin Dashboard & Orders."""
    total_orders = len(orders_data)
    total_users = len(users_data)
    total_food_items = len(food_items_data)
    total_revenue = sum(float(order.get("total_amount", 0)) for order in orders_data)
    preparing_orders = sum(1 for o in orders_data if o.get("status") == "preparing")
    on_the_way_orders = sum(1 for o in orders_data if o.get("status") == "on-the-way")
    delivered_orders = sum(1 for o in orders_data if o.get("status") == "delivered")
    thali_orders_count = sum(1 for o in orders_data if o.get("thali_name"))
    active_offers_count = sum(1 for o in offers_data if o.get("is_active", True))
    available_items_count = sum(1 for f in food_items_data if f.get("is_available", True))

    sorted_orders = sorted(orders_data, key=lambda x: x["created_at"], reverse=True)
    recent_orders_serialized = []
    for o in sorted_orders[:25]:
        item = _serialize_doc(o)
        item["is_thali"] = bool(o.get("thali_name"))
        recent_orders_serialized.append(item)

    food_popularity = {}
    for order in orders_data:
        for item in order.get("order_items", []):
            food_popularity[item["name"]] = food_popularity.get(item["name"], 0) + item.get("quantity", 1)
    popular_foods = sorted(food_popularity.items(), key=lambda x: x[1], reverse=True)[:5]

    return {
        "stats": {
            "total_orders": total_orders,
            "total_users": total_users,
            "total_food_items": total_food_items,
            "available_items_count": available_items_count,
            "total_revenue": total_revenue,
            "preparing_orders": preparing_orders,
            "on_the_way_orders": on_the_way_orders,
            "delivered_orders": delivered_orders,
            "thali_orders_count": thali_orders_count,
            "active_offers_count": active_offers_count,
        },
        "recent_orders": recent_orders_serialized,
        "popular_foods": [{"name": k, "quantity": v} for k, v in popular_foods],
        "home_config": _serialize_doc(home_screen_config),
        "offers": _serialize_doc(offers_data),
        "food_items": _serialize_doc(food_items_data),
        "thali_components": _serialize_doc(thali_components_data),
        "users": _serialize_doc(users_data),
        "s3_configured": is_s3_configured(),
        "resolved_meal_type": _resolve_meal_type(),
        "server_time": datetime.now().isoformat(),
    }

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

# Load persisted collections & home config from root database/ folder
DB_PATH = get_db_path(project_root)
_persisted_state = load_all_data(
    DB_PATH,
    {
        "food_items": food_items_data,
        "orders": orders_data,
        "users": users_data,
        "offers": offers_data,
        "thali_components": thali_components_data,
        "home_screen_config": home_screen_config,
    },
)
food_items_data[:] = _persisted_state["food_items"]
orders_data[:] = _persisted_state["orders"]
users_data[:] = _persisted_state["users"]
offers_data[:] = _persisted_state["offers"]
thali_components_data[:] = _persisted_state["thali_components"]
def _deep_merge_dict(base: dict, override: dict) -> dict:
    for k, v in (override or {}).items():
        if isinstance(v, dict) and isinstance(base.get(k), dict):
            _deep_merge_dict(base[k], v)
        elif v is not None:
            base[k] = v
    return base


if isinstance(_persisted_state.get("home_screen_config"), dict) and _persisted_state["home_screen_config"]:
    _deep_merge_dict(home_screen_config, _persisted_state["home_screen_config"])

if is_s3_configured():
    _s3_boot = sync_project_assets_to_s3(
        project_root=project_root,
        frontend_dir=frontend_dir,
        food_items=food_items_data,
        thali_components=thali_components_data,
        home_config=home_screen_config,
    )
    if _s3_boot.get("success") and _s3_boot.get("uploaded_count", 0) > 0:
        save_all_data(
            DB_PATH,
            {
                "food_items": food_items_data,
                "thali_components": thali_components_data,
                "home_screen_config": home_screen_config,
            },
        )

UPLOAD_FOLDER = 'static/images/uploads'
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif'}
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

def allowed_file(filename):
    return '.' in filename and \
           filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@app.after_request
def add_cors_headers(response):
    response.headers['Access-Control-Allow-Origin'] = '*'
    response.headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization'
    response.headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, OPTIONS'
    return response


@app.route('/')
def index():
    return jsonify({
        'status': 'ok',
        'message': 'Backend is running',
        'service': 'MakeMyThali Backend API',
    })


@app.route('/health')
@app.route('/api/health')
def health_check():
    return jsonify({
        'status': 'ok',
        'message': 'Backend is running',
        'service': 'MakeMyThali Backend API',
        's3_configured': is_s3_configured(),
        'food_items': len(food_items_data),
        'orders': len(orders_data),
    })

@app.route('/lunch')
def lunch():
    food_items = [item for item in food_items_data if item['meal_type'] == 'lunch' and item.get('is_available', True)]
    home_offers = [o for o in offers_data if o.get('is_active', True) and o.get('show_on_home', True)]
    return render_template('index.html', 
                         meal_type='lunch', 
                         theme='orange', 
                         food_items=food_items,
                         home_config=home_screen_config,
                         home_offers=home_offers)

@app.route('/dinner')
def dinner():
    food_items = [item for item in food_items_data if item['meal_type'] == 'dinner' and item.get('is_available', True)]
    home_offers = [o for o in offers_data if o.get('is_active', True) and o.get('show_on_home', True)]
    return render_template('index.html', 
                         meal_type='dinner', 
                         theme='dark', 
                         food_items=food_items,
                         home_config=home_screen_config,
                         home_offers=home_offers)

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
    data = request.json or {}
    delivery_type = data.get('delivery_type', 'regular')
    eta_delta = timedelta(minutes=30) if delivery_type == 'instant' else timedelta(hours=1)
    user_id = session.get('user_id', 'user123')
    user = next((u for u in users_data if u['_id'] == user_id), None)
    default_addr = ''
    if user and user.get('addresses'):
        default_addr_obj = next((a for a in user['addresses'] if a.get('is_default')), user['addresses'][0])
        default_addr = default_addr_obj.get('address', '')

    total_amount = float(data.get('total_amount', 0))
    order_data = {
        'user_id': user_id,
        'user_name': data.get('user_name', user['name'] if user else 'Guest'),
        'user_email': user['email'] if user else '',
        'user_phone': user['phone'] if user else '',
        'order_items': data.get('items', []),
        'total_amount': total_amount,
        'delivery_type': delivery_type,
        'promo_code': data.get('promo_code', ''),
        'promo_discount': float(data.get('promo_discount', 0)),
        'delivery_address': data.get('delivery_address') or default_addr,
        'payment_method': data.get('payment_method', 'Pay After Delivery'),
        'payment_status': data.get('payment_status', 'PAY_AFTER_DELIVERY'),
        'status': 'preparing',
        'meal_type': data.get('meal_type', 'lunch'),
        'source': data.get('source') or ('website' if (request.referrer and ('/cart' in request.referrer or '/lunch' in request.referrer or '/dinner' in request.referrer)) else 'app'),
        'created_at': datetime.now(),
        'estimated_delivery': datetime.now() + eta_delta
    }
    
    # Add to in-memory orders (in real app, would save to database)
    order_data['_id'] = f"order_{len(orders_data) + 1}"
    orders_data.append(order_data)
    upsert_record(DB_PATH, 'orders', order_data)
    if user:
        user['total_orders'] = user.get('total_orders', 0) + 1
        user['total_spent'] = user.get('total_spent', 0) + total_amount
        upsert_record(DB_PATH, 'users', user)

    serialized_order = _serialize_doc(order_data)
    serialized_order['is_thali'] = False
    _broadcast_admin_event('new_order', {'order': serialized_order, 'snapshot': _build_admin_snapshot()})
    
    return jsonify({'success': True, 'order_id': order_data['_id'], 'order': serialized_order})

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
    user = _get_default_user()
    default_addr = ''
    if user and user.get('addresses'):
        default_addr_obj = next((a for a in user['addresses'] if a.get('is_default')), user['addresses'][0])
        default_addr = default_addr_obj.get('address', '')

    order_data = {
        'user_id': user['_id'] if user else session.get('user_id', 'guest'),
        'user_name': data.get('user_name', user['name'] if user else 'Guest'),
        'user_email': user['email'] if user else '',
        'user_phone': user['phone'] if user else '',
        'order_items': items,
        'total_amount': total_amount,
        'status': 'preparing',
        'meal_type': meal_type,
        'thali_name': data.get('thali_name', 'Custom Thali'),
        'source': data.get('source') or ('website' if (request.referrer and '/cart' in request.referrer) else 'app'),
        'created_at': datetime.now(),
        'estimated_delivery': datetime.now() + timedelta(hours=1),
        'delivery_address': data.get('delivery_address') or default_addr
    }

    order_data['_id'] = f"order_{len(orders_data) + 1}"
    orders_data.append(order_data)
    upsert_record(DB_PATH, 'orders', order_data)
    if user:
        user['total_orders'] = user.get('total_orders', 0) + 1
        user['total_spent'] = user.get('total_spent', 0) + total_amount
        upsert_record(DB_PATH, 'users', user)

    serialized_order = _serialize_doc(order_data)
    serialized_order['is_thali'] = True
    _broadcast_admin_event('new_thali_order', {'order': serialized_order, 'snapshot': _build_admin_snapshot()})

    return jsonify({
        'success': True,
        'order_id': order_data['_id'],
        'items': items,
        'total_amount': total_amount,
        'order': serialized_order
    })

# Admin Authentication
def _get_admin_serializer() -> URLSafeTimedSerializer:
    return URLSafeTimedSerializer(app.secret_key, salt='makemythali-admin-token')


def _generate_admin_token() -> str:
    return _get_admin_serializer().dumps({'admin': True, 'username': ADMIN_USERNAME})


def _verify_admin_token(token: str, max_age: int = 86400 * 7) -> bool:
    if not token:
        return False
    try:
        data = _get_admin_serializer().loads(token, max_age=max_age)
        return bool(data and data.get('admin') is True)
    except (BadSignature, SignatureExpired):
        return False


def _is_admin_authenticated() -> bool:
    if session.get('admin_logged_in'):
        return True
    auth_header = (request.headers.get('Authorization') or '').strip()
    if auth_header.lower().startswith('bearer '):
        token = auth_header[7:].strip()
        if _verify_admin_token(token):
            return True
    header_token = (request.headers.get('X-Admin-Token') or '').strip()
    if _verify_admin_token(header_token):
        return True
    return False


def admin_required(f):
    def decorated_function(*args, **kwargs):
        if not _is_admin_authenticated():
            if request.path.startswith('/admin/api/'):
                return jsonify({'success': False, 'message': 'Admin session expired. Please login again.'}), 401
            return redirect(url_for('admin_login'))
        return f(*args, **kwargs)
    decorated_function.__name__ = f.__name__
    return decorated_function


@app.route('/admin/api/login', methods=['POST'])
def admin_api_login():
    data = request.get_json(silent=True) or {}
    username = (data.get('username') or '').strip()
    password = data.get('password') or ''
    if not ADMIN_USERNAME or not ADMIN_PASSWORD:
        return jsonify({'success': False, 'message': 'Admin credentials are not configured on server.'}), 500
    if (
        hmac.compare_digest(username.encode('utf-8'), ADMIN_USERNAME.encode('utf-8'))
        and hmac.compare_digest(password.encode('utf-8'), ADMIN_PASSWORD.encode('utf-8'))
    ):
        session.permanent = True
        session['admin_logged_in'] = True
        return jsonify({
            'success': True,
            'token': _generate_admin_token(),
            'username': ADMIN_USERNAME,
        })
    return jsonify({'success': False, 'message': 'Invalid username or password'}), 401

# Admin Routes
@app.route('/admin/login', methods=['GET', 'POST'])
def admin_login():
    if request.method == 'POST':
        username = (request.form.get('username') or '').strip()
        password = request.form.get('password') or ''

        if not ADMIN_USERNAME or not ADMIN_PASSWORD:
            flash('Admin credentials are not configured in .env', 'error')
        elif (
            hmac.compare_digest(username.encode('utf-8'), ADMIN_USERNAME.encode('utf-8'))
            and hmac.compare_digest(password.encode('utf-8'), ADMIN_PASSWORD.encode('utf-8'))
        ):
            session.permanent = True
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
    snapshot = _build_admin_snapshot()
    return render_template(
        'admin/dashboard.html',
        stats=snapshot['stats'],
        recent_orders=snapshot['recent_orders'],
        popular_foods=snapshot['popular_foods'],
        home_config=home_screen_config,
        offers=offers_data,
        food_items=food_items_data,
        resolved_meal_type=snapshot['resolved_meal_type'],
    )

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
                image_url = _store_uploaded_image(file, folder='menus')
        
        new_item = {
            '_id': f"{request.form['meal_type']}_{len(food_items_data) + 1}",
            'name': request.form['name'],
            'description': request.form['description'],
            'size': request.form['size'],
            'price': float(request.form['price']),
            'meal_type': request.form['meal_type'],
            'cuisine_type': request.form['cuisine_type'],
            'is_veg': request.form.get('is_veg') == 'on',
            'show_make_thali': request.form.get('show_make_thali') == 'on',
            'image_url': image_url,
            'is_available': request.form.get('is_available') == 'on',
            'created_at': datetime.now()
        }
        food_items_data.append(new_item)
        upsert_record(DB_PATH, 'food_items', new_item)
        _broadcast_admin_event('food_item_updated', {'snapshot': _build_admin_snapshot()})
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
                image_url = _store_uploaded_image(file, folder='menus')
        
        item['name'] = request.form['name']
        item['description'] = request.form['description']
        item['size'] = request.form['size']
        item['price'] = float(request.form['price'])
        item['meal_type'] = request.form['meal_type']
        item['cuisine_type'] = request.form['cuisine_type']
        item['is_veg'] = request.form.get('is_veg') == 'on'
        item['show_make_thali'] = request.form.get('show_make_thali') == 'on'
        item['image_url'] = image_url
        item['is_available'] = request.form.get('is_available') == 'on'
        upsert_record(DB_PATH, 'food_items', item)
        _broadcast_admin_event('food_item_updated', {'snapshot': _build_admin_snapshot()})
        
        flash('Food item updated successfully!', 'success')
        return redirect(url_for('admin_food_items'))
    
    return render_template('admin/edit_food_item.html', item=item)

@app.route('/admin/food-items/delete/<item_id>')
@admin_required
def admin_delete_food_item(item_id):
    global food_items_data
    food_items_data = [item for item in food_items_data if item['_id'] != item_id]
    delete_record(DB_PATH, 'food_items', item_id)
    _broadcast_admin_event('food_item_updated', {'snapshot': _build_admin_snapshot()})
    flash('Food item deleted successfully!', 'success')
    return redirect(url_for('admin_food_items'))

@app.route('/admin/orders')
@admin_required
def admin_orders():
    sorted_orders = sorted(orders_data, key=lambda x: x['created_at'], reverse=True)
    summary = {
        'total': len(sorted_orders),
        'preparing': sum(1 for o in sorted_orders if o.get('status') == 'preparing'),
        'on_the_way': sum(1 for o in sorted_orders if o.get('status') == 'on-the-way'),
        'delivered': sum(1 for o in sorted_orders if o.get('status') == 'delivered'),
        'thali_count': sum(1 for o in sorted_orders if o.get('thali_name')),
        'revenue': sum(float(o.get('total_amount', 0)) for o in sorted_orders),
    }
    return render_template('admin/orders.html', orders=sorted_orders, summary=summary)

@app.route('/admin/orders/<order_id>/status', methods=['POST'])
@admin_required
def admin_update_order_status(order_id):
    order = next((order for order in orders_data if order['_id'] == order_id), None)
    if order:
        order['status'] = request.form['status']
        upsert_record(DB_PATH, 'orders', order)
        _broadcast_admin_event('order_status_updated', {'order': _serialize_doc(order), 'snapshot': _build_admin_snapshot()})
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
            'show_on_home': True,
            'usage_count': 0,
            'max_usage': int(request.form['max_usage'])
        }
        offers_data.append(new_offer)
        upsert_record(DB_PATH, 'offers', new_offer)
        _broadcast_admin_event('offer_updated', {'snapshot': _build_admin_snapshot()})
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
        upsert_record(DB_PATH, 'offers', offer)
        _broadcast_admin_event('offer_updated', {'snapshot': _build_admin_snapshot()})
        flash('Offer updated successfully!', 'success')
        return redirect(url_for('admin_offers'))
    
    return render_template('admin/edit_offer.html', offer=offer)

@app.route('/admin/offers/delete/<offer_id>')
@admin_required
def admin_delete_offer(offer_id):
    global offers_data
    offers_data = [offer for offer in offers_data if offer['_id'] != offer_id]
    delete_record(DB_PATH, 'offers', offer_id)
    _broadcast_admin_event('offer_updated', {'snapshot': _build_admin_snapshot()})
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
        folder = request.form.get('folder', 'posters')
        image_url = _store_uploaded_image(file, folder=folder)
        return jsonify({'success': True, 'image_url': image_url, 's3': is_s3_configured()})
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
                image_url = _store_uploaded_image(file, folder='thali-components')
        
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
        upsert_record(DB_PATH, 'thali_components', new_component)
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
                image_url = _store_uploaded_image(file, folder='thali-components')
        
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
        upsert_record(DB_PATH, 'thali_components', component)
        
        flash('Thali component updated successfully!', 'success')
        return redirect(url_for('admin_thali_components'))
    
    return render_template('admin/edit_thali_component.html', component=component)

@app.route('/admin/thali-components/delete/<component_id>')
@admin_required
def admin_delete_thali_component(component_id):
    global thali_components_data
    thali_components_data = [c for c in thali_components_data if c['_id'] != component_id]
    delete_record(DB_PATH, 'thali_components', component_id)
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
    static_dir = os.path.join(frontend_dir, 'static')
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

def _serialize_doc(obj):
    """Recursively convert datetime instances to ISO-8601 strings for JSON APIs."""
    if isinstance(obj, datetime):
        return obj.isoformat()
    if isinstance(obj, list):
        return [_serialize_doc(item) for item in obj]
    if isinstance(obj, dict):
        return {k: _serialize_doc(v) for k, v in obj.items()}
    return obj


def _get_default_user():
    user_id = session.get('user_id', 'user123')
    return next((u for u in users_data if u['_id'] == user_id), users_data[0] if users_data else None)


@app.route('/api/menu', methods=['GET'])
def api_menu():
    """JSON endpoint returning time-aware theme, menu items, cuisines, active offers, and home_config for clients."""
    auto_meal_type = _resolve_meal_type()
    meal_type = request.args.get('meal_type', auto_meal_type)
    query = request.args.get('q', '').strip().lower()
    cuisine_type = request.args.get('cuisine_type', '').strip().lower()
    veg_filter = request.args.get('veg', '').strip().lower()

    items = [item for item in food_items_data if item.get('is_available', True)]
    if meal_type and meal_type != 'all':
        items = [item for item in items if item['meal_type'] == meal_type]
    if query:
        items = [item for item in items if query in item['name'].lower() or query in item.get('description', '').lower()]
    if cuisine_type:
        items = [item for item in items if item.get('cuisine_type', '').lower() == cuisine_type]
    if veg_filter in ('true', 'false'):
        is_veg = veg_filter == 'true'
        items = [item for item in items if item.get('is_veg') == is_veg]

    theme = 'orange' if auto_meal_type != 'dinner' else 'dark'
    active_offers = [o for o in offers_data if o.get('is_active', True)]
    return jsonify({
        'success': True,
        'meal_type': meal_type,
        'auto_meal_type': auto_meal_type,
        'theme': theme,
        'items': _serialize_doc(items),
        'offers': _serialize_doc(active_offers),
        'home_config': _serialize_doc(home_screen_config),
    })


@app.route('/api/home-config', methods=['GET'])
def api_home_config():
    """Public JSON endpoint returning current admin-controlled home screen configuration and home offers."""
    active_offers = [o for o in offers_data if o.get('is_active', True) and o.get('show_on_home', True)]
    return jsonify({
        'success': True,
        'resolved_meal_type': _resolve_meal_type(),
        'home_config': _serialize_doc(home_screen_config),
        'home_offers': _serialize_doc(active_offers),
    })


@app.route('/admin/home-control')
@admin_required
def admin_home_control():
    """Admin Home Screen Control Center."""
    return render_template(
        'admin/home_control.html',
        home_config=home_screen_config,
        offers=offers_data,
        food_items=food_items_data,
        thali_components=thali_components_data,
        resolved_meal_type=_resolve_meal_type(),
    )


@app.route('/admin/home-ui-designer')
@admin_required
def admin_home_ui_designer():
    """Interactive Home Screen UI Designer & Show/Hide Studio with Live Mobile Preview."""
    return render_template(
        'admin/home_ui_designer.html',
        home_config=home_screen_config,
        offers=offers_data,
        food_items=food_items_data,
        resolved_meal_type=_resolve_meal_type(),
    )


@app.route('/admin/api/home-config', methods=['GET', 'POST'])
@admin_required
def admin_api_home_config():
    """Get or update the home_screen_config from Admin Panel."""
    if request.method == 'GET':
        return jsonify({'success': True, 'home_config': _serialize_doc(home_screen_config)})

    data = request.json or {}
    if 'meal_mode_override' in data and data['meal_mode_override'] in ('auto', 'lunch', 'dinner'):
        home_screen_config['meal_mode_override'] = data['meal_mode_override']
    if 'default_home_mode' in data and data['default_home_mode'] in ('meal', 'thali', 'antykitch'):
        home_screen_config['default_home_mode'] = data['default_home_mode']
    if 'instant_delivery_enabled' in data:
        home_screen_config['instant_delivery_enabled'] = bool(data['instant_delivery_enabled'])
    if 'offers_section_title' in data:
        home_screen_config['offers_section_title'] = str(data['offers_section_title'])

    if isinstance(data.get('sections'), dict):
        for k, v in data['sections'].items():
            if k in home_screen_config['sections']:
                home_screen_config['sections'][k] = bool(v)

    if isinstance(data.get('enabled_modes'), dict):
        for k, v in data['enabled_modes'].items():
            if k in home_screen_config['enabled_modes']:
                home_screen_config['enabled_modes'][k] = bool(v)

    if isinstance(data.get('mode_labels'), dict):
        for k, v in data['mode_labels'].items():
            if k in home_screen_config['mode_labels'] and str(v).strip():
                home_screen_config['mode_labels'][k] = str(v).strip()

    if isinstance(data.get('theme_colors'), dict):
        for meal in ('lunch', 'dinner'):
            if isinstance(data['theme_colors'].get(meal), dict):
                for field, val in data['theme_colors'][meal].items():
                    if field in home_screen_config['theme_colors'][meal] and str(val).strip():
                        home_screen_config['theme_colors'][meal][field] = str(val).strip()

    if isinstance(data.get('visible_categories'), list):
        home_screen_config['visible_categories'] = [str(c) for c in data['visible_categories']]

    if isinstance(data.get('banners'), dict):
        for meal in ('lunch', 'dinner'):
            if isinstance(data['banners'].get(meal), dict):
                for field in ('pill', 'title', 'subtitle', 'hours', 'cta_text'):
                    if field in data['banners'][meal]:
                        home_screen_config['banners'][meal][field] = str(data['banners'][meal][field])

    if isinstance(data.get('announcements'), list):
        cleaned = []
        for idx, ann in enumerate(data['announcements']):
            if isinstance(ann, dict) and str(ann.get('text', '')).strip():
                cleaned.append({
                    'id': str(ann.get('id') or f'ann_{idx + 1}'),
                    'icon': str(ann.get('icon') or '📢'),
                    'text': str(ann.get('text')).strip(),
                    'is_active': bool(ann.get('is_active', True)),
                })
        home_screen_config['announcements'] = cleaned

    home_screen_config['updated_at'] = datetime.now()
    save_home_config(DB_PATH, home_screen_config)
    _broadcast_admin_event('home_config_updated', {'snapshot': _build_admin_snapshot()})
    return jsonify({
        'success': True,
        'home_config': _serialize_doc(home_screen_config),
        'resolved_meal_type': _resolve_meal_type(),
    })


@app.route('/admin/api/s3-status', methods=['GET'])
@admin_required
def admin_api_s3_status():
    return jsonify({'success': True, 's3_configured': is_s3_configured()})


@app.route('/admin/api/sync-s3', methods=['POST'])
@admin_required
def admin_api_sync_s3():
    """Upload all local menu images, thali component images, and posters to AWS S3."""
    res = sync_project_assets_to_s3(
        project_root=project_root,
        frontend_dir=frontend_dir,
        food_items=food_items_data,
        thali_components=thali_components_data,
        home_config=home_screen_config,
    )
    if res.get('success'):
        save_all_data(
            DB_PATH,
            {
                'food_items': food_items_data,
                'thali_components': thali_components_data,
                'home_screen_config': home_screen_config,
            },
        )
        _broadcast_admin_event('home_config_updated', {'snapshot': _build_admin_snapshot()})
    return jsonify(res), (200 if res.get('success') else 400)


@app.route('/admin/api/quick-toggle', methods=['POST'])
@admin_required
def admin_api_quick_toggle():
    """Quickly toggle food availability, offer status/home visibility, or home section flags."""
    data = request.json or {}
    target = data.get('target')
    item_id = data.get('id')
    field = data.get('field')
    value = data.get('value')

    if target == 'food_item':
        item = next((f for f in food_items_data if f['_id'] == item_id), None)
        if not item:
            return jsonify({'success': False, 'message': 'Food item not found'}), 404
        if field in ('is_available', 'is_veg', 'show_make_thali'):
            item[field] = bool(value) if value is not None else not item.get(field, True)
            upsert_record(DB_PATH, 'food_items', item)
            _broadcast_admin_event('food_item_updated', {'snapshot': _build_admin_snapshot()})
            return jsonify({'success': True, 'item': _serialize_doc(item)})

    elif target == 'offer':
        offer = next((o for o in offers_data if o['_id'] == item_id), None)
        if not offer:
            return jsonify({'success': False, 'message': 'Offer not found'}), 404
        if field in ('is_active', 'show_on_home'):
            offer[field] = bool(value) if value is not None else not offer.get(field, True)
            upsert_record(DB_PATH, 'offers', offer)
            _broadcast_admin_event('offer_updated', {'snapshot': _build_admin_snapshot()})
            return jsonify({'success': True, 'offer': _serialize_doc(offer)})

    elif target == 'thali_component':
        comp = next((c for c in thali_components_data if c['_id'] == item_id), None)
        if not comp:
            return jsonify({'success': False, 'message': 'Thali component not found'}), 404
        if field == 'is_available':
            comp['is_available'] = bool(value) if value is not None else not comp.get(field, True)
            upsert_record(DB_PATH, 'thali_components', comp)
            _broadcast_admin_event('home_config_updated', {'snapshot': _build_admin_snapshot()})
            return jsonify({'success': True, 'component': _serialize_doc(comp)})

    return jsonify({'success': False, 'message': 'Invalid toggle target or field'}), 400


@app.route('/admin/api/orders/<order_id>/status', methods=['POST'])
@admin_required
def admin_api_update_order_status(order_id):
    """JSON endpoint to update order status in real time without page reload."""
    data = request.json or {}
    new_status = data.get('status')
    if new_status not in ('preparing', 'on-the-way', 'delivered', 'cancelled'):
        return jsonify({'success': False, 'message': 'Invalid status'}), 400
    order = next((o for o in orders_data if o['_id'] == order_id), None)
    if not order:
        return jsonify({'success': False, 'message': 'Order not found'}), 404
    order['status'] = new_status
    upsert_record(DB_PATH, 'orders', order)
    serialized = _serialize_doc(order)
    serialized['is_thali'] = bool(order.get('thali_name'))
    _broadcast_admin_event('order_status_updated', {'order': serialized, 'snapshot': _build_admin_snapshot()})
    return jsonify({'success': True, 'order': serialized, 'snapshot': _build_admin_snapshot()})


@app.route('/admin/api/live-snapshot', methods=['GET'])
@admin_required
def admin_api_live_snapshot():
    """Return full real-time admin snapshot."""
    return jsonify({'success': True, **_build_admin_snapshot()})


@app.route('/admin/api/food-items', methods=['POST'])
@admin_required
def admin_api_add_food_item():
    data = request.get_json(silent=True) or {}
    name = (data.get('name') or '').strip()
    if not name:
        return jsonify({'success': False, 'message': 'Item name is required'}), 400
    try:
        price = float(data.get('price') or 0)
    except (TypeError, ValueError):
        return jsonify({'success': False, 'message': 'Valid price is required'}), 400
    new_item = {
        '_id': f"item_{int(datetime.now().timestamp() * 1000)}",
        'name': name,
        'description': (data.get('description') or '').strip() or 'Freshly prepared homestyle dish',
        'size': (data.get('size') or '').strip() or '1 portion',
        'price': price,
        'meal_type': data.get('meal_type') if data.get('meal_type') in ('lunch', 'dinner') else 'lunch',
        'cuisine_type': (data.get('cuisine_type') or 'north-indian').strip(),
        'is_veg': bool(data.get('is_veg', True)),
        'show_make_thali': bool(data.get('show_make_thali', True)),
        'image_url': (data.get('image_url') or '').strip() or '/static/images/food-placeholder.svg',
        'is_available': bool(data.get('is_available', True)),
        'created_at': datetime.now(),
    }
    food_items_data.append(new_item)
    upsert_record(DB_PATH, 'food_items', new_item)
    _broadcast_admin_event('food_item_added', {'item': _serialize_doc(new_item), 'snapshot': _build_admin_snapshot()})
    return jsonify({'success': True, 'item': _serialize_doc(new_item), 'snapshot': _build_admin_snapshot()})


@app.route('/admin/api/food-items/<item_id>', methods=['PUT', 'DELETE'])
@admin_required
def admin_api_food_item_detail(item_id):
    global food_items_data
    item = next((f for f in food_items_data if f.get('_id') == item_id), None)
    if not item:
        return jsonify({'success': False, 'message': 'Item not found'}), 404
    if request.method == 'DELETE':
        food_items_data = [f for f in food_items_data if f.get('_id') != item_id]
        delete_record(DB_PATH, 'food_items', item_id)
        _broadcast_admin_event('food_item_deleted', {'item_id': item_id, 'snapshot': _build_admin_snapshot()})
        return jsonify({'success': True, 'snapshot': _build_admin_snapshot()})

    data = request.get_json(silent=True) or {}
    if 'name' in data and str(data['name']).strip():
        item['name'] = str(data['name']).strip()
    if 'description' in data:
        item['description'] = str(data['description']).strip()
    if 'size' in data:
        item['size'] = str(data['size']).strip()
    if 'price' in data:
        item['price'] = float(data['price'])
    if 'meal_type' in data and data['meal_type'] in ('lunch', 'dinner'):
        item['meal_type'] = data['meal_type']
    if 'cuisine_type' in data:
        item['cuisine_type'] = str(data['cuisine_type']).strip()
    if 'is_veg' in data:
        item['is_veg'] = bool(data['is_veg'])
    if 'show_make_thali' in data:
        item['show_make_thali'] = bool(data['show_make_thali'])
    if 'is_available' in data:
        item['is_available'] = bool(data['is_available'])
    if 'image_url' in data and str(data['image_url']).strip():
        item['image_url'] = str(data['image_url']).strip()
    upsert_record(DB_PATH, 'food_items', item)
    _broadcast_admin_event('food_item_updated', {'item': _serialize_doc(item), 'snapshot': _build_admin_snapshot()})
    return jsonify({'success': True, 'item': _serialize_doc(item), 'snapshot': _build_admin_snapshot()})


@app.route('/admin/api/thali-components', methods=['POST'])
@admin_required
def admin_api_add_thali_component():
    data = request.get_json(silent=True) or {}
    name = (data.get('name') or '').strip()
    category = (data.get('category') or 'Sabji').strip()
    if not name:
        return jsonify({'success': False, 'message': 'Component name is required'}), 400
    is_custom = bool(data.get('is_customizable_quantity', False))
    new_comp = {
        '_id': f"thali_{category.lower()}_{int(datetime.now().timestamp() * 1000)}",
        'name': name,
        'description': (data.get('description') or '').strip() or 'Fresh thali component',
        'base_price': float(data.get('base_price') or 0),
        'category': category,
        'is_customizable_quantity': is_custom,
        'quantity_unit': (data.get('quantity_unit') or 'gm') if is_custom else None,
        'default_quantity': float(data.get('default_quantity') or 1) if is_custom else 1,
        'image_url': (data.get('image_url') or '').strip() or '/static/images/food-placeholder.svg',
        'is_veg': bool(data.get('is_veg', True)),
        'is_available': bool(data.get('is_available', True)),
        'created_at': datetime.now(),
    }
    thali_components_data.append(new_comp)
    upsert_record(DB_PATH, 'thali_components', new_comp)
    _broadcast_admin_event('thali_component_updated', {'snapshot': _build_admin_snapshot()})
    return jsonify({'success': True, 'component': _serialize_doc(new_comp), 'snapshot': _build_admin_snapshot()})


@app.route('/admin/api/thali-components/<comp_id>', methods=['PUT', 'DELETE'])
@admin_required
def admin_api_thali_component_detail(comp_id):
    global thali_components_data
    comp = next((c for c in thali_components_data if c.get('_id') == comp_id), None)
    if not comp:
        return jsonify({'success': False, 'message': 'Thali component not found'}), 404
    if request.method == 'DELETE':
        thali_components_data = [c for c in thali_components_data if c.get('_id') != comp_id]
        delete_record(DB_PATH, 'thali_components', comp_id)
        _broadcast_admin_event('thali_component_updated', {'snapshot': _build_admin_snapshot()})
        return jsonify({'success': True, 'snapshot': _build_admin_snapshot()})

    data = request.get_json(silent=True) or {}
    if 'name' in data and str(data['name']).strip():
        comp['name'] = str(data['name']).strip()
    if 'description' in data:
        comp['description'] = str(data['description']).strip()
    if 'base_price' in data:
        comp['base_price'] = float(data['base_price'])
    if 'category' in data:
        comp['category'] = str(data['category']).strip()
    if 'is_customizable_quantity' in data:
        comp['is_customizable_quantity'] = bool(data['is_customizable_quantity'])
    if 'quantity_unit' in data:
        comp['quantity_unit'] = data['quantity_unit'] if comp.get('is_customizable_quantity') else None
    if 'default_quantity' in data:
        comp['default_quantity'] = float(data['default_quantity'])
    if 'is_veg' in data:
        comp['is_veg'] = bool(data['is_veg'])
    if 'is_available' in data:
        comp['is_available'] = bool(data['is_available'])
    upsert_record(DB_PATH, 'thali_components', comp)
    _broadcast_admin_event('thali_component_updated', {'snapshot': _build_admin_snapshot()})
    return jsonify({'success': True, 'component': _serialize_doc(comp), 'snapshot': _build_admin_snapshot()})


@app.route('/admin/api/offers', methods=['POST'])
@admin_required
def admin_api_add_offer():
    data = request.get_json(silent=True) or {}
    code = (data.get('code') or '').strip().upper()
    title = (data.get('title') or '').strip()
    if not code or not title:
        return jsonify({'success': False, 'message': 'Title and promo code are required'}), 400
    try:
        discount_value = float(data.get('discount_value') or 0)
        min_order = float(data.get('min_order') or 0)
    except (TypeError, ValueError):
        return jsonify({'success': False, 'message': 'Invalid numeric value'}), 400
    new_offer = {
        '_id': f"offer_{int(datetime.now().timestamp() * 1000)}",
        'title': title,
        'description': (data.get('description') or '').strip() or title,
        'code': code,
        'discount_type': data.get('discount_type') if data.get('discount_type') in ('percentage', 'flat') else 'percentage',
        'discount_value': discount_value,
        'min_order': min_order,
        'is_active': bool(data.get('is_active', True)),
        'created_at': datetime.now(),
    }
    offers_data.append(new_offer)
    upsert_record(DB_PATH, 'offers', new_offer)
    _broadcast_admin_event('offer_added', {'offer': _serialize_doc(new_offer), 'snapshot': _build_admin_snapshot()})
    return jsonify({'success': True, 'offer': _serialize_doc(new_offer), 'snapshot': _build_admin_snapshot()})


@app.route('/admin/api/offers/<offer_id>', methods=['DELETE'])
@admin_required
def admin_api_delete_offer(offer_id):
    global offers_data
    exists = any(o.get('_id') == offer_id for o in offers_data)
    if not exists:
        return jsonify({'success': False, 'message': 'Offer not found'}), 404
    offers_data = [o for o in offers_data if o.get('_id') != offer_id]
    delete_record(DB_PATH, 'offers', offer_id)
    _broadcast_admin_event('offer_deleted', {'offer_id': offer_id, 'snapshot': _build_admin_snapshot()})
    return jsonify({'success': True, 'snapshot': _build_admin_snapshot()})


@app.route('/admin/api/live-events')
@admin_required
def admin_api_live_events():
    """Server-Sent Events stream for real-time orders, thali orders, and home config updates."""
    def event_stream():
        q = queue.Queue(maxsize=50)
        with _admin_subscribers_lock:
            _admin_subscribers.append(q)
        try:
            initial = {
                'type': 'connected',
                'timestamp': datetime.now().isoformat(),
                'payload': {'snapshot': _build_admin_snapshot()},
            }
            yield f"event: connected\ndata: {json.dumps(initial)}\n\n"
            while True:
                try:
                    msg = q.get(timeout=15)
                    yield msg
                except queue.Empty:
                    yield f": heartbeat {datetime.now().isoformat()}\n\n"
        finally:
            with _admin_subscribers_lock:
                if q in _admin_subscribers:
                    _admin_subscribers.remove(q)

    return Response(
        event_stream(),
        mimetype='text/event-stream',
        headers={
            'Cache-Control': 'no-cache',
            'X-Accel-Buffering': 'no',
            'Connection': 'keep-alive',
        },
    )


@app.route('/api/orders', methods=['GET'])
def api_orders():
    """JSON endpoint returning orders (optionally filtered by meal_type), newest first."""
    meal_type = request.args.get('meal_type', '').strip().lower()
    filtered = orders_data
    if meal_type in ('lunch', 'dinner'):
        filtered = [o for o in orders_data if o.get('meal_type') == meal_type]
    sorted_orders = sorted(filtered, key=lambda x: x['created_at'], reverse=True)
    return jsonify({'success': True, 'orders': _serialize_doc(sorted_orders)})


@app.route('/api/offers/validate', methods=['POST'])
def api_validate_offer():
    """Validate promo code against active offers and cart subtotal."""
    data = request.json or {}
    code = (data.get('code') or '').strip().upper()
    subtotal = float(data.get('subtotal', 0))
    delivery_type = data.get('delivery_type', 'regular')

    offer = next((o for o in offers_data if o.get('code', '').upper() == code and o.get('is_active', True)), None)
    if not offer:
        return jsonify({'valid': False, 'discount': 0, 'free_delivery': False, 'message': 'Invalid promo code'})

    if subtotal < float(offer.get('min_order_amount', 0)):
        return jsonify({
            'valid': False,
            'discount': 0,
            'free_delivery': False,
            'message': f"Minimum order ₹{int(offer['min_order_amount'])} required for {code}"
        })

    if code == 'FREEDEL':
        discount = 50.0 if delivery_type == 'instant' else 0.0
        return jsonify({
            'valid': True,
            'code': code,
            'discount': discount,
            'free_delivery': True,
            'message': 'Free delivery applied!'
        })

    if offer.get('discount_type') == 'percentage':
        raw_discount = subtotal * (float(offer['discount_value']) / 100.0)
        discount = min(float(offer.get('max_discount', raw_discount)), raw_discount)
        return jsonify({
            'valid': True,
            'code': code,
            'discount': round(discount, 2),
            'free_delivery': False,
            'message': f"Promo code applied! {int(offer['discount_value'])}% off (max ₹{int(offer.get('max_discount', raw_discount))})"
        })

    discount = min(float(offer.get('max_discount', offer['discount_value'])), float(offer['discount_value']))
    return jsonify({
        'valid': True,
        'code': code,
        'discount': round(discount, 2),
        'free_delivery': False,
        'message': f"Promo code {code} applied!"
    })


@app.route('/api/profile', methods=['GET', 'POST', 'PUT'])
def api_profile():
    """JSON endpoint to retrieve or update user profile details."""
    user = _get_default_user()
    if not user:
        return jsonify({'success': False, 'message': 'User not found'}), 404

    if request.method in ('POST', 'PUT'):
        data = request.json or {}
        if 'name' in data and str(data['name']).strip():
            user['name'] = str(data['name']).strip()
        if 'email' in data and str(data['email']).strip():
            user['email'] = str(data['email']).strip()
        if 'phone' in data and str(data['phone']).strip():
            user['phone'] = str(data['phone']).strip()
        upsert_record(DB_PATH, 'users', user)

    return jsonify({'success': True, 'user': _serialize_doc(user)})


@app.route('/api/profile/preferences', methods=['POST', 'PUT'])
def api_profile_preferences():
    """JSON endpoint to update user food preferences."""
    user = _get_default_user()
    if not user:
        return jsonify({'success': False, 'message': 'User not found'}), 404

    data = request.json or {}
    prefs = user.setdefault('preferences', {'veg': True, 'favorite_cuisines': [], 'allergies': []})
    if 'veg' in data:
        prefs['veg'] = bool(data['veg'])
    if 'favorite_cuisines' in data and isinstance(data['favorite_cuisines'], list):
        prefs['favorite_cuisines'] = data['favorite_cuisines']
    if 'allergies' in data:
        if isinstance(data['allergies'], list):
            prefs['allergies'] = [str(a).strip() for a in data['allergies'] if str(a).strip()]
        elif isinstance(data['allergies'], str):
            prefs['allergies'] = [a.strip() for a in data['allergies'].split(',') if a.strip()]

    upsert_record(DB_PATH, 'users', user)
    return jsonify({'success': True, 'user': _serialize_doc(user)})


@app.route('/api/profile/addresses', methods=['POST'])
def api_add_address():
    """JSON endpoint to add a delivery address."""
    user = _get_default_user()
    if not user:
        return jsonify({'success': False, 'message': 'User not found'}), 404

    data = request.json or {}
    address_text = (data.get('address') or '').strip()
    if not address_text:
        return jsonify({'success': False, 'message': 'Address cannot be empty'}), 400

    new_address = {
        'type': (data.get('type') or 'home').lower(),
        'address': address_text,
        'is_default': bool(data.get('is_default', False))
    }
    addresses = user.setdefault('addresses', [])
    if new_address['is_default'] or not addresses:
        new_address['is_default'] = True
        for addr in addresses:
            addr['is_default'] = False
    addresses.append(new_address)
    upsert_record(DB_PATH, 'users', user)
    return jsonify({'success': True, 'user': _serialize_doc(user)})


@app.route('/api/profile/addresses/<int:address_index>', methods=['DELETE'])
def api_delete_address(address_index):
    """JSON endpoint to remove a delivery address by index."""
    user = _get_default_user()
    if not user:
        return jsonify({'success': False, 'message': 'User not found'}), 404

    addresses = user.get('addresses', [])
    if 0 <= address_index < len(addresses):
        removed = addresses.pop(address_index)
        if removed.get('is_default') and addresses:
            addresses[0]['is_default'] = True
        upsert_record(DB_PATH, 'users', user)
        return jsonify({'success': True, 'user': _serialize_doc(user)})
    return jsonify({'success': False, 'message': 'Address not found'}), 404


@app.route('/api/profile/addresses/<int:address_index>/default', methods=['POST'])
def api_set_default_address(address_index):
    """JSON endpoint to mark an address as default."""
    user = _get_default_user()
    if not user:
        return jsonify({'success': False, 'message': 'User not found'}), 404

    addresses = user.get('addresses', [])
    if 0 <= address_index < len(addresses):
        for i, addr in enumerate(addresses):
            addr['is_default'] = (i == address_index)
        upsert_record(DB_PATH, 'users', user)
        return jsonify({'success': True, 'user': _serialize_doc(user)})
    return jsonify({'success': False, 'message': 'Address not found'}), 404


CASHFREE_API_VERSION = '2023-08-01'


def _cashfree_config():
    """Return active Cashfree configuration from environment variables."""
    env_mode = (os.environ.get('CASHFREE_ENV') or 'sandbox').strip().lower()
    if env_mode not in ('sandbox', 'production'):
        env_mode = 'sandbox'
    base_url = 'https://api.cashfree.com/pg' if env_mode == 'production' else 'https://sandbox.cashfree.com/pg'
    return {
        'app_id': (os.environ.get('CASHFREE_APP_ID') or '').strip(),
        'secret_key': (os.environ.get('CASHFREE_SECRET_KEY') or '').strip(),
        'webhook_secret': (os.environ.get('CASHFREE_WEBHOOK_SECRET') or '').strip(),
        'env': env_mode,
        'base_url': base_url,
        'app_base_url': (os.environ.get('APP_BASE_URL') or '').strip().rstrip('/'),
    }


def _cashfree_request(method: str, path: str, payload=None):
    """Execute a Cashfree PG REST API request using Python stdlib."""
    cfg = _cashfree_config()
    if not cfg['app_id'] or not cfg['secret_key']:
        raise RuntimeError('Cashfree credentials missing. Set CASHFREE_APP_ID and CASHFREE_SECRET_KEY in .env')

    url = f"{cfg['base_url']}{path}"
    headers = {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'x-api-version': CASHFREE_API_VERSION,
        'x-client-id': cfg['app_id'],
        'x-client-secret': cfg['secret_key'],
    }
    body = json.dumps(payload).encode('utf-8') if payload is not None else None
    req = urllib.request.Request(url, data=body, headers=headers, method=method.upper())
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            raw = resp.read().decode('utf-8')
            return json.loads(raw) if raw else {}
    except urllib.error.HTTPError as err:
        err_body = err.read().decode('utf-8', errors='replace')
        try:
            err_json = json.loads(err_body)
            msg = err_json.get('message') or err_body
        except Exception:
            msg = err_body or str(err)
        raise RuntimeError(f"Cashfree API error ({err.code}): {msg}")


def _sanitize_phone(raw_phone: str) -> str:
    """Return a 10-digit phone number string for Cashfree customer_details."""
    digits = ''.join(ch for ch in str(raw_phone or '') if ch.isdigit())
    if len(digits) >= 10:
        return digits[-10:]
    return '9999999999'


def _mark_order_paid(order: dict, cf_data: dict = None) -> None:
    """Idempotently mark an order as paid and update user stats."""
    if order.get('payment_status') == 'PAID':
        return
    order['payment_status'] = 'PAID'
    order['status'] = 'preparing'
    order['paid_at'] = datetime.now()
    if cf_data:
        order['cf_order_id'] = cf_data.get('cf_order_id') or order.get('cf_order_id')
        order['payment_method'] = cf_data.get('payment_method') or 'Cashfree'

    if not order.get('_stats_counted'):
        order['_stats_counted'] = True
        user = next((u for u in users_data if u['_id'] == order.get('user_id')), _get_default_user())
        if user:
            user['total_orders'] = user.get('total_orders', 0) + 1
            user['total_spent'] = user.get('total_spent', 0) + float(order.get('total_amount', 0))


@app.route('/api/payment/create-order', methods=['POST'])
def api_create_payment_order():
    """Create a pending order and initialize a Cashfree payment session."""
    data = request.json or {}
    items = data.get('items', [])
    total_amount = float(data.get('total_amount', 0))
    if not items or total_amount <= 0:
        return jsonify({'success': False, 'message': 'Cart is empty or total amount is invalid'}), 400

    cfg = _cashfree_config()
    if not cfg['app_id'] or not cfg['secret_key']:
        return jsonify({
            'success': False,
            'message': 'Cashfree is not configured on server. Add CASHFREE_APP_ID and CASHFREE_SECRET_KEY to .env',
        }), 500

    user = _get_default_user()
    user_id = (user or {}).get('_id', 'user123')
    delivery_type = data.get('delivery_type', 'regular')
    eta_delta = timedelta(minutes=30) if delivery_type == 'instant' else timedelta(hours=1)
    default_addr = ''
    if user and user.get('addresses'):
        default_addr_obj = next((a for a in user['addresses'] if a.get('is_default')), user['addresses'][0])
        default_addr = default_addr_obj.get('address', '')

    order_id = f"BMT_{int(datetime.now().timestamp())}_{len(orders_data) + 1}"
    request_base = cfg['app_base_url'] or request.host_url.rstrip('/')
    return_url = f"{request_base}/payment/callback?order_id={{order_id}}"

    cf_payload = {
        'order_id': order_id,
        'order_amount': round(total_amount, 2),
        'order_currency': 'INR',
        'customer_details': {
            'customer_id': str(user_id),
            'customer_name': (data.get('customer_name') or (user or {}).get('name') or 'MakeMyThali User')[:100],
            'customer_email': (data.get('customer_email') or (user or {}).get('email') or 'customer@makemythali.com'),
            'customer_phone': _sanitize_phone(data.get('customer_phone') or (user or {}).get('phone')),
        },
        'order_meta': {
            'return_url': return_url,
        },
        'order_note': f"MakeMyThali {data.get('meal_type', 'lunch')} order",
    }
    if cfg['app_base_url']:
        cf_payload['order_meta']['notify_url'] = f"{cfg['app_base_url']}/api/payment/webhook"

    try:
        cf_res = _cashfree_request('POST', '/orders', cf_payload)
    except RuntimeError as exc:
        return jsonify({'success': False, 'message': str(exc)}), 502

    payment_session_id = cf_res.get('payment_session_id')
    if not payment_session_id:
        return jsonify({'success': False, 'message': 'Cashfree did not return payment_session_id'}), 502

    order_data = {
        '_id': order_id,
        'cf_order_id': cf_res.get('cf_order_id', ''),
        'payment_session_id': payment_session_id,
        'payment_gateway': 'cashfree',
        'payment_status': 'PENDING',
        'user_id': user_id,
        'user_name': cf_payload['customer_details']['customer_name'],
        'user_email': cf_payload['customer_details']['customer_email'],
        'user_phone': cf_payload['customer_details']['customer_phone'],
        'order_items': items,
        'total_amount': round(total_amount, 2),
        'delivery_type': delivery_type,
        'promo_code': data.get('promo_code', ''),
        'promo_discount': float(data.get('promo_discount', 0)),
        'delivery_address': data.get('delivery_address') or default_addr,
        'status': 'pending_payment',
        'meal_type': data.get('meal_type', 'lunch'),
        'created_at': datetime.now(),
        'estimated_delivery': datetime.now() + eta_delta,
    }
    orders_data.append(order_data)

    checkout_url = f"{request.host_url.rstrip('/')}/payment/checkout/{order_id}"
    return jsonify({
        'success': True,
        'order_id': order_id,
        'cf_order_id': order_data['cf_order_id'],
        'payment_session_id': payment_session_id,
        'checkout_url': checkout_url,
        'cashfree_env': cfg['env'],
    })


@app.route('/payment/checkout/<order_id>', methods=['GET'])
def payment_checkout_page(order_id):
    """Serve Cashfree JS v3 hosted checkout page for mobile/web redirect."""
    order = next((o for o in orders_data if o.get('_id') == order_id), None)
    if not order or not order.get('payment_session_id'):
        return (
            "<html><body style='font-family:sans-serif;text-align:center;padding:40px;'>"
            "<h2>Order not found</h2><p>Please go back to MakeMyThali and try again.</p></body></html>",
            404,
        )
    cfg = _cashfree_config()
    mode = cfg['env']
    session_id = order['payment_session_id']
    amount = order.get('total_amount', 0)
    html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>MakeMyThali - Cashfree Payment</title>
  <script src="https://sdk.cashfree.com/js/v3/cashfree.js"></script>
  <style>
    body {{ font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #FFF7ED; color: #1F2937; margin: 0; padding: 24px; display: flex; min-height: 100vh; align-items: center; justify-content: center; }}
    .card {{ background: #FFFFFF; border-radius: 16px; padding: 28px; max-width: 400px; width: 100%; text-align: center; box-shadow: 0 10px 25px rgba(0,0,0,0.08); }}
    .amount {{ font-size: 28px; font-weight: 800; color: #EA580C; margin: 8px 0 16px; }}
    .btn {{ background: #EA580C; color: #FFFFFF; border: none; border-radius: 12px; padding: 14px 20px; font-size: 16px; font-weight: 700; width: 100%; cursor: pointer; }}
    .muted {{ font-size: 13px; color: #6B7280; margin-top: 12px; }}
  </style>
</head>
<body>
  <div class="card">
    <h2>MakeMyThali Payment</h2>
    <p>Order #{order_id}</p>
    <div class="amount">&#8377;{amount:.2f}</div>
    <button id="payBtn" class="btn" onclick="launchCheckout()">Pay Now with Cashfree</button>
    <p class="muted">Redirecting to secure Cashfree checkout...</p>
  </div>
  <script>
    const cashfree = Cashfree({{ mode: "{mode}" }});
    function launchCheckout() {{
      cashfree.checkout({{
        paymentSessionId: "{session_id}",
        redirectTarget: "_self"
      }});
    }}
    window.addEventListener("DOMContentLoaded", function() {{
      setTimeout(launchCheckout, 250);
    }});
  </script>
</body>
</html>"""
    return html


@app.route('/payment/callback', methods=['GET'])
def payment_callback():
    """Handle Cashfree return_url redirect and verify payment status."""
    order_id = (request.args.get('order_id') or '').strip()
    order = next((o for o in orders_data if o.get('_id') == order_id), None)
    status_label = 'PENDING'
    title = 'Payment Pending'
    message = 'We are confirming your payment. Please return to the MakeMyThali app.'
    accent = '#D97706'

    if order:
        try:
            cf_data = _cashfree_request('GET', f"/orders/{order_id}")
            cf_status = (cf_data.get('order_status') or '').upper()
            if cf_status == 'PAID':
                _mark_order_paid(order, cf_data)
                status_label = 'PAID'
                title = 'Payment Successful!'
                message = f'Order #{order_id} is confirmed and being prepared. You can return to the MakeMyThali app now.'
                accent = '#16A34A'
            elif cf_status in ('EXPIRED', 'TERMINATED', 'CANCELLED'):
                order['payment_status'] = 'FAILED'
                order['status'] = 'cancelled'
                status_label = 'FAILED'
                title = 'Payment Not Completed'
                message = 'The payment was cancelled or expired. Return to the MakeMyThali app to retry.'
                accent = '#DC2626'
        except Exception as exc:
            message = f'Verification error: {exc}. Return to the MakeMyThali app to check status.'

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{title}</title>
  <style>
    body {{ font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #F9FAFB; margin: 0; padding: 24px; display: flex; min-height: 100vh; align-items: center; justify-content: center; }}
    .card {{ background: #FFFFFF; border-radius: 16px; padding: 28px; max-width: 400px; width: 100%; text-align: center; box-shadow: 0 10px 25px rgba(0,0,0,0.08); }}
    .badge {{ display: inline-block; padding: 6px 14px; border-radius: 999px; font-weight: 700; font-size: 13px; color: #FFFFFF; background: {accent}; margin-bottom: 12px; }}
    h2 {{ margin: 8px 0; color: #111827; }}
    p {{ color: #4B5563; line-height: 1.5; }}
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">{status_label}</div>
    <h2>{title}</h2>
    <p>{message}</p>
  </div>
</body>
</html>"""


@app.route('/api/payment/status/<order_id>', methods=['GET'])
def api_payment_status(order_id):
    """Check and synchronize payment status for a Cashfree order."""
    order = next((o for o in orders_data if o.get('_id') == order_id), None)
    if not order:
        return jsonify({'success': False, 'message': 'Order not found'}), 404

    if order.get('payment_status') != 'PAID':
        try:
            cf_data = _cashfree_request('GET', f"/orders/{order_id}")
            cf_status = (cf_data.get('order_status') or '').upper()
            if cf_status == 'PAID':
                _mark_order_paid(order, cf_data)
            elif cf_status in ('EXPIRED', 'TERMINATED', 'CANCELLED'):
                order['payment_status'] = 'FAILED'
                order['status'] = 'cancelled'
        except Exception as exc:
            return jsonify({
                'success': True,
                'order_id': order_id,
                'payment_status': order.get('payment_status', 'PENDING'),
                'order_status': order.get('status', 'pending_payment'),
                'warning': str(exc),
                'order': _serialize_doc(order),
            })

    return jsonify({
        'success': True,
        'order_id': order_id,
        'payment_status': order.get('payment_status', 'PENDING'),
        'order_status': order.get('status', 'pending_payment'),
        'order': _serialize_doc(order),
    })


@app.route('/api/payment/webhook', methods=['POST'])
def api_payment_webhook():
    """Verify and process Cashfree payment webhooks."""
    cfg = _cashfree_config()
    raw_body = request.get_data(as_text=True) or ''
    signature = request.headers.get('x-webhook-signature', '')
    timestamp = request.headers.get('x-webhook-timestamp', '')
    secret = cfg['webhook_secret'] or cfg['secret_key']

    if signature and secret:
        signed_payload = f"{timestamp}{raw_body}".encode('utf-8')
        expected = base64.b64encode(
            hmac.new(secret.encode('utf-8'), signed_payload, hashlib.sha256).digest()
        ).decode('utf-8')
        if not hmac.compare_digest(signature, expected):
            return jsonify({'success': False, 'message': 'Invalid webhook signature'}), 401

    payload = request.get_json(silent=True) or {}
    order_info = ((payload.get('data') or {}).get('order') or {})
    order_id = order_info.get('order_id')
    if not order_id:
        return jsonify({'success': True, 'ignored': True})

    order = next((o for o in orders_data if o.get('_id') == order_id), None)
    if order:
        event_type = (payload.get('type') or '').upper()
        if event_type == 'PAYMENT_SUCCESS_WEBHOOK' or (order_info.get('order_status') or '').upper() == 'PAID':
            _mark_order_paid(order, order_info)
        elif 'FAILED' in event_type or 'DROPPED' in event_type:
            if order.get('payment_status') != 'PAID':
                order['payment_status'] = 'FAILED'

    return jsonify({'success': True})


if __name__ == "__main__":
    # In cloud/production environments (where PORT is injected), bind to 0.0.0.0 with debug disabled.
    is_cloud = "PORT" in os.environ
    host = os.environ.get("HOST", "0.0.0.0" if is_cloud else "127.0.0.1")
    port = int(os.environ.get("PORT", 5000))
    debug = os.environ.get("FLASK_DEBUG", "0" if is_cloud else "1") == "1"

    print(f"Starting Flask app on http://{host}:{port} (debug={debug})")
    try:
        # Also expose a LAN-accessible listener on 0.0.0.0:5050 for physical phones on Wi-Fi
        # (macOS AirPlay Receiver occupies *:5000, so 0.0.0.0:5050 avoids port conflicts).
        lan_port = int(os.environ.get("LAN_PORT", 5050))
        if host == "127.0.0.1" and lan_port != port:
            import threading
            from werkzeug.serving import make_server
            try:
                lan_srv = make_server("0.0.0.0", lan_port, app, threaded=True)
                threading.Thread(target=lan_srv.serve_forever, daemon=True).start()
                print(f"LAN Wi-Fi listener active on http://0.0.0.0:{lan_port}")
            except Exception as lan_err:
                print(f"LAN listener skipped: {lan_err}")

        # Disable the reloader to avoid child-process confusion on some Windows setups.
        app.run(debug=debug, host=host, port=port, use_reloader=False)
    except Exception as e:
        print("Failed to start Flask app:", e, file=sys.stderr)
        sys.exit(1)
