extends Control
var _need_bars: Dictionary = {}
var _mood_label: Label
var _action_label: Label
var _name_label: Label

func _ready() -> void:
	_build_screen()
	PetRuntime.pet_updated.connect(_on_pet_updated)
	_on_pet_updated(PetRuntime.get_snapshot())

func _build_screen() -> void:
	var background := ColorRect.new()
	background.color = Color("#17212b")
	background.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(background)
	var margin := MarginContainer.new()
	margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	margin.add_theme_constant_override("margin_left", 28)
	margin.add_theme_constant_override("margin_right", 28)
	margin.add_theme_constant_override("margin_top", 36)
	margin.add_theme_constant_override("margin_bottom", 30)
	add_child(margin)
	var column := VBoxContainer.new()
	column.add_theme_constant_override("separation", 16)
	margin.add_child(column)
	var title := Label.new()
	title.text = "BẠN THÚ CƯNG CỦA TÔI"
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.add_theme_font_size_override("font_size", 26)
	column.add_child(title)
	var stage := PanelContainer.new()
	stage.size_flags_vertical = Control.SIZE_EXPAND_FILL
	stage.custom_minimum_size.y = 320
	column.add_child(stage)
	var center := CenterContainer.new()
	stage.add_child(center)
	var stage_text := Label.new()
	stage_text.text = "KHU VỰC THÚ CƯNG\n\nHệ thống hành vi đã sẵn sàng.\nNhân vật và hoạt ảnh sẽ được tích hợp sau."
	stage_text.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	stage_text.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	stage_text.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	center.add_child(stage_text)
	_name_label = Label.new()
	_name_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_name_label.add_theme_font_size_override("font_size", 22)
	column.add_child(_name_label)
	_mood_label = Label.new()
	_mood_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	column.add_child(_mood_label)
	_action_label = Label.new()
	_action_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	column.add_child(_action_label)
	for need in ["hunger", "energy", "hygiene", "fun", "affection"]:
		var row := HBoxContainer.new()
		column.add_child(row)
		var label := Label.new()
		label.text = _need_label(need)
		label.custom_minimum_size.x = 100
		row.add_child(label)
		var bar := ProgressBar.new()
		bar.min_value = 0
		bar.max_value = 100
		bar.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		row.add_child(bar)
		_need_bars[need] = bar
	var actions := GridContainer.new()
	actions.columns = 3
	actions.add_theme_constant_override("h_separation", 10)
	actions.add_theme_constant_override("v_separation", 10)
	column.add_child(actions)
	_add_action_button(actions, "Vuốt ve", "pet")
	_add_action_button(actions, "Cho ăn", "feed")
	_add_action_button(actions, "Tắm", "bath")
	_add_action_button(actions, "Chơi", "play")
	_add_action_button(actions, "Ngủ", "sleep")
	_add_action_button(actions, "Chạm", "tap")

func _add_action_button(parent: GridContainer, caption: String, action: String) -> void:
	var button := Button.new()
	button.text = caption
	button.custom_minimum_size = Vector2(0, 52)
	button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	button.pressed.connect(func() -> void: PetRuntime.interact(action))
	parent.add_child(button)

func _on_pet_updated(snapshot: Dictionary) -> void:
	if snapshot.is_empty(): return
	_name_label.text = str(snapshot.get("display_name", "Tom"))
	_mood_label.text = "Tâm trạng: " + _mood_text(str(snapshot.get("mood", "okay")))
	_action_label.text = "Hành vi: " + _action_text(str(snapshot.get("current_action", "idle")))
	for need in _need_bars:
		var bar: ProgressBar = _need_bars[need]
		bar.value = float(snapshot.get(need, 0.0))

func _need_label(need: String) -> String:
	match need:
		"hunger": return "No bụng"
		"energy": return "Năng lượng"
		"hygiene": return "Vệ sinh"
		"fun": return "Vui vẻ"
		"affection": return "Gắn bó"
	return need

func _mood_text(mood: String) -> String:
	match mood:
		"delighted": return "Rất vui"
		"content": return "Thoải mái"
		"okay": return "Bình thường"
		"unhappy": return "Không vui"
		"needs_care": return "Cần được chăm sóc"
	return mood

func _action_text(action: String) -> String:
	match action:
		"eat": return "Muốn ăn"
		"sleep": return "Buồn ngủ"
		"bath": return "Muốn tắm"
		"play": return "Muốn chơi"
		"seek_attention": return "Muốn được chú ý"
	return "Nghỉ ngơi"
