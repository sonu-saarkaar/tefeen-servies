from pymongo import MongoClient
from datetime import datetime

# MongoDB connection
client = MongoClient('mongodb://localhost:27017/')
db = client.tefeen_service

# Clear existing collections
db.food_items.drop()
db.orders.drop()
db.users.drop()

# Sample food items for lunch
lunch_items = [
    {
        "name": "Daal Kadhi",
        "description": "Best daal on platform",
        "size": "300 grams",
        "price": 120,
        "meal_type": "lunch",
        "cuisine_type": "punjabi",
        "is_veg": True,
        "image_url": "/static/images/daal-kadhi.jpg",
        "created_at": datetime.now()
    },
    {
        "name": "Rajma Chawal",
        "description": "Authentic Punjabi rajma with basmati rice",
        "size": "400 grams",
        "price": 150,
        "meal_type": "lunch",
        "cuisine_type": "punjabi",
        "is_veg": True,
        "image_url": "/static/images/rajma-chawal.jpg",
        "created_at": datetime.now()
    },
    {
        "name": "Chicken Biryani",
        "description": "Fragrant basmati rice with tender chicken",
        "size": "500 grams",
        "price": 200,
        "meal_type": "lunch",
        "cuisine_type": "north-indian",
        "is_veg": False,
        "image_url": "/static/images/chicken-biryani.jpg",
        "created_at": datetime.now()
    },
    {
        "name": "Sambar Rice",
        "description": "Traditional South Indian sambar with rice",
        "size": "350 grams",
        "price": 100,
        "meal_type": "lunch",
        "cuisine_type": "south-indian",
        "is_veg": True,
        "image_url": "/static/images/sambar-rice.jpg",
        "created_at": datetime.now()
    },
    {
        "name": "Gujarati Thali",
        "description": "Complete Gujarati meal with roti, dal, sabzi",
        "size": "600 grams",
        "price": 180,
        "meal_type": "lunch",
        "cuisine_type": "gujarati",
        "is_veg": True,
        "image_url": "/static/images/gujarati-thali.jpg",
        "created_at": datetime.now()
    },
    {
        "name": "Mutton Curry",
        "description": "Spicy mutton curry with rice",
        "size": "450 grams",
        "price": 250,
        "meal_type": "lunch",
        "cuisine_type": "bihari",
        "is_veg": False,
        "image_url": "/static/images/mutton-curry.jpg",
        "created_at": datetime.now()
    },
    {
        "name": "Misal Pav",
        "description": "Spicy Maharashtrian misal with pav",
        "size": "400 grams",
        "price": 130,
        "meal_type": "lunch",
        "cuisine_type": "marathi",
        "is_veg": True,
        "image_url": "/static/images/misal-pav.jpg",
        "created_at": datetime.now()
    },
    {
        "name": "Fish Curry Rice",
        "description": "Bengali style fish curry with steamed rice",
        "size": "450 grams",
        "price": 220,
        "meal_type": "lunch",
        "cuisine_type": "bengali",
        "is_veg": False,
        "image_url": "/static/images/fish-curry.jpg",
        "created_at": datetime.now()
    }
]

