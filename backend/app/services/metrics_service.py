import time
import threading
from typing import Dict, List, Any, Optional
from collections import deque
from datetime import datetime

class PerformanceMetricsService:
    def __init__(self, max_samples: int = 1000):
        self._lock = threading.Lock()
        self.started_at = datetime.utcnow()
        self.max_samples = max_samples
        
        # General API request telemetry
        self.total_requests: int = 0
        self.status_code_counts: Dict[str, int] = {}
        self.latency_samples: deque = deque(maxlen=max_samples)
        self.endpoint_stats: Dict[str, Dict[str, Any]] = {}
        
        # Document processing telemetry
        self.doc_hashing_times: deque = deque(maxlen=500)
        self.doc_ocr_times: deque = deque(maxlen=500)
        self.doc_risk_times: deque = deque(maxlen=500)
        self.doc_total_times: deque = deque(maxlen=500)
        self.total_docs_processed: int = 0
        self.doc_processing_errors: int = 0
        
        # Error & failure telemetry
        self.recent_errors: deque = deque(maxlen=20)

    def record_request(self, method: str, path: str, status_code: int, duration_ms: float, error_detail: Optional[str] = None):
        with self._lock:
            self.total_requests += 1
            status_str = str(status_code)
            self.status_code_counts[status_str] = self.status_code_counts.get(status_str, 0) + 1
            self.latency_samples.append(duration_ms)
            
            # Group paths to avoid unbounded key explosion
            norm_path = self._normalize_path(path)
            key = f"{method} {norm_path}"
            if key not in self.endpoint_stats:
                self.endpoint_stats[key] = {
                    "count": 0,
                    "total_ms": 0.0,
                    "errors": 0,
                    "min_ms": duration_ms,
                    "max_ms": duration_ms
                }
            stat = self.endpoint_stats[key]
            stat["count"] += 1
            stat["total_ms"] += duration_ms
            stat["min_ms"] = min(stat["min_ms"], duration_ms)
            stat["max_ms"] = max(stat["max_ms"], duration_ms)
            if status_code >= 400:
                stat["errors"] += 1
                if error_detail:
                    self.recent_errors.append({
                        "timestamp": datetime.utcnow().isoformat(),
                        "category": "api_request",
                        "endpoint": key,
                        "status_code": status_code,
                        "error": str(error_detail)[:200]
                    })

    def record_document_pipeline(self, hashing_ms: float, ocr_ms: float, risk_ms: float, total_ms: float, success: bool = True, error_msg: Optional[str] = None):
        with self._lock:
            self.total_docs_processed += 1
            self.doc_hashing_times.append(hashing_ms)
            self.doc_ocr_times.append(ocr_ms)
            self.doc_risk_times.append(risk_ms)
            self.doc_total_times.append(total_ms)
            if not success:
                self.doc_processing_errors += 1
                if error_msg:
                    self.recent_errors.append({
                        "timestamp": datetime.utcnow().isoformat(),
                        "category": "document_pipeline",
                        "endpoint": "OFFER_UPLOAD_PIPELINE",
                        "status_code": 422,
                        "error": str(error_msg)[:200]
                    })

    def get_metrics_report(self) -> Dict[str, Any]:
        with self._lock:
            uptime_seconds = (datetime.utcnow() - self.started_at).total_seconds()
            
            # Latency calculations
            sorted_latencies = sorted(self.latency_samples) if self.latency_samples else []
            count = len(sorted_latencies)
            
            def percentile(p: float) -> float:
                if not count:
                    return 0.0
                idx = int(p * count)
                idx = min(idx, count - 1)
                return round(sorted_latencies[idx], 2)

            avg_latency = round(sum(sorted_latencies) / count, 2) if count else 0.0
            p50 = percentile(0.50)
            p90 = percentile(0.90)
            p95 = percentile(0.95)
            max_latency = round(sorted_latencies[-1], 2) if count else 0.0

            total_failed = sum(v for k, v in self.status_code_counts.items() if int(k) >= 400)
            error_rate = round((total_failed / self.total_requests * 100), 2) if self.total_requests else 0.0

            # Endpoint rankings
            top_endpoints = []
            for ep, stats in sorted(self.endpoint_stats.items(), key=lambda x: x[1]["count"], reverse=True)[:8]:
                ep_count = stats["count"]
                top_endpoints.append({
                    "endpoint": ep,
                    "count": ep_count,
                    "avg_ms": round(stats["total_ms"] / ep_count, 2) if ep_count else 0.0,
                    "errors": stats["errors"],
                    "error_rate": round(stats["errors"] / ep_count * 100, 1) if ep_count else 0.0,
                    "min_ms": round(stats["min_ms"], 2),
                    "max_ms": round(stats["max_ms"], 2)
                })

            def safe_avg(samples: deque) -> float:
                return round(sum(samples) / len(samples), 2) if samples else 0.0

            return {
                "summary": {
                    "total_requests": self.total_requests,
                    "total_failed": total_failed,
                    "error_rate_percent": error_rate,
                    "avg_latency_ms": avg_latency,
                    "p50_latency_ms": p50,
                    "p90_latency_ms": p90,
                    "p95_latency_ms": p95,
                    "max_latency_ms": max_latency,
                    "uptime_seconds": round(uptime_seconds, 1),
                    "active_samples": count
                },
                "status_code_distribution": dict(self.status_code_counts),
                "top_endpoints": top_endpoints,
                "document_pipeline": {
                    "total_documents_processed": self.total_docs_processed,
                    "processing_errors": self.doc_processing_errors,
                    "pipeline_success_rate": round(((self.total_docs_processed - self.doc_processing_errors) / self.total_docs_processed * 100), 1) if self.total_docs_processed else 100.0,
                    "avg_sha256_hashing_ms": safe_avg(self.doc_hashing_times),
                    "avg_ocr_extraction_ms": safe_avg(self.doc_ocr_times),
                    "avg_ai_risk_assessment_ms": safe_avg(self.doc_risk_times),
                    "avg_total_pipeline_ms": safe_avg(self.doc_total_times),
                },
                "recent_errors": list(self.recent_errors)
            }

    def _normalize_path(self, path: str) -> str:
        # Normalize dynamic path variables like /api/offers/OT-2026-000101
        import re
        p = re.sub(r'OT-\d{4}-\d+', '{offertrust_id}', path)
        p = re.sub(r'REP-\d{4}-\d+', '{report_id}', p)
        p = re.sub(r'/\d+', '/{id}', p)
        return p

# Global singleton
metrics_service = PerformanceMetricsService()
