# encoding: UTF-8
# ============================================================================
# DSHSketchUp2023 示例：直跑钢木楼梯（参数化）
# ----------------------------------------------------------------------------
# 在 SketchUp 2023 + Ruby 2.7 中运行，由 DSHSketchUp2023 的 su_run 调用。
# 所有尺寸输入单位均为 mm；只通过 su_run 的 args 覆盖需要改的参数。
# 例：su_run(script: "examples/parametric-stair/tasks/straight_stair.rb",
#            args: { "H": "3300", "N": "20", "b": "280", "W": "1100" })
# ============================================================================
require 'su_kit'

DEFAULTS = {
  'H' => 3000.0,          # 层高：底、顶楼面之间的总升高
  'N' => 18.0,            # 踏步数（踢面数）；踏板块数 = N - 1，顶层由平台收口
  'b' => 280.0,           # 踏面宽 / 步宽（going）
  'W' => 1200.0,          # 梯段净宽：两侧钢梯梁内侧之间的净距
  'tt' => 40.0,           # 木踏板厚
  'Ts' => 60.0,           # 单侧钢梯梁宽（平面内的厚度）
  'Ds' => 240.0,          # 钢梯梁竖向截面高
  'railH' => 900.0,       # 扶手顶距“踏步前缘连线”的竖向高度
  'railW' => 50.0,        # 木扶手宽
  'railT' => 40.0,        # 木扶手竖向厚
  'post' => 40.0,         # 栏杆立柱方管截面
  'posts' => 4.0,         # 每侧立柱数（沿梯段等距）
  'landDepth' => 1200.0,  # 顶部平台进深
  'floorDepth' => 700.0,  # 底部楼板向梯段前方的外伸长度
  'slabT' => 120.0,       # 底部楼板厚
  'floorExtra' => 250.0   # 底部楼板在梯段两侧各外伸的长度
}

RAW = $ARGS.is_a?(Hash) ? $ARGS : {}
P = {}
DEFAULTS.each do |key, value|
  raw = RAW[key]
  P[key] = (raw.nil? || raw.to_s.strip.empty?) ? value : raw.to_f
end

H = P['H']; b = P['b']; W = P['W']; tt = P['tt']
Ts = P['Ts']; Ds = P['Ds']; railH = P['railH']; railW = P['railW']; railT = P['railT']
post = P['post']; posts = P['posts'].round; landDepth = P['landDepth']
floorDepth = P['floorDepth']; slabT = P['slabT']; floorExtra = P['floorExtra']
N = P['N'].round

raise 'H 必须大于 0' unless H > 0
raise 'N 必须为不小于 3 的整数' unless N >= 3 && (P['N'] - N).abs < 1e-6
raise 'b 必须大于 0' unless b > 0
raise 'W、tt、Ts、Ds、railW、railT、post 必须大于 0' unless [W, tt, Ts, Ds, railW, railT, post].all? { |v| v > 0 }
raise 'Ds 必须大于 0 且小于层高 H' unless Ds > 0 && Ds < H
raise 'railH 必须大于 0' unless railH > 0
raise 'posts 至少为 2' unless posts >= 2
raise 'landDepth、floorDepth、slabT 必须大于 0' unless [landDepth, floorDepth, slabT].all? { |v| v > 0 }

h = H / N                         # 单级踏步高（踢面高）
L = (N - 1) * b                   # 梯段水平投影：第 1 级前缘 → 顶部平台前缘
slope = h / b                     # 坡度：每 1mm 水平前进的升高
midH = railH * 0.5                # 中横杆距前缘连线的高度
midW = [railW * 0.6, 20.0].max    # 中横杆宽
midT = [railT * 0.6, 20.0].max    # 中横杆竖向厚

M = SuKit::M2IN

# mm → 米；SuKit.p 接受米，SketchUp 内部换算为英寸
def ps_m(mm)
  mm.to_f / 1000.0
end

def ps_pt(x_mm, y_mm, z_mm)
  SuKit.p(ps_m(x_mm), ps_m(y_mm), ps_m(z_mm))
end

