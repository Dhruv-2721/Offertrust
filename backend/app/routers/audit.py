from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.dependencies import get_current_user, require_role
from app.models.models import User, AuditLog, Notification
from app.services.audit_service import verify_audit_chain

router = APIRouter(tags=["Audit & Notifications"])

@router.get("/audit/verify")
def verify_audit_trail_integrity(
    current_user: User = Depends(require_role(["admin"])),
    db: Session = Depends(get_db)
):
    """
    Cryptographic verification of the SHA-256 tamper-evident hash chain.
    Traverses from genesis record to current tip.
    """
    return verify_audit_chain(db)

@router.get("/audit/logs")
def get_audit_logs(
    limit: int = 100,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(AuditLog)
    if current_user.role != "admin":
        query = query.filter(AuditLog.actor_id == current_user.id)
    
    logs = query.order_by(AuditLog.id.desc()).limit(limit).all()
    results = []
    for l in logs:
        results.append({
            "id": l.id,
            "actor_id": l.actor_id,
            "actor_email": l.actor_email or "System",
            "event_type": l.event_type,
            "entity_type": l.entity_type,
            "entity_id": l.entity_id,
            "action_description": l.action_description,
            "prev_hash": l.prev_hash[:16] + "..." if l.prev_hash else "GENESIS",
            "event_hash": l.event_hash[:16] + "...",
            "timestamp": l.timestamp.strftime("%Y-%m-%d %H:%M:%S") if l.timestamp else None
        })
    return results

@router.get("/notifications")
def get_user_notifications(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    notes = db.query(Notification).filter(
        Notification.user_id == current_user.id
    ).order_by(Notification.id.desc()).limit(30).all()
    
    results = []
    for n in notes:
        results.append({
            "id": n.id,
            "title": n.title,
            "message": n.message,
            "category": n.category,
            "link_url": n.link_url,
            "is_read": n.is_read,
            "created_at": n.created_at.strftime("%b %d, %H:%M") if n.created_at else None
        })
    return results

@router.patch("/notifications/{note_id}/read")
def mark_notification_read(note_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    note = db.query(Notification).filter(
        Notification.id == note_id,
        Notification.user_id == current_user.id
    ).first()
    if note:
        note.is_read = True
        db.commit()
    return {"status": "success"}

@router.patch("/notifications/read-all")
def mark_all_notifications_read(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.query(Notification).filter(
        Notification.user_id == current_user.id,
        Notification.is_read == False
    ).update({"is_read": True})
    db.commit()
    return {"status": "success"}
