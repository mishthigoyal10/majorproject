from abc import ABC, abstractmethod
from .abs_product import AbstractProduct


class SkincareProduct(ABC):
    """
    Abstract base class representing a generic skincare product.
    Demonstrates abstraction + encapsulation.
    """

    def __init__(self, product_id, name, price, skin_type, description, image_url):
        self._id = product_id            # encapsulated attributes
        self._name = name
        self._price = price
        self._skin_type = skin_type
        self._description = description
        self._image_url = image_url

    @property
    def id(self):
        return self._id

    @property
    def name(self):
        return self._name

    @property
    def price(self):
        return self._price

    @price.setter
    def price(self, value):
        if value < 0:
            raise ValueError("Price cannot be negative")
        self._price = value

    @property
    def skin_type(self):
        return self._skin_type

    @property
    def description(self):
        return self._description

    @property
    def image_url(self):
        return self._image_url

    @abstractmethod
    def category(self) -> str:
        """Each subclass must define its category, e.g. Cleanser, Serum."""
        pass

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "name": self.name,
            "price": self.price,
            "skin_type": self.skin_type,
            "description": self.description,
            "image_url": self.image_url,
            "category": self.category()
        }


class Cleanser(SkincareProduct):
    def category(self) -> str:
        return "Cleanser"


class Moisturizer(SkincareProduct):
    def category(self) -> str:
        return "Moisturizer"


class Serum(SkincareProduct):
    def category(self) -> str:
        return "Serum"


class Sunscreen(SkincareProduct):
    def category(self) -> str:
        return "Sunscreen"


class Toner(SkincareProduct):
    def category(self) -> str:
        return "Toner"




class Product(AbstractProduct):
    def get_display_price(self):
        return self.price


class DiscountedProduct(Product):
    def __init__(self, *args, discount=0, **kwargs):
        super().__init__(*args, **kwargs)
        self.discount = discount

    def get_display_price(self):
        return self.price - (self.price * self.discount)


# ==========================
# Polymorphism Demonstration
# ==========================

class DiscountedProduct(Product):
    def __init__(self, *args, discount=0.15, **kwargs):
        super().__init__(*args, **kwargs)
        self.discount = discount

    def get_price(self):
        # Method overriding (polymorphism)
        return self.price - (self.price * self.discount)
