from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql+psycopg2://app:app@localhost:5433/shop"
    secret_key: str = "dev-secret-change-me"
    access_token_minutes: int = 60
    cookie_name: str = "access_token"
    cookie_secure: bool = False

settings = Settings()