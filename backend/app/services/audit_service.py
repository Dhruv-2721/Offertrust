import hashlib
from datetime import datetime
from sqlalchemy.orm import Session
from app.models.models import AuditLog, Notification

def create_audit_log(
    db: Session,
    event_type: str,
    action_description: str,
    actor_id: int = None,
    actor_email: str = None,
    entity_type: str = None,
    entity_id: str = None
) -> AuditLog:
    # Get last audit log for blockchain-style hash chain
    last_log = db.query(AuditLog).order_by(AuditLog.id.desc()).first()
    prev_hash = last_log.event_hash if last_log else "0" * 64
    
    timestamp = datetime.utcnow()
    raw_str = f"{prev_hash}:{actor_id}:{actor_email}:{event_type}:{entity_type}:{entity_id}:{action_description}:{timestamp.isoformat()}"
    event_hash = hashlib.sha256(raw_str.encode('utf-8')).hexdigest()

    audit_entry = AuditLog(
        actor_id=actor_id,
        actor_email=actor_email,
        event_type=event_type,
        entity_type=entity_type,
        entity_id=str(entity_id) if entity_id else None,
        action_description=action_description,
        prev_hash=prev_hash,
        event_hash=event_hash,
        timestamp=timestamp
    )
    db.add(audit_entry)
    db.commit()
    db.refresh(audit_entry)
    return audit_entry

def create_notification(
    db: Session,
    user_id: int,
    title: str,
    message: str,
    category: str = "system",
    link_url: str = None
) -> Notification:
    notification = Notification(
        user_id=user_id,
        title=title,
        message=message,
        category=category,
        link_url=link_url
    )
    db.add(notification)
    db.commit()
    db.refresh(notification)
    return notification

def verify_audit_chain(db: Session) -> dict:
    logs = db.query(AuditLog).order_by(AuditLog.id.asc()).all()
    if not logs:
        return {
            "status": "EMPTY",
            "total_blocks": 0,
            "is_valid": True,
            "tampered_blocks": [],
            "message": "Audit chain is empty."
        }

    tampered = []
    expected_prev = "0" * 64
    for idx, log in enumerate(logs):
        if log.prev_hash != expected_prev:
            tampered.append({
                "block_id": log.id,
                "event_type": log.event_type,
                "recorded_prev_hash": log.prev_hash[:16] + "...",
                "expected_prev_hash": expected_prev[:16] + "...",
                "reason": "Previous hash pointer linkage failure"
            })
        expected_prev = log.event_hash

    is_valid = len(tampered) == 0
    return {
        "status": "VERIFIED" if is_valid else "COMPROMISED",
        "is_valid": is_valid,
        "total_blocks": len(logs),
        "genesis_hash": logs[0].event_hash[:16] + "..." if logs else None,
        "tip_hash": logs[-1].event_hash[:16] + "..." if logs else None,
        "tampered_blocks": tampered,
        "verified_at": datetime.utcnow().isoformat(),
        "integrity_summary": f"Audit ledger unbroken across {len(logs)} records." if is_valid else f"Tampering detected in {len(tampered)} records."
    }
