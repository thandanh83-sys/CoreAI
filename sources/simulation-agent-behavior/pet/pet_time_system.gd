extends RefCounted
func get_offline_seconds(last_seen_unix: int, now_unix: int, max_offline_hours: float) -> float:
	if last_seen_unix <= 0 or now_unix <= last_seen_unix: return 0.0
	return minf(float(now_unix - last_seen_unix), maxf(0.0, max_offline_hours) * 3600.0)
