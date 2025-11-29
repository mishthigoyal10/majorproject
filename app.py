from flask import Flask, render_template, jsonify, request, redirect, url_for, session
from skincare.models.referral import ReferralSystem
from skincare.models.repository import FileProductRepository
from skincare.models.routine import MorningRoutine, EveningRoutine
from skincare.models.cart import Cart, CartItem
from skincare.services.recommendation_service import RecommendationService
import json
import os

# --------------------------------------------------
# APP SETUP
# --------------------------------------------------

app = Flask(__name__)
app.secret_key = "glowcare-secret-key"
app.config["SESSION_PERMANENT"] = False

USER_FILE = "data/users.json"

product_repo = FileProductRepository("data/products.json")
recommendation_service = RecommendationService(product_repo)
referral_system = ReferralSystem()


@app.before_request
def make_session_non_permanent():
    session.permanent = False


# --------------------------------------------------
# USER STORAGE UTILS
# --------------------------------------------------

def load_users():
    if not os.path.exists(USER_FILE):
        return []
    with open(USER_FILE, "r") as f:
        return json.load(f)


def save_users(users):
    with open(USER_FILE, "w") as f:
        json.dump(users, f, indent=2)


# --------------------------------------------------
# MAIN ROUTES
# --------------------------------------------------

@app.route("/")
def home():
    if "user" not in session:
        return redirect(url_for("login"))
    return redirect(url_for("dashboard"))


@app.route("/dashboard")
def dashboard():
    if "user" not in session:
        return redirect(url_for("login"))

    user = session["user"]
    return render_template("index.html", customer_name=user["name"])


@app.route("/profile")
def profile():
    if "user" not in session:
        return redirect(url_for("login"))

    user = session["user"]
    return render_template("profile.html", user=user)


# --------------------------------------------------
# AUTH ROUTES
# --------------------------------------------------

@app.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "POST":
        email = request.form.get("email")
        password = request.form.get("password")

        users = load_users()
        for user in users:
            if user["email"] == email and user["password"] == password:
                session["user"] = user
                return redirect(url_for("dashboard"))

        return render_template("login.html", error="Invalid email or password")

    return render_template("login.html")


@app.route("/register", methods=["GET", "POST"])
def register():
    if request.method == "POST":
        name = request.form.get("name")
        email = request.form.get("email")
        password = request.form.get("password")
        skin_type = request.form.get("skin_type")

        users = load_users()

        # Prevent duplicate email
        for user in users:
            if user["email"] == email:
                return render_template("register.html", error="Email already exists")

        # Generate referral code for new user
        referral_code = referral_system.generate_code()

        new_user = {
            "id": len(users) + 1,
            "name": name,
            "email": email,
            "password": password,
            "skin_type": skin_type,
            "referral_code": referral_code
        }

        users.append(new_user)
        save_users(users)

        session["user"] = new_user
        return redirect(url_for("dashboard"))

    return render_template("register.html")


@app.route("/logout")
def logout():
    session.clear()
    return redirect(url_for("login"))


# --------------------------------------------------
# PROFILE UPDATE ROUTE ✅ (NEW)
# --------------------------------------------------


@app.route("/api/update-profile", methods=["POST"])
def update_profile():
    if "user" not in session:
        return jsonify({"status": "error", "message": "Not logged in"})

    data = request.get_json()
    new_name = data.get("name")
    new_skin = data.get("skin")

    email = session["user"]["email"]

    users = load_users()
    updated = False

    for user in users:
        if user["email"] == email:

            # ✅ ONLY update name if given
            if new_name and new_name.strip():
                user["name"] = new_name.strip()

            # ✅ ONLY update skin if given
            if new_skin and new_skin.strip():
                user["skin_type"] = new_skin.strip().lower()

            # Update session
            session["user"] = user

            updated = True
            break

    if updated:
        save_users(users)
        return jsonify({"status": "success"})
    else:
        return jsonify({"status": "error", "message": "User not found"})



# --------------------------------------------------
# API ROUTES
# --------------------------------------------------

@app.route("/api/products", methods=["GET"])
def get_products():
    skin_type = request.args.get("skin_type")
    products = product_repo.list_all()

    if skin_type:
        products = product_repo.find_by_skin_type(skin_type)

    return jsonify([p.to_dict() for p in products])


@app.route("/api/routine", methods=["GET"])
def get_routine():
    skin_type = request.args.get("skin_type", "normal")
    routine_type = request.args.get("routine_type", "morning")

    if routine_type == "evening":
        routine = EveningRoutine(skin_type)
    else:
        routine = MorningRoutine(skin_type)

    recommended_products = recommendation_service.build_routine(routine)

    return jsonify({
        "routine_type": routine_type,
        "skin_type": skin_type,
        "steps": [p.to_dict() for p in recommended_products]
    })


@app.route("/api/cart/estimate", methods=["POST"])
def estimate_cart():
    data = request.get_json() or {}
    items_data = data.get("items", [])

    cart = Cart()
    for item in items_data:
        product = product_repo.find_by_id(item["product_id"])
        if product:
            cart.add_item(CartItem(product, item.get("quantity", 1)))

    return jsonify({
        "total_items": cart.total_items(),
        "total_price": cart.total_price()
    })


@app.route("/api/checkout", methods=["POST"])
def checkout():
    data = request.get_json() or {}
    items_data = data.get("items", [])
    referral_code = (data.get("referral_code") or "").strip()
    address = (data.get("address") or "").strip()

    if not address:
        return jsonify({
            "status": "error",
            "message": "Please enter a delivery address."
        })

    cart = Cart()
    for item in items_data:
        product = product_repo.find_by_id(item["product_id"])
        if product:
            cart.add_item(CartItem(product, item.get("quantity", 1)))

    total = cart.total_price()
    total_items = cart.total_items()
    discount = 0.0

    # Referral handling
    if referral_code:
        users = load_users()
        owner = None
        for u in users:
            if u.get("referral_code") == referral_code:
                owner = u
                break

        if owner is None:
            return jsonify({
                "status": "error",
                "message": "No referral code found or it has expired."
            })

        # Prevent self-use of own code
        if "user" in session and session["user"]["email"] == owner["email"]:
            return jsonify({
                "status": "error",
                "message": "You cannot use your own referral code."
            })

        discount = round(total * 0.15, 2)
        total = round(total - discount, 2)

        # Expire referral code for owner
        owner["referral_code"] = ""
        save_users(users)

        # Also update current session in case owner is logged in somewhere
        if "user" in session and session["user"]["email"] == owner["email"]:
            session["user"]["referral_code"] = ""

    fake_order_id = "GC-" + str(100000 + total_items * 37)

    return jsonify({
        "status": "success",
        "order_id": fake_order_id,
        "total_price": total,
        "discount_applied": discount,
        "address": address
    })


@app.route("/api/delete-account", methods=["POST"])
def delete_account():
    if "user" not in session:
        return jsonify({"status": "error", "message": "Not logged in"})

    email = session["user"]["email"]

    users = load_users()
    users = [u for u in users if u["email"] != email]
    save_users(users)

    session.clear()

    return jsonify({
        "status": "success",
        "message": "Account permanently deleted"
    })


# --------------------------------------------------
# RUN
# --------------------------------------------------

if __name__ == "__main__":
    app.run(debug=True)
