class Review:
    """
    Simple review class for a product.
    Demonstrates encapsulation and composition (user + product).
    """

    def __init__(self, product_id, username, rating, comment):
        self._product_id = product_id
        self._username = username
        self._rating = rating
        self._comment = comment

    @property
    def product_id(self):
        return self._product_id

    @property
    def username(self):
        return self._username

    @property
    def rating(self):
        return self._rating

    @property
    def comment(self):
        return self._comment

    def to_dict(self):
        return {
            "product_id": self.product_id,
            "username": self.username,
            "rating": self.rating,
            "comment": self.comment
        }
