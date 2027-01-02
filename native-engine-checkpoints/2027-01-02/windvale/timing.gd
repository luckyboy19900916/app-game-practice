extends Control
# A fixed, readable runway for the last 1.36 seconds before a scoring hoop.
var eta=0.0
var progress=0.0
var active=false
var pressed=false
var valid=false
var opposite=false
var collected=0

func set_state(t:float,p:float,show_bar:bool,locked:bool,down:bool,n:int):
	eta=t
	progress=p
	active=show_bar
	pressed=locked
	opposite=down
	valid=eta>=.43 and eta<=.69
	collected=n
	visible=active
	if visible: queue_redraw()

func _draw():
	var ink=Color("#092e36ed")
	var white=Color("#fff8d9")
	var gold=Color("#ffbb46")
	var mint=Color("#81ffdf")
	var mid=Vector2(640,624)
	var accent=mint if valid or opposite else gold
	draw_line(mid-Vector2(157,0),mid+Vector2(157,0),ink,30,true)
	for s in [-1,1]:draw_circle(mid+Vector2(157*s,0),15,ink)
	draw_line(mid-Vector2(145,0),mid+Vector2(145,0),Color("#537278"),4,true)
	if not pressed:
		# The pilot is inverted 0.56 s after the press.
		var x1=145.-290.*.69/1.36
		var x2=145.-290.*.43/1.36
		draw_rect(Rect2(mid+Vector2(x1,-7),Vector2(x2-x1,14)),accent)
		for x in [x1,x2]:
			draw_line(mid+Vector2(x,-10),mid+Vector2(x,10),white,2,true)
		var tip=mid+Vector2(145.-290.*clampf(eta/1.36,0.,1.),0)
		draw_circle(tip,9,ink)
		draw_circle(tip,6.5,white)
	else:
		var a=TAU*progress
		draw_line(mid-Vector2(145,0),mid+Vector2(290.*progress-145.,0),accent,5,true)
		var tip=mid+Vector2(290.*progress-145.,0)
		var v=Vector2(cos(a),sin(a))*11.
		draw_line(tip-v,tip+v,white,3.6,true)
		draw_circle(tip,4,gold)
