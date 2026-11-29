from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import hash_password, verify_password, create_access_token
from app.models.models import User, CandidateProfile, HRProfile, Company
from app.schemas.schemas import LoginRequest, RegisterRequest, TokenResponse
from app.services.audit_service import create_audit_log, create_notification
from app.core.dependencies import get_current_user

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/register", response_model=TokenResponse)
def register(req: RegisterRequest, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == req.email.lower()).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email address already exists"
        )
    
    hashed = hash_password(req.password)
    user = User(
        email=req.email.lower(),
        hashed_password=hashed,
        full_name=req.full_name,
        role=req.role
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    # Automatically initialize role-specific profile
    if req.role == "candidate":
        cand = CandidateProfile(
            user_id=user.id,
            college=req.college or "National Institute of Technology"
        )
        db.add(cand)
    elif req.role == "hr":
        # Link or create company if specified
        comp = None
        if req.company_name:
            comp = db.query(Company).filter(Company.name.ilike(req.company_name.strip())).first()
            if not comp:
                comp = Company(
                    name=req.company_name.strip(),
                    domain=req.official_email.split('@')[-1] if req.official_email and '@' in req.official_email else "company.com",
                    verification_status="Pending"
                )
                db.add(comp)
                db.commit()
                db.refresh(comp)
        
        hr = HRProfile(
            user_id=user.id,
            company_id=comp.id if comp else None,
            official_email=req.official_email or req.email,
            designation="Talent Acquisition Specialist",
            is_identity_verified=False
        )
        db.add(hr)
    elif req.role == "company":
        comp = Company(
            user_id=user.id,
            name=req.company_name or req.full_name,
            domain=req.email.split('@')[-1],
            verification_status="Verified"
        )
        db.add(comp)
    
    db.commit()

    create_audit_log(
        db,
        event_type="REGISTER",
        action_description=f"New user registered with role {req.role}",
        actor_id=user.id,
        actor_email=user.email,
        entity_type="User",
        entity_id=str(user.id)
    )

    create_notification(
        db,
        user_id=user.id,
        title="Welcome to OfferTrust!",
        message="Your account has been created. Start verifying and securing your recruitment offers today.",
        category="security"
    )

    token = create_access_token({"sub": str(user.id), "email": user.email, "role": user.role})
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "email": user.email,
            "full_name": user.full_name,
            "role": user.role
        }
    }

@router.post("/login", response_model=TokenResponse)
def login(req: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == req.email.lower()).first()
    if not user or not verify_password(req.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email address or password"
        )
    
    token = create_access_token({"sub": str(user.id), "email": user.email, "role": user.role})
    
    create_audit_log(
        db,
        event_type="LOGIN",
        action_description=f"User logged in successfully from role {user.role}",
        actor_id=user.id,
        actor_email=user.email,
        entity_type="User",
        entity_id=str(user.id)
    )

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "email": user.email,
            "full_name": user.full_name,
            "role": user.role
        }
    }

@router.get("/me")
def get_me(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile_data = {}
    if current_user.role == "candidate" and current_user.candidate_profile:
        profile_data = {
            "candidate_id": current_user.candidate_profile.id,
            "college": current_user.candidate_profile.college,
            "degree": current_user.candidate_profile.degree,
            "phone": current_user.candidate_profile.phone
        }
    elif current_user.role == "hr" and current_user.hr_profile:
        profile_data = {
            "hr_id": current_user.hr_profile.id,
            "company_name": current_user.hr_profile.company.name if current_user.hr_profile.company else None,
            "designation": current_user.hr_profile.designation,
            "is_identity_verified": current_user.hr_profile.is_identity_verified
        }
    elif current_user.role == "company" and current_user.company_profile:
        profile_data = {
            "company_id": current_user.company_profile.id,
            "company_name": current_user.company_profile.name,
            "domain": current_user.company_profile.domain,
            "verification_status": current_user.company_profile.verification_status
        }
        
    return {
        "id": current_user.id,
        "email": current_user.email,
        "full_name": current_user.full_name,
        "role": current_user.role,
        "profile": profile_data
    }
