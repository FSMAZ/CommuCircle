from pydantic import BaseModel, Field


class LatLng(BaseModel):
    lat: float
    lng: float


class RouteRequest(BaseModel):
    pickup: LatLng
    destination: LatLng
    stops: list[LatLng] = Field(default_factory=list)


class RouteResponse(BaseModel):
    coordinates: list[list[float]]
    distanceMeters: float
    durationSeconds: float
    etaIso: str
    provider: str = "osrm"


class NearestRequest(BaseModel):
    point: LatLng
    route: list[list[float]]


class NearestResponse(BaseModel):
    nearest: LatLng
    distanceMeters: float
    alongRouteMeters: float


class MatchRequest(BaseModel):
    passenger: LatLng
    route: list[list[float]]
    maxDistanceMeters: float = 800


class MatchResponse(BaseModel):
    matched: bool
    nearest: LatLng
    distanceMeters: float
    alongRouteMeters: float
    walkMinutes: float
