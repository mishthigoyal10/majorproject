from skincare.models.repository import ProductRepository
from skincare.models.routine import Routine


class RecommendationService:
    """
    Uses the repository + routine classes to build recommended routines.
    """

    def __init__(self, product_repo: ProductRepository):
        self._product_repo = product_repo

    def build_routine(self, routine: Routine):
        products = self._product_repo.find_by_skin_type(routine.skin_type)
        desired_cats = routine.desired_categories()

        # simple matching by category in desired order
        result = []
        for cat in desired_cats:
            for p in products:
                if p.category().lower() == cat.lower():
                    result.append(p)
                    break
        return result
