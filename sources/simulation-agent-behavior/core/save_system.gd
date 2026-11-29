extends Node

const SAVE_PATH := "user://dungeon_save.json"
const SAVE_TEMP_PATH := "user://dungeon_save.tmp"
const SAVE_BACKUP_PATH := "user://dungeon_save.bak"
const SAVE_VERSION := 8

const DEFAULT_DATA := {
    "save_version": SAVE_VERSION,
    "level": 1,
    "experience": 0,
    "max_health": 100,
    "unlocked_lore": [],
    "quest_flags": [],
    "current_level_id": "village_hub",
    "currency": 0,
    "selected_player_id": "player",
    "campaign_complete": false,
    "completed_chapters": [],
    "discovered_cells_by_map": {}
}

var save_data: Dictionary = DEFAULT_DATA.duplicate(true)


func _ready() -> void:
    load_game()


func load_game() -> Dictionary:
    save_data = DEFAULT_DATA.duplicate(true)
    var loaded := _read_save_file(SAVE_PATH)
    if loaded.is_empty():
        var backup_data := _read_save_file(SAVE_BACKUP_PATH)
        if not backup_data.is_empty():
            loaded = backup_data
            push_warning("Primary save is missing or invalid; progress was restored from backup.")
        else:
            var temporary_data := _read_save_file(SAVE_TEMP_PATH)
            if not temporary_data.is_empty():
                loaded = temporary_data
                push_warning("Primary save and backup are unavailable; progress was recovered from the temporary save.")
                if not _restore_temporary_save_to_primary():
                    push_warning("Recovered progress is loaded in memory, but the temporary save could not be restored as the primary file.")
            else:
                if (
                    FileAccess.file_exists(SAVE_PATH)
                    or FileAccess.file_exists(SAVE_BACKUP_PATH)
                    or FileAccess.file_exists(SAVE_TEMP_PATH)
                ):
                    push_warning("Save, backup and temporary recovery file are invalid. Starting with default progress.")
                return save_data

    # Older saves are migrated by preserving known keys and supplying safe defaults.
    for key in DEFAULT_DATA:
        if loaded.has(key) and typeof(loaded[key]) == typeof(DEFAULT_DATA[key]):
            save_data[key] = loaded[key]

    save_data["level"] = maxi(1, int(save_data.get("level", 1)))
    save_data["experience"] = maxi(0, int(save_data.get("experience", 0)))
    save_data["max_health"] = maxi(1, int(save_data.get("max_health", 100)))
    save_data["currency"] = maxi(0, int(save_data.get("currency", 0)))
    if not save_data.get("unlocked_lore", []) is Array:
        save_data["unlocked_lore"] = []
    if not save_data.get("quest_flags", []) is Array:
        save_data["quest_flags"] = []
    var valid_completed_chapters: Array[String] = []
    var completed_value: Variant = save_data.get("completed_chapters", [])
    if completed_value is Array:
        for chapter_level_id in completed_value:
            if chapter_level_id is String and not chapter_level_id.is_empty() and chapter_level_id not in valid_completed_chapters:
                valid_completed_chapters.append(chapter_level_id)
    save_data["completed_chapters"] = valid_completed_chapters
    save_data["discovered_cells_by_map"] = _sanitize_discovered_cells(
        save_data.get("discovered_cells_by_map", {})
    )

    var saved_level := str(save_data.get("current_level_id", "village_hub"))
    save_data["current_level_id"] = saved_level if not saved_level.is_empty() else "village_hub"
    save_data["save_version"] = SAVE_VERSION
    return save_data



func _restore_temporary_save_to_primary() -> bool:
    var save_absolute := ProjectSettings.globalize_path(SAVE_PATH)
    var temp_absolute := ProjectSettings.globalize_path(SAVE_TEMP_PATH)
    if FileAccess.file_exists(SAVE_PATH):
        var remove_error := DirAccess.remove_absolute(save_absolute)
        if remove_error != OK:
            push_warning("Could not replace the invalid primary save during temporary recovery (error %d)." % remove_error)
            return false

    var copy_error := DirAccess.copy_absolute(temp_absolute, save_absolute)
    if copy_error != OK:
        push_warning("Could not restore the temporary save as the primary file (error %d)." % copy_error)
        return false
    return true


func _read_save_file(path: String) -> Dictionary:
    if not FileAccess.file_exists(path):
        return {}

    var file := FileAccess.open(path, FileAccess.READ)
    if file == null:
        push_warning("Could not open save file: %s" % path)
        return {}

    var parser := JSON.new()
    var parse_error := parser.parse(file.get_as_text())
    file.close()
    if parse_error != OK or not parser.data is Dictionary:
        push_warning("Save file is invalid: %s" % path)
        return {}
    return parser.data