# 在 YZ 平面画闭合多边形（mm），沿 X 正方向拉伸 width_mm，得到棱柱。
# 返回新建的 face 数组；ents 是 Sketchup::Entities（通常是某个 Group 的）。
def ps_prism_x(ents, x0_mm, yz_mm, width_mm)
  pts = yz_mm.map { |y, z| ps_pt(x0_mm, y, z) }
  face = ents.add_face(pts)
  raise 'prism: 无法从给定轮廓生成面（检查轮廓是否共面、是否自相交）' if face.nil?
  face.reverse! if face.normal.x < 0
  raise 'prism: 轮廓法线不在 X 方向' unless face.normal.x.abs > 0.5
  face.pushpull(ps_m(width_mm) * M)
  ents.grep(Sketchup::Face)
end

model = Sketchup.active_model
path_now = model.path.to_s.tr('\\', '/')
example_root = File.expand_path('..', __dir__).tr('\\', '/') + '/'
unless path_now.include?('/Templates/') || path_now.start_with?(example_root)
  raise "安全保护：怕清空您正在画的模型，本脚本只重建模板新文档或本示例目录（#{example_root}）内的文档。当前文档：#{model.path}"
end

model.start_operation('参数楼梯示例 - 直跑钢木楼梯', true)
begin
  k = SuKit::Kit.new
  k.reset
  k.units(:m)

  # ---- 参数 → 模型的空间关系（便于看懂 / 修改）----------------------------
  # 坐标：X=梯段宽度方向（0..W 为净宽），Y=上行方向，Z=高度。
  # 第 i 级踏板上表面 z = i*h，占 y = [(i-1)b, i*b]，i=1..N-1。
  # 顶部平台顶面 z = H，从 y = L 开始；底部楼面顶面 z = 0。
  z_nose = lambda { |y| h + slope * y }   # 各踏步前缘（nosing）的连线，即梯梁顶线

  # ---- 材质、图层 ----------------------------------------------------------
  wood  = k.material('M-橡木踏板', 'B98254')
  steel = k.material('M-深色钢梯梁', '2F353A')
  hand  = k.material('M-木扶手', '8C5B3D')
  floor_mat = k.material('M-底部楼板', 'D8D4CC')

  tag_tread = k.tag('01-踏板与平台', 'B98254')
  tag_steel = k.tag('02-钢梯梁', '2F353A')
  tag_rail  = k.tag('03-扶手栏杆', '8C5B3D')
  tag_floor = k.tag('04-底部楼板', 'D8D4CC')

  make_group = lambda do |name, layer|
    g = model.entities.add_group
    g.name = name
    g.layer = layer
    g
  end

  # ---- 01 踏板（N-1 块木踏板）---------------------------------------------
  treads = make_group.call('01-踏板', tag_tread)
  (1...N).each do |i|
    z_top = i * h
    k.box_f(treads, ps_m(W / 2.0), ps_m((i - 0.5) * b), ps_m(z_top - tt),
            ps_m(W), ps_m(b), ps_m(tt), wood)
  end

  # ---- 02 钢梯梁（左右各一条斜梁）-----------------------------------------
  stringers = make_group.call('02-钢梯梁', tag_steel)
  # 梯梁顶线就是踏步前缘连线 z = h + slope*y（第一级前缘 z=h，顶部前缘 z=H）。
  # 梯梁底面是平行线 z = h + slope*y - Ds；若其低于地面 z=0，就把下端按地面切平。
  yz_stringer = if Ds > h
                  y_star = (Ds - h) / slope
                  [[0.0, h], [L, H], [L, H - Ds], [y_star, 0.0], [0.0, 0.0]]
                else
                  [[0.0, h], [L, H], [L, H - Ds], [0.0, h - Ds]]
                end
  [-Ts, W].each do |x0|
    ps_prism_x(stringers.entities, x0, yz_stringer, Ts)
  end
  stringers.entities.grep(Sketchup::Face).each do |f|
    f.material = steel
    f.back_material = steel
  end

  # ---- 03 顶部平台（木面层，板厚与踏板一致）-------------------------------
  landing = make_group.call('03-顶部平台', tag_tread)
  totalW = W + 2.0 * Ts
  k.box_f(landing, ps_m(W / 2.0), ps_m(L + landDepth / 2.0), ps_m(H - tt),
          ps_m(totalW), ps_m(landDepth), ps_m(tt), wood)

  # ---- 04 底部楼板（给楼梯一个落地参照）-----------------------------------
  floor = make_group.call('04-底部楼板', tag_floor)
  k.box_f(floor, ps_m(W / 2.0), ps_m(-floorDepth / 2.0), ps_m(-slabT),
          ps_m(totalW + 2.0 * floorExtra), ps_m(floorDepth), ps_m(slabT), floor_mat)

  # ---- 05 木扶手（两侧，顺坡度）-------------------------------------------
  handrails = make_group.call('05-木扶手', tag_rail)
  rail_top0 = h + railH
  rail_top1 = H + railH
  yz_rail = [[0.0, rail_top0], [L, rail_top1], [L, rail_top1 - railT], [0.0, rail_top0 - railT]]
  [-(Ts / 2.0), W + (Ts / 2.0)].each do |xc|
    ps_prism_x(handrails.entities, xc - railW / 2.0, yz_rail, railW)
  end
  handrails.entities.grep(Sketchup::Face).each do |f|
    f.material = hand
    f.back_material = hand
  end

  # ---- 06 中横杆（两侧，距前缘连线 midH）----------------------------------
  midrails = make_group.call('06-中横杆', tag_rail)
  mz0 = h + midH
  mz1 = H + midH
  yz_mid = [[0.0, mz0], [L, mz1], [L, mz1 - midT], [0.0, mz0 - midT]]
  [-(Ts / 2.0), W + (Ts / 2.0)].each do |xc|
    ps_prism_x(midrails.entities, xc - midW / 2.0, yz_mid, midW)
  end
  midrails.entities.grep(Sketchup::Face).each do |f|
    f.material = steel
    f.back_material = steel
  end

  # ---- 07 栏杆立柱（每侧 posts 根，从梯梁顶线立柱到扶手顶）----------------
  posts_group = make_group.call('07-栏杆立柱', tag_rail)
  [-Ts / 2.0, W + Ts / 2.0].each do |xc|
    posts.times do |j|
      y = j * L / (posts - 1).to_f
      z_base = z_nose.call(y)
      k.box_f(posts_group, ps_m(xc), ps_m(y), ps_m(z_base),
              ps_m(post), ps_m(post), ps_m(railH), steel)
    end
  end

  # ---- 白底、阴影、取景 ----------------------------------------------------
  k.white_studio!
  k.shadow_setup!(88, 55, display: true)

  # 从左前上方看：能同时看到踏板踏面、左侧两条梯梁与栏杆。
  k.camera([-3.75, -4.35, 4.35], [0.62, 2.45, 1.55], [0, 0, 1], lens: 45.0)

  model.commit_operation
