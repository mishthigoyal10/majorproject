from abc import ABC, abstractmethod
import json
import os

from .product import Cleanser, Moisturizer, Serum, Sunscreen, Toner, SkincareProduct


class ProductRepository(ABC):
    """
    Abstract repository to demonstrate abstraction + polymorphism.
    """

    @abstractmethod
    def list_all(self) -> list[SkincareProduct]:
        pass

    @abstractmethod
    def find_by_id(self, product_id: int):
        pass

    @abstractmethod
    def find_by_skin_type(self, skin_type: str) -> list[SkincareProduct]:
        pass


class FileProductRepository(ProductRepository):
    """
    Implements file-based persistence using JSON.
    """

    def __init__(self, file_path: str):
        self._file_path = file_path
        self._products = self._load_products()

    def _load_products(self) -> list[SkincareProduct]:
        if not os.path.exists(self._file_path):
            return []

        with open(self._file_path, "r", encoding="utf-8") as f:
            data = json.load(f)

        products = []
        for item in data:
            p_type = item.get("type", "").lower()
            cls = {
                "cleanser": Cleanser,
                "moisturizer": Moisturizer,
                "serum": Serum,
                "sunscreen": Sunscreen,
                "toner": Toner
            }.get(p_type, SkincareProduct)  # fallback (should not really happen)

            if cls is SkincareProduct:
                # skip unknown types to keep it simple
                continue

            product = cls(
                product_id=item["id"],
                name=item["name"],
                price=item["price"],
                skin_type=item["skin_type"],
                description=item["description"],
                image_url=item["image_url"]
            )
            products.append(product)
        return products

    def list_all(self) -> list[SkincareProduct]:
        return self._products

    def find_by_id(self, product_id: int):
        for p in self._products:
            if p.id == product_id:
                return p
        return None

    def find_by_skin_type(self, skin_type: str) -> list[SkincareProduct]:
        skin_type = skin_type.lower()
        return [p for p in self._products if p.skin_type.lower() == skin_type or p.skin_type.lower() == "all"]
