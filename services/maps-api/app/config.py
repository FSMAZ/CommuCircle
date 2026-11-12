from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        extra="ignore",
        env_file_encoding="utf-8",
    )

    osrm_url: str = "http://localhost:5000"
    database_url: str = (
        "postgresql://commucircle_maps:commucircle_maps@localhost:5434/commucircle_maps"
    )
    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"
    ai_provider: str = "heuristic"


settings = Settings()
