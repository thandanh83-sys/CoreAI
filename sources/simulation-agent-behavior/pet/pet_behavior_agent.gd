extends RefCounted
## Deterministic local utility AI; no cloud model or network dependency.
func decide(state: Variant, config: Dictionary) -> String:
	var threshold := float(config.get("decision_threshold", 48.0))
	var weights: Dictionary = config.get("behavior_weights", {})
	var candidates: Array[Dictionary] = []
	_add_candidate(candidates, "eat", state.hunger, threshold, float(weights.get("hunger", 1.2)))
	_add_candidate(candidates, "sleep", state.energy, threshold, float(weights.get("energy", 1.0)))
	_add_candidate(candidates, "bath", state.hygiene, threshold, float(weights.get("hygiene", 0.9)))
	_add_candidate(candidates, "play", state.fun, threshold, float(weights.get("fun", 1.1)))
	_add_candidate(candidates, "seek_attention", state.affection, threshold, float(weights.get("affection", 0.8)))
	if candidates.is_empty(): return "idle"
	candidates.sort_custom(func(a: Dictionary, b: Dictionary) -> bool:
		return float(a["score"]) > float(b["score"])
	)
	return str(candidates[0]["action"])

func _add_candidate(candidates: Array[Dictionary], action: String, value: float, threshold: float, weight: float) -> void:
	if value >= threshold: return
	candidates.append({"action": action, "score": (threshold - value) * maxf(0.0, weight)})
