from abc import ABC, abstractmethod


class User(ABC):
    """
    Abstract user base class.
    """

    def __init__(self, user_id, name, email):
        self._id = user_id
        self._name = name
        self._email = email

    @property
    def id(self):
        return self._id

    @property
    def name(self):
        return self._name

    @property
    def email(self):
        return self._email

    @abstractmethod
    def role(self) -> str:
        pass


class Customer(User):
    def __init__(self, user_id, name, email, skin_type="normal"):
        super().__init__(user_id, name, email)
        self._skin_type = skin_type

    @property
    def skin_type(self):
        return self._skin_type

    def role(self) -> str:
        return "Customer"


class Admin(User):
    def role(self) -> str:
        return "Admin"
