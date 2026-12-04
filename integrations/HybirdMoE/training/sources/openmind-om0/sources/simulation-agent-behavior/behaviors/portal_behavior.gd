extends Node2D

var label_text := "Cổng"
var next_level_id := ""
var required_flags: Array = []
var required_lore: Array = []
var requires_all_enemies_defeated := false
var locked_message := "Cánh cổng đang bị khóa."
var enemies_remaining := 0
var _pulse := 0.0


func setup(data: Dictionary) -> void:
    label_text = str(data.get("label", "Cổng"))
    next_level_id = str(data.get("next_level_id", ""))
    required_flags = data.get("required_flags", []) if data.get("required_flags", []) is Array else []
    required_lore = data.get("required_lore", []) if data.get("required_lore", []) is Array else []
    requires_all_enemies_defeated = bool(data.get("requires_all_enemies_defeated", false))
    locked_message = str(data.get("locked_message", "Cổng vẫn đang bị phong ấn."))


func _process(delta: float) -> void:
    _pulse += delta
    queue_redraw()


func set_enemies_remaining(value: int) -> void:
    enemies_remaining = maxi(0, value)
    queue_redraw()


func is_unlocked(flags: Array, enemies_left: int, unlocked_lore: Array = []) -> bool:
    for required_flag in required_flags:
        if required_flag not in flags:
            return false
    for lore_id in required_lore:
        if lore_id not in unlocked_lore:
            return false
    if requires_all_enemies_defeated and enemies_left > 0:
        return false
    return true


func get_prompt(flags: Array, enemies_left: int, unlocked_lore: Array = []) -> String:
    return "Nhấn E: " + label_text if is_unlocked(flags, enemies_left, unlocked_lore) else locked_message


func _draw() -> void:
    var unlocked := is_unlocked(SaveSystem.get_quest_flags(), enemies_remaining, SaveSystem.get_unlocked_lore())
    var pulse := 0.5 + 0.5 * sin(_pulse * 2.0)
    var frame_color := Color("#d9c17e") if unlocked else Color("#68717b")
    draw_rect(Rect2(-30, -54, 60, 108), Color("#1a222b"))
    draw_rect(Rect2(-30, -54, 60, 108), frame_color, false, 4.0)
    draw_rect(Rect2(-21, -45, 42, 90), Color(0.18, 0.32, 0.34, 0.35 + pulse * 0.2))
    draw_arc(Vector2.ZERO, 24.0, PI, TAU, 24, frame_color, 2.0)
    draw_circle(Vector2(0, 0), 6.0, frame_color)
    if unlocked:
        draw_circle(Vector2(0, -64), 4.0 + pulse * 2.0, Color(0.95, 0.82, 0.5, 0.8))
