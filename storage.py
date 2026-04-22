import os
import shutil
from pathlib import Path
from fastapi import UploadFile, HTTPException
import cloudinary
import cloudinary.uploader

# Cloudinary configuration
# Replace with actual credentials in production or set as env variables
cloudinary.config(
    cloud_name=os.getenv("CLOUDINARY_CLOUD_NAME", "your_cloud_name"),
    api_key=os.getenv("CLOUDINARY_API_KEY", "your_api_key"),
    api_secret=os.getenv("CLOUDINARY_API_SECRET", "your_api_secret"),
    secure=True
)

UPLOAD_DIR = Path("static/uploads")
# Ensure the upload directory exists
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

def upload_image_local(file: UploadFile) -> str:
    """Save the uploaded file locally and return its URL."""
    try:
        file_location = UPLOAD_DIR / file.filename
        with open(file_location, "wb+") as file_object:
            shutil.copyfileobj(file.file, file_object)
        
        # In a real app, this route would be mounted via StaticFiles
        return f"/static/uploads/{file.filename}"
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to copy file to local storage: {str(e)}")

def upload_image_cloudinary(file: UploadFile) -> str:
    """Upload the file to Cloudinary and return the secure URL."""
    try:
        # Uploading file over network stream
        result = cloudinary.uploader.upload(file.file)
        return result.get("secure_url")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Cloudinary upload failed: {str(e)}")
