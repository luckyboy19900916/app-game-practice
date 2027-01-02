extends Control
## S free placement: pure view. Show each cat's actual fixed occupancy shape
## before selection, not a target arrangement. Motion alone owns occupancy,
## selection, undo/re-pick and optional hints.
signal cat_chosen(index:int)
signal hint_requested

const MotionRules=preload("res://motion.gd")
const NAMES:=["小黑","三花","小白","灰猫","小橘"]
const INK:=Color("#603a2b")
const ACTIVE_INK:=Color("#fff6e3")
const COAT: Array[Color]=[Color("#51413b"),Color("#e7c6a1"),Color("#f1dfc6"),Color("#918379"),Color("#cf8a54")]
const OUTLINE: Array[Color]=[Color("#392b27"),Color("#99674d"),Color("#9a8069"),Color("#67584d"),Color("#925c37")]
const SUPERSAMPLE:=3
const DESKTOP_ICON:=34
const COMPACT_ICON:=26
var cat_buttons:Array[Button]=[]
var hint_button:Button
var paper:Panel
var state_bytes:=PackedByteArray([0,0,0,0,0])
var chosen:=-1
var actions_enabled:=true
var hint_active:=false
var settling_cat:=-1
var _built:=false
var _initialized_view:=false
var _font_px:=15
var _compact:=false
var _side_compact:=false
var _glyphs:Array[TextureRect]=[]
var _icon_cache:Dictionary={}

func _paper_style(background:Color,border:Color,weight:int=1,corner:int=7,top:float=2.)->StyleBoxFlat:
	var s:=StyleBoxFlat.new()
	s.bg_color=background;s.border_color=border
	s.set_border_width_all(weight);s.set_corner_radius_all(corner)
	s.content_margin_left=3.;s.content_margin_right=3.
	s.content_margin_top=top;s.content_margin_bottom=2.
	return s

func _button()->Button:
	var b:=Button.new()
	b.focus_mode=Control.FOCUS_ALL
	b.mouse_filter=Control.MOUSE_FILTER_STOP
	b.mouse_default_cursor_shape=Control.CURSOR_POINTING_HAND
	b.clip_text=false
	b.custom_minimum_size=Vector2(44.,44.)
	b.alignment=HORIZONTAL_ALIGNMENT_CENTER
	b.expand_icon=false
	b.add_theme_constant_override("h_separation",3)
	b.add_theme_font_size_override("font_size",_font_px)
	var disabled_style:=_paper_style(Color("#e7dcc8"),Color("#c9b19b"))
	b.add_theme_stylebox_override("disabled",disabled_style)
	b.add_theme_color_override("font_disabled_color",Color("#776354"))
	for property in ["icon_normal_color","icon_hover_color","icon_pressed_color","icon_focus_color","icon_hover_pressed_color"]:
		b.add_theme_color_override(property,Color.WHITE)
	b.add_theme_color_override("icon_disabled_color",Color(1.,1.,1.,.78))
	var focus:=_paper_style(Color.TRANSPARENT,Color("#683e2b"),3)
	b.add_theme_stylebox_override("focus",focus)
	return b

func _selected_style(b:Button,is_selected:bool,stacked:bool=false)->void:
	var top:=float(COMPACT_ICON)+2. if stacked else 2.
	var normal:=Color("#a45b49") if is_selected else Color("#fbf0ddeb")
	var hover:=Color("#b36a53") if is_selected else Color("#fff4e1")
	var pressed:=Color("#8e473b") if is_selected else Color("#ead5b7")
	var border:=Color("#814837") if is_selected else Color("#b99d83")
	b.add_theme_stylebox_override("normal",_paper_style(normal,border,1,7,top))
	b.add_theme_stylebox_override("hover",_paper_style(hover,border,2,7,top))
	b.add_theme_stylebox_override("pressed",_paper_style(pressed,border,2,7,top))
	b.add_theme_stylebox_override("disabled",_paper_style(Color("#e7dcc8"),Color("#c9b19b"),1,7,top))
	b.add_theme_stylebox_override("focus",_paper_style(Color.TRANSPARENT,Color("#683e2b"),3,7,top))
	var color:=ACTIVE_INK if is_selected else INK
	for property in ["font_color","font_hover_color","font_pressed_color","font_focus_color"]:
		b.add_theme_color_override(property,color)

## The actual authoritative fixed footprint: no authored second table and no
## target origin, goal mask, or placement-dependent geometry enters this view.
static func footprint_cells(index:int)->Array:
	if index<0 or index>=MotionRules.SHAPES.size():return []
	return MotionRules.SHAPES[index].duplicate()

