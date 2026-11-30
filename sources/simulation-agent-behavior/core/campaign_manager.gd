extends Node


func get_campaign() -> Dictionary:
    return ContentRegistry.get_campaign()


func get_chapter_for_level(level_id: String) -> Dictionary:
    var campaign := get_campaign()
    var chapters: Variant = campaign.get("chapters", [])
    if not chapters is Array:
        return {}

    for chapter_value in chapters:
        if not chapter_value is Dictionary:
            continue
        if str(chapter_value.get("level_id", "")) == level_id:
            return chapter_value.duplicate(true)
    return {}


func get_next_level_id(level_id: String) -> String:
    var chapter := get_chapter_for_level(level_id)
    return str(chapter.get("next_level_id", ""))


func get_starting_level_id() -> String:
    return str(get_campaign().get("starting_level", "village_hub"))


func get_chapter_title(level_id: String) -> String:
    var chapter := get_chapter_for_level(level_id)
    return str(chapter.get("title", "Hành trình"))


func get_chapter_number(level_id: String) -> int:
    var chapter := get_chapter_for_level(level_id)
    return maxi(1, int(chapter.get("number", 1)))


func get_all_chapters() -> Array:
    var chapters: Variant = get_campaign().get("chapters", [])
    return chapters.duplicate(true) if chapters is Array else []
