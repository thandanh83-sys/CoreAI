extends Node2D

const ENTITY_VISUAL_FACTORY_SCRIPT := preload("res://core/entity_visual_factory.gd")

var npc_id := ""
var display_name := ""
var role := "villager"
var quest_flag := ""
var reward_experience := 0
var dialogue := ""
var already_met_dialogue := ""
var body_color := Color("#d7c39a")
var visual_config: Dictionary = {}
var _label: Label
var _sprite: AnimatedSprite2D


func setup(data: Dictionary) -> void:
    npc_id = str(data.get("id", "villager"))
    display_name = str(data.get("display_name", "Dân làng"))
    role = str(data.get("role", "villager"))
    quest_flag = str(data.get("quest_flag", ""))
    reward_experience = maxi(0, int(data.get("reward_experience", 0)))
    dialogue = str(data.get("dialogue", "Xin chào, lữ khách."))
    already_met_dialogue = str(data.get("already_met_dialogue", "Chúc bạn thượng lộ bình an."))
    body_color = Color(str(data.get("color", "#d7c39a")))
    var visual_value: Variant = data.get("visual", {})
    visual_config = visual_value.duplicate(true) if visual_value is Dictionary else {}


func _ready() -> void:
    if not visual_config.is_empty():
        var sprite_data := {"id": npc_id, "visual": visual_config}
        _sprite = ENTITY_VISUAL_FACTORY_SCRIPT.build_animated_sprite(sprite_data)
        if _sprite.sprite_frames != null and _sprite.sprite_frames.get_animation_names().size() > 0:
            _sprite.scale = Vector2.ONE * float(visual_config.get("scale", 1.0))
            add_child(_sprite)
            var idle_animation := "idle_down"
            if not _sprite.sprite_frames.has_animation(idle_animation):
                idle_animation = str(_sprite.sprite_frames.get_animation_names()[0])
            _sprite.play(idle_animation)
        else:
            _sprite = null

    _label = Label.new()
    _label.text = display_name
    _label.position = Vector2(-62, -72 if role == "smith" else -62)
    _label.size = Vector2(124, 22)
    _label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    _label.add_theme_color_override("font_color", Color("#f1e7cb"))
    _label.add_theme_color_override("font_shadow_color", Color("#18202a"))
    _label.add_theme_font_size_override("font_size", 13)
    _label.z_index = 2
    add_child(_label)
    if _sprite == null:
        queue_redraw()



func get_portrait_texture() -> Texture2D:
    if not is_instance_valid(_sprite) or _sprite.sprite_frames == null:
        return null

    var animation_name := "idle_down"
    if not _sprite.sprite_frames.has_animation(animation_name):
        var animation_names := _sprite.sprite_frames.get_animation_names()
        if animation_names.is_empty():
            return null
        animation_name = str(animation_names[0])

    if _sprite.sprite_frames.get_frame_count(animation_name) <= 0:
        return null
    return _sprite.sprite_frames.get_frame_texture(animation_name, 0)


func interact() -> Dictionary:
    var already_met := SaveSystem.has_quest_flag(quest_flag)
    if not already_met:
        SaveSystem.set_quest_flag(quest_flag)
        GameManager.add_experience(reward_experience)
    var message := already_met_dialogue if already_met and not already_met_dialogue.is_empty() else dialogue
    return {
        "title": display_name,
        "message": message,
        "quest_flag": quest_flag,
        "first_meeting": not already_met
    }


func _draw() -> void:
    if is_instance_valid(_sprite):
        return
    # Keep a visible fallback for NPC records that do not yet provide a sprite.
    draw_circle(Vector2(0, 18), 11, Color(0, 0, 0, 0.25))
    draw_rect(Rect2(-12, -14, 24, 32), body_color)
    draw_rect(Rect2(-14, -11, 28, 10), body_color.darkened(0.22))
    draw_circle(Vector2(0, -24), 10, Color("#d6b18a"))
    draw_rect(Rect2(-12, -36, 24, 5), Color("#594b3c"))
    draw_rect(Rect2(-15, -33, 30, 4), Color("#594b3c"))
    draw_line(Vector2(-7, -5), Vector2(-10, 18), Color("#272a30"), 4)
    draw_line(Vector2(7, -5), Vector2(10, 18), Color("#272a30"), 4)
    if role == "smith":
        draw_line(Vector2(15, -4), Vector2(23, 17), Color("#9aa4ad"), 4)
        draw_rect(Rect2(19, -7, 11, 7), Color("#747f8b"))
    elif role == "elder":
        draw_line(Vector2(17, -4), Vector2(19, 22), Color("#8e7957"), 3)
        draw_circle(Vector2(0, -39), 12, Color("#c8c8b8"))
