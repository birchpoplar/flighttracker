from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    opensky_client_id: str = ""
    opensky_client_secret: str = ""
    openaip_api_key: str = ""
    default_lamin: float = 42.36
    default_lomin: float = -74.77
    default_lamax: float = 43.80
    default_lomax: float = -72.79
    host: str = "0.0.0.0"
    port: int = 8000

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8"}


settings = Settings()
