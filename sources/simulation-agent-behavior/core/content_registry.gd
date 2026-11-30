extends Node

signal content_loaded

var levels: Dictionary = {}
var entities: Dictionary = {}
var lore: Dictionary = {}
var campaign: Dictionary = {}
var van_hien_data: Dictionary = {}
var maps: Dictionary = {}
var characters: Dictionary = {}
var world_data: Dictionary = {}


func _ready() -> void:
    reload_all()


func reload_all() -> void:
    levels.clear()
    entities.clear()
    lore.clear()
    campaign.clear()
    van_hien_data.clear()
    maps.clear()
    characters.clear()
    world_data.clear()

    _load_json_directory("res://data/levels", levels)
    _load_json_directory("res://data/entities", entities)
    _load_json_directory("res://data/lore", lore)
    _load_json_directory("res://data/maps", maps)
    _load_json_directory("res://data/characters", characters)
    _load_json_directory("res://data/world", world_data)
    campaign = _load_single_json_file("res://data/campaign.json")
    van_hien_data = _load_single_json_file("res://data/van_hien_data.json")
    content_loaded.emit()


func get_level(level_id: String) -> Dictionary:
    return levels.get(level_id, {}).duplicate(true)


func get_entity(entity_id: String) -> Dictionary:
    return entities.get(entity_id, {}).duplicate(true)


func get_lore(lore_id: String) -> Dictionary:
    return lore.get(lore_id, {}).duplicate(true)


func get_map(map_id: String) -> Dictionary:
    return maps.get(map_id, {}).duplicate(true)


func get_character_catalog() -> Dictionary:
    return characters.get("character_catalog", {}).duplicate(true)


func get_npc_asset_candidates() -> Array:
    var catalog: Dictionary = characters.get("npc_asset_candidates", {})
    var candidates: Variant = catalog.get("candidates", [])
    return candidates.duplicate(true) if candidates is Array else []


func get_world_record(record_id: String) -> Dictionary:
    return world_data.get(record_id, {}).duplicate(true)


func get_campaign() -> Dictionary:
    return campaign.duplicate(true)


func get_van_hien_data() -> Dictionary:
    return van_hien_data.duplicate(true)


func _load_json_directory(directory_path: String, destination: Dictionary) -> void:
    var directory := DirAccess.open(directory_path)
    if directory == null:
        push_warning("Content directory not found: %s" % directory_path)
        return

    var directory_names: Array[String] = []
    var file_names: Array[String] = []
    var list_error := directory.list_dir_begin()
    if list_error != OK:
        push_warning("Could not list content directory: %s" % directory_path)
        return

    var file_name := directory.get_next()
    while file_name != "":
        if file_name != "." and file_name != "..":
            if directory.current_is_dir():
                directory_names.append(file_name)
            elif file_name.get_extension().to_lower() == "json":
                file_names.append(file_name)
        file_name = directory.get_next()

    directory.list_dir_end()
    directory_names.sort()
    file_names.sort()

    for child_directory in directory_names:
        _load_json_directory(directory_path.path_join(child_directory), destination)

    for json_file in file_names:
        _load_json_file(directory_path.path_join(json_file), destination)


func _load_json_file(file_path: String, destination: Dictionary) -> void:
    var parsed := _load_single_json_file(file_path)
    if parsed.is_empty():
        return

    var content_id := str(parsed.get("id", "")).strip_edges()
    if content_id.is_empty():
        push_warning("Content JSON must contain a non-empty string id: %s" % file_path)
        return

    if destination.has(content_id):
        push_warning(
            "Duplicate content id '%s' in %s; keeping the first loaded definition."
            % [content_id, file_path]
        )
        return

    destination[content_id] = parsed


func _load_single_json_file(file_path: String) -> Dictionary:
    var file := FileAccess.open(file_path, FileAccess.READ)
    if file == null:
        push_warning("Could not read JSON file: %s" % file_path)
        return {}

    var parser := JSON.new()
    var parse_error := parser.parse(file.get_as_text())
    file.close()
    if parse_error != OK:
        push_warning(
            "Invalid JSON in %s at line %d: %s"
            % [file_path, parser.get_error_line(), parser.get_error_message()]
        )
        return {}

    if not parser.data is Dictionary:
        push_warning("JSON root must be an object: %s" % file_path)
        return {}
    return parser.data
