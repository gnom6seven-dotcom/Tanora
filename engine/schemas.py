from datetime import date
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

from .crops import CROPS


class Input(BaseModel):
    model_config = ConfigDict(allow_inf_nan=False, str_strip_whitespace=True)


class Grain(Input):
    wet_weight_kg: float = Field(gt=0, le=1e9)
    start_moisture_min: float = Field(gt=0, lt=100)
    start_moisture_max: float = Field(gt=0, lt=100)
    spread_thickness_cm: float = Field(default=5, gt=0, le=100)

    @property
    def midpoint(self):
        return (self.start_moisture_min + self.start_moisture_max)/2

    @model_validator(mode="after")
    def ordered(self):
        if self.start_moisture_max < self.start_moisture_min:
            raise ValueError("Maximum moisture must be at least the minimum")
        return self


class Site(Input):
    crop_id: Literal[tuple(CROPS)] = "corn"  # every crop in crops.py
    lat: float = Field(ge=-90, le=90)
    lon: float = Field(ge=-180, le=180)
    location_name: str = Field(min_length=1, max_length=120)
    start_date: date = Field(ge=date(1940,1,1), le=date(2100,1,1))
    dryer_fee_per_kg: float = Field(ge=0, le=1e8)
    wet_buyer_price_per_kg: float = Field(ge=0, le=1e8)
    target_dry_price_per_kg: float = Field(ge=0, le=1e8)

    @model_validator(mode="before")
    @classmethod
    def defaults(cls, data):
        if not isinstance(data, dict):
            return data
        data = data.copy()
        key = data.get("crop_id", "corn")
        if isinstance(key, str) and key in CROPS:
            crop = CROPS[key]
            data.setdefault("dryer_fee_per_kg", crop.default_dryer_fee_per_kg)
            data.setdefault("wet_buyer_price_per_kg", crop.default_wet_price_per_kg)
            data.setdefault("target_dry_price_per_kg", crop.default_dry_price_per_kg)
            if "wet_weight_kg" in cls.model_fields:
                data.setdefault("start_moisture_min", crop.default_moisture_min)
                data.setdefault("start_moisture_max", crop.default_moisture_max)
        return data


class Batch(Site, Grain):
    pass


class Farmer(Grain):
    farmer_name: str = Field(min_length=1, max_length=100)


class Coop(Site):
    dryer_slots_72h: int = Field(default=2, ge=0, le=6)
    batches: list[Farmer] = Field(min_length=1, max_length=100)


class EstimateRequest(Input):
    crop_id: Literal[tuple(CROPS)] = "corn"
    lat: float = Field(ge=-90, le=90)
    lon: float = Field(ge=-180, le=180)
    start_date: date = Field(ge=date(1940,1,1), le=date(2100,1,1))
