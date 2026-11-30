extends CharacterBody2D

const PROJECTILE_SCRIPT := preload("res://behaviors/enemy_projectile.gd")
const ENTITY_VISUAL_FACTORY_SCRIPT := preload("res://core/entity_visual_factory.gd")

signal defeated(enemy_id: String, experience_reward: int, currency_reward: int)
signal health_changed(current_health: int, maximum_health: int)
signal boss_phase_changed(phase_index: int, total_phases: int)

enum State {
    IDLE,
    CHASE,
    TELEGRAPH,
    ATTACK,
    HURT,
    DYING
}

var entity_id := ""
var entity_data: Dictionary = {}
var max_health := 30
var health := 30
var movement_speed := 55.0
var contact_damage := 8
var experience_reward := 15
var currency_reward := 0
var aggro_range := 430.0
var attack_range := 42.0
var attack_cooldown := 1.15
var telegraph_time := 0.3
var ai_profile := "melee_chaser"
var elemental_affinity := "neutral"
var projectile_speed := 230.0
var projectile_damage := 8
var projectile_color := Color("#9b8fc9")
var projectile_pattern := "single"
var projectile_count := 1
var projectile_spread_degrees := 0.0
var _boss_phases: Array = []
var _boss_phase_index := -1
var _phase_color := Color.WHITE

var _state: State = State.IDLE
var _attack_timer := 0.0
var _state_timer := 0.0
var _hurt_timer := 0.0
var _knockback_velocity := Vector2.ZERO
var _facing := "left"
var _sprite: AnimatedSprite2D
var _player: Node2D
var _is_dead := false
var _burn_remaining := 0.0
var _burn_tick := 0.0
var _burn_damage := 1
var _stun_remaining := 0.0
var _poison_remaining := 0.0
var _poison_tick := 0.0
var _poison_stacks := 0
var _poison_damage_per_stack := 1


func setup(id: String, data: Dictionary) -> void:
    entity_id = id
    entity_data = data.duplicate(true)

    var stats: Dictionary = entity_data.get("stats", {})
    var combat: Dictionary = entity_data.get("combat", {})
    var ai: Dictionary = entity_data.get("ai", {})

    max_health = maxi(1, int(stats.get("max_health", max_health)))
    health = max_health
    movement_speed = maxf(0.0, float(stats.get("movement_speed", movement_speed)))
    contact_damage = maxi(1, int(stats.get("contact_damage", contact_damage)))
    experience_reward = maxi(0, int(stats.get("experience_reward", experience_reward)))
    currency_reward = maxi(0, int(combat.get("drop_currency", 0)))
    aggro_range = maxf(30.0, float(stats.get("aggro_range", aggro_range)))
    attack_range = maxf(8.0, float(stats.get("attack_range", attack_range)))
    attack_cooldown = maxf(0.2, float(stats.get("attack_cooldown", attack_cooldown)))
    telegraph_time = clampf(float(ai.get("telegraph_time", 0.3)), 0.1, 2.0)
    ai_profile = str(ai.get("profile", "melee_chaser"))
    elemental_affinity = str(combat.get("affinity", "neutral"))
    var projectile_data: Dictionary = combat.get("projectile", {})
    projectile_speed = maxf(80.0, float(projectile_data.get("speed", 230.0)))
    projectile_damage = maxi(1, int(projectile_data.get("damage", contact_damage)))
    projectile_color = Color(str(projectile_data.get("color", "#9b8fc9")))
    projectile_pattern = str(projectile_data.get("pattern", "single"))
    projectile_count = clampi(int(projectile_data.get("count", 1)), 1, 12)
    projectile_spread_degrees = clampf(float(projectile_data.get("spread_degrees", 0.0)), 0.0, 180.0)
    var boss_data: Variant = entity_data.get("boss", {})
    if boss_data is Dictionary:
        var phase_data: Variant = boss_data.get("phases", [])
        _boss_phases = phase_data if phase_data is Array else []

    collision_layer = 2
    collision_mask = 4

    var collision := CollisionShape2D.new()
    var shape := CircleShape2D.new()
    shape.radius = 15.0
    collision.shape = shape
    collision.position = Vector2(0, 7)
    add_child(collision)

    _sprite = ENTITY_VISUAL_FACTORY_SCRIPT.build_animated_sprite(entity_data)
    add_child(_sprite)


func _ready() -> void:
    add_to_group("enemies")
    _play_animation("idle")


