extends RefCounted
## The ordinary puzzle accepts every geometrically legal placement.
## This separate exact-cover search is invoked ONLY by an optional hint
## or deliberately requested assist. It never rejects a partial board.
static func mask_for(shape:Array,origin:Vector2i)->int:
	var mask:=0
	for c in shape:
		var p:Vector2i=origin+c
		if p.x<0 or p.x>=4 or p.y<0 or p.y>=4:return -1
		mask|=1<<(p.y*4+p.x)
	return mask

static func _available(shapes:Array,id:int,occupied:int)->Array[Dictionary]:
	var out:Array[Dictionary]=[]
	for z in range(4):
		for x in range(4):
			var origin:=Vector2i(x,z)
			var m:=mask_for(shapes[id],origin)
			if m>0 and (m&occupied)==0:
				out.append({"index":id,"cell":origin,"mask":m})
	return out

static func solve(shapes:Array,occupied:int,remaining:Array)->Dictionary:
	if occupied<0 or occupied>65535:return {}
	var memo:Dictionary={}
	var result:=_search(shapes,occupied,remaining,memo)
	return result.get("pieces",{}) if bool(result.get("ok",false)) else {}

static func _search(shapes:Array,occupied:int,remaining:Array,memo:Dictionary)->Dictionary:
	if remaining.is_empty():return {"ok":occupied==65535,"pieces":{}}
	var ids:=0
	for v in remaining:ids|=1<<int(v)
	var key:=occupied|(ids<<16)
	if memo.has(key):return {"ok":false}
	var fewest:=99;var pick:=-1;var options:Array[Dictionary]=[]
	for v in remaining:
		var id:=int(v)
		var avail:=_available(shapes,id,occupied)
		if avail.is_empty():memo[key]=true;return {"ok":false}
		if avail.size()<fewest:
			fewest=avail.size();pick=id;options=avail
	var rest:=remaining.duplicate();rest.erase(pick)
	for option in options:
		var child:=_search(shapes,occupied|int(option.mask),rest,memo)
		if child.get("ok",false):
			var pieces:Dictionary=child.get("pieces",{})
			pieces[pick]=option
			return {"ok":true,"pieces":pieces}
	memo[key]=true
	return {"ok":false}