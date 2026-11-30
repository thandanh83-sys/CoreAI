extends RefCounted
func advance(state: Variant, elapsed_seconds: float, config: Dictionary, offline: bool = false) -> void:
	if elapsed_seconds <= 0.0: return
	var rates: Dictionary = config.get("decay_per_hour", {})
	var multiplier := float(config.get("offline_decay_multiplier", 0.45)) if offline else 1.0
	var hours := elapsed_seconds / 3600.0
	state.hunger = _reduce(state.hunger, float(rates.get("hunger", 10.0)) * hours * multiplier)
	state.energy = _reduce(state.energy, float(rates.get("energy", 7.0)) * hours * multiplier)
	state.hygiene = _reduce(state.hygiene, float(rates.get("hygiene", 5.0)) * hours * multiplier)
	state.fun = _reduce(state.fun, float(rates.get("fun", 9.0)) * hours * multiplier)
	state.affection = _reduce(state.affection, float(rates.get("affection", 3.0)) * hours * multiplier)

func _reduce(value: float, amount: float) -> float:
	return clampf(value - maxf(0.0, amount), 0.0, 100.0)