func save_game() -> bool:
    var file := FileAccess.open(SAVE_TEMP_PATH, FileAccess.WRITE)
    if file == null:
        push_error("Could not open temporary save file: %s" % SAVE_TEMP_PATH)
        return false

    file.store_string(JSON.stringify(save_data, "\t"))
    file.flush()
    var write_error := file.get_error()
    file.close()
    if write_error != OK:
        push_error("Could not write temporary save file (error %d)." % write_error)
        return false

    var save_absolute := ProjectSettings.globalize_path(SAVE_PATH)
    var temp_absolute := ProjectSettings.globalize_path(SAVE_TEMP_PATH)
    var backup_absolute := ProjectSettings.globalize_path(SAVE_BACKUP_PATH)

    if FileAccess.file_exists(SAVE_PATH):
        # Never replace a known-good backup with a corrupt primary save.
        var current_save := _read_save_file(SAVE_PATH)
        if not current_save.is_empty():
            if FileAccess.file_exists(SAVE_BACKUP_PATH):
                var remove_backup_error := DirAccess.remove_absolute(backup_absolute)
                if remove_backup_error != OK:
                    push_error("Could not rotate the save backup (error %d)." % remove_backup_error)
                    return false

            var backup_error := DirAccess.copy_absolute(save_absolute, backup_absolute)
            if backup_error != OK:
                push_error("Could not preserve the previous save (error %d)." % backup_error)
                return false

        var remove_save_error := DirAccess.remove_absolute(save_absolute)
        if remove_save_error != OK:
            push_error("Could not prepare the active save for replacement (error %d)." % remove_save_error)
            return false

    var replace_error := DirAccess.rename_absolute(temp_absolute, save_absolute)
    if replace_error != OK:
        if FileAccess.file_exists(SAVE_BACKUP_PATH):
            var restore_error := DirAccess.copy_absolute(backup_absolute, save_absolute)
            if restore_error != OK:
                push_error("Save replacement failed and backup restoration also failed (error %d)." % restore_error)
        push_error("Could not replace the active save file (error %d)." % replace_error)
        return false

    return true

func reset_progress() -> void:
    # A new campaign resets progress, not the player's appearance preference.
    var selected_player_id := get_selected_player_id()
    save_data = DEFAULT_DATA.duplicate(true)
    save_data["selected_player_id"] = selected_player_id
    save_game()


func _sanitize_discovered_cells(value: Variant) -> Dictionary:
    var sanitized: Dictionary = {}
    if not value is Dictionary:
        return sanitized

    for map_id_value in value:
        var map_id := str(map_id_value).strip_edges()
        var map_data := ContentRegistry.get_map(map_id)
        if map_id.is_empty() or map_data.is_empty():
            continue
        var world_value: Variant = map_data.get("world", {})
        if not world_value is Dictionary:
            continue
        var world: Dictionary = world_value
        var tile_size := maxf(1.0, float(world.get("tile_size", 64.0)))
        var columns := maxi(1, int(world.get("columns", ceil(float(world.get("width", 1280.0)) / tile_size))))
        var rows := maxi(1, int(world.get("rows", ceil(float(world.get("height", 720.0)) / tile_size))))
        var raw_cells: Variant = value[map_id_value]
        if not raw_cells is Array:
            continue

        var valid_cells: Array[int] = []
        for raw_cell in raw_cells:
            if typeof(raw_cell) != TYPE_INT:
                continue
            var cell_index := int(raw_cell)
            if cell_index < 0 or cell_index >= columns * rows:
                continue
            if cell_index not in valid_cells:
                valid_cells.append(cell_index)
        if not valid_cells.is_empty():
            valid_cells.sort()
            sanitized[map_id] = valid_cells

    return sanitized


func get_discovered_cells(map_id: String) -> Array[int]:
    var discovered: Variant = save_data.get("discovered_cells_by_map", {})
    if not discovered is Dictionary:
        return []
    var cells: Variant = discovered.get(map_id, [])
    if not cells is Array:
        return []
    var result: Array[int] = []
    for cell in cells:
        if typeof(cell) == TYPE_INT:
            result.append(int(cell))
    return result