func _physics_process(delta: float) -> void:
    if _is_dead:
        return
    if not GameManager.is_playing():
        velocity = Vector2.ZERO
        return

    _update_status_effects(delta)
    if _is_dead:
        return
    _attack_timer = maxf(0.0, _attack_timer - delta)
    _player = _find_player()
    if not is_instance_valid(_player):
        velocity = Vector2.ZERO
        _set_state(State.IDLE)
        _play_animation("idle")
        return

    var offset: Vector2 = _player.global_position - global_position
    var distance := offset.length()
    if _stun_remaining > 0.0 and _state != State.HURT:
        velocity = Vector2.ZERO
        return

    if _state == State.HURT:
        _hurt_timer = maxf(0.0, _hurt_timer - delta)
        velocity = _knockback_velocity
        _knockback_velocity = _knockback_velocity.move_toward(Vector2.ZERO, 900.0 * delta)
        move_and_slide()
        if _hurt_timer <= 0.0:
            _sprite.modulate = _phase_color
            _set_state(State.IDLE)
        return

    if _state == State.TELEGRAPH:
        _state_timer = maxf(0.0, _state_timer - delta)
        if is_instance_valid(_sprite):
            _sprite.modulate = Color("#f0b879") if int(_state_timer * 22.0) % 2 == 0 else Color.WHITE
        velocity = Vector2.ZERO
        if _state_timer <= 0.0:
            _resolve_attack()
        return

    if distance > aggro_range:
        velocity = Vector2.ZERO
        _set_state(State.IDLE)
        _play_animation("idle")
        return

    _update_facing(offset.normalized())
    if ai_profile == "flee":
        var escape_direction := -offset.normalized()
        velocity = escape_direction * movement_speed
        move_and_slide()
        _update_facing(escape_direction)
        _play_animation("run")
        return

    var stationary := ai_profile == "stationary_spitter" or ai_profile == "stationary_guard"

    if stationary and distance > attack_range:
        velocity = Vector2.ZERO
        _set_state(State.IDLE)
        _play_animation("idle")
        return

    if not stationary and distance > attack_range:
        _set_state(State.CHASE)
        velocity = offset.normalized() * movement_speed
        move_and_slide()
        global_position.x = clampf(global_position.x, 72.0, 1208.0)
        global_position.y = clampf(global_position.y, 72.0, 632.0)
        _play_animation("run")
        return

    velocity = Vector2.ZERO
    if _attack_timer <= 0.0:
        _set_state(State.TELEGRAPH)
        _state_timer = telegraph_time
        _play_animation("attack")
    else:
        _set_state(State.IDLE)
        _play_animation("idle")


func take_damage(amount: int, source: Node = null, attack_element: String = "neutral") -> void:
    if amount <= 0 or _is_dead or _state == State.DYING:
        return

    var multiplier := ElementSystem.get_damage_multiplier(attack_element, elemental_affinity)
    var final_damage := maxi(1, roundi(float(amount) * multiplier))
    health = maxi(0, health - final_damage)
    if health > 0:
        _update_boss_phase()
    health_changed.emit(health, max_health)
    if health == 0:
        _die()
        return

    if attack_element in ["fire", "lightning", "poison"]:
        apply_status_effect(attack_element, amount)

    var knockback_direction := Vector2.ZERO
    if source is Node2D:
        knockback_direction = (global_position - (source as Node2D).global_position).normalized()
    _knockback_velocity = knockback_direction * 185.0
    _hurt_timer = 0.18
    _set_state(State.HURT)
    _sprite.modulate = Color("#ff7777")
    _play_animation("hurt")


func apply_status_effect(element: String, source_damage: int) -> void:
    match element:
        "fire":
            _burn_remaining = 5.0
            _burn_tick = minf(_burn_tick, 1.0) if _burn_tick > 0.0 else 1.0
            _burn_damage = maxi(1, roundi(float(source_damage) * 0.10))
            if is_instance_valid(_sprite):
                _sprite.modulate = Color("#ff9a45")
        "lightning":
            _stun_remaining = maxf(_stun_remaining, 0.5)
            velocity = Vector2.ZERO
            if is_instance_valid(_sprite):
                _sprite.modulate = Color("#a9eaff")
        "poison":
            _poison_stacks = mini(5, _poison_stacks + 1)
            _poison_remaining = 3.0
            _poison_tick = minf(_poison_tick, 1.0) if _poison_tick > 0.0 else 1.0
            _poison_damage_per_stack = maxi(1, roundi(float(source_damage) * 0.04))
            if is_instance_valid(_sprite):
                _sprite.modulate = Color("#9bd66d")


func _update_status_effects(delta: float) -> void:
    _stun_remaining = maxf(0.0, _stun_remaining - delta)
    if _burn_remaining > 0.0:
        _burn_remaining = maxf(0.0, _burn_remaining - delta)
        _burn_tick -= delta
        if _burn_tick <= 0.0:
            _burn_tick += 1.0
            _apply_damage_over_time(_burn_damage)
    if _poison_remaining > 0.0:
        _poison_remaining = maxf(0.0, _poison_remaining - delta)
        _poison_tick -= delta
        if _poison_tick <= 0.0:
            _poison_tick += 1.0
            _apply_damage_over_time(_poison_damage_per_stack * _poison_stacks)
    if _burn_remaining <= 0.0 and _poison_remaining <= 0.0 and _stun_remaining <= 0.0:
        if is_instance_valid(_sprite) and _state != State.HURT:
            _sprite.modulate = _phase_color


