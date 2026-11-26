"""
config.py
=========
Central configuration and canonical path definitions for ChanakyaLink / The Daily Dispatch.
Guarantees reliable path resolution regardless of working directory.
"""

import os
from pathlib import Path

# Project root directory (absolute canonical path)
PROJECT_ROOT = Path(__file__).resolve().parent

# Core directories
STORAGE_DIR = PROJECT_ROOT / "storage"
SERVICES_DIR = PROJECT_ROOT / "services"
ENGINE_DIR = PROJECT_ROOT / "engine"
FRONTEND_DIR = PROJECT_ROOT / "frontend"

# Canonical database path
DB_PATH = PROJECT_ROOT / "chanakyalink.db"

# Ensure database directory exists if placed in a subfolder
DB_PATH.parent.mkdir(parents=True, exist_ok=True)