rescue Exception
  model.abort_operation
  raise
end

model.active_view.refresh

# ---- 返回核算结果（供 DSH / 调用方验证）-----------------------------------
bb = k.bbox_m
expected = [ps_m(totalW + 2.0 * floorExtra), ps_m(L + landDepth + floorDepth), ps_m(H + railH + slabT)]
ok_bounds = 3.times.all? { |i| (bb[:size][i] - expected[i]).abs <= 0.005 }

groups = model.entities.grep(Sketchup::Group).map do |g|
  { 'name' => g.name, 'faces' => g.entities.grep(Sketchup::Face).size,
    'edges' => g.entities.grep(Sketchup::Edge).size }
end

$dsh_result = {
  'ok' => true,
  'params_mm' => P,
  'computed' => {
    '踏步高_h_mm' => h.round(2),
    '踏面宽_b_mm' => b.round(2),
    '2h+b_mm' => (2 * h + b).round(2),
    '踏板数量' => N - 1,
    '梯段水平投影_mm' => L.round(2),
    '顶部平台完成面_mm' => H.round(2),
    '扶手顶标高_mm' => (H + railH).round(2)
  },
  'groups' => groups,
  'bbox_m' => bb,
  'expected_bbox_m' => expected.map { |v| v.round(4) },
  'bounds_ok' => ok_bounds
}