func _apply_damage_over_time(amount: int) -> void:
    if amount <= 0 or _is_dead or _state == State.DYING:
        return
    health = maxi(0, health - amount)
    health_changed.emit(health, max_health)
    if health <= 0:
        _die()


func _resolve_attack() -> void:
    if not is_instance_valid(_player) or _is_dead:
        _set_state(State.IDLE)
        return

    var distance := global_position.distance_to(_player.global_position)
    if distance <= attack_range + 12.0:
        _set_state(State.ATTACK)
        _play_animation("attack")
        if not _boss_phases.is_empty():
            var boss_effect := "poison" if _boss_phase_index < _boss_phases.size() - 1 else "ultimate"
            var attack_direction := (_player.global_position - global_position).normalized()
            EffectManager.play_slash(self, boss_effect, Vector2.ZERO, attack_direction, 1.5)
        if ai_profile == "stationary_spitter":
            _fire_projectile()
        else:
            GameManager.damage_player(contact_damage)

    _attack_timer = attack_cooldown
    if is_instance_valid(_sprite):
        _sprite.modulate = _phase_color
    _set_state(State.IDLE)


func _fire_projectile() -> void:
    if not is_instance_valid(_player):
        return
    var base_direction := (_player.global_position - global_position).normalized()
    var count := projectile_count if projectile_pattern == "fan" else 1
    var spread := deg_to_rad(projectile_spread_degrees)
    for index in range(count):
        var angle_offset := 0.0
        if count > 1:
            angle_offset = lerpf(-spread * 0.5, spread * 0.5, float(index) / float(count - 1))
        var projectile := Area2D.new()
        projectile.set_script(PROJECTILE_SCRIPT)
        projectile.call("setup", base_direction.rotated(angle_offset), projectile_damage, projectile_speed, projectile_color)
        get_tree().current_scene.add_child(projectile)
        projectile.global_position = global_position + base_direction * 24.0


func _update_boss_phase() -> void:
    if _boss_phases.is_empty():
        return
    var health_ratio := float(health) / float(max_health)
    for index in range(_boss_phases.size()):
        var phase_value: Variant = _boss_phases[index]
        if not phase_value is Dictionary:
            continue
        var threshold := clampf(float(phase_value.get("health_ratio", 0.0)), 0.0, 1.0)
        if health_ratio > threshold or index <= _boss_phase_index:
            continue
        _boss_phase_index = index
        movement_speed *= maxf(1.0, float(phase_value.get("speed_multiplier", 1.0)))
        contact_damage = maxi(1, roundi(float(contact_damage) * maxf(1.0, float(phase_value.get("damage_multiplier", 1.0)))))
        attack_cooldown = maxf(0.45, attack_cooldown * clampf(float(phase_value.get("cooldown_multiplier", 1.0)), 0.45, 1.0))
        telegraph_time = maxf(0.16, telegraph_time * clampf(float(phase_value.get("telegraph_multiplier", 1.0)), 0.5, 1.0))
        projectile_speed *= maxf(1.0, float(phase_value.get("projectile_speed_multiplier", 1.0)))
        projectile_damage = maxi(projectile_damage, roundi(float(projectile_damage) * maxf(1.0, float(phase_value.get("projectile_damage_multiplier", 1.0)))))
        _phase_color = Color(str(phase_value.get("color", "#ffffff")))
        _attack_timer = 0.0
        if is_instance_valid(_sprite):
            _sprite.modulate = _phase_color
        boss_phase_changed.emit(_boss_phase_index + 1, _boss_phases.size())


func _die() -> void:
    if _is_dead:
        return
    _is_dead = true
    _set_state(State.DYING)
    if entity_id.begins_with("slime"):
        AudioManager.play("slime_die")
    defeated.emit(entity_id, experience_reward, currency_reward)
    _play_animation("death")

    var death_animation := "death_%s" % _facing
    if is_instance_valid(_sprite) and _sprite.sprite_frames != null and _sprite.sprite_frames.has_animation(death_animation):
        await _sprite.animation_finished
    else:
        await get_tree().create_timer(0.25).timeout
    queue_free()


func _find_player() -> Node2D:
    var players := get_tree().get_nodes_in_group("player")
    return players[0] as Node2D if not players.is_empty() else null


func _set_state(next_state: State) -> void:
    _state = next_state


func _update_facing(direction: Vector2) -> void:
    if absf(direction.x) > absf(direction.y):
        _facing = "right" if direction.x > 0.0 else "left"
    else:
        _facing = "down" if direction.y > 0.0 else "up"


func _play_animation(action: String) -> void:
    if not is_instance_valid(_sprite) or _sprite.sprite_frames == null:
        return

    var animation_name := "%s_%s" % [action, _facing]
    if not _sprite.sprite_frames.has_animation(animation_name) and action == "run":
        animation_name = "walk_%s" % _facing
    if not _sprite.sprite_frames.has_animation(animation_name):
        animation_name = "idle_%s" % _facing
    if _sprite.sprite_frames.has_animation(animation_name) and _sprite.animation != animation_name:
        _sprite.play(animation_name)
