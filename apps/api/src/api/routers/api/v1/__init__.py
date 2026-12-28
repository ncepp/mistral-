from fastapi import Depends, HTTPException, status
from mistralai_capabilities.apps.caller import serving_token

segment = ""


def require_caller() -> str:
    token = serving_token()
    if token is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentification requise.",
        )
    return token


dependencies = (Depends(require_caller),)