# Sample food items for dinner
dinner_items = [
    {
        "name": "Butter Chicken",
        "description": "Creamy tomato-based chicken curry",
        "size": "400 grams",
        "price": 280,
        "meal_type": "dinner",
        "cuisine_type": "punjabi",
        "is_veg": False,
        "image_url": "/static/images/butter-chicken.jpg",
        "created_at": datetime.now()
    },
    {
        "name": "Paneer Tikka Masala",
        "description": "Grilled paneer in rich tomato gravy",
        "size": "350 grams",
        "price": 200,
        "meal_type": "dinner",
        "cuisine_type": "punjabi",
        "is_veg": True,
        "image_url": "/static/images/paneer-tikka.jpg",
        "created_at": datetime.now()
    },
    {
        "name": "Hyderabadi Biryani",
        "description": "Aromatic basmati rice with marinated meat",
        "size": "500 grams",
        "price": 320,
        "meal_type": "dinner",
        "cuisine_type": "south-indian",
        "is_veg": False,
        "image_url": "/static/images/hyderabadi-biryani.jpg",
        "created_at": datetime.now()
    },
    {
        "name": "Dal Makhani",
        "description": "Rich black lentils cooked with butter and cream",
        "size": "300 grams",
        "price": 180,
        "meal_type": "dinner",
        "cuisine_type": "punjabi",
        "is_veg": True,
        "image_url": "/static/images/dal-makhani.jpg",
        "created_at": datetime.now()
    },
    {
        "name": "Tandoori Chicken",
        "description": "Marinated chicken cooked in tandoor",
        "size": "400 grams",
        "price": 300,
        "meal_type": "dinner",
        "cuisine_type": "punjabi",
        "is_veg": False,
        "image_url": "/static/images/tandoori-chicken.jpg",
        "created_at": datetime.now()
    },
    {
        "name": "Rajasthani Thali",
        "description": "Complete Rajasthani meal with dal, sabzi, roti",
        "size": "600 grams",
        "price": 220,
        "meal_type": "dinner",
        "cuisine_type": "rajasthani",
        "is_veg": True,
        "image_url": "/static/images/rajasthani-thali.jpg",
        "created_at": datetime.now()
    },
    {
        "name": "Kashmiri Rogan Josh",
        "description": "Traditional Kashmiri lamb curry",
        "size": "450 grams",
        "price": 350,
        "meal_type": "dinner",
        "cuisine_type": "kashmiri",
        "is_veg": False,
        "image_url": "/static/images/rogan-josh.jpg",
        "created_at": datetime.now()
    },
    {
        "name": "Chole Bhature",
        "description": "Spicy chickpeas with fried bread",
        "size": "400 grams",
        "price": 160,
        "meal_type": "dinner",
        "cuisine_type": "punjabi",
        "is_veg": True,
        "image_url": "/static/images/chole-bhature.jpg",
        "created_at": datetime.now()
    }
]

# Insert food items
all_items = lunch_items + dinner_items
db.food_items.insert_many(all_items)

# Sample orders
sample_orders = [
    {
        "user_id": "user123",
        "items": [
            {"name": "Daal Kadhi", "price": 120, "quantity": 1},
            {"name": "Rajma Chawal", "price": 150, "quantity": 1}
        ],
        "total_amount": 270,
        "status": "delivered",
        "meal_type": "lunch",
        "created_at": datetime.now().replace(hour=12, minute=30),
        "estimated_delivery": datetime.now().replace(hour=13, minute=30)
    },
    {
        "user_id": "user123",
        "items": [
            {"name": "Butter Chicken", "price": 280, "quantity": 1},
            {"name": "Dal Makhani", "price": 180, "quantity": 1}
        ],
        "total_amount": 460,
        "status": "on-the-way",
        "meal_type": "dinner",
        "created_at": datetime.now().replace(hour=19, minute=15),
        "estimated_delivery": datetime.now().replace(hour=20, minute=15)
    },
    {
        "user_id": "user123",
        "items": [
            {"name": "Paneer Tikka Masala", "price": 200, "quantity": 2}
        ],
        "total_amount": 400,
        "status": "preparing",
        "meal_type": "dinner",
        "created_at": datetime.now().replace(hour=20, minute=0),
        "estimated_delivery": datetime.now().replace(hour=21, minute=0)
    }
]

db.orders.insert_many(sample_orders)

# Sample user
sample_user = {
    "user_id": "user123",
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
    "created_at": datetime.now()
}

db.users.insert_one(sample_user)

print("Database initialized successfully!")
print(f"Inserted {len(all_items)} food items")
print(f"Inserted {len(sample_orders)} sample orders")
print("Inserted 1 sample user")
