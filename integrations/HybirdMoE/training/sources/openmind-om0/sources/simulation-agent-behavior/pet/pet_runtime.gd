extends Node
signal pet_updated(snapshot: Dictionary)
signal behavior_changed(action: String)
const COORDINATOR_SCRIPT = preload("res://pet/pet_agent_coordinator.gd")
var coordinator: Node

func _ready() -> void:
	coordinator = COORDINATOR_SCRIPT.new()
	add_child(coordinator)
	coordinator.pet_updated.connect(func(snapshot: Dictionary) -> void: pet_updated.emit(snapshot))
	coordinator.behavior_changed.connect(func(action: String) -> void: behavior_changed.emit(action))
	coordinator.initialize()

func interact(action: String) -> bool:
	return coordinator.interact(action) if is_instance_valid(coordinator) else false

func get_snapshot() -> Dictionary:
	return coordinator.get_snapshot() if is_instance_valid(coordinator) else {}