## Round only exposed convex corners. Joined units form one stitched little
## silhouette; a missing corner or branch stays empty and never implies a
## target grid. Coordinates are in authoritative shape-cell units.
static func _inside(q:Vector2,cells:Dictionary)->bool:
	var cell:=Vector2i(floori(q.x),floori(q.y))
	if not cells.has(cell):return false
	var f:=q-Vector2(cell)
	const R:=.19
	if f.x<R and f.y<R and not cells.has(cell+Vector2i.LEFT) and not cells.has(cell+Vector2i.UP):
		return (f-Vector2(R,R)).length_squared()<=R*R
	if f.x>1.-R and f.y<R and not cells.has(cell+Vector2i.RIGHT) and not cells.has(cell+Vector2i.UP):
		return (f-Vector2(1.-R,R)).length_squared()<=R*R
	if f.x<R and f.y>1.-R and not cells.has(cell+Vector2i.LEFT) and not cells.has(cell+Vector2i.DOWN):
		return (f-Vector2(R,1.-R)).length_squared()<=R*R
	if f.x>1.-R and f.y>1.-R and not cells.has(cell+Vector2i.RIGHT) and not cells.has(cell+Vector2i.DOWN):
		return (f-Vector2(1.-R,1.-R)).length_squared()<=R*R
	return true

static func _crease(q:Vector2,cells:Dictionary)->bool:
	var cell:=Vector2i(floori(q.x),floori(q.y))
	var f:=q-Vector2(cell)
	const W:=.052
	return (f.x<W and cells.has(cell+Vector2i.LEFT)) or (f.x>1.-W and cells.has(cell+Vector2i.RIGHT)) or (f.y<W and cells.has(cell+Vector2i.UP)) or (f.y>1.-W and cells.has(cell+Vector2i.DOWN))

func _icon(index:int,compact:bool,selected:bool)->Texture2D:
	var key:="%d:%d:%d"%[index,int(compact),int(selected)]
	if _icon_cache.has(key):return _icon_cache[key]
	var shape:=footprint_cells(index)
	var cells:Dictionary={}
	var max_cell:=Vector2i.ZERO
	for v in shape:
		var c:Vector2i=v
		cells[c]=true
		max_cell.x=maxi(max_cell.x,c.x);max_cell.y=maxi(max_cell.y,c.y)
	var icon_px:=COMPACT_ICON if compact else DESKTOP_ICON
	var unit:float=(6. if compact else 8.)*SUPERSAMPLE
	var n:=icon_px*SUPERSAMPLE
	var image:=Image.create_empty(n,n,false,Image.FORMAT_RGBA8)
	image.fill(Color.TRANSPARENT)
	var mask:=PackedByteArray()
	mask.resize(n*n)
	var origin:=(Vector2(n,n)-Vector2(max_cell+Vector2i.ONE)*unit)*.5
	for y in range(n):
		for x in range(n):
			var q:=(Vector2(x+.5,y+.5)-origin)/unit
			if _inside(q,cells):mask[y*n+x]=1
	# A warm drawn contour, not five individual floating square blocks.
	# Cream outline when selected guarantees legibility on terracotta.
	var outline:=Color("#fff1dc") if selected else OUTLINE[index]
	var stroke:=2 if compact else 3
	for y in range(n):
		for x in range(n):
			if mask[y*n+x]==0:continue
			var at:=Vector2(x+.5,y+.5)
			var q:=(at-origin)/unit
			var base:=COAT[index]
			if index==1:
				# One restrained tortoiseshell patch on the first occupied
				# tile (not a second geometry table), and a little amber.
				var tile:=Vector2i(floori(q.x),floori(q.y))
				var f:=q-Vector2(tile)
				if tile==shape[0] and f.x+f.y<1.10:
					base=Color("#bd865c")
				elif tile==shape[1] and f.x+f.y>.86:
					base=Color("#ad7352")
			var edge:=false
			for delta in [Vector2i(stroke,0),Vector2i(-stroke,0),Vector2i(0,stroke),Vector2i(0,-stroke),Vector2i(stroke-1,stroke-1),Vector2i(-stroke+1,stroke-1),Vector2i(stroke-1,-stroke+1),Vector2i(-stroke+1,-stroke+1)]:
				var xp:int=x+delta.x;var yp:int=y+delta.y
				if xp<0 or yp<0 or xp>=n or yp>=n or mask[yp*n+xp]==0:
					edge=true;break
			# Countable, very faint seams only where real occupied units
			# join; no visible grid behind the piece, and no answer ghost.
			if edge:base=outline
			elif _crease(q,cells):
				base=base.lightened(.28) if index==0 or index==3 else base.darkened(.18)
			image.set_pixel(x,y,base)
	image.resize(icon_px,icon_px,Image.INTERPOLATE_LANCZOS)
	var tex:=ImageTexture.create_from_image(image)
	_icon_cache[key]=tex
	return tex