func reveal_map_cells(map_id: String, world_position: Vector2, radius_cells: int = 1) -> bool:
    var map_data := ContentRegistry.get_map(map_id)
    if map_data.is_empty():
        return false
    var world_value: Variant = map_data.get("world", {})
    if not world_value is Dictionary:
        return false

    var world: Dictionary = world_value
    var tile_size := maxf(1.0, float(world.get("tile_size", 64.0)))
    var columns := maxi(1, int(world.get("columns", ceil(float(world.get("width", 1280.0)) / tile_size))))
    var rows := maxi(1, int(world.get("rows", ceil(float(world.get("height", 720.0)) / tile_size))))
    var center_column := clampi(floori(world_position.x / tile_size), 0, columns - 1)
    var center_row := clampi(floori(world_position.y / tile_size), 0, rows - 1)
    var radius := clampi(radius_cells, 0, 8)

    var discovered_value: Variant = save_data.get("discovered_cells_by_map", {})
    var discovered: Dictionary = discovered_value if discovered_value is Dictionary else {}
    var cell_value: Variant = discovered.get(map_id, [])
    var cells: Array = cell_value.duplicate() if cell_value is Array else []
    var changed := false

    for row in range(maxi(0, center_row - radius), mini(rows - 1, center_row + radius) + 1):
        for column in range(maxi(0, center_column - radius), mini(columns - 1, center_column + radius) + 1):
            var cell_index := row * columns + column
            if cell_index not in cells:
                cells.append(cell_index)
                changed = true

    if changed:
        cells.sort()
        discovered[map_id] = cells
        save_data["discovered_cells_by_map"] = discovered

    return changed


func save_discovered_cells() -> bool:
    return save_game()


func get_progress() -> Dictionary:
    return {
        "level": int(save_data.get("level", 1)),
        "experience": int(save_data.get("experience", 0)),
        "max_health": int(save_data.get("max_health", 100)),
        "currency": int(save_data.get("currency", 0)),
        "current_level_id": str(save_data.get("current_level_id", "village_hub"))
    }


func save_progress(level: int, experience: int, max_health: int) -> void:
    save_data["level"] = maxi(1, level)
    save_data["experience"] = maxi(0, experience)
    save_data["max_health"] = maxi(1, max_health)
    save_game()


func get_current_level_id() -> String:
    return str(save_data.get("current_level_id", "village_hub"))


func set_current_level_id(level_id: String) -> void:
    if level_id.is_empty():
        return
    save_data["current_level_id"] = level_id
    save_game()


func get_currency() -> int:
    return maxi(0, int(save_data.get("currency", 0)))


func add_currency(amount: int) -> void:
    if amount <= 0:
        return
    save_data["currency"] = get_currency() + amount
    save_game()


func get_selected_player_id() -> String:
    var selected_id := str(save_data.get("selected_player_id", "player")).strip_edges()
    if selected_id.is_empty():
        return "player"
    var entity := ContentRegistry.get_entity(selected_id)
    return selected_id if str(entity.get("kind", "")) == "player" else "player"


func set_selected_player_id(player_id: String) -> bool:
    var normalized_id := player_id.strip_edges()
    if normalized_id.is_empty():
        return false
    var entity := ContentRegistry.get_entity(normalized_id)
    if entity.is_empty() or str(entity.get("kind", "")) != "player":
        push_warning("Cannot select unknown player entity: %s" % normalized_id)
        return false
    if normalized_id == str(save_data.get("selected_player_id", "player")):
        return true
    save_data["selected_player_id"] = normalized_id
    return save_game()


func get_unlocked_lore() -> Array:
    var value: Variant = save_data.get("unlocked_lore", [])
    return value.duplicate(true) if value is Array else []


func is_lore_unlocked(lore_id: String) -> bool:
    return lore_id in get_unlocked_lore()


func unlock_lore(lore_id: String) -> bool:
    if lore_id.is_empty() or is_lore_unlocked(lore_id):
        return false
    var unlocked := get_unlocked_lore()
    unlocked.append(lore_id)
    save_data["unlocked_lore"] = unlocked
    save_game()
    return true


func get_quest_flags() -> Array:
    var value: Variant = save_data.get("quest_flags", [])
    return value.duplicate(true) if value is Array else []


func has_quest_flag(flag_id: String) -> bool:
    return flag_id in get_quest_flags()


func set_quest_flag(flag_id: String) -> bool:
    if flag_id.is_empty() or has_quest_flag(flag_id):
        return false
    var flags := get_quest_flags()
    flags.append(flag_id)
    save_data["quest_flags"] = flags
    save_game()
    return true


func set_campaign_complete(value: bool = true) -> void:
    save_data["campaign_complete"] = value
    save_game()


func is_campaign_complete() -> bool:
    return bool(save_data.get("campaign_complete", false))

func get_completed_chapters() -> Array[String]:
    var completed: Array[String] = []
    var value: Variant = save_data.get("completed_chapters", [])
    if value is Array:
        for chapter_level_id in value:
            if chapter_level_id is String and not chapter_level_id.is_empty() and chapter_level_id not in completed:
                completed.append(chapter_level_id)
    return completed


func is_chapter_completed(level_id: String) -> bool:
    return not level_id.is_empty() and level_id in get_completed_chapters()


func mark_chapter_completed(level_id: String) -> bool:
    if level_id.is_empty() or is_chapter_completed(level_id):
        return false
    var completed := get_completed_chapters()
    completed.append(level_id)
    save_data["completed_chapters"] = completed
    return save_game()

