extends Node
signal pet_updated(snapshot: Dictionary)
signal behavior_changed(action: String)
const STATE_SCRIPT = preload("res://pet/pet_state.gd")
const NEEDS_SCRIPT = preload("res://pet/pet_needs_system.gd")
const BEHAVIOR_SCRIPT = preload("res://pet/pet_behavior_agent.gd")
const INTERACTION_SCRIPT = preload("res://pet/pet_interaction_agent.gd")
const TIME_SCRIPT = preload("res://pet/pet_time_system.gd")
const CONFIG_PATH := "res://data/pet/pet_config.json"
const SAVE_PATH := "user://pet_companion_save.json"
const TEMP_PATH := "user://pet_companion_save.tmp"
var state: Variant
var config: Dictionary = {}
var needs_system: Variant
var behavior_agent: Variant
var interaction_agent: Variant
var time_system: Variant
var _decision_elapsed := 0.0
var _save_elapsed := 0.0
var _initialized := false

func initialize() -> void:
	if _initialized: return
	_initialized = true
	config = _load_config()
	state = STATE_SCRIPT.new()
	state.display_name = str(config.get("display_name", "Tom"))
	needs_system = NEEDS_SCRIPT.new()
	behavior_agent = BEHAVIOR_SCRIPT.new()
	interaction_agent = INTERACTION_SCRIPT.new()
	time_system = TIME_SCRIPT.new()
	_load_save()
	var now := int(Time.get_unix_time_from_system())
	var offline_seconds := time_system.get_offline_seconds(state.last_interaction_unix, now, float(config.get("max_offline_hours", 8.0)))
	if offline_seconds > 0.0: needs_system.advance(state, offline_seconds, config, true)
	state.last_interaction_unix = now
	_update_behavior()
	save_game()
	pet_updated.emit(state.to_dictionary())

func _process(delta: float) -> void:
	if not _initialized: return
	needs_system.advance(state, delta, config)
	_decision_elapsed += delta
	_save_elapsed += delta
	if _decision_elapsed >= float(config.get("decision_interval_seconds", 2.0)):
		_decision_elapsed = 0.0
		_update_behavior()
		pet_updated.emit(state.to_dictionary())
	if _save_elapsed >= float(config.get("autosave_interval_seconds", 30.0)):
		_save_elapsed = 0.0
		save_game()

func interact(action: String) -> bool:
	if not _initialized or not interaction_agent.apply_interaction(state, action): return false
	_update_behavior()
	pet_updated.emit(state.to_dictionary())
	save_game()
	return true

func get_snapshot() -> Dictionary:
	return state.to_dictionary() if state != null else {}

func save_game() -> bool:
	if state == null: return false
	var payload := {"save_version": int(config.get("save_version", 1)), "saved_at_unix": int(Time.get_unix_time_from_system()), "pet": state.to_dictionary()}
	var file := FileAccess.open(TEMP_PATH, FileAccess.WRITE)
	if file == null:
		push_warning("Could not open pet save temporary file.")
		return false
	file.store_string(JSON.stringify(payload, "\t"))
	file.flush()
	var write_error := file.get_error()
	file.close()
	if write_error != OK:
		push_warning("Could not write pet save temporary file.")
		return false
	var temp_absolute := ProjectSettings.globalize_path(TEMP_PATH)
	var save_absolute := ProjectSettings.globalize_path(SAVE_PATH)
	if FileAccess.file_exists(SAVE_PATH):
		var remove_error := DirAccess.remove_absolute(save_absolute)
		if remove_error != OK:
			push_warning("Could not replace previous pet save.")
			return false
	var rename_error := DirAccess.rename_absolute(temp_absolute, save_absolute)
	if rename_error != OK:
		push_warning("Could not finalize pet save.")
		return false
	return true

func _load_config() -> Dictionary:
	if not FileAccess.file_exists(CONFIG_PATH): return {}
	var file := FileAccess.open(CONFIG_PATH, FileAccess.READ)
	if file == null: return {}
	var parsed: Variant = JSON.parse_string(file.get_as_text())
	file.close()
	return parsed if parsed is Dictionary else {}

func _load_save() -> void:
	if not FileAccess.file_exists(SAVE_PATH): return
	var file := FileAccess.open(SAVE_PATH, FileAccess.READ)
	if file == null: return
	var parsed: Variant = JSON.parse_string(file.get_as_text())
	file.close()
	if not parsed is Dictionary:
		push_warning("Pet save is invalid; starting with default companion state.")
		return
	var pet_data: Variant = parsed.get("pet", {})
	if pet_data is Dictionary: state.set_from_dictionary(pet_data)
	state.last_interaction_unix = int(parsed.get("saved_at_unix", state.last_interaction_unix))

func _update_behavior() -> void:
	var next_action := behavior_agent.decide(state, config)
	if state.current_action == next_action: return
	state.current_action = next_action
	behavior_changed.emit(next_action)

func _notification(what: int) -> void:
	if what == NOTIFICATION_APPLICATION_PAUSED or what == NOTIFICATION_WM_CLOSE_REQUEST:
		save_game()
