extends RefCounted
var pet_id: String = "companion"
var display_name: String = "Tom"
var hunger: float = 82.0
var energy: float = 86.0
var hygiene: float = 88.0
var fun: float = 78.0
var affection: float = 65.0
var current_action: String = "idle"
var last_interaction_unix: int = 0

func set_from_dictionary(data: Dictionary) -> void:
	pet_id = str(data.get("pet_id", pet_id))
	display_name = str(data.get("display_name", display_name))
	hunger = _clamp_need(data.get("hunger", hunger))
	energy = _clamp_need(data.get("energy", energy))
	hygiene = _clamp_need(data.get("hygiene", hygiene))
	fun = _clamp_need(data.get("fun", fun))
	affection = _clamp_need(data.get("affection", affection))
	current_action = str(data.get("current_action", "idle"))
	last_interaction_unix = maxi(0, int(data.get("last_interaction_unix", 0)))

func to_dictionary() -> Dictionary:
	return {"pet_id": pet_id, "display_name": display_name, "hunger": hunger, "energy": energy, "hygiene": hygiene, "fun": fun, "affection": affection, "current_action": current_action, "last_interaction_unix": last_interaction_unix, "mood": get_mood()}

func add_need(need_name: String, amount: float) -> void:
	if not need_name in ["hunger", "energy", "hygiene", "fun", "affection"]:
		return
	set(need_name, _clamp_need(float(get(need_name)) + amount))

func get_mood() -> String:
	var average := (hunger + energy + hygiene + fun + affection) / 5.0
	if average >= 82.0: return "delighted"
	if average >= 65.0: return "content"
	if average >= 42.0: return "okay"
	if average >= 24.0: return "unhappy"
	return "needs_care"

func _clamp_need(value: Variant) -> float:
	return clampf(float(value), 0.0, 100.0)
