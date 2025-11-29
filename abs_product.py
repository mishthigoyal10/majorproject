from abc import ABC, abstractmethod

class AbstractProduct(ABC):

    @abstractmethod
    def get_price(self):
        pass

    @abstractmethod
    def get_name(self):
        pass
