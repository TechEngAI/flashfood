from fastapi import Depends, HTTPException, status
from sqlalchemy.orm import Session
import models
from database import get_db
import auth

def verify_listing_owner(
    listing_id: int, 
    db: Session = Depends(get_db), 
    current_user: models.User = Depends(auth.get_current_user)
) -> models.FoodListing:
    """
    Dependency to check if the current user is a vendor and owns the specified listing.
    This guarantees Row-Level-Security (RLS) equivalent application logic.
    """
    # Quick check if user is a vendor
    if current_user.role != models.RoleEnum.VENDOR:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, 
            detail="Only vendors can manage listings"
        )
        
    # Find the listing
    listing = db.query(models.FoodListing).filter(models.FoodListing.id == listing_id).first()
    
    if not listing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Listing not found")
        
    # Strict matching of vendor_id to enforce authorization constraint
    if listing.vendor_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, 
            detail="You do not have permission to modify this listing"
        )
        
    return listing
