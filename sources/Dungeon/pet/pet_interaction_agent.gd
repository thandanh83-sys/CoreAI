extends RefCounted
func apply_interaction(state: Variant, action: String) -> bool:
	match action:
		"tap":
			state.add_need("affection", 5.0)
			state.add_need("fun", 2.0)
		"pet":
			state.add_need("affection", 9.0)
			state.add_need("fun", 4.0)
		"play":
			state.add_need("fun", 14.0)
			state.add_need("energy", -4.0)
			state.add_need("affection", 2.0)
		"feed":
			state.add_need("hunger", 24.0)
		"bath":
			state.add_need("hygiene", 30.0)
			state.add_need("fun", 2.0)
		"sleep":
			state.add_need("energy", 26.0)
		_:
			return false
	state.last_interaction_unix = int(Time.get_unix_time_from_system())
	return true