func _apply_cat_label(i:int)->void:
	var b:=cat_buttons[i]
	var is_chosen:=i==chosen
	var is_placed:=i<state_bytes.size() and state_bytes[i]!=0
	var is_settling:=i==settling_cat and is_placed
	var placed_text:=("安顿" if _compact else "安顿中") if is_settling else ("重摆" if _compact else "可重摆")
	var waiting_text:="待放" if _compact else "待安置"
	b.text=(("›" if _compact else "› ") if is_chosen else "")+NAMES[i]+"\n"+(placed_text if is_placed else waiting_text)
	# Native Button remains the sole focus/touch element and retains
	# textual state and selection, independent of color/shape perception.
	b.tooltip_text=NAMES[i]+(" · 已预留，正在安顿" if is_settling else (" · 已安置，可再次拖动" if is_placed else " · 点击选取"))+(" · 当前选择" if is_chosen else "")+" · %d格"%footprint_cells(i).size()
	b.disabled=not actions_enabled
	var stacked:=_compact and not _side_compact
	var glyph:=_glyphs[i]
	var tex:=_icon(i,_compact,is_chosen)
	# Native vertical icon min height adds excess unused room. The narrow
	# default-only ornament is a noninteractive child, with the original
	# Button text, focus, and signals entirely intact. Large text instead
	# keeps its icon alongside the text and uses responsive three columns.
	b.icon_alignment=HORIZONTAL_ALIGNMENT_LEFT
	b.vertical_icon_alignment=VERTICAL_ALIGNMENT_CENTER
	b.icon=null if stacked else tex
	glyph.texture=tex
	glyph.visible=stacked
	glyph.modulate=Color.WHITE if actions_enabled else Color(1.,1.,1.,.78)
	_selected_style(b,is_chosen,stacked)

func create()->void:
	if _built:return
	_built=true
	name="FreeCatChoice"
	mouse_filter=Control.MOUSE_FILTER_STOP
	paper=Panel.new()
	paper.name="QuietPaperRibbon"
	paper.mouse_filter=Control.MOUSE_FILTER_IGNORE
	var background:=_paper_style(Color("#f7ead5df"),Color("#bd9c81c0"),1,9)
	background.shadow_color=Color(.17,.09,.05,.12)
	background.shadow_size=2
	background.shadow_offset=Vector2(0.,2.)
	paper.add_theme_stylebox_override("panel",background)
	add_child(paper)
	for i in range(NAMES.size()):
		var button:=_button()
		button.name="ChooseCat%d"%i
		button.pressed.connect(_on_cat.bind(i))
		add_child(button)
		cat_buttons.append(button)
		var glyph:=TextureRect.new()
		glyph.name="ShapeStamp"
		glyph.mouse_filter=Control.MOUSE_FILTER_IGNORE
		glyph.focus_mode=Control.FOCUS_NONE
		glyph.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
		glyph.stretch_mode=TextureRect.STRETCH_KEEP_CENTERED
		glyph.size=Vector2(COMPACT_ICON,COMPACT_ICON)
		glyph.visible=false
		button.add_child(glyph)
		_glyphs.append(glyph)
	hint_button=_button()
	hint_button.name="RequestedHint"
	hint_button.pressed.connect(_on_hint)
	add_child(hint_button)
	refresh(state_bytes,chosen,actions_enabled,hint_active)

func _on_cat(index:int)->void:
	cat_chosen.emit(index)

func _on_hint()->void:
	hint_requested.emit()

func refresh(placed:PackedByteArray,selected:int,enabled:bool,hints_active:bool,settling:int=-1)->void:
	if _initialized_view and state_bytes==placed and chosen==selected and actions_enabled==enabled and hint_active==hints_active and settling_cat==settling:return
	settling_cat=settling
	state_bytes=placed.duplicate()
	chosen=selected
	actions_enabled=enabled
	hint_active=hints_active
	if not _built:return
	_initialized_view=true
	for i in range(cat_buttons.size()):_apply_cat_label(i)
	hint_button.text="收起\n提示" if hints_active else "提示"
	hint_button.tooltip_text="关闭当前提示" if hints_active else "只在需要时提示一个可行摆法"
	hint_button.disabled=not enabled
	_selected_style(hint_button,hints_active)

