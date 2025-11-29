from abc import ABC, abstractmethod


class Routine(ABC):
    """
    Abstract skincare routine.
    """

    def __init__(self, skin_type: str):
        self._skin_type = skin_type

    @property
    def skin_type(self):
        return self._skin_type

    @abstractmethod
    def routine_type(self) -> str:
        pass

    @abstractmethod
    def desired_categories(self) -> list:
        """
        Example: ["Cleanser", "Serum", "Moisturizer", "Sunscreen"]
        """
        pass


class MorningRoutine(Routine):
    def routine_type(self) -> str:
        return "morning"

    def desired_categories(self) -> list:
        return ["Cleanser", "Serum", "Moisturizer", "Sunscreen"]


class EveningRoutine(Routine):
    def routine_type(self) -> str:
        return "evening"

    def desired_categories(self) -> list:
        return ["Cleanser", "Toner", "Serum", "Moisturizer"]
