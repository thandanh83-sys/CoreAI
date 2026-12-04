extends Node

signal state_changed(previous_state: int, current_state: int)
signal health_changed(current: int, maximum: int)
signal experience_changed(current: int, required: int, level: int)
signal player_level_changed(level: int)
signal level_completed
signal player_defeated

enum State {
    MAIN_MENU,
    PLAYING,
    PAUSED,
    GAME_OVER,
    COMPLETED
}

var current_state: State = State.MAIN_MENU
var current_level_id := ""
var current_level: Dictionary = {}
var player_level := 1
var player_experience := 0
var experience_to_next_level := 100
var player_max_health := 100
var player_health := 100
var currency := 0
var screen_shake_enabled := true

var world_size := Vector2(1280.0, 720.0)
var player_movement_bounds := Rect2(72.0, 72.0, 1136.0, 560.0)
var world_camera_settings: Dictionary = {
    "follow_player": true,
    "position_smoothing_enabled": true,
    "position_smoothing_speed": 6.0,
    "zoom": [1.0, 1.0]
}


func _ready() -> void:
    var progress: Dictionary = SaveSystem.get_progress()
    player_level = maxi(1, int(progress.get("level", 1)))
    player_experience = maxi(0, int(progress.get("experience", 0)))
    player_max_health = maxi(1, int(progress.get("max_health", 100)))
    currency = maxi(0, int(progress.get("currency", 0)))
    experience_to_next_level = 100 + (player_level - 1) * 25


func configure_world(
    next_world_size: Vector2,
    next_player_bounds: Rect2,
    next_camera_settings: Dictionary
) -> void:
    world_size = Vector2(maxf(1.0, next_world_size.x), maxf(1.0, next_world_size.y))
    player_movement_bounds = next_player_bounds
    world_camera_settings = next_camera_settings.duplicate(true)


func get_camera_settings() -> Dictionary:
    return world_camera_settings.duplicate(true)


func clamp_player_position(position: Vector2) -> Vector2:
    return Vector2(
        clampf(position.x, player_movement_bounds.position.x, player_movement_bounds.end.x),
        clampf(position.y, player_movement_bounds.position.y, player_movement_bounds.end.y)
    )


func start_level(level_id: String) -> bool:
    var level_data := ContentRegistry.get_level(level_id)
    if level_data.is_empty():
        push_error("Unknown level ID: %s" % level_id)
        return false

    current_level_id = level_id
    current_level = level_data
    player_health = player_max_health
    change_state(State.PLAYING)
    health_changed.emit(player_health, player_max_health)
    experience_changed.emit(player_experience, experience_to_next_level, player_level)
    return true


func change_state(next_state: State) -> void:
    if current_state == next_state:
        return
    var previous_state := current_state
    current_state = next_state
    state_changed.emit(previous_state, current_state)


func is_playing() -> bool:
    return current_state == State.PLAYING


func pause_game() -> void:
    if current_state == State.PLAYING:
        change_state(State.PAUSED)


func resume_game() -> void:
    if current_state == State.PAUSED:
        change_state(State.PLAYING)


func damage_player(amount: int) -> void:
    if not is_playing() or amount <= 0:
        return
    var players := get_tree().get_nodes_in_group("player")
    if not players.is_empty() and players[0].has_method("receive_damage"):
        players[0].receive_damage(amount)
    else:
        apply_player_damage(amount)


func apply_player_damage(amount: int) -> void:
    if not is_playing() or amount <= 0:
        return
    player_health = maxi(0, player_health - amount)
    health_changed.emit(player_health, player_max_health)
    if player_health == 0:
        change_state(State.GAME_OVER)
        player_defeated.emit()


func heal_player(amount: int) -> void:
    if amount <= 0:
        return
    player_health = mini(player_max_health, player_health + amount)
    health_changed.emit(player_health, player_max_health)


func add_currency(amount: int) -> void:
    if amount <= 0:
        return
    currency += amount
    SaveSystem.add_currency(amount)


func add_experience(amount: int) -> void:
    if amount <= 0:
        return

    player_experience += amount
    var previous_level := player_level
    while player_experience >= experience_to_next_level:
        player_experience -= experience_to_next_level
        player_level += 1
        player_max_health += 10
        player_health = player_max_health
        experience_to_next_level = 100 + (player_level - 1) * 25
        health_changed.emit(player_health, player_max_health)

    experience_changed.emit(player_experience, experience_to_next_level, player_level)
    if player_level != previous_level:
        player_level_changed.emit(player_level)
    SaveSystem.save_progress(player_level, player_experience, player_max_health)


func complete_level() -> void:
    if not is_playing():
        return
    change_state(State.COMPLETED)
    level_completed.emit()
