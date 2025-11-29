import random
import string

class ReferralSystem:
    def __init__(self):
        self.active_codes = set()
        self.used_codes = set()

    def generate_code(self):
        while True:
            code = "".join(random.choices(string.ascii_uppercase + string.digits, k=8))
            if code not in self.active_codes and code not in self.used_codes:
                self.active_codes.add(code)
                return code

    def validate_code(self, code):
        return code in self.active_codes

    def use_code(self, code):
        if code in self.active_codes:
            self.active_codes.remove(code)
            self.used_codes.add(code)
            return True
        return False
