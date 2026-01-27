# Tefeen Service - Online Food Delivery Platform

A modern food delivery website with separate themes for lunch and dinner, featuring Indian cuisine from various regions.

## Features

### 🕐 Time-Based Themes
- **Lunch (10 AM - 3 PM)**: Orange morning theme with fresh, sunny look
- **Dinner (6 PM - 11 PM)**: Dark night theme with stars and moon effects

### 🍽️ Food Categories
- South Indian, Gujarati, Punjabi, Bihari, Marathi, Bengali, Rajasthani, Kashmiri, North Indian
- Vegetarian and Non-Vegetarian options
- Responsive grid layout (1 item on mobile, 2 on tablet, 3-4 on desktop)

### 🛒 Shopping Features
- Real-time search functionality
- Advanced filtering by cuisine type and dietary preferences
- Shopping cart with localStorage persistence
- Order tracking system

### 📱 Responsive Design
- Mobile-first approach
- Adaptive layouts for all screen sizes
- Touch-friendly interface

## Technology Stack

- **Backend**: Python Flask
- **Database**: MongoDB
- **Frontend**: HTML5, CSS3, JavaScript
- **Styling**: Custom CSS with theme-based design

## Installation & Setup

### Prerequisites
- Python 3.7+
- MongoDB
- pip (Python package manager)

### 1. Clone the Repository
```bash
git clone <repository-url>
cd "Tefeen Service"
```

### 2. Install Dependencies
```bash
pip install -r requirements.txt
```

### 3. Start MongoDB
Make sure MongoDB is running on your system:
```bash
# On Windows
net start MongoDB

# On macOS/Linux
sudo systemctl start mongod
```

### 4. Initialize Database
```bash
python init_db.py
```

### 5. Run the Application
```bash
python app.py
```

The application will be available at `http://localhost:5000`

## Usage

### Navigation
- **Lunch**: Visit `/lunch` or click the sun icon
- **Dinner**: Visit `/dinner` or click the moon icon
- **Orders**: Click "Orders" in the bottom navigation

### Features Usage

#### Search & Filter
1. Use the search bar to find specific food items
2. Select meal type from the dropdown (South Indian, Punjabi, etc.)
3. Choose Veg/Non-Veg preference
4. Results update automatically

#### Shopping Cart
1. Click "Add to Cart" on any food item
2. View cart by clicking the cart icon
3. Adjust quantities or remove items
4. Proceed to checkout

#### Order Tracking
1. Place an order to see it in the Orders page
2. Track status: Preparing → On the way → Delivered
3. View estimated delivery time

#### Profile Management
1. Click on profile photo to access menu
2. Edit profile information
3. Manage food preferences
4. View order history

## Project Structure

```
Tefeen Service/
├── app.py                 # Flask application
├── init_db.py            # Database initialization
├── requirements.txt      # Python dependencies
├── templates/
│   ├── index.html        # Main page template
│   └── orders.html       # Orders page template
└── static/
    ├── css/
    │   ├── style.css     # Main styles
    │   ├── orange_theme.css  # Lunch theme
    │   └── dark_theme.css    # Dinner theme
    ├── js/
    │   └── main.js       # JavaScript functionality
    └── images/           # Food images
```

## API Endpoints

- `GET /` - Home page (auto-detects lunch/dinner time)
- `GET /lunch` - Lunch page with orange theme
- `GET /dinner` - Dinner page with dark theme
- `GET /search` - Search food items
- `GET /orders` - View orders
- `POST /api/add_to_cart` - Add item to cart
- `POST /api/place_order` - Place new order

## Customization

### Adding New Food Items
Edit `init_db.py` and add items to the `lunch_items` or `dinner_items` arrays, then run:
```bash
python init_db.py
```

### Modifying Themes
- Edit `static/css/orange_theme.css` for lunch theme
- Edit `static/css/dark_theme.css` for dinner theme
- Modify `static/css/style.css` for base styles

### Adding New Cuisine Types
1. Update the meal types dropdown in `templates/index.html`
2. Add new cuisine options to the filter functionality
3. Update the database initialization script

## Browser Support

- Chrome 60+
- Firefox 55+
- Safari 12+
- Edge 79+

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For support or questions, please contact the development team.

---

**Tefeen Service** - Bringing authentic Indian flavors to your doorstep! 🍛
# tefeen-servies
