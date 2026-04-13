"""
FastAPI application entry-point.

Configures:
  - Structured JSON logging to stdout
  - CORS (all origins)
  - Custom exception handlers matching the required error format
  - Graceful shutdown via lifespan context manager
"""

import json
import logging
import sys
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from starlette.responses import JSONResponse

from app.core.security import AppException
from app.db.session import engine
from app.routers import auth, projects, tasks



class _JSONFormatter(logging.Formatter):
    """Emit one JSON object per log line."""

    def format(self, record: logging.LogRecord) -> str:
        entry = {
            "timestamp": self.formatTime(record, self.datefmt),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
            "module": record.module,
            "function": record.funcName,
            "line": record.lineno,
        }
        if record.exc_info and record.exc_info[0] is not None:
            entry["exception"] = self.formatException(record.exc_info)
        return json.dumps(entry)


def _setup_logging() -> None:
    handler = logging.StreamHandler(sys.stdout)
    handler.setFormatter(_JSONFormatter())
    root = logging.getLogger()
    root.handlers.clear()
    root.addHandler(handler)
    root.setLevel(logging.INFO)
    # Quiet noisy third-party loggers
    logging.getLogger("uvicorn.access").setLevel(logging.WARNING)



@asynccontextmanager
async def lifespan(_app: FastAPI):
    _setup_logging()
    logger = logging.getLogger("taskflow")
    logger.info("TaskFlow API starting up")
    yield
    logger.info("TaskFlow API shutting down")
    await engine.dispose()



app = FastAPI(
    title="TaskFlow API",
    description="Production-grade task management REST API",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS — allow all origins as specified
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount routers
app.include_router(auth.router)
app.include_router(projects.router)
app.include_router(tasks.router)



@app.exception_handler(AppException)
async def _app_exception_handler(_request, exc: AppException):
    return JSONResponse(status_code=exc.status_code, content=exc.body)


@app.exception_handler(RequestValidationError)
async def _validation_exception_handler(_request, exc: RequestValidationError):
    fields: dict[str, str] = {}
    for error in exc.errors():
        loc_parts = [str(p) for p in error["loc"] if p != "body"]
        field_name = ".".join(loc_parts) if loc_parts else "unknown"
        fields[field_name] = error["msg"]
    return JSONResponse(
        status_code=400,
        content={"error": "validation failed", "fields": fields},
    )



@app.get("/health", tags=["Health"])
async def health_check():
    """Liveness probe."""
    return {"status": "healthy"}
