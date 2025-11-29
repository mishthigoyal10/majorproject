# GlowCare Skincare OOP Project – Documentation

## 1. Class Overview

**Core product hierarchy**
- `SkincareProduct` (abstract)
  - `Cleanser`
  - `Moisturizer`
  - `Serum`
  - `Sunscreen`
  - `Toner`

**User hierarchy**
- `User` (abstract)
  - `Customer`
  - `Admin`

**Routine hierarchy**
- `Routine` (abstract)
  - `MorningRoutine`
  - `EveningRoutine`

**Other core classes**
- `Review`
- `CartItem`
- `Cart`
- `ProductRepository` (abstract)
  - `FileProductRepository`
- `RecommendationService`

This gives clear examples of **abstraction, inheritance, encapsulation, polymorphism, and composition**.

---

## 2. UML Class Diagram (Mermaid-style)

```mermaid
classDiagram
    class SkincareProduct {
        -int _id
        -string _name
        -float _price
        -string _skin_type
        -string _description
        -string _image_url
        +id
        +name
        +price
        +skin_type
        +description
        +image_url
        +category()*
        +to_dict()
    }

    SkincareProduct <|-- Cleanser
    SkincareProduct <|-- Moisturizer
    SkincareProduct <|-- Serum
    SkincareProduct <|-- Sunscreen
    SkincareProduct <|-- Toner

    class User {
        -int _id
        -string _name
        -string _email
        +id
        +name
        +email
        +role()*
    }
    User <|-- Customer
    User <|-- Admin

    class Routine {
        -string _skin_type
        +skin_type
        +routine_type()*
        +desired_categories()*
    }
    Routine <|-- MorningRoutine
    Routine <|-- EveningRoutine

    class ProductRepository {
        +list_all()*
        +find_by_id()*
        +find_by_skin_type()*
    }

    ProductRepository <|-- FileProductRepository

    class RecommendationService {
        -ProductRepository _product_repo
        +build_routine(routine)
    }

    class CartItem {
        -SkincareProduct _product
        -int _quantity
        +subtotal()
    }

    class Cart {
        -CartItem[] _items
        +add_item()
        +total_items()
        +total_price()
    }

    class Review {
        -int _product_id
        -string _username
        -int _rating
        -string _comment
        +to_dict()
    }