func position_for(viewport_size:Vector2,text_scale:float=1.)->Vector2:
	if not _built:create()
	var screen_w:=maxf(1.,viewport_size.x)
	var pad:=4. if screen_w<620. else 6.
	var gap:=2. if screen_w<620. else 3.
	# Same native row: normal landscape puts silhouette beside the two
	# existing lines, narrow windows stack silhouette above the short words.
	# No buttons added, shape icons never scroll away.
	var compact:=screen_w<620.
	var side_compact:=compact and text_scale>1.15
	if compact!=_compact or side_compact!=_side_compact:
		_compact=compact
		_side_compact=side_compact
		for i in range(cat_buttons.size()):_apply_cat_label(i)
	_font_px=roundi(clampf(15.*text_scale,12.,23.))
	if screen_w<550. and text_scale<=1.15:_font_px=13
	for b in cat_buttons:b.add_theme_font_size_override("font_size",_font_px)
	hint_button.add_theme_font_size_override("font_size",_font_px)
	var font:Font=cat_buttons[0].get_theme_font("font")
	var txt_w:=ceilf(font.get_string_size("›灰猫" if _compact else "› 灰猫",HORIZONTAL_ALIGNMENT_LEFT,-1.,_font_px).x)
	txt_w=maxf(txt_w,ceilf(font.get_string_size("重摆" if _compact else "可重摆",HORIZONTAL_ALIGNMENT_LEFT,-1.,_font_px).x))
	var icon_w:=float(COMPACT_ICON if _compact else DESKTOP_ICON)
	var stacked:=_compact and not _side_compact
	var min_w:=maxf(44.,maxf(icon_w+6.,txt_w+6.) if stacked else txt_w+icon_w+13.)
	var line_h:=ceilf(font.get_height(_font_px)*2.)
	var row_h:=maxf(44.,line_h+icon_w+6. if stacked else maxf(line_h+8.,icon_w+10.))
	# Measure native combined minimum sizes too, including icon/text layout.
	# Stable geometry never shifts on selection, enabled or placed changes.
	for b in cat_buttons:
		var native_min:=b.get_combined_minimum_size()
		min_w=maxf(min_w,ceilf(native_min.x)+2.)
		row_h=maxf(row_h,ceilf(native_min.y)+2.)
	var slot_w:=maxf(min_w,88. if not stacked else 50.)
	var desired_w:=slot_w*6.+gap*5.+2.*pad
	var left_reserve:=maxf(276.,252.*text_scale)+18.
	var right_reserve:=128.
	var top_available:=screen_w-left_reserve-right_reserve
	var top_row:=top_available>=desired_w and viewport_size.y>=250.
	var usable:=maxf(1.,screen_w-2.*maxf(8.,screen_w*.028))
	var columns:=6
	if not top_row:
		columns=clampi(floori((usable-2.*pad+gap)/(min_w+gap)),1,6)
		if columns==4 or columns==5:columns=3
		slot_w=minf(slot_w,maxf(min_w,(usable-2.*pad-gap*(columns-1))/columns))
	var rows:=ceili(6./float(columns))
	size=Vector2(slot_w*columns+gap*(columns-1)+2.*pad,row_h*rows+gap*(rows-1)+2.*pad)
	paper.position=Vector2.ZERO;paper.size=size
	var buttons:Array[Button]=cat_buttons.duplicate()
	buttons.append(hint_button)
	for i in range(buttons.size()):
		var b:=buttons[i]
		var row:=floori(float(i)/float(columns))
		var col:=i%columns
		var in_this_row:=mini(columns,buttons.size()-row*columns)
		var row_width:=slot_w*in_this_row+gap*(in_this_row-1)
		var x:=(size.x-row_width)*.5+col*(slot_w+gap)
		b.position=Vector2(x,pad+row*(row_h+gap))
		b.size=Vector2(slot_w,row_h)
		if i<5:
			_glyphs[i].position=Vector2((slot_w-COMPACT_ICON)*.5,2.)
			_glyphs[i].size=Vector2(COMPACT_ICON,COMPACT_ICON)
	if top_row:
		position=Vector2(clampf((screen_w-size.x)*.5,left_reserve,screen_w-right_reserve-size.x),10.)
	else:
		var y:=maxf(64.,ceilf(16.+font.get_height(_font_px)*2.+24.)) if screen_w<580. else 65.
		position=Vector2(maxf(0.,(screen_w-size.x)*.5),y)
	return position
