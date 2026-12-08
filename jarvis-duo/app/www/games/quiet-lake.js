/* duo-half-fold */
(() => {
'use strict';
const MAPS=[{"id":"jiangnan","idx":0,"name":"江南荷塘湿地","region":"太湖·江南水网","desc":"烟雨荷荡、垂柳木桩与红灯栈影相映，水草丰茂，盛产鲫鲤鲂鳑鲏与伏草黑鱼。","maxDepth":8,"worldW":92,"worldH":73,"seed":1011,"lilyDensity":1.45,"reedDensity":1.25,"rockScale":0.85,"floraStyle":"lotus","bedColors":{"sand":[0.62,0.56,0.39],"moss":[0.28,0.45,0.3],"deep":[0.13,0.28,0.29]},"waterTint":{"dayDeep":[0.015,0.125,0.155],"dayShallow":[0.052,0.275,0.235],"duskDeep":[0.024,0.068,0.108],"duskShallow":[0.082,0.152,0.135],"nightDeep":[0.008,0.028,0.068],"nightShallow":[0.02,0.068,0.112]},"zones":[{"name":"十里荷荡","cx":-21,"cz":-15,"baseDepth":2.2,"terrain":"weed","horizon":"maps/jiangnan_horizon_cove.webp","tag":"浮莲垂柳 · 浅水草区"},{"name":"柳桩浅湾","cx":-20,"cz":16,"baseDepth":1.8,"terrain":"wood","horizon":"maps/jiangnan_horizon_cove.webp","tag":"木桩栈桥 · 掩体浅湾"},{"name":"青石藕池","cx":20,"cz":-13,"baseDepth":4.8,"terrain":"reef","horizon":"maps/jiangnan_horizon.webp","tag":"太湖青石 · 藕池岩坎"},{"name":"太湖深镜","cx":13,"cz":15,"baseDepth":7.8,"terrain":"deep","horizon":"maps/jiangnan_horizon_deep.webp","tag":"浩渺深镜 · 开阔深水"}]},{"id":"mountain","idx":1,"name":"浙皖清溪山涧","region":"富春·徽州溪潭","desc":"卵石溪床清澈见底，倒木青苔与飘落红枫点缀深涧，桃花鱼、石斑与军鱼活跃。","maxDepth":12,"worldW":92,"worldH":73,"seed":2027,"lilyDensity":0.25,"reedDensity":0.85,"rockScale":1.25,"floraStyle":"stream","bedColors":{"sand":[0.7,0.62,0.46],"moss":[0.34,0.48,0.32],"deep":[0.14,0.31,0.35]},"waterTint":{"dayDeep":[0.012,0.142,0.188],"dayShallow":[0.06,0.318,0.286],"duskDeep":[0.022,0.072,0.125],"duskShallow":[0.088,0.165,0.155],"nightDeep":[0.007,0.03,0.078],"nightShallow":[0.022,0.076,0.128]},"zones":[{"name":"红枫砾滩","cx":-21,"cz":-13,"baseDepth":1.6,"terrain":"shoal","horizon":"maps/mountain_horizon_cove.webp","tag":"红枫卵石 · 清浅砾滩"},{"name":"沉木溪弯","cx":18,"cz":-16,"baseDepth":4.5,"terrain":"wood","horizon":"maps/mountain_horizon_cove.webp","tag":"青苔倒木 · 溪弯掩体"},{"name":"青岩深涧","cx":21,"cz":13,"baseDepth":11.6,"terrain":"reef","horizon":"maps/mountain_horizon_deep.webp","tag":"青岩峭壁 · 峡谷深涧"},{"name":"苔瀑回水","cx":-16,"cz":16,"baseDepth":6.8,"terrain":"deep","horizon":"maps/mountain_horizon.webp","tag":"飞瀑回潭 · 幽碧深池"}]},{"id":"yangtze","idx":2,"name":"长江烟波大江","region":"荆江·鄱阳江汉","desc":"浩淼江面耸立航标木桩与巨型暗礁，翘嘴鳡鱼巡游，深槽潜藏巨鲇与长江古鲟。","maxDepth":24,"worldW":102,"worldH":79,"seed":3049,"lilyDensity":0.15,"reedDensity":1.05,"rockScale":1.4,"floraStyle":"river","bedColors":{"sand":[0.56,0.5,0.38],"moss":[0.26,0.38,0.32],"deep":[0.09,0.2,0.26]},"waterTint":{"dayDeep":[0.013,0.098,0.148],"dayShallow":[0.042,0.218,0.214],"duskDeep":[0.025,0.058,0.102],"duskShallow":[0.078,0.132,0.128],"nightDeep":[0.007,0.022,0.058],"nightShallow":[0.018,0.056,0.098]},"zones":[{"name":"荻花江洲","cx":-25,"cz":-16,"baseDepth":4.5,"terrain":"weed","horizon":"maps/yangtze_horizon_cove.webp","tag":"荻花芦洲 · 浅湾水草"},{"name":"航标沙坎","cx":23,"cz":-15,"baseDepth":10.2,"terrain":"shoal","horizon":"maps/yangtze_horizon_cove.webp","tag":"航标沙坎 · 缓流浅滩"},{"name":"暗礁航槽","cx":-20,"cz":18,"baseDepth":17.5,"terrain":"reef","horizon":"maps/yangtze_horizon.webp","tag":"江底暗礁 · 乱石激流"},{"name":"江心龙渊","cx":20,"cz":16,"baseDepth":23.8,"terrain":"deep","horizon":"maps/yangtze_horizon_deep.webp","tag":"江心龙渊 · 万丈深槽"}]},{"id":"north","idx":3,"name":"北国冷湖松林","region":"黑龙江·喀纳斯寒潭","desc":"苍翠松林岛屿与玄武黑岩倒映幽蓝寒潭，栖息着哲罗鲑、白斑狗鱼与黑龙江达氏鳇。","maxDepth":28,"worldW":102,"worldH":79,"seed":4073,"lilyDensity":0.05,"reedDensity":0.65,"rockScale":1.42,"floraStyle":"alpine","bedColors":{"sand":[0.48,0.49,0.46],"moss":[0.2,0.35,0.34],"deep":[0.07,0.16,0.28]},"waterTint":{"dayDeep":[0.009,0.082,0.172],"dayShallow":[0.032,0.205,0.262],"duskDeep":[0.018,0.05,0.122],"duskShallow":[0.062,0.12,0.158],"nightDeep":[0.006,0.017,0.07],"nightShallow":[0.016,0.048,0.116]},"zones":[{"name":"青松礁岬","cx":-25,"cz":-16,"baseDepth":4.5,"terrain":"reef","horizon":"maps/north_horizon_cove.webp","tag":"青松岩岬 · 花岗礁岸"},{"name":"冷泉砾坡","cx":25,"cz":-13,"baseDepth":11,"terrain":"shoal","horizon":"maps/north_horizon.webp","tag":"冷泉砾坡 · 桦林浅滩"},{"name":"玄武深峡","cx":-21,"cz":18,"baseDepth":19.5,"terrain":"grotto","horizon":"maps/north_horizon_deep.webp","tag":"玄武深峡 · 寒岩暗窟"},{"name":"寒潭冰渊","cx":18,"cz":18,"baseDepth":27.8,"terrain":"deep","horizon":"maps/north_horizon_deep.webp","tag":"寒潭冰渊 · 幽蓝深渊"}]},{"id":"karst","idx":4,"name":"西南喀斯特秘潭","region":"漓江·洱海·澜沧秘境","desc":"青白喀斯特石峰拔水而起，碧玉清泉直透潭底，藏有雅鱼、金线鲃、芝麻剑与巨魾。","maxDepth":20,"worldW":96,"worldH":76,"seed":5099,"lilyDensity":0.55,"reedDensity":0.75,"rockScale":1.35,"floraStyle":"karst","bedColors":{"sand":[0.76,0.73,0.62],"moss":[0.24,0.52,0.38],"deep":[0.08,0.29,0.32]},"waterTint":{"dayDeep":[0.009,0.152,0.176],"dayShallow":[0.056,0.365,0.305],"duskDeep":[0.02,0.075,0.118],"duskShallow":[0.085,0.178,0.158],"nightDeep":[0.006,0.032,0.074],"nightShallow":[0.02,0.084,0.125]},"zones":[{"name":"碧玉浅滩","cx":-23,"cz":-15,"baseDepth":3,"terrain":"shoal","horizon":"maps/karst_horizon_cove.webp","tag":"碧玉浅滩 · 石阶钙华"},{"name":"青峰石林","cx":21,"cz":-15,"baseDepth":8.6,"terrain":"reef","horizon":"maps/karst_horizon.webp","tag":"青峰石林 · 喀斯特岩礁"},{"name":"暗河涌口","cx":-18,"cz":16,"baseDepth":14.8,"terrain":"grotto","horizon":"maps/karst_horizon_deep.webp","tag":"暗河涌口 · 溶洞暗泉"},{"name":"天镜深窟","cx":18,"cz":16,"baseDepth":19.8,"terrain":"deep","horizon":"maps/karst_horizon_deep.webp","tag":"天镜深窟 · 幽潭绝壁"}]},{"id":"lingnan","idx":5,"name":"岭南榕溪暖水","region":"珠江·丹霞暖水湾","desc":"丹霞红岩映衬古榕垂根与肥阔浮莲，暖水生机盎然，土鲮、七星鱼、大刺鳅群聚。","maxDepth":16,"worldW":96,"worldH":76,"seed":6121,"lilyDensity":1.15,"reedDensity":1.2,"rockScale":1.05,"floraStyle":"tropic","bedColors":{"sand":[0.7,0.52,0.36],"moss":[0.32,0.5,0.25],"deep":[0.15,0.28,0.22]},"waterTint":{"dayDeep":[0.018,0.128,0.126],"dayShallow":[0.072,0.29,0.195],"duskDeep":[0.034,0.072,0.09],"duskShallow":[0.108,0.168,0.114],"nightDeep":[0.01,0.03,0.054],"nightShallow":[0.026,0.074,0.092]},"zones":[{"name":"古榕气根湾","cx":-23,"cz":-15,"baseDepth":2.4,"terrain":"wood","horizon":"maps/lingnan_horizon_cove.webp","tag":"古榕气根 · 树荫掩体"},{"name":"暖水莲洲","cx":20,"cz":-13,"baseDepth":5.8,"terrain":"weed","horizon":"maps/lingnan_horizon.webp","tag":"暖水莲洲 · 茂盛水草"},{"name":"丹霞红礁","cx":-20,"cz":16,"baseDepth":11.2,"terrain":"reef","horizon":"maps/lingnan_horizon_deep.webp","tag":"丹霞红礁 · 暖流石缝"},{"name":"珠江暖渊","cx":20,"cz":15,"baseDepth":15.8,"terrain":"deep","horizon":"maps/lingnan_horizon_deep.webp","tag":"珠江暖渊 · 丹崖深槽"}]},{"id":"plateau","idx":6,"name":"青藏高原圣湖","region":"青海湖·雅鲁藏布","desc":"雪域湛蓝琉璃湖面澄澈如天镜，礁石上叠起玛尼石堆与五彩经幡，湟鱼与高原裂腹鱼洄游。","maxDepth":26,"worldW":102,"worldH":79,"seed":7159,"lilyDensity":0,"reedDensity":0.35,"rockScale":1.38,"floraStyle":"plateau","bedColors":{"sand":[0.72,0.69,0.6],"moss":[0.28,0.44,0.42],"deep":[0.06,0.17,0.32]},"waterTint":{"dayDeep":[0.008,0.095,0.225],"dayShallow":[0.035,0.275,0.345],"duskDeep":[0.018,0.054,0.148],"duskShallow":[0.068,0.145,0.205],"nightDeep":[0.005,0.02,0.088],"nightShallow":[0.016,0.062,0.152]},"zones":[{"name":"经幡白石滩","cx":-25,"cz":-16,"baseDepth":3.8,"terrain":"shoal","horizon":"maps/plateau_horizon_cove.webp","tag":"经幡白石 · 圣湖浅砾"},{"name":"湟鱼洄游湾","cx":23,"cz":-15,"baseDepth":9.4,"terrain":"weed","horizon":"maps/plateau_horizon.webp","tag":"洄游清湾 · 高原浅草"},{"name":"玛尼深礁","cx":-20,"cz":18,"baseDepth":17.6,"terrain":"reef","horizon":"maps/plateau_horizon_deep.webp","tag":"玛尼深礁 · 冷岩峭坡"},{"name":"圣湖蓝渊","cx":20,"cz":16,"baseDepth":25.8,"terrain":"deep","horizon":"maps/plateau_horizon_deep.webp","tag":"圣湖蓝渊 · 极寒天镜"}]},{"id":"yellowriver","idx":7,"name":"黄河古渡沙洲","region":"晋陕·中原黄河湿地","desc":"琥珀金绿河水绕过层叠黄土沙洲与古渡系船木桩，秋苇摇风，盛产金鳞黄河鲤与大江巨鲇。","maxDepth":18,"worldW":99,"worldH":76,"seed":8191,"lilyDensity":0.12,"reedDensity":1.4,"rockScale":1.15,"floraStyle":"yellowriver","bedColors":{"sand":[0.76,0.62,0.36],"moss":[0.48,0.46,0.28],"deep":[0.22,0.24,0.16]},"waterTint":{"dayDeep":[0.052,0.092,0.072],"dayShallow":[0.165,0.195,0.112],"duskDeep":[0.048,0.056,0.052],"duskShallow":[0.145,0.125,0.075],"nightDeep":[0.016,0.024,0.032],"nightShallow":[0.044,0.056,0.054]},"zones":[{"name":"古渡木桩湾","cx":-23,"cz":-15,"baseDepth":2.8,"terrain":"wood","horizon":"maps/yellowriver_horizon_cove.webp","tag":"古渡木桩 · 苇岸栈影"},{"name":"金沙浅洲","cx":23,"cz":-13,"baseDepth":6.2,"terrain":"shoal","horizon":"maps/yellowriver_horizon.webp","tag":"金沙浅洲 · 琥珀沙坪"},{"name":"黄河回水槽","cx":-20,"cz":16,"baseDepth":12.6,"terrain":"reef","horizon":"maps/yellowriver_horizon_deep.webp","tag":"黄河回槽 · 礁石急弯"},{"name":"龙门深泓","cx":18,"cz":16,"baseDepth":17.8,"terrain":"deep","horizon":"maps/yellowriver_horizon_deep.webp","tag":"龙门深泓 · 大河深槽"}]},{"id":"dongting","idx":8,"name":"洞庭芦苇云泽","region":"洞庭·洪泽万顷湿地","desc":"苍茫烟泽间遍布金穗芦苇洲、渔家竹簖与浮水菱角叶，翘嘴、武昌鱼、大银鱼与鳜鱼云集。","maxDepth":15,"worldW":99,"worldH":76,"seed":9203,"lilyDensity":1.25,"reedDensity":1.65,"rockScale":0.85,"floraStyle":"marsh","bedColors":{"sand":[0.58,0.56,0.42],"moss":[0.26,0.44,0.32],"deep":[0.11,0.25,0.26]},"waterTint":{"dayDeep":[0.015,0.116,0.138],"dayShallow":[0.05,0.26,0.222],"duskDeep":[0.025,0.066,0.098],"duskShallow":[0.084,0.148,0.126],"nightDeep":[0.008,0.026,0.062],"nightShallow":[0.02,0.064,0.102]},"zones":[{"name":"金穗芦洲","cx":-23,"cz":-15,"baseDepth":2.4,"terrain":"weed","horizon":"maps/dongting_horizon_cove.webp","tag":"金穗芦洲 · 茂密苇荡"},{"name":"竹簖菱荡","cx":21,"cz":-15,"baseDepth":5.6,"terrain":"wood","horizon":"maps/dongting_horizon_cove.webp","tag":"竹簖菱荡 · 渔桩掩体"},{"name":"云梦暗沟","cx":-20,"cz":16,"baseDepth":10.2,"terrain":"reef","horizon":"maps/dongting_horizon.webp","tag":"云梦暗沟 · 隐礁深坎"},{"name":"洞庭浩泽","cx":18,"cz":16,"baseDepth":14.8,"terrain":"deep","horizon":"maps/dongting_horizon_deep.webp","tag":"洞庭浩泽 · 八百里深波"}]}];
const SPECIES=[[0,"鲫鱼","鲤科",0,511,[0.5,6],[12,28,36],0.8,0.72,0,["#6b7c6e","#e3e6dc","#7b8475","#b7bfae"],0,0,"体侧扁银灰，无口须，遍布中国各水系浅草区。",["weed","wood","shoal"]],[1,"银鲫","鲤科",0,137,[1,8],[16,36,46],1.6,0.65,0,["#5f6f79","#eaedf0","#76828c","#c6d0d8"],0,0,"方正银鲫体高背厚、银鳞闪亮，耐寒喜静水。",["weed","wood","shoal"]],[2,"高背鲫","鲤科",1,81,[1,8],[18,38,48],1.9,0.55,0,["#6e765c","#e7e2cc","#7d7e65","#c8be96"],0,0,"背弓高隆如驼峰，西南滇池与江南湖泊名鲫。",["weed","wood","shoal"]],[3,"鲤鱼","鲤科",0,511,[1,12],[22,65,86],4.8,0.55,0,["#7b6b45","#e9dbb2","#b95638","#c89c4d"],0,1,"口角具两对触须，尾鳍下叶泛橘红，底栖拱泥觅食。",["weed","wood","shoal","reef"]],[4,"黄河鲤","鲤科",1,140,[2,14],[28,76,98],6.8,0.35,0,["#b88c32","#f6e5ad","#d4532c","#e6ba4c"],0,1,"金鳞赤尾、体态修长，有口须两对，逆流力强。",["shoal","reef","deep"]],[5,"锦鲤","鲤科",1,291,[0.5,6],[20,62,85],4.2,0.85,0,["#e6532c","#f9f6ee","#f28d3b","#2a2726"],4,1,"红白绯斑明艳，具口须两对，浅水荷影下格外醒目。",["weed","wood"]],[6,"草鱼","鲤科",0,439,[1,10],[30,92,118],9.5,0.5,0,["#5f6d46","#e0dec9","#727858","#9ca47c"],0,2,"四大家鱼之一，体呈圆筒茶黄色，无须，喜食水草芦苇。",["weed","wood"]],[7,"青鱼","鲤科",1,421,[3,18],[38,125,158],22,0.22,0,["#2b3b42","#c8d0d2","#222e35","#51646c"],0,2,"青黑大鳞、咽齿粗壮，潜伏深水底层啃食螺蚬，劲道极猛。",["reef","deep"]],[8,"白鲢","鲤科",0,423,[0.5,7],[26,78,100],6.2,0.58,2,["#6d858c","#f1f5f6","#8ca0a6","#b9cbd0"],8,2,"眼位偏低、体侧银白细鳞，善跃出水面，滤食浮游藻类。",["weed","deep"]],[9,"花鲢","鲤科",1,423,[1,10],[32,96,126],12.5,0.35,0,["#555c50","#dad8ca","#4d5249","#2e312c"],3,2,"又称鳙鱼、胖头鱼，头宽大、体背灰黑带不规则暗斑。",["wood","deep"]],[10,"团头鲂","鲤科",0,293,[1,8],[18,42,54],2.2,0.62,1,["#687882","#e7ecef","#576570","#9fb0ba"],0,1,"即武昌鱼，体高侧扁呈菱形，头小吻圆，青灰泛银光。",["weed","wood"]],[11,"长春鳊","鲤科",0,429,[1,9],[18,40,52],2,0.55,1,["#73848b","#ebf0f2","#627179","#b0c0c6"],0,1,"菱形侧扁、背鳍具硬刺，分布于长江至松花江中下层。",["weed","wood","shoal"]],[12,"三角鲂","鲤科",1,294,[2,10],[20,46,58],2.6,0.42,1,["#5c6c77","#e2e9ed","#465560","#8da0ad"],0,1,"体背高耸近三角形，栖于江河清流与水库岩坡。",["reef","wood","deep"]],[13,"餐条","鲤科",0,447,[0.5,3],[9,18,24],0.25,0.88,2,["#7b96a6","#f4f7f9","#a3b9c5","#cbe0ea"],8,3,"俗称白条，体细长侧扁银光闪烁，成群贴水面穿梭。",["shoal","weed","wood"]],[14,"翘嘴鲌","鲤科",1,429,[1,10],[26,86,112],7.5,0.48,2,["#607885","#f2f6f8","#7d93a0","#c3d5df"],8,3,"口上位下颌明显上翘，银鳞锐目，中上层迅猛捕食小鱼。",["deep","reef","shoal"]],[15,"蒙古鲌","鲤科",1,397,[1,10],[22,56,72],3.5,0.42,2,["#6b7d85","#eff3f4","#d66847","#b8cbd3"],8,3,"俗称红尾，尾鳍下叶橘红耀眼，善在微风水面追饵。",["deep","reef","wood"]],[16,"红鳍原鲌","鲤科",0,295,[1,7],[15,34,44],1.1,0.58,1,["#70828b","#eef2f4","#df6c4f","#bccbd2"],8,3,"体略高侧扁，各鳍带淡橘红色，常见于湖湾中层。",["weed","wood","shoal"]],[17,"青梢鲌","鲤科",0,293,[0.5,6],[16,36,46],1.2,0.62,2,["#5f7a7c","#eef4f4","#7b9396","#b9d0d2"],8,3,"背青灰腹银白，嘴微翘，喜集群游弋于清澈大湖。",["weed","deep","shoal"]],[18,"鳡鱼","鲤科",2,421,[2,16],[45,148,185],28,0.16,2,["#5c6f68","#e8eeec","#a58f56","#8ea39b"],8,3,"淡水“水老虎”，尖吻巨口圆筒长身，爆发极快极易切线。",["deep","reef"]],[19,"鯮鱼","鲤科",2,260,[2,14],[36,102,130],14,0.14,2,["#556970","#e6ecef","#7b8d94","#a9bcc4"],8,3,"长江特有凶猛长吻鱼，头长占体长近三分之一。",["deep","reef"]],[20,"赤眼鳟","鲤科",0,423,[1,8],[18,44,56],2.2,0.55,2,["#6b7a69","#eaece3","#c9583e","#d64234"],0,3,"眼眶上缘具醒目红斑，体圆筒状，爆发力强又称红眼。",["shoal","reef","wood"]],[21,"宽鳍鱲","鲤科",0,179,[0.5,4],[8,17,22],0.25,0.84,2,["#4d6e82","#f5e8de","#e05c5c","#3580a8"],6,3,"溪流“桃花鱼”，雄鱼发色具蓝绿竖带与绯红颊腹，臀鳍飘长。",["shoal"]],[22,"马口鱼","鲤科",0,187,[0.5,5],[10,22,28],0.35,0.8,2,["#4e6778","#f3ebe1","#db6a4a","#3a7a99"],6,3,"口裂大呈W形凹凸，繁殖期泛粉蓝彩虹色，善扑水面飞虫。",["shoal","wood"]],[23,"长鳍马口鱼","鲤科",1,50,[0.5,5],[11,24,30],0.45,0.7,2,["#3e5e78","#f1e8dc","#e56544","#2e739e"],6,3,"胸鳍臀鳍修长如翼，婚姻色浓烈，栖于江南与岭南清溪。",["shoal","wood"]],[24,"麦穗鱼","鲤科",0,511,[0.5,3],[5,11,15],0.12,0.82,2,["#6b7458","#dfe1d4","#8a9176","#353c30"],5,5,"体小略扁，侧中具一道墨黑纵带，浅滩草丛极常见。",["weed","shoal","wood"]],[25,"中华鳑鲏","鲤科",0,295,[0.5,3],[5,9,12],0.1,0.78,1,["#4d8696","#f4d7dc","#e06278","#35b4c4"],5,0,"体高菱形，尾柄蓝绿霓虹闪耀，与河蚌共生繁育。",["weed"]],[26,"高体鳑鲏","鲤科",1,307,[0.5,3],[5,10,13],0.12,0.72,1,["#3f7d8f","#f5cbd4","#e8546e","#56c7a8"],5,0,"身姿如彩色菱镜，雄鱼发色时背红腹紫、臀鳍镶白边。",["weed"]],[27,"彩石鳑鲏","鲤科",1,18,[0.5,4],[6,11,14],0.14,0.65,1,["#3c7b6e","#f2dfc4","#dc6a48","#38a4b8"],5,0,"山涧清流原生彩鱼，鳍缘鲜橘配青绿金属反光。",["shoal","reef"]],[28,"兴凯鱊","鲤科",1,9,[0.5,4],[7,13,17],0.18,0.62,1,["#5c818a","#e8eff0","#7ba2ad","#4399ad"],5,0,"北方冷湖大型鳑鲏类，体侧蓝银晶亮，优雅灵动。",["shoal","weed"]],[29,"光唇鱼","鲤科",0,50,[0.5,6],[12,24,30],0.55,0.72,0,["#746b4c","#ece4c8","#c28c44","#2e2d26"],1,0,"溪流“石斑鱼”，体侧具5至6条醒目黑褐色横带，具短须。",["reef","shoal"]],[30,"云南光唇鱼","鲤科",1,16,[1,7],[13,26,33],0.65,0.58,0,["#6b704a","#ede5c5","#ba833c","#2d3224"],1,0,"西南喀斯特清流精灵，竖纹清晰，喜贴灰岩刮食藻类。",["reef","grotto"]],[31,"军鱼","鲤科",1,50,[1,10],[22,56,72],4.5,0.44,0,["#557258","#e8efe4","#cf7b3a","#9fb886"],0,3,"光倒刺鲃，大鳞青绿泛金，逆激流冲刺极猛，溪钓名物。",["reef","shoal"]],[32,"中华倒刺鲃","鲤科",1,22,[2,12],[24,62,78],5.2,0.36,0,["#47695c","#e4ece8","#c46d3e","#87aa97"],0,3,"俗称青波，背青绿腹银白，唇厚具两对须，栖急流石缝。",["reef","grotto"]],[33,"齐口裂腹鱼","鲤科",2,82,[2,12],[20,48,62],2.8,0.28,0,["#5a6c66","#e4e8e1","#8c7f5a","#2e3a36"],2,0,"雅安名产“雅鱼”，细鳞青灰带微斑，喜冷凉清澈激流。",["reef","grotto"]],[34,"重口裂腹鱼","鲤科",2,84,[3,15],[24,58,74],3.8,0.22,0,["#546458","#e0e3d6","#a87942","#2d352d"],2,0,"唇厚肉质分叶，西南急流深潭珍稀冷水裂腹鱼。",["reef","grotto","deep"]],[35,"白甲鱼","鲤科",1,86,[2,10],[20,46,60],2.4,0.4,0,["#5d7578","#eef3f4","#7e9599","#b7cdd0"],0,0,"下颌具锋利角质前缘，体被大银鳞，善刮食青石着生藻。",["reef"]],[36,"华鲮","鲤科",1,22,[2,11],[20,45,58],2.3,0.35,0,["#4c6c5d","#dce7df","#6c8c7b","#2f4e42"],0,0,"俗称青龙棒，体圆润青翠，喜潜伏西南峡谷青岩深流。",["reef","grotto"]],[37,"土鲮","鲤科",0,32,[1,9],[18,38,48],1.6,0.56,0,["#54736c","#e8f0ee","#688880","#2f6e78"],0,0,"胸鳍上方具蓝绿菱斑，岭南珠江水系最具代表性底层鱼。",["shoal","wood","reef"]],[38,"卷口鱼","鲤科",2,48,[2,12],[18,36,46],1.5,0.25,0,["#486b68","#e5ecea","#c97442","#2d4c49"],0,0,"岭南名贵“嘉鱼”，吻端肉唇下卷，只生于清冽溶洞暗泉。",["grotto"]],[39,"抚仙金线鲃","鲤科",3,80,[6,19],[14,28,36],0.85,0.08,0,["#c8a042","#faf0c5","#e2b84f","#ffe382"],5,0,"西南喀斯特溶洞秘珍，体呈半透明淡金，侧线泛金丝光。",["grotto"]],[40,"铜鱼","鲤科",1,404,[4,18],[20,44,56],2.2,0.22,2,["#8a6a3f","#e8d8b5","#a47c44","#c79d58"],0,1,"长江名产“水密子”，体泛古铜金属光，深流底栖。",["deep","reef"]],[41,"唇䱻","鲤科",0,431,[2,10],[18,36,46],1.3,0.45,2,["#737c6d","#e8ebe2","#8e9682","#3b4238"],2,0,"吻尖唇厚，体侧沿侧线排布一列暗点，栖沙砾底层。",["shoal","reef"]],[42,"花䱻","鲤科",0,439,[1,8],[15,32,42],1,0.55,2,["#7c765a","#ece7d4","#9e946e","#363326"],2,0,"俗称季郎鱼，体侧与背鳍满布清晰黑褐色斑点，溪湖均见。",["shoal","reef","wood"]],[43,"棒花鱼","鲤科",0,511,[0.5,4],[7,13,17],0.14,0.68,11,["#7c7258","#e5dec8","#9c9072","#3e3828"],2,0,"底栖小圆棒形鱼，体侧一排圆褐斑，常静卧沙石间。",["shoal"]],[44,"蛇鮈","鲤科",0,439,[1,7],[12,23,30],0.4,0.54,11,["#787d6b","#e8eae0","#959a86","#3d4236"],2,0,"俗称船钉子，吻长具一对须，体细圆布细斑，贴沙底钻行。",["shoal"]],[45,"瓦氏雅罗鱼","鲤科",0,136,[1,10],[18,38,48],1.4,0.58,2,["#5f757e","#eef2f4","#c4684a","#9eb5bf"],0,0,"东北名鱼“华子鱼”，银白细鳞微红鳍，冷水清湖常见。",["shoal","reef","deep"]],[46,"湖拟鲤","鲤科",0,8,[1,9],[16,34,44],1.2,0.56,0,["#5b7179","#eaefef","#cf6042","#d8563a"],0,0,"新疆与东北冷水银鲤，虹膜橙红、腹鳍与臀鳍鲜红。",["shoal","weed","deep"]],[47,"唐鱼","鲤科",2,32,[0.5,2.5],[3.5,6,8],0.06,0.72,2,["#4d6b64","#f2e5d2","#e44c3c","#f6d458"],5,5,"“白云金丝”，岭南山溪极品原生观赏小鱼，体侧耀眼金红线。",["shoal","wood"]],[48,"胭脂鱼","亚口鱼科",3,276,[4,20],[30,88,115],9,0.14,3,["#c84d46","#f0dec8","#352e30","#292224"],1,1,"高帆背鳍如“一帆风顺”，红黑斜带相间，长江珍稀旗舰物种。",["deep","reef"]],[49,"鳜鱼","鳜科",1,439,[2,12],[22,54,70],4.2,0.34,4,["#8a8b52","#e8e3c5","#6a6c3e","#343722"],3,4,"即桂鱼，高背硬棘、巨口翘颌，黄绿体披云状暗斑伏击石间。",["reef","wood"]],[50,"斑鳜","鳜科",2,310,[2,13],[18,42,56],2.6,0.25,4,["#6b744c","#dfe0c6","#545b3a","#262c1c"],7,4,"体侧布满醒目黑环圆斑，喜栖急流岩礁缝隙。",["reef","grotto"]],[51,"大眼鳜","鳜科",1,294,[2,11],[16,36,48],1.8,0.3,4,["#8e8656","#ece5c8","#746c44","#3c3722"],3,4,"眼径硕大如珠，体色偏黄褐带竖斑，夜幕后异常活跃。",["reef","wood","deep"]],[52,"暗鳜","鳜科",2,50,[3,12],[16,34,44],1.6,0.2,4,["#525c4a","#cfd4c2","#3e4638","#20261d"],3,4,"体色深沉青褐，善隐匿于山涧深潭暗影巨石下。",["grotto","reef"]],[53,"松江鲈","杜父鱼科",3,261,[1,8],[11,20,26],0.45,0.14,12,["#7a6b4e","#e9dfc4","#d96c3e","#362d1f"],3,4,"中国四大名鱼之“四鳃鲈”，鳃盖橙红纹宛若双鳃，底栖珍稀。",["reef","wood"]],[54,"大口黑鲈","太阳鱼科",1,307,[1,9],[22,52,68],3.8,0.46,4,["#4f6c47","#e8eee2","#5d7452","#263824"],5,4,"归化淡水路亚名鱼，体侧深绿纵带，常藏于倒木荷叶边缘。",["wood","weed"]],[55,"蓝鳃太阳鱼","太阳鱼科",0,291,[0.5,5],[11,24,32],0.65,0.72,4,["#3e757a","#f0a848","#4d8286","#1d3852"],1,4,"鳃盖后缘具深蓝黑耳斑，胸腹泛暖橘色，生性好斗。",["weed","wood"]],[56,"罗非鱼","慈鲷科",0,32,[0.5,8],[16,40,52],2.4,0.65,4,["#5f6d6c","#e2e6e4","#707d7c","#343e3e"],1,4,"岭南暖水极常见归化鱼，背鳍硬棘高耸，尾鳍具清晰竖纹。",["weed","wood","shoal"]],[57,"星洲红鱼","慈鲷科",1,32,[1,8],[18,42,54],2.5,0.68,4,["#eb6c52","#fde4d4","#f08568","#c84034"],4,4,"岭南暖水粉红变种，通体珊瑚橘粉，阳光下艳丽夺目。",["weed","wood"]],[58,"黄颡鱼","鲿科",0,447,[1,10],[14,28,36],0.75,0.36,7,["#b89634","#f2df78","#6d5c28","#2d2a1c"],3,2,"俗称嘎牙子、昂刺，无鳞具四对须与脂鳍，明黄披黑斑。",["wood","reef","weed"]],[59,"瓦氏黄颡鱼","鲿科",1,406,[2,14],[18,40,52],1.8,0.25,7,["#8c7c3e","#e0d48a","#564c28","#29261b"],3,2,"江黄颡体型更大，尾鳍深叉，夜幕后沿江底石滩巡游。",["reef","deep"]],[60,"长吻鮠","鲿科",2,406,[4,20],[30,82,108],8.5,0.16,7,["#8a8980","#f2eee6","#74736c","#b8b4aa"],0,2,"长江名贵“江团”，吻圆锥突出、脂鳍发达、通体粉灰无鳞。",["deep","reef"]],[61,"乌苏里拟鲿","鲿科",1,397,[3,16],[24,62,82],4.2,0.22,7,["#5a6058","#d8ddd2","#474c46","#838a80"],0,2,"体细长灰褐、四对长须、胸背具硬刺，北国与大江名鲜。",["deep","reef"]],[62,"斑鳠","鲿科",2,48,[4,18],[28,76,98],7.8,0.14,7,["#5f6052","#dedbc6","#4b4c40","#1f201a"],2,2,"珠江名物“芝麻剑”，体表满布细腻芝麻黑点，肉质鲜美绝伦。",["reef","grotto"]],[63,"大鳍鳠","鲿科",1,22,[3,15],[20,48,62],2.6,0.2,7,["#585a50","#d4d4c6","#45463e","#7d7e70"],0,2,"俗称石扁头，脂鳍极长而高大，喜贴西南激流岩底。",["reef","grotto"]],[64,"丝尾鳠","鲿科",2,48,[4,18],[32,92,118],11.5,0.15,7,["#60686c","#e4eaec","#4e5559","#98a4aa"],0,2,"尾鳍上叶拉成细长丝状，长须飘逸，西南深江大型鳠鱼。",["deep","grotto"]],[65,"巨魾","鮡科",3,80,[8,20],[55,165,210],46,0.04,7,["#8a7042","#e5d4a6","#66522e","#382c18"],3,2,"澜沧江传奇“面瓜鱼”，阔口厚皮黄褐大斑，深渊霸主需重线。",["deep","grotto"]],[66,"中华纹胸鮡","鮡科",1,82,[1,7],[10,20,26],0.35,0.3,7,["#746444","#dfd3b2","#5d4f34","#332a1a"],3,2,"胸部具吸附褶皱，体扁平斑驳，稳吸附于激流卵石之上。",["shoal","reef"]],[67,"大口鲇","鲇科",1,439,[3,18],[34,108,138],16.5,0.16,6,["#4a5248","#d2d6cc","#3a4038","#222821"],3,2,"又称大口鲶，阔嘴长须、无鳞滑溜，夜伏深槽猛吞活饵。",["deep","wood","reef"]],[68,"怀头鲇","鲇科",2,8,[5,24],[44,138,175],26,0.1,6,["#3e484a","#c8d0d2","#2f383a","#1c2325"],3,2,"东北冷水巨鲇，头宽大尾扁长，潜藏寒潭深渊极少现身。",["deep","grotto"]],[69,"胡子鲶","胡子鲶科",0,49,[1,9],[18,44,58],2.2,0.32,6,["#544d42","#d6cfbf","#433d34","#7c7364"],0,2,"俗称塘鲺，四对长须、背鳍极长，耐低氧栖岭南泥底。",["weed","wood"]],[70,"乌鳢","鳢科",1,431,[0.5,7],[28,76,98],6.5,0.38,5,["#383e32","#c8ccb8","#2d3328","#181d15"],3,2,"俗称黑鱼，圆筒长身蛇首阔口，体侧两行墨黑豹斑伏荷叶下。",["weed","wood"]],[71,"斑鳢","鳢科",1,32,[0.5,7],[26,68,88],5.4,0.35,5,["#464a38","#d2d4be","#363a2c","#1e2218"],3,2,"岭南“生鱼”，头顶具一字形暗纹，凶猛护巢。",["weed","wood"]],[72,"月鳢","鳢科",1,306,[0.5,5],[14,28,36],0.85,0.42,5,["#4d5c4e","#dce0cc","#3e5862","#d86b3a"],7,4,"即“七星鱼”，体侧散落珠光星点，尾柄基部具鲜明彩边眼斑。",["weed","wood"]],[73,"白斑狗鱼","狗鱼科",2,8,[2,16],[38,112,145],15,0.24,5,["#446246","#e6ecd8","#a85f3e","#c9d494"],7,3,"北国“淡水狼”，鸭嘴长吻满口利齿，橄榄绿体缀奶油色圆斑。",["weed","reef","shoal"]],[74,"黑斑狗鱼","狗鱼科",2,8,[2,14],[34,96,125],11.5,0.22,5,["#6e7b6a","#edf1e8","#8a7454","#242b23"],2,3,"黑龙江特产银灰狗鱼，通体密布墨黑豹纹圆点，伏击如箭。",["weed","reef","shoal"]],[75,"哲罗鲑","鲑科",3,8,[5,26],[52,160,200],38,0.08,8,["#5a6058","#e8d6c8","#c84c38","#242826"],2,3,"北国寒潭传奇“大红鱼”，体长具脂鳍，满布黑斑、尾鳍铜红。",["deep","grotto"]],[76,"细鳞鲑","鲑科",2,72,[2,14],[24,58,76],3.8,0.26,8,["#5f6d5a","#ebdfcc","#b66446","#2a3026"],2,3,"冷溪珍鲑，具脂鳍，体侧黑斑与淡红斑交错，只生清冷泉流。",["shoal","reef"]],[77,"黑龙江茴鱼","鲑科",2,8,[1,10],[20,42,54],1.8,0.34,8,["#586b7e","#e8edf2","#7c65a6","#4ca5c4"],5,3,"高大绚丽彩帆背鳍，具脂鳍，有“冷水蝴蝶”之美誉。",["shoal","reef"]],[78,"大马哈鱼","鲑科",2,8,[3,18],[42,88,112],9.8,0.18,8,["#5e757a","#e4e9eb","#b5564c","#8c3d46"],1,3,"东北秋汛洄游名鲑，具脂鳍，繁殖期体侧浮现紫红云纹。",["deep","shoal"]],[79,"虹鳟","鲑科",1,74,[1,12],[24,58,74],3.6,0.45,8,["#517268","#eef2f0","#7c8e88","#df6a8a"],5,3,"山涧冷泉名鳟，具脂鳍与细点，体侧贯通一道霓虹粉红纵带。",["shoal","reef","deep"]],[80,"金鳟","鲑科",2,74,[2,12],[24,54,70],3.4,0.48,8,["#f2b838","#fff6cc","#f6983c","#f06848"],5,3,"通体灿烂鎏金泛橘红侧带，游弋冷泉深碧中宛如流金。",["shoal","reef","grotto"]],[81,"江鳕","江鳕科",2,8,[6,26],[30,76,98],6.2,0.1,6,["#6b6648","#ddd8bc","#58533b","#2e2d1e"],3,5,"唯一纯淡水鳕鱼，下颌正中独生一根短须，潜伏深寒石窟。",["grotto","deep"]],[82,"中华鲟","鲟科",3,388,[10,24],[80,220,260],78,0.03,9,["#4d5d66","#e6eae8","#3d4c54","#8a9aa2"],0,2,"长江活化石，尖吻四须、五列菱形骨板与鲨式歪尾，传奇巨物。",["deep"]],[83,"长江鲟","鲟科",3,260,[8,22],[55,138,172],34,0.04,9,["#5a6760","#e8e8dc","#47534d","#9aa698"],0,2,"达氏鲟，终生栖息长江中上游深槽，骨板锐利、体态古朴。",["deep"]],[84,"达氏鳇","鲟科",3,8,[12,28],[90,250,295],96,0.02,9,["#465258","#dfe5e6","#374247","#7e8e94"],0,2,"黑龙江淡水之王“鳇鱼”，巨吻阔口披五行骨板，需10号巨物线。",["deep"]],[85,"施氏鲟","鲟科",3,8,[8,25],[58,155,195],42,0.05,9,["#545b52","#e2e4d8","#434941","#8c9484"],0,2,"黑龙江灰褐古鲟，吻端尖长，常在冷湖深底砂砾间巡游。",["deep","grotto"]],[86,"日本鳗鲡","鳗鲡科",2,295,[3,16],[35,86,110],3.4,0.14,10,["#3e4b48","#e2e6df","#333f3d","#6c7b77"],0,2,"即白鳗，蛇形圆润滑溜、背臀尾鳍连成一片，夜行出穴。",["wood","reef","grotto"]],[87,"花鳗鲡","鳗鲡科",3,50,[5,18],[48,128,162],12,0.06,10,["#5c5a3e","#dcd8bc","#484732","#242419"],3,2,"“溪鳗王”，粗壮蛇身披深褐大理石花斑，隐居南方深潭石洞。",["grotto","reef"]],[88,"黄鳝","合鳃鱼科",0,439,[0.5,4],[26,62,78],1.1,0.25,10,["#9c8338","#e9d992","#846d2e","#3c3218"],2,5,"体圆如绳无胸腹鳍，黄褐体布细黑斑，潜居荷塘岸泥洞穴。",["weed"]],[89,"中华刺鳅","刺鳅科",1,311,[1,9],[16,32,42],0.6,0.28,10,["#746848","#e3dac0","#61563b","#322c1e"],1,5,"吻尖细如针、背部一排小游离硬棘，体侧饰精致棋盘暗纹。",["reef","wood"]],[90,"大刺鳅","刺鳅科",2,48,[2,13],[28,62,78],2.4,0.16,10,["#68583e","#dfd2b4","#544732","#2b2318"],3,5,"岭南与西南名贵“石锥”，长尖吻披豹纹网斑，夜游岩缝。",["reef","grotto"]],[91,"泥鳅","鳅科",0,511,[0.5,4],[10,22,28],0.25,0.45,11,["#6a634b","#ded9c4","#7e775c","#343023"],2,5,"五对短须、圆尾小鳞，青褐体带细密暗点，泥沙水草底常见。",["weed","shoal"]],[92,"中华沙鳅","沙鳅科",1,406,[1,8],[12,24,30],0.35,0.38,11,["#9c884c","#efe4be","#b89c52","#3a3520"],1,5,"体侧具多条明暗相间的橄榄黑宽环带，叉尾灵巧，栖卵石溪底。",["shoal","reef"]],[93,"沙塘鳢","塘鳢科",0,295,[0.5,6],[11,22,28],0.45,0.4,12,["#6e6146","#ded4ba","#5d523b","#282217"],3,4,"江南名鲜“土憨巴”，大宽扁头披虎斑迷彩，圆扇胸鳍静伏草底。",["weed","wood","shoal"]],[94,"大银鱼","银鱼科",1,261,[0.5,5],[10,18,22],0.15,0.45,13,["#dceef2","#f9fcfd","#e4f2f6","#a8ccd4"],0,3,"太湖三白之首，通体晶莹半透明如玉脂，具细小脂鳍。",["deep","shoal"]],[95,"暗纹东方鲀","鲀科",3,263,[2,14],[18,36,46],2.2,0.16,13,["#546054","#f5f4ec","#b8a64c","#242c24"],1,5,"长江洄游淡水河鲀，圆润小喙、背鞍暗纹配胸斑，受惊可鼓腹。",["deep","shoal"]],[96,"叉尾斗鱼","丝足鲈科",1,291,[0.5,3],[6,11,14],0.12,0.78,13,["#366e98","#e8c4b4","#dc4840","#1f3e6e"],6,5,"中国原生斗鱼，红蓝霓虹竖带配飘逸深叉长尾，鳃盖具蓝黑眼斑。",["weed"]],[97,"刀鲚","鳀科",3,260,[2,14],[22,42,52],0.9,0.18,2,["#7492a4","#f7fafc","#a8c0cf","#dcebf2"],8,3,"长江名鲜“刀鱼”，体极狭长侧扁如银刃，腹缘锯齿棱鳞闪耀。",["deep","shoal"]],[98,"爬岩鳅","爬鳅科",1,114,[0.5,5],[7,13,16],0.15,0.42,11,["#6e6446","#e4dcb8","#8c7f54","#322c1b"],3,0,"溪流“石贴子”，宽扇形胸腹鳍形成吸盘，紧贴激流青石刮藻。",["shoal","reef"]],[99,"长薄鳅","沙鳅科",2,276,[3,16],[24,56,72],2.6,0.18,11,["#9c7d3f","#f0e2b4","#c49642","#3a2e18"],3,5,"长江上游名特大鳅，体修长金褐披暗斑云纹，深流砂石底栖。",["deep","reef"]],[100,"青海湖裸鲤","鲤科",3,64,[2,22],[22,52,68],3.4,0.36,0,["#6a6345","#e8e3cc","#9e8544","#2e2d20"],2,1,"高原圣湖名珍“湟鱼”，通体无鳞古铜泛金，夏汛逆流洄游。",["shoal","weed","deep"]],[101,"花斑裸鲤","鲤科",2,192,[3,20],[20,46,60],2.6,0.22,0,["#7a6e44","#ede4c2","#a88c44","#2c2818"],3,1,"青海湖与黄河上游冷水无鳞名鱼，背侧披优雅深褐花斑。",["reef","deep"]],[102,"极边扁咽齿鱼","鲤科",2,80,[5,25],[28,66,84],5.5,0.14,2,["#586b72","#e2eaec","#7c8d94","#263034"],2,3,"高原“大嘴湟鱼”，栖息青藏冷湖深渊，性猛善逐小鱼。",["deep","reef"]],[103,"北方铜鱼","鲤科",2,128,[4,17],[22,48,62],2.8,0.16,2,["#96723e","#f0e0b6","#b88a44","#d6aa5a"],0,1,"黄河名贵“鸽子鱼”，身姿如流金箭矢，栖沙洲深槽急流。",["deep","reef","shoal"]]].map(([id,n,fam,r,maps,d,cm,wt,vis,f,c,p,sig,note,hab])=>({id,n,fam,r,maps,d,cm,wt,vis,f,c,p,sig,note,hab}));

/* === water-fx.js === */
// GPU WebGL2 Living Water Refraction, Real-Time Bathymetry Depth Shading, Voronoi Caustics & Perspective Ripples
// Renders expansive multi-zone lakes with visibly distinct shallow sunlit shoals vs deep abyssal trenches,
// plus dynamic depth-graded perspective reflections in Half-Fold fishing view!

function createWaterFX() {
  const glCanvas = document.createElement('canvas');
  const gl = glCanvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: false });
  if (!gl) return null;

  const VS = `#version 300 es
  layout(location=0) in vec2 aPos;
  out vec2 vUv;
  void main() {
    vUv = aPos * 0.5 + 0.5;
    gl_Position = vec4(aPos, 0.0, 1.0);
  }`;

  const FS = `#version 300 es
  precision highp float;
  in vec2 vUv;
  out vec4 fragColor;

  uniform sampler2D uTex;
  uniform vec2 uRes;
  uniform float uTime;
  uniform float uMode;       // 0.0 = overhead sailing map, 1.0 = eye-level half-fold horizon
  uniform float uPhase;      // 0.0 = day, 1.0 = dusk, 2.0 = night
  uniform vec4 uUvRect;      // (u0, v0, uSpan, vSpan) visible sub-window into uTex
  uniform vec4 uRipples[12]; // (x, y in screen UV 0..1, age 0..1, strength)
  uniform vec4 uWaterBounds;
  uniform vec4 uFocal;       // (floatScreenU, floatScreenV, fightIntensity, depthNorm 0..1)
  uniform vec4 uZones[4];    // (zoneU, zoneV, depthNorm 0..1, activeFlag)
  uniform vec3 uCausticCol;
  uniform vec3 uDeepCol;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float voronoiCaustic(vec2 p, float t) {
    vec2 g = floor(p), f = fract(p);
    float d1 = 8.0, d2 = 8.0;
    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) {
        vec2 o = vec2(float(x), float(y));
        float h = hash21(g + o);
        vec2 pt = o + 0.5 + 0.36 * sin(t * 0.85 + 6.2831 * vec2(h, fract(h * 17.3)));
        float d = length(pt - f);
        if (d < d1) { d2 = d1; d1 = d; }
        else if (d < d2) { d2 = d; }
      }
    }
    return smoothstep(0.14, 0.0, d2 - d1);
  }

  // Smooth inverse-distance lakebed bathymetry computed directly from the 4 real map zones!
  float sampleBathymetry(vec2 uv) {
    float num = 0.0, den = 0.0;
    for (int i = 0; i < 4; i++) {
      vec4 z = uZones[i];
      if (z.w < 0.5) continue;
      vec2 d = (uv - z.xy) * vec2(1.25, 1.0);
      float w = 1.0 / (dot(d, d) + 0.032);
      num += z.z * w;
      den += w;
    }
    float baseD = den > 0.0 ? num / den : 0.45;
    // Organic shoreline shallowing around the outer rim of the big lake
    vec2 ed = abs(uv - 0.5) * 2.0;
    float shore = 1.0 - smoothstep(0.68, 0.98, max(ed.x, ed.y));
    float n = (vnoise(uv * 9.0) - 0.5) * 0.10;
    return clamp(baseD * (0.28 + 0.72 * shore) + n, 0.0, 1.0);
  }

  void main() {
    vec2 suv = vec2(vUv.x, 1.0 - vUv.y);
    vec2 texUv = vec2(uUvRect.x + suv.x * uUvRect.z, uUvRect.y + suv.y * uUvRect.w);

    vec3 raw = texture(uTex, clamp(texUv, 0.001, 0.999)).rgb;
    float aspect = uRes.x / max(1.0, uRes.y);

    if (uMode < 0.5) {
      // ===== EXPANSIVE MULTI-ZONE SAILING MAP WITH REAL-TIME BATHYMETRY & LIVING WATER =====
      vec2 edgeD = abs(texUv - 0.5) * 2.0;
      float basin = 1.0 - smoothstep(0.66, 0.98, max(edgeD.x, edgeD.y));
      float warmWoodOrRed = smoothstep(0.12, 0.30, raw.r - raw.b) * (1.0 - smoothstep(0.45, 0.72, raw.g));
      float darkCanopy = smoothstep(0.05, 0.16, raw.g - max(raw.r, raw.b)) * (1.0 - smoothstep(0.24, 0.44, raw.b));
      float isWaterHue = smoothstep(0.15, 0.42, max(raw.b, (raw.g * 0.7 + raw.r * 0.3)));
      float waterMask = clamp(basin * (0.40 + 0.60 * isWaterHue) * (1.0 - darkCanopy * 0.80) * (1.0 - warmWoodOrRed * 0.55), 0.0, 1.0);

      // Real-time depth field (0 = shallow crystal shoal, 1 = deep dark abyssal trench)
      float depthF = sampleBathymetry(texUv);
      float shallowF = 1.0 - smoothstep(0.15, 0.62, depthF);
      float deepF = smoothstep(0.46, 0.92, depthF);

      // Multi-scale organic surface wave refraction (crisp even at high exploration zoom!)
      vec2 wp = texUv * vec2(32.0, 24.0);
      float nFlow = vnoise(wp * 0.52 + vec2(uTime * 0.16, -uTime * 0.12));
      float w1 = sin(wp.x * 1.2 + uTime * 1.22 + nFlow * 3.1);
      float w2 = cos(wp.y * 1.5 - uTime * 0.96 + nFlow * 2.7);
      vec2 disp = vec2(w1, w2) * 0.00125 * waterMask;

      float ripSpec = 0.0;
      for (int i = 0; i < 12; i++) {
        vec4 rp = uRipples[i];
        if (rp.w <= 0.001) continue;
        vec2 d = (suv - rp.xy) * vec2(aspect, 1.0);
        float dist = length(d);
        float targetR = rp.z * rp.w;
        float ring = exp(-pow((dist - targetR) * 32.0, 2.0)) * (1.0 - rp.z) * (1.0 - rp.z);
        float wave = sin((dist - targetR) * 80.0) * ring;
        vec2 dir = dist > 0.0001 ? d / dist : vec2(0.0);
        disp += dir * wave * 0.0032;
        ripSpec += max(0.0, wave) * 0.26;
      }

      vec3 col = texture(uTex, clamp(texUv + disp, 0.001, 0.999)).rgb;

      // High-frequency crisp riverbed micro-texture in shallow shoals (keeps zoomed lake razor-crisp!)
      float pebble = vnoise(texUv * vec2(140.0, 108.0) + disp * 25.0);
      float microGrain = (pebble - 0.5) * 0.075 * shallowF * waterMask;
      col += vec3(microGrain * 1.08, microGrain * 1.02, microGrain * 0.85);

      // Bathymetric color absorption: shallow zones glow crystal-luminous, deep trenches absorb into rich sapphire-emerald!
      col = mix(col, col * vec3(1.09, 1.07, 0.97) + uCausticCol * 0.035, shallowF * waterMask * 0.52);
      col = mix(col, mix(col * 0.52, uDeepCol, 0.42), deepF * waterMask * 0.72);

      // Subtle naturalistic drop-off contour shimmer where shallow shelves plunge into deep trenches
      float shelfLine = exp(-pow((depthF - 0.52) * 20.0, 2.0)) * waterMask;
      col += uCausticCol * shelfLine * 0.045;

      // Living Voronoi caustics — brightest in sunlit shallows, fading gracefully into deep abyss!
      vec2 cp = texUv * vec2(26.0, 19.0);
      float c1 = voronoiCaustic(cp + vec2(uTime * 0.11, -uTime * 0.08), uTime);
      float c2 = voronoiCaustic(cp * 1.45 - vec2(uTime * 0.08, uTime * 0.10), uTime * 0.82);
      float caustic = (c1 * 0.62 + c2 * 0.38) * waterMask * (0.28 + 0.88 * shallowF);

      // Subtle liquid sun-shimmer on wave crests
      float sparkN = vnoise(texUv * vec2(96.0, 72.0) + vec2(uTime * 0.65, -uTime * 0.45));
      float sparkN2 = vnoise(texUv * vec2(74.0, 56.0) - vec2(uTime * 0.40, uTime * 0.55));
      float sparkle = pow(clamp(sparkN * sparkN2 * 1.18, 0.0, 1.0), 5.0) * waterMask;

      float dapple = vnoise(texUv * vec2(6.5, 5.0) + vec2(uTime * 0.04, uTime * 0.025));
      float beam = pow(max(0.0, sin((suv.x * 1.65 - suv.y * 0.95) * 3.1 + uTime * 0.18)), 5.0);
      float dayMul = uPhase > 1.5 ? 0.16 : (uPhase > 0.5 ? 0.66 : 1.0);

      col *= 0.96 + 0.075 * dapple * dayMul;
      col += uCausticCol * caustic * 0.115 * dayMul;
      col += vec3(1.0, 0.98, 0.88) * sparkle * 0.16 * dayMul;
      col += vec3(0.98, 0.96, 0.88) * ripSpec * (uPhase > 1.5 ? 0.32 : 0.62);
      col += vec3(1.0, 0.94, 0.80) * beam * 0.036 * dayMul;

      if (uPhase > 0.5 && uPhase < 1.5) {
        col = mix(col, col * vec3(1.13, 0.91, 0.74) + vec3(0.055, 0.018, 0.0), 0.42);
      } else if (uPhase >= 1.5) {
        col = col * vec3(0.40, 0.55, 0.82) + vec3(0.012, 0.028, 0.062);
      }

      vec2 vc = suv - 0.5;
      col *= clamp(1.0 - dot(vc, vc) * 0.26, 0.82, 1.0);
      fragColor = vec4(col, 1.0);
    } else {
      // ===== HALF-FOLD EYE-LEVEL ZONE HORIZON LIVING WATER SHADER =====
      vec2 edge = min(suv - uWaterBounds.xy, uWaterBounds.zw - suv);
      float waterMask = smoothstep(0.0, 0.065, edge.x) * smoothstep(0.0, 0.08, edge.y);
      float depthFrac = clamp((suv.y - uWaterBounds.y) / max(0.01,1.0-uWaterBounds.y), 0.0, 1.0);
      float perspY = 1.0 / (0.15 + depthFrac * 1.42);

      float waveX = sin(suv.y * 40.0 * perspY + uTime * 1.9 + vnoise(vec2(suv.x * 8.5, suv.y * 15.0) + uTime * 0.28) * 2.6);
      float waveY = cos(suv.x * 20.0 + suv.y * 28.0 * perspY - uTime * 1.45);
      vec2 disp = vec2(waveX * 0.0040, waveY * 0.0012) * waterMask * (0.32 + 0.68 * depthFrac);

      vec2 fd = (suv - uFocal.xy) * vec2(aspect, 4.35);
      float fDist = length(fd);
      float fAmp = 0.0020 + uFocal.z * 0.0092;
      float fWave = sin(fDist * (56.0 - uFocal.z * 16.0) - uTime * (5.8 + uFocal.z * 7.5))
                  * exp(-fDist * (5.4 - uFocal.z * 2.2)) * waterMask * step(0.0, uFocal.z);
      vec2 fDir = fDist > 0.0001 ? fd / fDist : vec2(0.0);
      disp += fDir * fWave * fAmp;

      vec3 col = texture(uTex, clamp(texUv + disp, 0.001, 0.999)).rgb;

      // Subtle zone-depth water richness: deeper spots darken water slightly toward uDeepCol!
      float spotDepth = clamp(uFocal.w, 0.0, 1.0);
      col = mix(col, mix(col * 0.82, uDeepCol * 1.25, 0.28), spotDepth * waterMask * depthFrac * 0.42);

      float sunCol = exp(-pow((suv.x - 0.50) * 3.0, 2.0));
      float glintN = vnoise(vec2(suv.x * 24.0 + uTime * 0.48, suv.y * 50.0 * perspY - uTime * 1.15));
      float glint = smoothstep(0.74, 0.93, glintN) * waterMask * (0.26 + 0.74 * sunCol);
      float dayMul = uPhase > 1.5 ? 0.30 : (uPhase > 0.5 ? 0.92 : 0.84);
      vec3 glintCol = uPhase > 1.5 ? vec3(0.74, 0.88, 1.0) : (uPhase > 0.5 ? vec3(1.0, 0.84, 0.52) : vec3(1.0, 0.97, 0.86));
      col += glintCol * glint * 0.22 * dayMul;
      col += vec3(0.96, 0.99, 0.95) * max(0.0, fWave) * (0.14 + uFocal.z * 0.34);

      float mist = exp(-pow((suv.y - uWaterBounds.y + 0.045) * 14.0, 2.0)) * (0.35 + 0.65 * sunCol);
      vec3 mistCol = uPhase > 1.5 ? vec3(0.22, 0.34, 0.56) : (uPhase > 0.5 ? vec3(1.0, 0.76, 0.48) : vec3(1.0, 0.96, 0.86));
      col += mistCol * mist * 0.08;

      if (uPhase > 0.5 && uPhase < 1.5) {
        col = mix(col, col * vec3(1.12, 0.90, 0.76) + vec3(0.045, 0.016, 0.0), 0.34);
      } else if (uPhase >= 1.5) {
        col = col * vec3(0.40, 0.55, 0.84) + vec3(0.012, 0.026, 0.064);
      }

      fragColor = vec4(col, 1.0);
    }
  }`;

  function compile(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.warn('WaterFX shader compile failed:', gl.getShaderInfoLog(sh));
      return null;
    }
    return sh;
  }

  const vs = compile(gl.VERTEX_SHADER, VS);
  const fs = compile(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) return null;

  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const loc = {
    uTex: gl.getUniformLocation(prog, 'uTex'),
    uRes: gl.getUniformLocation(prog, 'uRes'),
    uTime: gl.getUniformLocation(prog, 'uTime'),
    uMode: gl.getUniformLocation(prog, 'uMode'),
    uPhase: gl.getUniformLocation(prog, 'uPhase'),
    uUvRect: gl.getUniformLocation(prog, 'uUvRect'),
    uRipples: gl.getUniformLocation(prog, 'uRipples'),
    uWaterBounds: gl.getUniformLocation(prog, 'uWaterBounds'),
    uFocal: gl.getUniformLocation(prog, 'uFocal'),
    uZones: gl.getUniformLocation(prog, 'uZones'),
    uCausticCol: gl.getUniformLocation(prog, 'uCausticCol'),
    uDeepCol: gl.getUniformLocation(prog, 'uDeepCol'),
  };

  const texCache = new WeakMap();
  const rippleBuf = new Float32Array(12 * 4);
  const zoneBuf = new Float32Array(4 * 4);

  function getTexture(img) {
    let tex = texCache.get(img);
    if (tex) return tex;
    tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    texCache.set(img, tex);
    return tex;
  }

  function renderTo(targetCtx, img, {
    W, H, t, mode, phase, uvRect,
    ripples = [],
    waterBounds = [0, 0, 1, 1],
    focal = [0.5, 0.58, 0, 0],
    zones = [],
    causticCol = [0.85, 0.98, 0.92],
    deepCol = [0.06, 0.22, 0.28],
  }) {
    if (!img || !img.complete || !img.naturalWidth) return false;
    const waterScale = lakeInk.enabled ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    const rw = Math.min(1280, Math.max(256, Math.round(W * waterScale)));
    const rh = Math.min(1024, Math.max(192, Math.round(H * waterScale)));
    if (glCanvas.width !== rw || glCanvas.height !== rh) {
      glCanvas.width = rw;
      glCanvas.height = rh;
    }

    gl.viewport(0, 0, rw, rh);
    gl.useProgram(prog);
    gl.bindVertexArray(vao);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, getTexture(img));
    gl.uniform1i(loc.uTex, 0);
    gl.uniform2f(loc.uRes, W, H);
    gl.uniform1f(loc.uTime, t);
    gl.uniform1f(loc.uMode, mode);
    gl.uniform1f(loc.uPhase, phase === 'night' ? 2.0 : phase === 'dusk' ? 1.0 : 0.0);
    gl.uniform4f(loc.uUvRect, uvRect[0], uvRect[1], uvRect[2], uvRect[3]);
    gl.uniform4fv(loc.uWaterBounds, waterBounds);
    gl.uniform4f(loc.uFocal, focal[0], focal[1], focal[2], focal[3]);
    gl.uniform3f(loc.uCausticCol, causticCol[0], causticCol[1], causticCol[2]);
    gl.uniform3f(loc.uDeepCol, deepCol[0], deepCol[1], deepCol[2]);

    rippleBuf.fill(0);
    const n = Math.min(12, ripples.length);
    for (let i = 0; i < n; i++) {
      const r = ripples[i];
      rippleBuf[i * 4] = r[0];
      rippleBuf[i * 4 + 1] = r[1];
      rippleBuf[i * 4 + 2] = r[2];
      rippleBuf[i * 4 + 3] = r[3];
    }
    gl.uniform4fv(loc.uRipples, rippleBuf);

    zoneBuf.fill(0);
    const zn = Math.min(4, zones.length);
    for (let i = 0; i < zn; i++) {
      const z = zones[i];
      zoneBuf[i * 4] = z[0];
      zoneBuf[i * 4 + 1] = z[1];
      zoneBuf[i * 4 + 2] = z[2];
      zoneBuf[i * 4 + 3] = 1.0;
    }
    gl.uniform4fv(loc.uZones, zoneBuf);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    targetCtx.drawImage(glCanvas, 0, 0, W, H);
    return true;
  }

  return { renderTo };
}


/* === asset-loader.js === */
// Studio Asset Loader for Quiet Lake (静湖垂钓) — Built-in + Incremental OTA Overlay Support
// Resolves bundled & OTA-downloaded assets via Cartridge.assetBase (duoasset://quiet-lake/ on iOS V0.2.41
// or same-origin /games/quiet-lake-assets/ in HTTP preview), with automatic SHA cache-busting on OTA updates!

function createAssetLoader() {
  const C = window.Cartridge || {};
  let base = typeof C.assetBase === 'string' && C.assetBase
    ? C.assetBase
    : './quiet-lake-assets/';
  if (!base.endsWith('/')) base += '/';

  const imgCache = new Map();
  const waiters = new Map();
  const fileVersions = new Map();
  let loadedCount = 0;
  let failedCount = 0;

  function normalizeRel(rel) {
    return String(rel || '').replace(/^\/+/, '');
  }

  function url(rel) {
    const clean = normalizeRel(rel);
    const ver = fileVersions.get(clean);
    return base + clean + (ver ? `?v=${encodeURIComponent(ver)}` : '');
  }

  function applyFileVersions(filesMap) {
    if (!filesMap || typeof filesMap !== 'object') return false;
    let changed = false;
    for (const [rawRel, meta] of Object.entries(filesMap)) {
      const rel = normalizeRel(rawRel);
      const sha = typeof meta === 'string' ? meta : meta?.sha256;
      if (!rel || !sha) continue;
      const tag = String(sha).slice(0, 10);
      if (fileVersions.get(rel) !== tag) {
        fileVersions.set(rel, tag);
        imgCache.delete(rel);
        changed = true;
      }
    }
    return changed;
  }

  function img(rel, onReady) {
    const clean = normalizeRel(rel);
    let rec = imgCache.get(clean);
    if (!rec) {
      const el = new Image();
      el.decoding = 'async';
      el.crossOrigin = 'anonymous';
      rec = { el, state: 'loading', rel: clean };
      imgCache.set(clean, rec);
      el.onload = () => {
        rec.state = 'ready';
        loadedCount++;
        const list = waiters.get(clean);
        if (list) {
          waiters.delete(clean);
          for (const fn of list) { try { fn(el); } catch (_) {} }
        }
      };
      el.onerror = () => {
        rec.state = 'error';
        failedCount++;
        waiters.delete(clean);
      };
      el.src = url(clean);
    }
    if (rec.state === 'ready') {
      if (onReady) { try { onReady(rec.el); } catch (_) {} }
      return rec.el;
    }
    if (onReady && rec.state === 'loading') {
      let list = waiters.get(clean);
      if (!list) { list = []; waiters.set(clean, list); }
      list.push(onReady);
    }
    return null;
  }

  function readyImg(rel, onReady) {
    if (lakeInk.enabled) {
      const sprite = lakeInk.reel(rel);
      if (sprite) { if (onReady) onReady(sprite); return sprite; }
    }
    return img(rel, onReady);
  }

  function fishRel(spOrId) {
    if (spOrId && typeof spOrId === 'object') {
      if (typeof spOrId.art === 'string' && spOrId.art) return normalizeRel(spOrId.art);
      return `fish/sp_${String(spOrId.id).padStart(3, '0')}.webp`;
    }
    return `fish/sp_${String(spOrId).padStart(3, '0')}.webp`;
  }

  function fishImg(spOrId, onReady) {
    if (lakeInk.enabled && typeof spOrId === 'object') return lakePixelFish(spOrId);
    return img(fishRel(spOrId), onReady);
  }

  function preloadCore(mapId) {
    const core = [
      'cockpit/deck_base.webp',
      'cockpit/bow_overlay.webp',
      'cockpit/rod_reel.webp',
      'cockpit/landing_net.webp',
      'sprites/boat_top.webp',
      'sprites/angler_top.webp',
      'sprites/oar_left.webp',
      'sprites/oar_right.webp',
      'sprites/float_7mu.webp',
      'sprites/otter_swim.webp',
      'sprites/otter_float.webp',
      'fish/sp_005.webp',
    ];
    if (mapId) {
      core.unshift(`maps/${mapId}_sail.webp`, `maps/${mapId}_horizon.webp`);
    }
    for (const rel of core) img(rel);
  }

  function preloadMap(mapOrId) {
    if (!mapOrId) return;
    const mapId = typeof mapOrId === 'string' ? mapOrId : mapOrId.id;
    if (!mapId) return;
    img(`maps/${mapId}_sail.webp`);
    img(`maps/${mapId}_horizon.webp`);
    if (typeof mapOrId === 'object' && Array.isArray(mapOrId.zones)) {
      const seen = new Set([`maps/${mapId}_horizon.webp`]);
      for (const z of mapOrId.zones) {
        if (z && typeof z.horizon === 'string' && z.horizon && !seen.has(z.horizon)) {
          seen.add(z.horizon);
          img(z.horizon);
        }
      }
    }
  }

  return {
    base,
    url,
    applyFileVersions,
    hasFile: rel => fileVersions.has(rel),
    img,
    readyImg,
    fishRel,
    fishImg,
    preloadCore,
    preloadMap,
    stats: () => ({ requested: imgCache.size, loaded: loadedCount, failed: failedCount }),
  };
}


/* === audio-wild.js === */
// Studio 24kHz Stereo Field Recording, Optional BGM & Wind-Line Fighting Audio Engine for Quiet Lake V0.2.41
// Supports all 19 built-in studio WAV tracks PLUS seamless OTA updates of:
// - Background Music (global bgm or per-map bgmFile / bgmByMap, .wav/.mp3/.m4a/.ogg)
// - Per-map ambient field recordings (map.audioFile, audio.ambience[mapId], or overriding audio/amb_<id>.wav)
// - All foley & fighting SFX (audio.sfx overrides or overriding audio/sfx_*.wav) with live hot-reload!

function createWildAudio(initialEnabled = true, assets = null) {
  const FLORA_TO_MAP = {
    lotus: 'jiangnan', stream: 'mountain', river: 'yangtze', alpine: 'north',
    karst: 'karst', tropic: 'lingnan', plateau: 'plateau', yellowriver: 'yellowriver', marsh: 'dongting',
  };
  const DEFAULT_SFX = {
    windline: 'audio/sfx_windline_loop.wav',
    waterslice: 'audio/sfx_waterslice_loop.wav',
    cast: 'audio/sfx_cast_swish.wav',
    plop: 'audio/sfx_float_plop.wav',
    oar: 'audio/sfx_oar_stroke.wav',
    bite: 'audio/sfx_big_splash.wav',
    bigSplash: 'audio/sfx_big_splash.wav',
    rodCreak: 'audio/sfx_rod_creak.wav',
    reelClick: 'audio/sfx_reel_click.wav',
    lineSnap: 'audio/sfx_line_snap.wav',
    catchChime: 'audio/sfx_catch_chime.wav',
  };

  class WildAudio {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.enabled = !!initialEnabled;
      this.mapId = 'jiangnan';
      this.curAmbRel = 'audio/amb_jiangnan.wav';
      this.curAmbKey = null;
      this.phase = 'day';
      this.buffers = new Map();
      this.loading = new Map();
      // Active crossfading ambient loop
      this.curAmbSrc = null;
      this.curAmbGain = null;
      // Active crossfading optional OTA BGM loop
      this.curBgmRel = null;
      this.curBgmKey = null;
      this.curBgmSrc = null;
      this.curBgmGain = null;
      // OTA audio routing overrides
      this.otaBgm = null;
      this.otaBgmVol = 0.36;
      this.otaBgmByMap = {};
      this.otaAmbByMap = {};
      this.sfxPaths = { ...DEFAULT_SFX };
      // Active continuous fighting loops (Wind-line & Water-slice)
      this.windSrc = null; this.windGain = null;
      this.sliceSrc = null; this.sliceGain = null;
      this.fightLoopsStarted = false;
      this.fightLoopsKey = '';
      this.lastCreakT = 0;
      this.wavLoadedCount = 0;
    }

    sfxRel(key) {
      return this.sfxPaths[key] || DEFAULT_SFX[key];
    }

    unlock() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.enabled ? 0.82 : 0.0001;
        this.master.connect(this.ctx.destination);
        this.preloadSfx();
        this.switchAmbience(this.curAmbRel, 'jiangnan');
        if (this.curBgmRel) this.switchBgm(this.curBgmRel);
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    }

    setEnabled(on) {
      this.enabled = !!on;
      if (this.master && this.ctx) {
        const now = this.ctx.currentTime;
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.setTargetAtTime(this.enabled ? 0.82 : 0.0001, now, 0.08);
      }
    }

    loadBuffer(rel) {
      if (!this.ctx || !assets || !rel) return Promise.resolve(null);
      const url = assets.url(rel);
      if (this.buffers.has(url)) return Promise.resolve(this.buffers.get(url));
      if (this.loading.has(url)) return this.loading.get(url);
      const p = fetch(url)
        .then(r => (r.ok ? r.arrayBuffer() : null))
        .then(ab => (ab && this.ctx ? this.ctx.decodeAudioData(ab) : null))
        .then(buf => {
          if (buf) { this.buffers.set(url, buf); this.wavLoadedCount++; }
          this.loading.delete(url);
          return buf;
        })
        .catch(() => { this.loading.delete(url); return null; });
      this.loading.set(url, p);
      return p;
    }

    getBuffer(rel) {
      if (!assets || !rel) return null;
      return this.buffers.get(assets.url(rel)) || null;
    }

    preloadSfx() {
      const unique = new Set(Object.values(this.sfxPaths));
      unique.forEach(f => this.loadBuffer(f));
    }

    // Hot-apply OTA music (BGM), ambient field recordings, and SFX overrides without restarting!
    applyOtaAudio(cfg) {
      if (cfg && typeof cfg === 'object') {
        if (typeof cfg.bgm === 'string') this.otaBgm = cfg.bgm.trim() || null;
        if (Number.isFinite(cfg.bgmVolume)) this.otaBgmVol = Math.max(0.05, Math.min(0.85, cfg.bgmVolume));
        if (cfg.bgmByMap && typeof cfg.bgmByMap === 'object') this.otaBgmByMap = { ...cfg.bgmByMap };
        if (cfg.ambience && typeof cfg.ambience === 'object') this.otaAmbByMap = { ...cfg.ambience };
        if (cfg.sfx && typeof cfg.sfx === 'object') {
          this.sfxPaths = { ...DEFAULT_SFX, ...cfg.sfx };
        }
      }
      if (!this.ctx) return;
      this.preloadSfx();
      // If active ambience or BGM file URL changed (due to SHA bump or new override), smoothly crossfade!
      if (this.curAmbRel) this.switchAmbience(this.curAmbRel, 'jiangnan');
      if (this.curBgmRel || this.otaBgm) this.switchBgm(this.curBgmRel || this.otaBgm);
      // If fighting loop SFX changed, reset loop nodes so next fight picks up the updated WAV!
      const nextFightKey = `${assets?.url(this.sfxRel('windline'))}|${assets?.url(this.sfxRel('waterslice'))}`;
      if (this.fightLoopsStarted && nextFightKey !== this.fightLoopsKey) {
        try { this.windSrc?.stop(); this.windSrc?.disconnect(); } catch (_) {}
        try { this.sliceSrc?.stop(); this.sliceSrc?.disconnect(); } catch (_) {}
        this.windSrc = null; this.windGain = null;
        this.sliceSrc = null; this.sliceGain = null;
        this.fightLoopsStarted = false;
      }
    }

    switchAmbience(relOrMapId, fallbackMapId = 'jiangnan') {
      const targetRel = relOrMapId && relOrMapId.includes('/') ? relOrMapId : `audio/amb_${relOrMapId || 'jiangnan'}.wav`;
      this.curAmbRel = targetRel;
      if (!this.ctx || !this.master || !assets) return;
      const targetKey = assets.url(targetRel);
      if (this.curAmbKey === targetKey && this.curAmbSrc) return;
      this.curAmbKey = targetKey;

      this.loadBuffer(targetRel).then(buf => {
        if (!buf && fallbackMapId) {
          const fbRel = `audio/amb_${fallbackMapId}.wav`;
          if (fbRel !== targetRel) return this.loadBuffer(fbRel);
        }
        return buf;
      }).then(buf => {
        if (!buf || !this.ctx || this.curAmbKey !== targetKey) return;
        const now = this.ctx.currentTime;
        if (this.curAmbGain && this.curAmbSrc) {
          const oldSrc = this.curAmbSrc, oldGain = this.curAmbGain;
          oldGain.gain.cancelScheduledValues(now);
          oldGain.gain.setTargetAtTime(0.0001, now, 0.38);
          setTimeout(() => { try { oldSrc.stop(); oldSrc.disconnect(); } catch (_) {} }, 1400);
        }
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const gain = this.ctx.createGain();
        const targetVol = this.phase === 'night' ? 0.56 : 0.68;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.setTargetAtTime(targetVol, now, 0.45);
        src.connect(gain);
        gain.connect(this.master);
        src.start(now);
        this.curAmbSrc = src;
        this.curAmbGain = gain;
      });
    }

    switchBgm(bgmRel) {
      this.curBgmRel = bgmRel || null;
      if (!this.ctx || !this.master || !assets) return;
      if (!bgmRel) {
        this.curBgmKey = null;
        if (this.curBgmGain && this.curBgmSrc) {
          const now = this.ctx.currentTime;
          const oldSrc = this.curBgmSrc, oldGain = this.curBgmGain;
          oldGain.gain.cancelScheduledValues(now);
          oldGain.gain.setTargetAtTime(0.0001, now, 0.40);
          setTimeout(() => { try { oldSrc.stop(); oldSrc.disconnect(); } catch (_) {} }, 1500);
          this.curBgmSrc = null; this.curBgmGain = null;
        }
        return;
      }
      const targetKey = assets.url(bgmRel);
      if (this.curBgmKey === targetKey && this.curBgmSrc) return;
      this.curBgmKey = targetKey;

      this.loadBuffer(bgmRel).then(buf => {
        if (!buf || !this.ctx || this.curBgmKey !== targetKey) return;
        const now = this.ctx.currentTime;
        if (this.curBgmGain && this.curBgmSrc) {
          const oldSrc = this.curBgmSrc, oldGain = this.curBgmGain;
          oldGain.gain.cancelScheduledValues(now);
          oldGain.gain.setTargetAtTime(0.0001, now, 0.45);
          setTimeout(() => { try { oldSrc.stop(); oldSrc.disconnect(); } catch (_) {} }, 1600);
        }
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.setTargetAtTime(this.otaBgmVol, now, 0.65);
        src.connect(gain);
        gain.connect(this.master);
        src.start(now);
        this.curBgmSrc = src;
        this.curBgmGain = gain;
      });
    }

    ensureFightLoops() {
      if (!this.ctx || this.fightLoopsStarted) return;
      const wRel = this.sfxRel('windline');
      const sRel = this.sfxRel('waterslice');
      const wb = this.getBuffer(wRel);
      const sb = this.getBuffer(sRel);
      if (!wb && !sb) {
        this.loadBuffer(wRel);
        this.loadBuffer(sRel);
        return;
      }
      this.fightLoopsStarted = true;
      this.fightLoopsKey = `${assets?.url(wRel)}|${assets?.url(sRel)}`;
      const now = this.ctx.currentTime;
      if (wb) {
        this.windSrc = this.ctx.createBufferSource();
        this.windSrc.buffer = wb;
        this.windSrc.loop = true;
        this.windGain = this.ctx.createGain();
        this.windGain.gain.setValueAtTime(0.0001, now);
        this.windSrc.connect(this.windGain);
        this.windGain.connect(this.master);
        this.windSrc.start(now);
      }
      if (sb) {
        this.sliceSrc = this.ctx.createBufferSource();
        this.sliceSrc.buffer = sb;
        this.sliceSrc.loop = true;
        this.sliceGain = this.ctx.createGain();
        this.sliceGain.gain.setValueAtTime(0.0001, now);
        this.sliceSrc.connect(this.sliceGain);
        this.sliceGain.connect(this.master);
        this.sliceSrc.start(now);
      }
    }

    playOneShot(keyOrRel, vol = 0.72, rate = 1.0, fallbackHz = 0) {
      if (!this.ctx || !this.enabled) return;
      const rel = keyOrRel.includes('/') ? keyOrRel : this.sfxRel(keyOrRel);
      const buf = this.getBuffer(rel);
      if (buf) {
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        src.playbackRate.value = rate;
        const g = this.ctx.createGain();
        g.gain.value = vol;
        src.connect(g);
        g.connect(this.master);
        src.start();
        return;
      }
      this.loadBuffer(rel);
      if (fallbackHz > 0) {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(fallbackHz * rate, now);
        osc.frequency.exponentialRampToValueAtTime(fallbackHz * rate * 0.65, now + 0.14);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(vol * 0.14, now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
        osc.connect(g); g.connect(this.master);
        osc.start(now); osc.stop(now + 0.2);
      }
    }

    tick(dt, mapOrFlora, phase) {
      this.phase = phase || 'day';
      const isObj = mapOrFlora && typeof mapOrFlora === 'object';
      const mapId = isObj ? mapOrFlora.id : null;
      const floraStyle = isObj ? mapOrFlora.floraStyle : mapOrFlora;
      const fallbackMap = FLORA_TO_MAP[floraStyle] || 'jiangnan';

      // Resolve ambient track: map.audioFile > otaAmbByMap[mapId] > built-in audio/amb_<fallbackMap>.wav
      const customAmb = (isObj && typeof mapOrFlora.audioFile === 'string' && mapOrFlora.audioFile)
        || (mapId && this.otaAmbByMap[mapId])
        || null;
      const targetAmbRel = customAmb || `audio/amb_${fallbackMap}.wav`;
      this.mapId = mapId || fallbackMap;
      if (targetAmbRel !== this.curAmbRel || (this.ctx && assets && assets.url(targetAmbRel) !== this.curAmbKey)) {
        this.switchAmbience(targetAmbRel, fallbackMap);
      }

      // Resolve optional BGM track: map.bgmFile > otaBgmByMap[mapId] > otaBgm
      const targetBgm = (isObj && typeof mapOrFlora.bgmFile === 'string' && mapOrFlora.bgmFile)
        || (mapId && this.otaBgmByMap[mapId])
        || this.otaBgm
        || null;
      if (targetBgm !== this.curBgmRel || (targetBgm && this.ctx && assets && assets.url(targetBgm) !== this.curBgmKey)) {
        this.switchBgm(targetBgm);
      }

      if (this.curAmbGain && this.ctx) {
        const targetVol = this.phase === 'night' ? 0.56 : 0.68;
        this.curAmbGain.gain.setTargetAtTime(targetVol, this.ctx.currentTime, 0.5);
      }
    }

    // Real-time Wind-Line Singing (风线啸叫声) & Water-Slicing Hiss modulated by live fighting tension!
    updateFight(active, tension, runDir) {
      if (!this.ctx) return;
      if (active) this.ensureFightLoops();
      const now = this.ctx.currentTime;
      if (this.curBgmGain) {
        const bgmTarget = active ? this.otaBgmVol * 0.52 : this.otaBgmVol;
        this.curBgmGain.gain.setTargetAtTime(bgmTarget, now, 0.25);
      }
      if (this.windGain && this.windSrc) {
        const wantG = active && this.enabled && tension > 0.28
          ? Math.min(0.88, Math.pow((tension - 0.25) / 0.75, 1.25) * 0.85)
          : 0.0001;
        const wantRate = 0.78 + Math.max(0, Math.min(1.1, tension)) * 0.72 + (runDir !== 0 ? 0.08 : 0);
        this.windGain.gain.setTargetAtTime(wantG, now, 0.06);
        this.windSrc.playbackRate.setTargetAtTime(wantRate, now, 0.07);
      }
      if (this.sliceGain && this.sliceSrc) {
        const wantS = active && this.enabled && runDir !== 0
          ? 0.26 + Math.min(0.55, tension * 0.52)
          : (active && this.enabled ? 0.08 : 0.0001);
        this.sliceGain.gain.setTargetAtTime(wantS, now, 0.07);
        this.sliceSrc.playbackRate.setTargetAtTime(0.92 + tension * 0.28, now, 0.08);
      }
      if (active && tension > 0.62 && now - this.lastCreakT > (1.35 - tension * 0.75)) {
        this.lastCreakT = now;
        this.playOneShot('rodCreak', 0.35 + tension * 0.30, 0.92 + tension * 0.20);
      }
    }

    playCast() { this.playOneShot('cast', 0.65, 0.96 + Math.random() * 0.08, 320); }
    playPlop(pitch = 1.0) { this.playOneShot('plop', 0.68, pitch, 520); }
    playOar() { this.playOneShot('oar', 0.56, 0.94 + Math.random() * 0.12, 220); }
    playBite() { this.playOneShot('bite', 0.78, 1.04, 380); }
    playFloatBell() {
      const ctx = this.ctx;
      if (!ctx || !this.enabled || ctx.state !== 'running' || document.hidden) return;
      if (!this.floatBell) {
        // A loose clapper striking a small brass shell. Cache the short
        // inharmonic impact so movement never needs a fetch or a timer.
        const sr = ctx.sampleRate;
        const buf = ctx.createBuffer(1, Math.ceil(sr * .46), sr);
        const pcm = buf.getChannelData(0);
        const modes = [[1747,.16,13],[1809,.087,16],[2891,.11,20],[4633,.065,31],[6863,.045,51]];
        for (const [delay, force] of [[0,1],[.047,.48],[.071,.16]]) {
          const start = Math.round(sr * delay);
          for (let i = start; i < pcm.length; i++) {
            const t = (i-start)/sr;
            let v = 0;
            for (const [hz,level,loss] of modes)
              v += Math.sin(2*Math.PI*hz*t)*level*Math.exp(-loss*t);
            pcm[i] += v*force*Math.min(1,t*3200,(pcm.length-i)/96);
          }
        }
        this.floatBell = buf;
      }
      const source = ctx.createBufferSource();
      source.buffer = this.floatBell;
      source.connect(this.master);
      source.start();
    }
    playBigSplash() { this.playOneShot('bigSplash', 0.84, 0.88 + Math.random() * 0.22, 260); }
    playReelTick() { this.playOneShot('reelClick', 0.52, 0.95 + Math.random() * 0.12, 880); }
    playSnap() { this.playOneShot('lineSnap', 0.90, 1.0, 180); }
    playCatch(rarity = 0) { this.playOneShot('catchChime', 0.80, 0.96 + Math.min(3, rarity) * 0.05, 660); }
    stats() { return { wavLoaded: this.wavLoadedCount, ambMap: this.curAmbRel, bgm: this.curBgmRel || '' }; }
  }

  return new WildAudio();
}


/* === cockpit.js === */
// Studio Ghibli First-Person Wooden Boat Cockpit Renderer for Quiet Lake V0.2.41
// Zero-crop framing below the slim top console bar, seamless animated dark-emerald flanking lake water,
// unified bow-lantern lighting across cedar deck + tackle box + celadon jar + bamboo rod + woven landing net,
// and live illuminated brass depth dial, bronze tension/stamina slot & tappable 5-spool tackle box!

function createBoatCockpit(canvas, assets) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return { render() {}, hitTest() { return null; } };

  const SPOOL_LABELS = ['0.8', '2.0', '4.0', '6.0', '10'];
  const HOTSPOTS = {
    depthDial: { cx: 0.340, cy: 0.258, r: 0.080 },
    tensionSlot: { x: 0.502, y: 0.218, w: 0.256, h: 0.078 },
    spools: [
      { idx: 0, cx: 0.218, cy: 0.752, r: 0.044, color: '#eef4f8' },
      { idx: 1, cx: 0.264, cy: 0.728, r: 0.044, color: '#78d8b0' },
      { idx: 2, cx: 0.310, cy: 0.702, r: 0.044, color: '#f4c056' },
      { idx: 3, cx: 0.354, cy: 0.678, r: 0.044, color: '#e47448' },
      { idx: 4, cx: 0.398, cy: 0.654, r: 0.044, color: '#f8d864' },
    ],
    chumJar: { cx: 0.476, cy: 0.562, r: 0.076 },
    rodArea: { cx: 0.618, cy: 0.695 },
    netArea: { cx: 0.822, cy: 0.700, r: 0.115 },
  };

  let lastTransform = null;
  let reelAngle = 0;

  function normToCanvas(nx, ny, tr) {
    return { x: tr.ox + nx * tr.drawW, y: tr.oy + ny * tr.drawH };
  }

  function hitTest(clientX, clientY) {
    if (!lastTransform) return null;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const tr = lastTransform;

    for (const sp of HOTSPOTS.spools) {
      const p = normToCanvas(sp.cx, sp.cy, tr);
      if (Math.hypot(x - p.x, y - p.y) <= Math.max(18, sp.r * tr.drawW * 0.96)) {
        return { type: 'line', idx: sp.idx };
      }
    }
    const jar = normToCanvas(HOTSPOTS.chumJar.cx, HOTSPOTS.chumJar.cy, tr);
    if (Math.hypot(x - jar.x, y - jar.y) <= Math.max(26, HOTSPOTS.chumJar.r * tr.drawW)) {
      return { type: 'chum' };
    }
    const dial = normToCanvas(HOTSPOTS.depthDial.cx, HOTSPOTS.depthDial.cy, tr);
    const dialR = Math.max(26, HOTSPOTS.depthDial.r * tr.drawW);
    if (Math.hypot(x - dial.x, y - dial.y) <= dialR) {
      return { type: 'depth', delta: x < dial.x ? -1 : 1 };
    }
    const net = normToCanvas(HOTSPOTS.netArea.cx, HOTSPOTS.netArea.cy, tr);
    if (Math.hypot(x - net.x, y - net.y) <= Math.max(36, HOTSPOTS.netArea.r * tr.drawW)) {
      return { type: 'net' };
    }
    return null;
  }

  function drawFlankingWater(W, H, t, phase) {
    // Rich painted dark-emerald lake water matching the outer edge of cockpit/deck_base.webp!
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    if (phase === 'night') {
      bg.addColorStop(0, '#0a1824');
      bg.addColorStop(1, '#07111a');
    } else if (phase === 'dusk') {
      bg.addColorStop(0, '#1e3236');
      bg.addColorStop(1, '#122126');
    } else {
      bg.addColorStop(0, '#1c4045');
      bg.addColorStop(1, '#112a2e');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    if(lakeInk.enabled){
      // The close view catches softer sky ribbons and a few shoals below the gunwale.
      ctx.save();
      const milk=phase==='night'?'#75c6e6':phase==='dusk'?'#ffbf7f':'#91d8ca';
      const glow=ctx.createLinearGradient(0,0,0,H);
      glow.addColorStop(0,milk+'31');glow.addColorStop(1,milk+'00');
      ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
      for(let i=0;i<150;i++){
        const y=(i*83%151)/151, side=(i%2===1), u=(i*47%149)/149;
        const x=W*(side?1-u*.235:u*.235)+Math.sin(t*.41+i)*5;
        const a=.52+.48*Math.sin(t*.95+i*3.77);
        ctx.globalAlpha=(1-y*.51)*(.045+a*.13);
        ctx.fillStyle=i%5===0?'#081c2e':milk;
        ctx.fillRect(x,H*y,(.004+.035*a)*W,1+i%3);
      }
      ctx.restore();
    }
    // Gentle living water-wave glints softly drifting past both flanks of the wooden hull
    ctx.save();
    ctx.lineCap = 'round';
    const colRGB = phase === 'night' ? '132, 174, 214' : phase === 'dusk' ? '234, 186, 134' : '150, 214, 206';
    for (let i = 0; i < 18; i++) {
      const side = i % 2 === 0 ? 0.10 : 0.90;
      const fx = ((side + Math.sin(i * 3.7 + t * 0.25) * 0.08 + 1) % 1) * W;
      const fy = (((i * 0.062) + t * 0.022) % 1) * H;
      const len = 24 + (i % 4) * 14;
      const alpha = (0.08 + 0.08 * Math.sin(t * 1.4 + i * 1.9));
      ctx.strokeStyle = `rgba(${colRGB}, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(fx - len * 0.5, fy);
      ctx.quadraticCurveTo(fx, fy - 3.5 * Math.sin(t * 1.6 + i), fx + len * 0.5, fy);
      ctx.stroke();
    }
    ctx.restore();
  }

  function render({ dt, t, phase, boat, fishState, lineIdx, deckPtr, depthM = 3.0, maxDepthM = 12.0 }) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 20 || rect.height < 20) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.floor(rect.width * dpr), ch = Math.floor(rect.height * dpr);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }

    ctx.save();
    ctx.scale(dpr, dpr);
    const W = rect.width, H = rect.height;

    const isFight = fishState.mode === 'fighting';
    const isNet = fishState.mode === 'netting';
    const tension = isFight ? fishState.tension : 0;
    const vibeX = isFight && tension > 0.40 ? (Math.random() - 0.5) * tension * 5.6 : 0;
    const vibeY = isFight && tension > 0.40 ? (Math.random() - 0.5) * tension * 3.6 : 0;
    const swayX = Math.sin(t * 1.05) * 1.6 + (boat.roll || 0) * 10 + vibeX * 0.35;
    const swayY = Math.cos(t * 1.35) * 1.0 + vibeY * 0.35;

    // 1. Living dark-emerald lake water surrounding the boat hull
    drawFlankingWater(W, H, t, phase);

    // 2. ZERO-CROP NATURAL-ASPECT FRAMING MEASURED DYNAMICALLY BELOW .console-bar!
    // Measures actual top bar bottom edge so brass depth dial & bronze tension slot NEVER overlap at ANY screen width!
    const topBarEl = canvas.parentElement?.querySelector('.console-bar');
    const topBarReserve = topBarEl && topBarEl.offsetHeight > 0
      ? Math.ceil(topBarEl.offsetTop + topBarEl.offsetHeight + 3)
      : (W < 560 ? 64 : 44);
    const availH = Math.max(150, H - topBarReserve);
    // Essential cockpit features span y = [0.160 .. 0.915] (span = 0.755) of 1024x1024 deck_base.webp
    const drawH = availH / 0.755;
    // Keep natural hull proportions so circles stay round & wide screens reveal serene flanking lake water!
    const drawW = Math.min(W * 1.02, Math.max(drawH * 1.15, W * 0.62));
    const ox = (W - drawW) * 0.5 + swayX;
    const oy = topBarReserve - 0.160 * drawH + swayY;
    lastTransform = { ox, oy, drawW, drawH, W, H };

    // 3. Hand-Painted Studio Wooden Rowboat Cockpit Deck Base
    const deckImg = assets?.readyImg('cockpit/deck_base.webp');
    if (deckImg) {
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(deckImg, ox, oy, drawW, drawH);

      // Softly feather left/right edges into the flanking lake water when hull doesn't touch screen borders!
      if (!lakeInk.enabled && ox > 4) {
        const edgeCol = phase === 'night' ? '#091520' : phase === 'dusk' ? '#192a2e' : '#17363a';
        const fW = Math.min(44, drawW * 0.08);
        const lg = ctx.createLinearGradient(ox - 2, 0, ox + fW, 0);
        lg.addColorStop(0, edgeCol);
        lg.addColorStop(1, 'rgba(23, 54, 58, 0)');
        ctx.fillStyle = lg;
        ctx.fillRect(ox - 2, 0, fW + 2, H);

        const rg = ctx.createLinearGradient(ox + drawW + 2, 0, ox + drawW - fW, 0);
        rg.addColorStop(0, edgeCol);
        rg.addColorStop(1, 'rgba(23, 54, 58, 0)');
        ctx.fillStyle = rg;
        ctx.fillRect(ox + drawW - fW, 0, fW + 2, H);
      }
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#4f311b'); g.addColorStop(1, '#2d1a0d');
      ctx.fillStyle = g; ctx.fillRect(ox, 0, drawW, H);
    }


    // 4. LIVE ILLUMINATED ANTIQUE BRASS DEPTH DIAL INSIDE TOP-LEFT THWART BEZEL (Tappable − / +!)
    {
      const dp = normToCanvas(HOTSPOTS.depthDial.cx, HOTSPOTS.depthDial.cy, lastTransform);
      const dr = Math.min(HOTSPOTS.depthDial.r * drawW, HOTSPOTS.depthDial.r * drawH) * 0.72;
      ctx.save();
      ctx.beginPath(); ctx.arc(dp.x, dp.y, dr, 0, Math.PI * 2);
      const dg = ctx.createRadialGradient(dp.x, dp.y - dr * 0.2, 2, dp.x, dp.y, dr);
      dg.addColorStop(0, '#2a3936'); dg.addColorStop(1, '#111918');
      ctx.fillStyle = dg; ctx.fill();

      ctx.strokeStyle = 'rgba(235, 202, 136, 0.56)';
      ctx.lineWidth = 1.2;
      for (let k = 0; k <= 8; k++) {
        const a = Math.PI * 0.75 + (k / 8) * Math.PI * 1.5;
        ctx.beginPath();
        ctx.moveTo(dp.x + Math.cos(a) * dr * 0.70, dp.y + Math.sin(a) * dr * 0.70);
        ctx.lineTo(dp.x + Math.cos(a) * dr * 0.90, dp.y + Math.sin(a) * dr * 0.90);
        ctx.stroke();
      }
      const ratio = Math.max(0, Math.min(1, depthM / Math.max(4, maxDepthM)));
      const na = Math.PI * 0.75 + ratio * Math.PI * 1.5;
      ctx.strokeStyle = '#ffd87e';
      ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(dp.x, dp.y);
      ctx.lineTo(dp.x + Math.cos(na) * dr * 0.68, dp.y + Math.sin(na) * dr * 0.68);
      ctx.stroke();
      ctx.fillStyle = '#ffd87e';
      ctx.beginPath(); ctx.arc(dp.x, dp.y, 2.5, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = '#f8efd8';
      ctx.font = `800 ${Math.max(9, Math.round(dr * 0.40))}px -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(`${depthM.toFixed(1)}m`, dp.x, dp.y + dr * 0.56);
      ctx.fillStyle = 'rgba(246, 224, 174, 0.65)';
      ctx.font = `700 ${Math.max(9, Math.round(dr * 0.36))}px sans-serif`;
      ctx.fillText('−', dp.x - dr * 0.58, dp.y + 4);
      ctx.fillText('+', dp.x + dr * 0.58, dp.y + 4);
      ctx.restore();
    }

    // 5. LIVE BRONZE TENSION & STAMINA GAUGE INSIDE TOP-RIGHT THWART SLOT!
    {
      const tl = normToCanvas(HOTSPOTS.tensionSlot.x, HOTSPOTS.tensionSlot.y, lastTransform);
      const sw = HOTSPOTS.tensionSlot.w * drawW;
      const sh = HOTSPOTS.tensionSlot.h * drawH;
      const pad = Math.max(4, sh * 0.18);
      const ix = tl.x + pad, iy = tl.y + pad, iw = sw - pad * 2, ih = sh - pad * 2;
      ctx.save();
      ctx.fillStyle = 'rgba(16, 12, 8, 0.78)';
      ctx.fillRect(ix, iy, iw, ih);

      const tPct = isFight ? Math.max(0.04, Math.min(1, tension)) : (fishState.mode === 'waiting' || fishState.mode === 'bite' ? 0.06 : 0);
      const barH = isFight ? ih * 0.54 : ih;
      if (tPct > 0) {
        const tg = ctx.createLinearGradient(ix, 0, ix + iw, 0);
        tg.addColorStop(0, '#6ed8a0');
        tg.addColorStop(0.55, '#f2b844');
        tg.addColorStop(1, '#ef3c2d');
        ctx.fillStyle = tg;
        ctx.fillRect(ix, iy, iw * tPct, barH);
        if (tension > 0.75) {
          ctx.fillStyle = `rgba(255, 110, 88, ${0.26 + Math.sin(t * 22) * 0.22})`;
          ctx.fillRect(ix, iy, iw, barH);
        }
      }
      if (isFight) {
        const stamPct = Math.max(0, Math.min(1, fishState.stamina / Math.max(0.1, fishState.maxStamina)));
        ctx.fillStyle = '#4fb6d4';
        ctx.fillRect(ix, iy + barH + 2, iw * stamPct, Math.max(3, ih - barH - 2));
      }
      ctx.fillStyle = 'rgba(252, 242, 218, 0.94)';
      ctx.font = `800 ${Math.max(9.5, Math.round(ih * 0.44))}px -apple-system, sans-serif`;
      ctx.textAlign = 'right';
      const label = isFight
        ? `张力 ${Math.round(tension * 100)}% · 距 ${fishState.distance.toFixed(1)}m`
        : isNet
          ? '鱼已脱力 · 快抄网！'
          : (fishState.mode === 'waiting' || fishState.mode === 'false_sig' || fishState.mode === 'bite')
            ? '静候观漂'
            : '线组待命';
      ctx.fillText(label, ix + iw - 6, iy + ih * 0.68);
      ctx.restore();
    }

    // 6. DIEGETIC CARVED TAGS & ACTIVE RING ON ALL 5 LINE SPOOLS + CELADON CHUM JAR
    ctx.save();
    for (let i = 0; i < HOTSPOTS.spools.length; i++) {
      const sp = HOTSPOTS.spools[i];
      const p = normToCanvas(sp.cx, sp.cy, lastTransform);
      const r = Math.min(sp.r * drawW, sp.r * drawH);
      const active = i === lineIdx;
      if (active) {
        ctx.save();
        ctx.strokeStyle = sp.color;
        ctx.lineWidth = 2.6;
        ctx.shadowColor = sp.color;
        ctx.shadowBlur = 11;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * (0.96 + Math.sin(t * 4.2) * 0.05), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = active ? 'rgba(246, 206, 114, 0.95)' : 'rgba(24, 15, 9, 0.76)';
      const tw = 24, th = 13;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(p.x - tw * 0.5, p.y + r * 0.66, tw, th, 4) : ctx.fillRect(p.x - tw * 0.5, p.y + r * 0.66, tw, th);
      ctx.fill();
      ctx.fillStyle = active ? '#241608' : '#efe2c6';
      ctx.font = '800 9px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(SPOOL_LABELS[i], p.x, p.y + r * 0.66 + 9.5);
    }

    {
      const jp = normToCanvas(HOTSPOTS.chumJar.cx, HOTSPOTS.chumJar.cy, lastTransform);
      const jr = Math.min(HOTSPOTS.chumJar.r * drawW, HOTSPOTS.chumJar.r * drawH);
      const chumOn = Date.now() < fishState.chumUntilMs;
      if (chumOn) {
        ctx.strokeStyle = `rgba(250, 218, 122, ${0.65 + Math.sin(t * 5) * 0.25})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(jp.x, jp.y, jr * 0.92, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = chumOn ? 'rgba(232, 182, 74, 0.94)' : 'rgba(24, 16, 10, 0.74)';
      const bw = 34, bh = 15;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(jp.x - bw * 0.5, jp.y + jr * 0.62, bw, bh, 5) : ctx.fillRect(jp.x - bw * 0.5, jp.y + jr * 0.62, bw, bh);
      ctx.fill();
      ctx.fillStyle = chumOn ? '#251708' : '#f0e4cc';
      ctx.font = '800 9.5px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(chumOn ? '诱鱼中' : '打窝', jp.x, jp.y + jr * 0.62 + 11);
    }
    ctx.restore();

    // 7. HAND-PAINTED WOVEN LANDING NET (cockpit/landing_net.webp) GROUNDED ON STARBOARD PLANKS!
    const netImg = assets?.readyImg('cockpit/landing_net.webp');
    if (netImg) {
      const np = normToCanvas(HOTSPOTS.netArea.cx, HOTSPOTS.netArea.cy, lastTransform);
      const netH = drawH * 0.38;
      const netW = netH * (netImg.naturalWidth / Math.max(1, netImg.naturalHeight));
      const netLift = isNet ? -Math.sin(t * 5.2) * 8 - 18 : 0;
      const netRot = isNet ? -0.18 + Math.sin(t * 4.4) * 0.06 : 0.04;

      // Grounded warm contact shadow onto cedar floorboards
      ctx.save();
      ctx.translate(np.x + 5, np.y + 8 + netLift * 0.25);
      ctx.rotate(netRot);
      ctx.fillStyle = 'rgba(20, 10, 4, 0.30)';
      ctx.shadowColor = 'rgba(18, 9, 3, 0.35)';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.ellipse(0, -netH * 0.12, netW * 0.42, netH * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(np.x, np.y + netLift);
      ctx.rotate(netRot);
      if (isNet) {
        ctx.shadowColor = 'rgba(255, 226, 128, 0.92)';
        ctx.shadowBlur = 22;
      } else {
        ctx.shadowColor = 'rgba(18, 9, 3, 0.45)';
        ctx.shadowBlur = 9; ctx.shadowOffsetX = 3; ctx.shadowOffsetY = 5;
      }
      if (lakeInk.enabled) ctx.imageSmoothingEnabled = true;
      ctx.drawImage(lakeInk.sprite(netImg), -netW * 0.5, -netH * 0.5, netW, netH);
      ctx.restore();
    }

    // 8. HAND-PAINTED INTERACTIVE BAMBOO FISHING ROD & ANTIQUE BRASS REEL (cockpit/rod_reel.webp)!
    const rodImg = assets?.readyImg('cockpit/rod_reel.webp');
    const rp = normToCanvas(HOTSPOTS.rodArea.cx, HOTSPOTS.rodArea.cy, lastTransform);
    const dragX = deckPtr?.active ? Math.max(-40, Math.min(40, deckPtr.dx * 0.40)) : 0;
    const dragY = deckPtr?.active ? Math.max(-30, Math.min(30, deckPtr.dy * 0.34)) : 0;
    const fightLean = isFight ? fishState.runDir * (0.15 + tension * 0.15) : 0;
    const rodRot = (dragX * 0.0065) + fightLean + Math.sin(t * 1.4) * 0.012;

    if (isFight && fishState.runDir === 0 && deckPtr?.active) reelAngle += dt * 16;
    else if (isFight && fishState.runDir !== 0) reelAngle -= dt * 9 * tension;
    else if (fishState.mode === 'casting') reelAngle += dt * 12;

    if (rodImg) {
      const rodH = drawH * 0.44;
      const rodW = rodH * (rodImg.naturalWidth / Math.max(1, rodImg.naturalHeight));
      ctx.save();
      ctx.translate(rp.x + dragX * 0.68 + vibeX, rp.y + dragY * 0.68 + vibeY);
      ctx.rotate(rodRot);
      if (deckPtr?.active) {
        ctx.shadowColor = 'rgba(255, 224, 134, 0.78)';
        ctx.shadowBlur = 18;
      } else {
        ctx.shadowColor = 'rgba(18, 9, 3, 0.52)';
        ctx.shadowBlur = 11; ctx.shadowOffsetX = 4; ctx.shadowOffsetY = 6;
      }
      if (lakeInk.enabled) ctx.imageSmoothingEnabled = true;
      ctx.drawImage(lakeInk.sprite(rodImg), -rodW * 0.5, -rodH * 0.50, rodW, rodH);

      if (isFight || fishState.mode === 'casting') {
        const glintA = Math.abs(Math.sin(reelAngle)) * 0.62;
        ctx.fillStyle = `rgba(255, 240, 178, ${glintA.toFixed(2)})`;
        ctx.beginPath(); ctx.arc(rodW * 0.18, -rodH * 0.06, 8, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // 9. UNIFIED BOW-LANTERN WARM RADIANCE & TIME-OF-DAY ATMOSPHERE WASH ACROSS ENTIRE COCKPIT!
    // Applied LAST so cedar deck, tackle box, celadon jar, bamboo rod & woven net share ONE cohesive light source!
    if (phase === 'night' || phase === 'dusk') {
      ctx.save();
      ctx.fillStyle = phase === 'night' ? 'rgba(10, 20, 42, 0.34)' : 'rgba(54, 24, 10, 0.13)';
      ctx.fillRect(0, 0, W, H);
      const lamp = normToCanvas(0.50, 0.10, lastTransform);
      const flicker = 0.88 + Math.sin(t * 7.5) * 0.06 + Math.cos(t * 13.2) * 0.05;
      const lg = ctx.createRadialGradient(lamp.x, lamp.y, 4, lamp.x, lamp.y + drawH * 0.25, drawW * 0.56);
      lg.addColorStop(0, `rgba(255, 214, 124, ${(phase === 'night' ? 0.38 : 0.22) * flicker})`);
      lg.addColorStop(0.55, `rgba(248, 168, 72, ${(phase === 'night' ? 0.13 : 0.07) * flicker})`);
      lg.addColorStop(1, 'rgba(248, 168, 72, 0)');
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = lg;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    ctx.restore();
  }

  return { render, hitTest };
}


/* === fish-art.js === */
// Museum-Grade Naturalist Watercolor Fish Specimen Renderer (All 104 Chinese Freshwater Species)
// Renders transparent WebP specimens (fish/sp_000..103.webp) with:
// - Smooth traveling sine-wave swimming body undulation in live aquariums
// - Authentic dark sepia-ink specimen silhouettes for undiscovered Encyclopedia entries
// - Automatic async repaint hook on static canvases (Encyclopedia, Catch Card, Inspector, Atlas Pill)

const _silCache = new Map();

function getSilhouetteCanvas(img, key) {
  let sc = _silCache.get(key);
  if (sc) return sc;
  sc = document.createElement('canvas');
  sc.width = img.naturalWidth || img.width || 256;
  sc.height = img.naturalHeight || img.height || 160;
  const sctx = sc.getContext('2d');
  if (sctx) {
    sctx.drawImage(img, 0, 0, sc.width, sc.height);
    sctx.globalCompositeOperation = 'source-in';
    sctx.fillStyle = '#5f5646';
    sctx.fillRect(0, 0, sc.width, sc.height);
  }
  if (_silCache.size > 320) _silCache.clear();
  _silCache.set(key, sc);
  return sc;
}

function drawAnatomicalFish(g, sp, w, h, opts = {}) {
  if (!g || !sp) return;
  const assets = opts.assets || window._qlAssets;
  const locked = !!opts.locked;
  const swim = opts.swimPhase || 0;
  const swimAmp = opts.swimAmp || 0;
  // All 104 watercolor sprites natively face LEFT (head on left, tail on right).
  // When facing === 1 in aquarium (swimming right), mirror horizontally so head leads cleanly!
  // Static museum plates (facing omitted) show natural left-facing naturalist orientation.
  const flipRight = opts.facing === 1 && swimAmp > 0;
  const flipExplicit = opts.facing === 1 && opts.allowFlip === true;
  const mirrorX = flipRight || flipExplicit;

  const drawFallback = () => {
    const [cBack, cBelly] = locked ? ['#888072', '#a49c8e'] : (sp.c || ['#6b7c6e', '#e3e6dc']);
    g.save();
    g.translate(w * 0.5, h * 0.52);
    if (mirrorX) g.scale(-1, 1);
    const rx = w * 0.34, ry = h * 0.24;
    const grd = g.createLinearGradient(0, -ry, 0, ry);
    grd.addColorStop(0, cBack);
    grd.addColorStop(1, cBelly);
    g.fillStyle = grd;
    g.beginPath();
    g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.moveTo(rx * 0.85, 0);
    g.lineTo(rx * 1.28, -ry * 0.68);
    g.lineTo(rx * 1.28, ry * 0.68);
    g.closePath();
    g.fill();
    g.restore();
  };

  if (!assets) {
    if (!opts.noClear) g.clearRect(0, 0, w, h);
    drawFallback();
    return;
  }

  // Trigger async repaint once WebP finishes decoding for static canvases (dex cards, catch card, pill)
  const onLoadRepaint = swimAmp > 0 ? null : () => {
    drawAnatomicalFish(g, sp, w, h, { ...opts, _repainted: true });
  };

  const img = assets.fishImg(sp, opts._repainted ? null : onLoadRepaint);
  if (!opts.noClear && swimAmp === 0) g.clearRect(0, 0, w, h);

  if (!img) {
    drawFallback();
    return;
  }

  const iw = img.naturalWidth || img.width || 320;
  const ih = img.naturalHeight || img.height || 180;
  const padX = w * 0.05;
  const padY = h * 0.06;
  const scale = Math.min((w - padX * 2) / iw, (h - padY * 2) / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  const src = locked ? getSilhouetteCanvas(img, `${sp.id}|${img.src}`) : lakeInk.sprite(img);

  g.save();
  if (lakeInk.enabled) g.imageSmoothingEnabled = true;
  g.translate(w * 0.5, h * 0.52);
  if (mirrorX) g.scale(-1, 1);
  if (locked) g.globalAlpha = 0.44;

  if (swimAmp > 0.35) {
    // Organic living fish undulation: 7 vertical slices from head (left, rigid) to tail (right, flexing!)
    const slices = 7;
    const sw = (src.naturalWidth || src.width) / slices;
    const dsw = dw / slices;
    for (let i = 0; i < slices; i++) {
      const frac = i / (slices - 1); // 0 = nose, 1 = tail tip
      const flex = Math.sin(swim - frac * 2.55) * swimAmp * (0.12 + frac * frac * 0.88);
      const sx = i * sw;
      const dx = -dw * 0.5 + i * dsw;
      g.drawImage(src, sx, 0, sw + 0.6, src.naturalHeight || src.height, dx, -dh * 0.5 + flex, dsw + 0.7, dh);
    }
  } else {
    g.drawImage(src, -dw * 0.5, -dh * 0.5, dw, dh);
  }
  g.restore();
}


/* === renderer-studio.js === */
// Studio Ghibli HD Expansive Multi-Zone Living Renderer for Quiet Lake V0.2.41
// Features:
// - Expansive ~6x navigable lake area with real-time GPU bathymetric depth shading (shallow sunlit shoals -> deep trenches)
// - Cohesive painterly zone-specific underwater terrain features (weed beds, sunken timber/pilings, pebble shoals, mossy reefs, grotto springs, abyss contours)
// - Habitat-accurate visible underwater fish patrolling their native terrain zones
// - Translucent antique parchment-jade ecological bathymetry mini-map in Sailing Mode
// - Dynamic per-zone Studio Ghibli eye-level horizons + smooth position/heading panoramic panning in Half-Fold Mode!

function createPondRenderer3D(canvas, MAPS, SPECIES, assets, attracts) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const waterFX = createWaterFX();
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  const CAUSTIC_TINT = {
    jiangnan:    [0.88, 0.98, 0.84],
    mountain:    [0.72, 1.00, 0.92],
    yangtze:     [0.82, 0.92, 0.98],
    north:       [0.72, 0.92, 1.00],
    karst:       [0.64, 1.00, 0.92],
    lingnan:     [0.92, 0.98, 0.72],
    plateau:     [0.74, 0.96, 1.00],
    yellowriver: [1.00, 0.88, 0.62],
    dongting:    [0.96, 0.90, 0.84],
  };

  const DEEP_TINT = {
    jiangnan:    [0.05, 0.22, 0.24],
    mountain:    [0.04, 0.21, 0.27],
    yangtze:     [0.05, 0.16, 0.24],
    north:       [0.03, 0.13, 0.28],
    karst:       [0.03, 0.24, 0.28],
    lingnan:     [0.07, 0.20, 0.18],
    plateau:     [0.02, 0.14, 0.34],
    yellowriver: [0.16, 0.20, 0.14],
    dongting:    [0.05, 0.20, 0.22],
  };

  const TERRAIN_DOT = {
    weed: '#6ed48a',
    wood: '#d9a45e',
    shoal: '#f0d788',
    reef: '#88b4b8',
    grotto: '#5ae6e0',
    deep: '#4d8ce0',
  };

  let curMap = MAPS[0];
  let colliders = [];
  let zoneFeatures = [];
  let visibleFish = [];
  const shallows = createLiveWater(canvas, ctx, attracts);
  let ambientMotes = [];
  let birds = [];
  let curiousFish = null;
  let boatTrail = [];
  let otterTrail = [];
  let trailAcc = 0;

  const entityCanvas = document.createElement('canvas');
  const entityCtx = entityCanvas.getContext('2d');

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function speciesMatchesZone(sp, map, zone) {
    const mapBit = map.idx < 30 ? (1 << map.idx) : 0;
    const inM = Array.isArray(sp.maps)
      ? (sp.maps.includes(map.id) || sp.maps.includes(map.idx))
      : (mapBit !== 0 && ((sp.maps & mapBit) !== 0));
    const inExtra = Array.isArray(map.extraSpecies) && map.extraSpecies.includes(sp.id);
    if (!inM && !inExtra) return false;
    if (zone && zone.terrain && Array.isArray(sp.hab) && sp.hab.length > 0) {
      return sp.hab.includes(zone.terrain);
    }
    return true;
  }

  function waterDepthMeters(wx, wz) {
    const map = curMap;
    let num = 0, den = 0;
    for (const z of map.zones) {
      const d2 = (wx - z.cx) * (wx - z.cx) + (wz - z.cz) * (wz - z.cz) + 42;
      const w = 1 / d2;
      num += z.baseDepth * w;
      den += w;
    }
    const base = den > 0 ? num / den : map.maxDepth * 0.45;
    const edgeR = Math.hypot(wx / (map.worldW * 0.49), wz / (map.worldH * 0.49));
    const shoreShallow = clamp(1 - Math.max(0, edgeR - 0.66) * 1.45, 0.25, 1.0);
    return clamp(Math.round(base * shoreShallow * 2) / 2, 1.0, map.maxDepth);
  }

  function loadMap(idx) {
    curMap = MAPS[clamp(idx | 0, 0, MAPS.length - 1)];
    assets?.preloadMap(curMap);

    const rng = mulberry32(curMap.seed || (idx + 1) * 997);
    const hw = curMap.worldW * 0.44;
    const hh = curMap.worldH * 0.44;

    colliders = [];
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + rng() * 0.35;
      colliders.push({
        x: Math.cos(ang) * hw * (0.88 + rng() * 0.12),
        z: Math.sin(ang) * hh * (0.88 + rng() * 0.12),
        r: 2.0 + rng() * 1.6,
      });
    }

    // Generate cohesive painterly underwater terrain structures anchored to each zone's real micro-habitat!
    zoneFeatures = [];
    for (const z of curMap.zones) {
      const terrain = z.terrain || (z.baseDepth >= curMap.maxDepth * 0.72 ? 'deep' : 'weed');
      const items = [];
      const count = terrain === 'deep' ? 2 : terrain === 'grotto' ? 3 : 6;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + rng() * 0.85;
        const dist = (terrain === 'deep' ? 2.5 : 3.2) + rng() * 9.5;
        items.push({
          x: clamp(z.cx + Math.cos(ang) * dist, -hw * 0.92, hw * 0.92),
          z: clamp(z.cz + Math.sin(ang) * dist, -hh * 0.92, hh * 0.92),
          rot: rng() * Math.PI * 2,
          scale: 0.75 + rng() * 0.65,
          ph: rng() * Math.PI * 2,
        });
      }
      zoneFeatures.push({ zone: z, terrain, items });
    }

    // Spawn 24 habitat-accurate visible underwater fish patrolling around their native terrain zones!
    visibleFish = [];
    const zones = curMap.zones || [];
    const perZone = Math.max(4, Math.floor(24 / Math.max(1, zones.length)));
    for (const z of zones) {
      let pool = SPECIES.filter(s => speciesMatchesZone(s, curMap, z) && s.vis >= 0.32);
      if (!pool.length) pool = SPECIES.filter(s => speciesMatchesZone(s, curMap, z));
      if (!pool.length) pool = [SPECIES[0]];
      for (let i = 0; i < perZone; i++) {
        const sp = pool[Math.floor(rng() * pool.length)];
        const ang = rng() * Math.PI * 2;
        const rad = 2.0 + rng() * 13.0;
        visibleFish.push({
          sp,
          homeX: z.cx,
          homeZ: z.cz,
          x: clamp(z.cx + Math.cos(ang) * rad, -hw * 0.9, hw * 0.9),
          z: clamp(z.cz + Math.sin(ang) * rad, -hh * 0.9, hh * 0.9),
          yaw: rng() * Math.PI * 2,
          spd: 0.45 + rng() * 0.65,
          len: clamp(0.62 + (sp.cm[0] + sp.cm[1]) * 0.011, 0.62, 1.50),
          phase: rng() * Math.PI * 2,
          turnT: 1.8 + rng() * 3.8,
          targetX: null,
          targetZ: null,
        });
      }
    }
    curiousFish = null;
    boatTrail = [];
    otterTrail = [];

    ambientMotes = Array.from({ length: 24 }, () => ({
      u: rng(), v: rng(),
      r: 1.1 + rng() * 2.0,
      spd: 0.010 + rng() * 0.020,
      ph: rng() * Math.PI * 2,
    }));

    birds = Array.from({ length: 3 }, (_, i) => ({
      x: rng(), y: 0.10 + rng() * 0.22,
      vx: (0.016 + rng() * 0.012) * (i % 2 === 0 ? 1 : -1),
      wingPh: rng() * Math.PI * 2,
      size: 6 + rng() * 4.2,
    }));
  }

  function attractNearestVisibleFish(bx, bz) {
    let best = null, bestD = 12.0;
    for (const f of visibleFish) {
      const d = Math.hypot(f.x - bx, f.z - bz);
      if (d < bestD) { bestD = d; best = f; }
    }
    curiousFish = best;
    if (best) { best.targetX = bx; best.targetZ = bz; }
    return best ? best.sp : null;
  }

  function clearCuriousFish() {
    if (curiousFish) { curiousFish.targetX = null; curiousFish.targetZ = null; }
    curiousFish = null;
  }

  const cam = { x: 0, z: 0, ppm: 28, W: 800, H: 600 };

  function worldToScreen(wx, wz) {
    return {
      x: cam.W * 0.5 + (wx - cam.x) * cam.ppm,
      y: cam.H * 0.5 + (wz - cam.z) * cam.ppm,
    };
  }

  function screenToWater(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return null;
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: cam.x + (sx - cam.W * 0.5) / cam.ppm,
      z: cam.z + (sy - cam.H * 0.5) / cam.ppm,
    };
  }

  // Cohesive painterly submerged terrain structures anchored to each ecological zone (drawn UNDER surface water!)
  function drawZoneTerrains(W, H, t, phase) {
    const nightMul = phase === 'night' ? 0.52 : phase === 'dusk' ? 0.80 : 1.0;
    const ppm = cam.ppm;
    ctx.save();
    for (const zf of zoneFeatures) {
      const z = zf.zone;
      const zp = worldToScreen(z.cx, z.cz);
      const bigR = ppm * 11.5;

      // Subtle zone-center submerged depth/habitat tint basin
      if (zp.x > -bigR && zp.x < W + bigR && zp.y > -bigR && zp.y < H + bigR) {
        if (zf.terrain === 'deep') {
          // Concentric soft bathymetric abyssal contour rings + faint deep current swirl
          ctx.save();
          for (let r = 1; r <= 3; r++) {
            const rad = ppm * (4.2 + r * 3.1);
            ctx.strokeStyle = `rgba(120, 200, 224, ${(0.075 * nightMul / r).toFixed(3)})`;
            ctx.lineWidth = 1.6;
            ctx.setLineDash([12, 10]);
            ctx.beginPath();
            ctx.ellipse(zp.x, zp.y, rad * 1.12, rad * 0.88, Math.sin(t * 0.12) * 0.08, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        } else if (zf.terrain === 'grotto') {
          // Luminous subterranean spring well upwelling rings
          ctx.save();
          const g = ctx.createRadialGradient(zp.x, zp.y, ppm * 0.8, zp.x, zp.y, ppm * 8.5);
          g.addColorStop(0, `rgba(74, 232, 224, ${(0.18 * nightMul).toFixed(2)})`);
          g.addColorStop(0.55, `rgba(26, 128, 138, ${(0.10 * nightMul).toFixed(2)})`);
          g.addColorStop(1, 'rgba(26, 128, 138, 0)');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(zp.x, zp.y, ppm * 8.5, 0, Math.PI * 2); ctx.fill();
          const pulse = (t * 0.42) % 1;
          ctx.strokeStyle = `rgba(182, 250, 244, ${((1 - pulse) * 0.28 * nightMul).toFixed(2)})`;
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.arc(zp.x, zp.y, ppm * (1.2 + pulse * 5.2), 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        } else if (zf.terrain === 'shoal') {
          // Warm sunlit shallow gravel/sandbar glow beneath crystal water
          ctx.save();
          const g = ctx.createRadialGradient(zp.x, zp.y, ppm * 1.0, zp.x, zp.y, ppm * 10.2);
          g.addColorStop(0, `rgba(246, 224, 152, ${(0.15 * nightMul).toFixed(2)})`);
          g.addColorStop(0.65, `rgba(224, 198, 124, ${(0.06 * nightMul).toFixed(2)})`);
          g.addColorStop(1, 'rgba(224, 198, 124, 0)');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.ellipse(zp.x, zp.y, ppm * 10.5, ppm * 7.8, 0.3, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }

      // Individual painterly terrain landmarks per zone (strictly subtle submerged waterbed cues — zero overlap on shoreline docks/rocks!)
      for (const it of zf.items) {
        const p = worldToScreen(it.x, it.z);
        if (p.x < -120 || p.x > W + 120 || p.y < -120 || p.y > H + 120) continue;
        // Keep subtle underwater landmarks inside open interior water (away from painted shoreline docks/rocks!)
        if (Math.hypot(it.x / (curMap.worldW * 0.42), it.z / (curMap.worldH * 0.42)) > 0.78) continue;
        const sc = ppm * it.scale;

        if (zf.terrain === 'wood') {
          // Subtle submerged timber shadow & gentle piling waterline ring
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(it.rot);
          ctx.fillStyle = `rgba(38, 28, 18, ${(0.26 * nightMul).toFixed(2)})`;
          ctx.beginPath();
          ctx.roundRect ? ctx.roundRect(-sc * 1.2, -sc * 0.16, sc * 2.4, sc * 0.32, sc * 0.16) : ctx.fillRect(-sc * 1.2, -sc * 0.16, sc * 2.4, sc * 0.32);
          ctx.fill();
          ctx.strokeStyle = `rgba(225, 246, 234, ${(0.24 * nightMul).toFixed(2)})`;
          ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.arc(sc * 0.85, 0, sc * 0.30 + Math.sin(t * 1.8 + it.ph) * 1.4, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        } else if (zf.terrain === 'reef') {
          // Soft submerged limestone/granite reef turquoise halo
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(it.rot);
          ctx.fillStyle = `rgba(64, 178, 174, ${(0.12 * nightMul).toFixed(2)})`;
          ctx.beginPath(); ctx.ellipse(0, 0, sc * 1.35, sc * 0.96, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = phase === 'night' ? 'rgba(20, 38, 46, 0.36)' : 'rgba(38, 68, 64, 0.28)';
          ctx.beginPath(); ctx.ellipse(2, 2, sc * 0.88, sc * 0.62, 0.15, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        } else if (zf.terrain === 'deep') {
          // Occasional mysterious giant deep-water silhouette slowly patrolling the abyssal trench!
          const driftX = p.x + Math.cos(t * 0.22 + it.ph) * sc * 2.2;
          const driftY = p.y + Math.sin(t * 0.18 + it.ph) * sc * 1.5;
          const headAng = Math.atan2(-Math.sin(t * 0.22 + it.ph), Math.cos(t * 0.18 + it.ph));
          ctx.save();
          ctx.translate(driftX, driftY);
          ctx.rotate(headAng);
          ctx.fillStyle = `rgba(4, 16, 26, ${(0.22 * nightMul).toFixed(2)})`;
          ctx.shadowColor = 'rgba(4, 16, 26, 0.26)';
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.ellipse(0, 0, sc * 1.45, sc * 0.38, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }
    ctx.restore();
  }

  // Sleek translucent parchment-jade Bathymetry & Terrain Mini-Map in Flat Sailing Mode (with click-to-row hit-testing!)
  let lastMiniMap = null;

  function hitTestMiniMap(clientX, clientY) {
    if (!lastMiniMap) return null;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const m = lastMiniMap;
    if (x < m.mx || x > m.mx + m.mw || y < m.my || y > m.my + m.mh) return null;
    // Snap to closest zone pin if tapped near one, else navigate directly to tapped water coordinate!
    let bestZ = null, bestD = 26;
    for (const zp of m.pins) {
      const d = Math.hypot(x - zp.x, y - zp.y);
      if (d < bestD) { bestD = d; bestZ = zp; }
    }
    if (bestZ) return { x: bestZ.wx, z: bestZ.wz, zoneName: bestZ.name };
    const nx = clamp((x - m.mx) / m.mw - 0.5, -0.44, 0.44) / 0.90;
    const nz = clamp((y - m.my) / m.mh - 0.5, -0.44, 0.44) / 0.88;
    return { x: nx * m.worldW, z: nz * m.worldH, zoneName: '' };
  }

  function drawMiniMap(W, H, boat, phase) {
    const mw = W < 480 ? 116 : 138;
    const mh = W < 480 ? 86 : 100;
    const mx = W - mw - 12;
    const my = 48;
    const worldW = curMap.worldW || 92;
    const worldH = curMap.worldH || 72;
    const pins = [];

    ctx.save();
    ctx.fillStyle = phase === 'night' ? 'rgba(10, 22, 36, 0.72)' : 'rgba(16, 36, 40, 0.60)';
    ctx.strokeStyle = 'rgba(246, 226, 178, 0.44)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(mx, my, mw, mh, 11) : ctx.fillRect(mx, my, mw, mh);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(164, 222, 214, 0.24)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(mx + mw * 0.5, my + mh * 0.5, mw * 0.43, mh * 0.41, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Spread zone markers clearly across quadrants so labels never collide
    const zones = curMap.zones || [];
    for (let i = 0; i < zones.length; i++) {
      const z = zones[i];
      const zx = mx + mw * clamp(0.5 + (z.cx / worldW) * 1.15, 0.18, 0.82);
      const zy = my + mh * clamp(0.5 + (z.cz / worldH) * 1.15, 0.20, 0.80);
      pins.push({ x: zx, y: zy, wx: z.cx, wz: z.cz, name: z.name });
      const isCur = i === (boat.zoneIdx | 0);
      const dotCol = TERRAIN_DOT[z.terrain] || '#9ee2d4';
      const dRatio = clamp(z.baseDepth / Math.max(6, curMap.maxDepth), 0, 1);

      const rg = ctx.createRadialGradient(zx, zy, 2, zx, zy, 20);
      rg.addColorStop(0, dRatio > 0.65 ? 'rgba(32, 92, 168, 0.46)' : 'rgba(92, 206, 188, 0.30)');
      rg.addColorStop(1, 'rgba(32, 92, 168, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(zx, zy, 20, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = dotCol;
      ctx.beginPath(); ctx.arc(zx, zy, isCur ? 3.5 : 2.6, 0, Math.PI * 2); ctx.fill();
      if (isCur) {
        ctx.strokeStyle = '#fff5d6';
        ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.arc(zx, zy, 5.5, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = isCur ? '#fff4d2' : 'rgba(232, 244, 240, 0.86)';
      ctx.font = `${isCur ? '800' : '600'} 8.5px -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      const shortN = z.name.slice(0, 2);
      ctx.fillText(`${shortN}${Math.round(z.baseDepth)}m`, zx, zy + (zy > my + mh * 0.52 ? 12 : -7));
    }

    // Destination beacon ring when auto-rowing to a tapped zone!
    if (boat.autoTarget) {
      const tx = mx + mw * clamp(0.5 + (boat.autoTarget.x / worldW) * 1.15, 0.14, 0.86);
      const ty = my + mh * clamp(0.5 + (boat.autoTarget.z / worldH) * 1.15, 0.16, 0.84);
      ctx.strokeStyle = 'rgba(255, 224, 128, 0.85)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 2]);
      ctx.beginPath(); ctx.arc(tx, ty, 7.5, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }

    // Live player boat marker + heading arrow
    const bx = mx + mw * clamp(0.5 + (boat.x / worldW) * 1.15, 0.10, 0.90);
    const by = my + mh * clamp(0.5 + (boat.z / worldH) * 1.15, 0.12, 0.88);
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(Math.PI - boat.yaw);
    ctx.fillStyle = '#ffd978';
    ctx.strokeStyle = '#2a1a08';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -5.5);
    ctx.lineTo(3.8, 4.2);
    ctx.lineTo(0, 2.2);
    ctx.lineTo(-3.8, 4.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();
    lastMiniMap = { mx, my, mw, mh, worldW, worldH, pins };
  }

  function drawSubmergedFish(f, sp, ppm, phase) {
    const L = f.len * ppm * 0.88;
    if(lakeInk.enabled) {
      const chart = lakePixelSail(curMap);
      if(!chart.isWater(.5+f.x/curMap.worldW,.5+f.z/curMap.worldH)) return;
      ctx.save();
      ctx.translate(sp.x,sp.y);
      ctx.rotate(-f.yaw-Math.PI/2+Math.sin(f.phase)*.09);
      ctx.globalAlpha=phase==='night'?.38:.62;
      const width=Math.max(31,L*1.88);
      ctx.drawImage(lakePixelFish(f.sp),-width/2,-width*.24,width,width*.48);
      ctx.restore();
      return;
    }
    const w = L * 0.185;
    const ph = f.phase;
    const sway1 = Math.sin(ph) * w * 0.34;
    const sway2 = Math.sin(ph - 1.15) * w * 0.72;
    const sway3 = Math.sin(ph - 2.30) * w * 1.18;

    ctx.save();
    ctx.translate(sp.x, sp.y);
    ctx.rotate(-f.yaw + Math.PI);

    ctx.shadowColor = phase === 'night' ? 'rgba(6, 18, 34, 0.36)' : 'rgba(6, 38, 42, 0.34)';
    ctx.shadowBlur = 5;
    ctx.fillStyle = phase === 'night' ? 'rgba(8, 22, 40, 0.34)' : 'rgba(10, 46, 48, 0.30)';

    ctx.beginPath();
    ctx.moveTo(0, -L * 0.46);
    ctx.quadraticCurveTo(w * 0.95 + sway1 * 0.3, -L * 0.16, w * 0.62 + sway1, L * 0.12);
    ctx.quadraticCurveTo(w * 0.25 + sway2, L * 0.32, sway3 + w * 0.62, L * 0.56);
    ctx.quadraticCurveTo(sway3, L * 0.45, sway3 - w * 0.62, L * 0.56);
    ctx.quadraticCurveTo(-w * 0.25 + sway2, L * 0.32, -w * 0.62 + sway1, L * 0.12);
    ctx.quadraticCurveTo(-w * 0.95 + sway1 * 0.3, -L * 0.16, 0, -L * 0.46);
    ctx.closePath();
    ctx.fill();

    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.ellipse(-w * 0.85 + sway1 * 0.2, -L * 0.08, w * 0.58, w * 0.22, -0.55 + Math.sin(ph) * 0.16, 0, Math.PI * 2);
    ctx.ellipse(w * 0.85 + sway1 * 0.2, -L * 0.08, w * 0.58, w * 0.22, 0.55 - Math.sin(ph) * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawWakeTrail(trail, baseWidthPx, phase) {
    if (trail.length < 3) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const colRGB = phase === 'night' ? '168, 204, 232' : phase === 'dusk' ? '255, 224, 178' : '244, 252, 245';

    for (let side = -1; side <= 1; side += 2) {
      for (let i = 1; i < trail.length; i++) {
        const a = trail[i - 1], b = trail[i];
        const life = i / trail.length;
        const alpha = life * life * (phase === 'night' ? 0.24 : 0.34);
        if (alpha < 0.015) continue;
        const spreadA = (1 - (i - 1) / trail.length) * baseWidthPx * 1.45 + baseWidthPx * 0.25;
        const spreadB = (1 - life) * baseWidthPx * 1.45 + baseWidthPx * 0.25;
        const pa = worldToScreen(a.x + Math.cos(a.yaw) * (side * spreadA / cam.ppm), a.z - Math.sin(a.yaw) * (side * spreadA / cam.ppm));
        const pb = worldToScreen(b.x + Math.cos(b.yaw) * (side * spreadB / cam.ppm), b.z - Math.sin(b.yaw) * (side * spreadB / cam.ppm));
        ctx.strokeStyle = `rgba(${colRGB}, ${alpha.toFixed(2)})`;
        ctx.lineWidth = Math.max(1.0, (1.2 + life * 2.4));
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawGlidingBirds(W, H, dt, t, phase, maxYFrac, withShadow) {
    ctx.save();
    ctx.lineCap = 'round';
    for (const b of birds) {
      b.x = (b.x + b.vx * dt + 1.2) % 1.2;
      b.wingPh += dt * 4.8;
      const px = (b.x - 0.1) * W;
      const py = (b.y * maxYFrac + Math.sin(t * 0.75 + b.wingPh * 0.2) * 0.014) * H;
      const flap = Math.sin(b.wingPh) * b.size * 0.46;

      if (withShadow && phase !== 'night') {
        ctx.strokeStyle = 'rgba(10, 32, 34, 0.14)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(px + 26 - b.size, py + 32 + flap);
        ctx.quadraticCurveTo(px + 26 - b.size * 0.4, py + 32 - b.size * 0.32, px + 26, py + 32);
        ctx.quadraticCurveTo(px + 26 + b.size * 0.4, py + 32 - b.size * 0.32, px + 26 + b.size, py + 32 + flap);
        ctx.stroke();
      }

      ctx.strokeStyle = phase === 'night'
        ? 'rgba(205, 224, 248, 0.34)'
        : phase === 'dusk'
          ? 'rgba(84, 46, 36, 0.48)'
          : 'rgba(255, 253, 246, 0.78)';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(px - b.size, py + flap);
      ctx.quadraticCurveTo(px - b.size * 0.4, py - b.size * 0.35, px, py);
      ctx.quadraticCurveTo(px + b.size * 0.4, py - b.size * 0.35, px + b.size, py + flap);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawAtmosphereMotes(W, H, phase, t, gpuGraded) {
    if (!gpuGraded) {
      if (phase === 'dusk') {
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, 'rgba(248, 152, 78, 0.16)');
        g.addColorStop(1, 'rgba(38, 22, 46, 0.22)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      } else if (phase === 'night') {
        ctx.fillStyle = 'rgba(10, 22, 48, 0.44)';
        ctx.fillRect(0, 0, W, H);
      }
    }
    ctx.save();
    for (const m of ambientMotes) {
      const x = ((m.u + t * m.spd * 0.42) % 1) * W;
      const y = ((m.v + Math.sin(t * 0.78 + m.ph) * 0.028 + 1) % 1) * H;
      const pulse = 0.35 + 0.65 * Math.abs(Math.sin(t * (phase === 'night' ? 2.3 : 1.05) + m.ph));
      if(lakeInk.enabled){
        if(phase==='day'||(x>W*.38&&x<W*.61&&y>H*.3&&y<H*.6))continue;
        const r=.55+m.r*.32;
        ctx.globalAlpha=pulse*.82;ctx.fillStyle='#ffe6a7';
        ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill();
        ctx.globalAlpha=pulse*.105;ctx.beginPath();ctx.arc(x,y,r*3.4,0,2*Math.PI);ctx.fill();
        continue;
      }
      if (phase === 'night' || phase === 'dusk') {
        ctx.fillStyle = `rgba(255, 228, 128, ${(0.56 * pulse).toFixed(2)})`;
        ctx.beginPath(); ctx.arc(x, y, m.r * (phase === 'night' ? 1.35 : 0.95), 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = `rgba(255, 250, 232, ${(0.26 * pulse).toFixed(2)})`;
        ctx.beginPath(); ctx.arc(x, y, m.r * 0.80, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawGradedEntity(drawFn, cx, cy, boxW, boxH, phase, t, isWarmLit) {
    const bw = Math.max(64, Math.ceil(boxW));
    const bh = Math.max(64, Math.ceil(boxH));
    if (entityCanvas.width < bw || entityCanvas.height < bh) {
      entityCanvas.width = Math.max(entityCanvas.width, bw);
      entityCanvas.height = Math.max(entityCanvas.height, bh);
    }
    entityCtx.clearRect(0, 0, bw, bh);
    entityCtx.save();
    entityCtx.imageSmoothingEnabled = true;
    entityCtx.translate(bw * 0.5, bh * 0.5);
    drawFn(entityCtx);
    entityCtx.restore();

    if (phase === 'dusk' || phase === 'night') {
      entityCtx.save();
      entityCtx.globalCompositeOperation = 'source-atop';
      entityCtx.fillStyle = phase === 'night'
        ? (isWarmLit ? 'rgba(26, 46, 86, 0.38)' : 'rgba(20, 40, 78, 0.50)')
        : 'rgba(232, 134, 52, 0.16)';
      entityCtx.fillRect(0, 0, bw, bh);
      entityCtx.restore();
    } else {
      entityCtx.save();
      entityCtx.globalCompositeOperation = 'source-atop';
      entityCtx.fillStyle = 'rgba(248, 240, 210, 0.06)';
      entityCtx.fillRect(0, 0, bw, bh);
      entityCtx.restore();
    }

    ctx.drawImage(entityCanvas, 0, 0, bw, bh, cx - bw * 0.5, cy - bh * 0.5, bw, bh);
  }

  // ===================== VIEW A: EXPANSIVE MULTI-ZONE SAILING MODE =====================
  function renderSail({ dt, t, phase, boat, duck, fishState, ripples, splashes }, W, H) {
    const worldW = curMap.worldW || 92;
    const worldH = curMap.worldH || 72;
    // Expansive exploration zoom (~2.45x x 2.35x = ~5.8x screen area!) so rowing across distinct terrain zones feels genuinely vast!
    const ppm = lakeInk.enabled ? Math.max((W*1.135)/worldW,(H*1.14)/worldH,7.8)
      : Math.max((W * 2.45) / worldW, (H * 2.35) / worldH, 24);
    const mapPxW = worldW * ppm;
    const mapPxH = worldH * ppm;
    const maxCamX = Math.max(0, (mapPxW - W) * 0.5 / ppm);
    const maxCamZ = Math.max(0, (mapPxH - H) * 0.5 / ppm);
    const targetCamX = clamp(boat.x + boat.vx * 0.42, -maxCamX, maxCamX);
    const targetCamZ = clamp(boat.z + boat.vz * 0.42, -maxCamZ, maxCamZ);
    cam.x = lerp(cam.x, targetCamX, 1 - Math.exp(-dt * 4.8));
    cam.z = lerp(cam.z, targetCamZ, 1 - Math.exp(-dt * 4.8));
    cam.ppm = ppm; cam.W = W; cam.H = H;

    trailAcc += dt;
    if (trailAcc >= 0.08) {
      trailAcc = 0;
      if (boat.speed > 0.25) {
        const sternX = boat.x - Math.sin(boat.yaw) * 2.1;
        const sternZ = boat.z - Math.cos(boat.yaw) * 2.1;
        boatTrail.push({ x: sternX, z: sternZ, yaw: boat.yaw });
        if (boatTrail.length > 24) boatTrail.shift();
      } else if (boatTrail.length > 0) {
        boatTrail.shift();
      }
      otterTrail.push({ x: duck.x, z: duck.z, yaw: duck.yaw });
      if (otterTrail.length > 12) otterTrail.shift();
    }

    // 1. Studio HD Overhead Map + GPU Real-Time Bathymetry, Shallow/Deep Water Absorption & Living Caustics!
    const mapImg = lakeInk.enabled ? lakePixelSail(curMap) : assets?.readyImg(`maps/${curMap.id}_sail.webp`);
    const tl = worldToScreen(-worldW * 0.5, -worldH * 0.5);
    const u0 = clamp(-tl.x / mapPxW, 0, 1);
    const v0 = clamp(-tl.y / mapPxH, 0, 1);
    const uSpan = clamp(W / mapPxW, 0.05, 1);
    const vSpan = clamp(H / mapPxH, 0.05, 1);

    const gpuRipples = [];
    for (let i = ripples.length - 1; i >= 0 && gpuRipples.length < 12; i--) {
      const r = ripples[i];
      const sp = worldToScreen(r.x, r.z);
      gpuRipples.push([sp.x / W, sp.y / H, r.age, Math.abs(r.maxR) * ppm / Math.max(W, H) * 1.05]);
    }

    const gpuZones = (curMap.zones || []).slice(0, 4).map(z => [
      clamp(0.5 + z.cx / worldW, 0.05, 0.95),
      clamp(0.5 + z.cz / worldH, 0.05, 0.95),
      clamp(z.baseDepth / Math.max(6, curMap.maxDepth), 0, 1),
    ]);

    let gpuUsed = false;
    if (!lakeInk.enabled && waterFX && mapImg) {
      gpuUsed = waterFX.renderTo(ctx, mapImg, {
        W, H, t, mode: 0.0, phase,
        uvRect: [u0, v0, uSpan, vSpan],
        ripples: gpuRipples,
        zones: gpuZones,
        causticCol: Array.isArray(curMap.causticTint) ? curMap.causticTint : (CAUSTIC_TINT[curMap.id] || [0.85, 0.98, 0.92]),
        deepCol: DEEP_TINT[curMap.id] || [0.05, 0.22, 0.28],
      });
    }
    if (!gpuUsed) {
      if (mapImg) {
        ctx.drawImage(mapImg, tl.x, tl.y, mapPxW, mapPxH);
      } else {
        const g = ctx.createRadialGradient(W * 0.5, H * 0.5, 40, W * 0.5, H * 0.5, Math.max(W, H) * 0.7);
        g.addColorStop(0, '#2a7c78'); g.addColorStop(1, '#123a40');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      }
    }

    // 2. Cohesive Painterly Zone-Specific Submerged Terrain Features!
    if (!lakeInk.enabled) drawZoneTerrains(W, H, t, phase);
    else {
      ctx.save();
      ctx.fillStyle = phase==='night' ? '#0912468c' : phase==='dusk' ? '#b333222b' : '#30788209';
      ctx.fillRect(0,0,W,H);
      const tick = Math.floor(t*6);
      for (let j=0;j<110;j++) {
        const u=(j*139%227)/227, v=(j*197%223)/223;
        if(!mapImg.isWater(u,v)) continue;
        const a=Math.cos(j*91.31+tick*.27);
        if(a<.28) continue;
        ctx.globalAlpha=(a-.28)*.64;ctx.fillStyle=phase==='dusk'?'#ffd390':'#9ae6da';
        ctx.fillRect(tl.x+u*mapPxW,tl.y+v*mapPxH, (j%4+2)*ppm*.12,2);
      }
      ctx.restore();
      gpuUsed=true;
    }

    // 3. Habitat-Accurate Undulating Submerged Fish Shadows patrolling their native terrain zones!
    const hw = worldW * 0.42, hh = worldH * 0.42;
    for (const f of visibleFish) {
      f.phase += dt * (4.0 + f.spd * 2.6);
      if (f.targetX != null) {
        const dx = f.targetX - f.x, dz = f.targetZ - f.z;
        if (Math.hypot(dx, dz) > 0.7) {
          const want = Math.atan2(dx, dz);
          let df = (want - f.yaw) % (Math.PI * 2);
          if (df > Math.PI) df -= Math.PI * 2;
          if (df < -Math.PI) df += Math.PI * 2;
          f.yaw += clamp(df * 2.2, -2.0, 2.0) * dt;
        }
      } else {
        f.turnT -= dt;
        const hdx = f.homeX - f.x, hdz = f.homeZ - f.z;
        if (Math.hypot(hdx, hdz) > 15.0) {
          // Gently steer back toward native habitat terrain
          const want = Math.atan2(hdx, hdz);
          let df = (want - f.yaw) % (Math.PI * 2);
          if (df > Math.PI) df -= Math.PI * 2;
          if (df < -Math.PI) df += Math.PI * 2;
          f.yaw += clamp(df * 1.4, -1.5, 1.5) * dt;
        } else if (f.turnT <= 0) {
          f.turnT = 2.0 + Math.random() * 4.0;
          f.yaw += (Math.random() - 0.5) * 1.5;
        }
        const bdx = f.x - boat.x, bdz = f.z - boat.z;
        if (Math.hypot(bdx, bdz) < 4.2 && boat.speed > 0.6) f.yaw = Math.atan2(bdx, bdz);
      }
      f.x = clamp(f.x + Math.sin(f.yaw) * f.spd * dt, -hw, hw);
      f.z = clamp(f.z + Math.cos(f.yaw) * f.spd * dt, -hh, hh);
      const sp = worldToScreen(f.x, f.z);
      if (sp.x < -50 || sp.x > W + 50 || sp.y < -50 || sp.y > H + 50) continue;
      drawSubmergedFish(f, sp, ppm, phase);
    }

    // 4. Silky V-Wake Ribbons & Crisp Translucent Surface Ripples
    drawWakeTrail(boatTrail, ppm * 0.95, phase);
    drawWakeTrail(otterTrail, ppm * 0.35, phase);

    ctx.save();
    for (const r of ripples) {
      const p = worldToScreen(r.x, r.z);
      const rad = Math.abs(r.maxR) * r.age * ppm * 0.86;
      const alpha = (1 - r.age) * (1 - r.age) * (r.maxR < 0 ? 0.38 : 0.24);
      if (alpha < 0.015) continue;
      ctx.strokeStyle = phase === 'night'
        ? `rgba(186, 214, 240, ${(alpha * 0.8).toFixed(2)})`
        : `rgba(246, 252, 242, ${alpha.toFixed(2)})`;
      ctx.lineWidth = r.maxR < 0 ? 1.6 : 1.05;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(2, rad), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // 5. Playful Companion Otter
    {
      const op = worldToScreen(duck.x, duck.z);
      const isRelaxing = Math.sin(t * 0.35) > 0.38;
      const oImg = assets?.readyImg(isRelaxing ? 'sprites/otter_float.webp' : 'sprites/otter_swim.webp');
      if (oImg) {
        const oh = ppm * (lakeInk.enabled ? 2.65 : 2.20);
        const ow = oh * (oImg.naturalWidth / Math.max(1, oImg.naturalHeight));
        const rot = Math.PI - duck.yaw + Math.sin(duck.phase * 1.4) * 0.06;
        const oy = op.y + Math.sin(duck.phase) * 1.8;

        ctx.save();
        ctx.translate(op.x, oy);
        ctx.rotate(rot);
        ctx.fillStyle = 'rgba(6, 28, 32, 0.26)';
        ctx.shadowColor = 'rgba(6, 28, 32, 0.32)';
        ctx.shadowBlur = 9;
        ctx.beginPath();
        ctx.ellipse(3, 5, ow * 0.34, oh * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(240, 252, 246, 0.26)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, ow * 0.42, oh * 0.47, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        drawGradedEntity(ectx => {
          ectx.rotate(rot);
          ectx.drawImage(oImg, -ow * 0.5, -oh * 0.5, ow, oh);
        }, op.x, oy, Math.max(ow, oh) * 1.5, Math.max(ow, oh) * 1.5, phase, t, false);
      }
    }

    // 6. Hero Wooden Rowboat + Graceful Feathered Oars + Straw-Hat Angler
    {
      const bp = worldToScreen(boat.x, boat.z);
      if(lakeInk.enabled && phase==='night'){
        const halo=ctx.createRadialGradient(bp.x,bp.y,2,bp.x,bp.y,ppm*7.2);
        halo.addColorStop(0,'#ffc45794');halo.addColorStop(.42,'#ffad453e');halo.addColorStop(1,'#f0b25200');
        ctx.fillStyle=halo;ctx.fillRect(bp.x-ppm*8,bp.y-ppm*8,ppm*16,ppm*16);
      }
      const boatImg = assets?.readyImg('sprites/boat_top.webp');
      const anglerImg = assets?.readyImg('sprites/angler_top.webp');
      const oarLImg = assets?.readyImg('sprites/oar_left.webp');
      const oarRImg = assets?.readyImg('sprites/oar_right.webp');
      const boatH = lakeInk.enabled ? Math.max(Math.min(96,W*.19),ppm * 7.35) : ppm * 5.20;
      const boatW = boatImg ? boatH * (boatImg.naturalWidth / Math.max(1, boatImg.naturalHeight)) : ppm * 2.28;
      const rot = Math.PI - boat.yaw + boat.roll * 0.32;
      const by = bp.y + boat.bobY * ppm * 0.75;

      ctx.save();
      ctx.translate(bp.x, by);
      ctx.rotate(rot);

      ctx.save();
      ctx.fillStyle = phase === 'night' ? 'rgba(4, 14, 24, 0.42)' : 'rgba(6, 30, 34, 0.32)';
      ctx.shadowColor = 'rgba(4, 22, 26, 0.38)';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.ellipse(7, 9, boatW * 0.48, boatH * 0.47, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const collarPulse = 1 + Math.sin(t * 2.2) * 0.025;
      ctx.strokeStyle = phase === 'night'
        ? 'rgba(176, 208, 236, 0.24)'
        : phase === 'dusk'
          ? 'rgba(255, 224, 174, 0.34)'
          : 'rgba(244, 254, 248, 0.38)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.ellipse(0, 0, boatW * 0.51 * collarPulse, boatH * 0.49 * collarPulse, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      const sweep = Math.sin(boat.oarPhase) * 0.46 * boat.oarDeploy;
      const restAngle = lerp(0.18, 1.18, boat.oarDeploy);
      const oarH = boatH * 0.56;
      const box = Math.max(boatW, boatH) * 2.0;

      drawGradedEntity(ectx => {
        ectx.rotate(rot);
        if (oarLImg) {
          const ow = oarH * (oarLImg.naturalWidth / Math.max(1, oarLImg.naturalHeight));
          ectx.save();
          ectx.translate(-boatW * 0.42, boatH * 0.02);
          ectx.rotate(restAngle + sweep + boat.oarSideBias * 0.14);
          ectx.globalAlpha = 0.94;
          ectx.drawImage(oarLImg, -ow * 0.5, -oarH * 0.16, ow, oarH);
          ectx.restore();
        }
        if (oarRImg) {
          const ow = oarH * (oarRImg.naturalWidth / Math.max(1, oarRImg.naturalHeight));
          ectx.save();
          ectx.translate(boatW * 0.42, boatH * 0.02);
          ectx.rotate(-(restAngle + sweep - boat.oarSideBias * 0.14));
          ectx.globalAlpha = 0.94;
          ectx.drawImage(oarRImg, -ow * 0.5, -oarH * 0.16, ow, oarH);
          ectx.restore();
        }
        if (boatImg) {
          ectx.drawImage(boatImg, -boatW * 0.5, -boatH * 0.5, boatW, boatH);
        }
        if (anglerImg) {
          const aw = boatW * 0.82;
          const ah = aw * (anglerImg.naturalHeight / Math.max(1, anglerImg.naturalWidth));
          ectx.save();
          ectx.translate(0, boatH * 0.04 + Math.sin(boat.oarPhase) * 3.0 * boat.oarDeploy);
          ectx.drawImage(anglerImg, -aw * 0.5, -ah * 0.5, aw, ah);
          ectx.restore();
        }
      }, bp.x, by, box, box, phase, t, true);

      const lanternAlpha = phase === 'night' ? 0.82 : phase === 'dusk' ? 0.50 : 0.22;
      const flicker = 0.90 + Math.sin(t * 7.8) * 0.06 + Math.cos(t * 14.1) * 0.04;
      ctx.save();
      ctx.translate(bp.x, by);
      ctx.rotate(rot);
      ctx.globalCompositeOperation = 'screen';
      const lg = ctx.createRadialGradient(boatW * 0.14, -boatH * 0.42, 2, boatW * 0.14, -boatH * 0.42, boatW * 1.65);
      lg.addColorStop(0, `rgba(255, 228, 138, ${(lanternAlpha * flicker).toFixed(2)})`);
      lg.addColorStop(0.45, `rgba(250, 172, 74, ${(lanternAlpha * 0.36 * flicker).toFixed(2)})`);
      lg.addColorStop(1, 'rgba(250, 172, 74, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.arc(boatW * 0.14, -boatH * 0.42, boatW * 1.65, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // 7. Spray Droplets, Gliding Egrets, Motes & Corner Ecological Bathymetry Mini-Map!
    ctx.save();
    for (const s of splashes) {
      const p = worldToScreen(s.x, s.z);
      const a = Math.max(0, 1 - s.age / s.dur);
      ctx.fillStyle = `rgba(244, 252, 248, ${(a * 0.84).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y - s.y * ppm * 0.7, Math.max(1.5, s.size * ppm * 0.40 * a), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    drawGlidingBirds(W, H, dt, t, phase, 0.88, true);
    drawAtmosphereMotes(W, H, phase, t, gpuUsed);
    drawMiniMap(W, H, boat, phase);
  }

  // ===================== VIEW B: HALF-FOLD DYNAMIC PER-ZONE HORIZON & FIGHTING =====================
  // Measured open-water bounds in each painted backdrop, in source percentages.
  // The three views of a lake have different banks, piers and vanishing points.
  const fishingWindows = {
    //              main                cove               deep
    dongting:    [[20,80,56,91], [38,54,48,86], [12,89,54,91]],
    jiangnan:    [[24,74,58,92], [43,59,55,86], [12,76,55,91]],
    karst:       [[16,84,60,91], [28,72,58,74], [30,66,59,90]],
    lingnan:     [[15,85,54,91], [48,75,73,87], [16,83,59,91]],
    mountain:    [[20,80,56,76], [31,78,57,83], [22,77,66,92]],
    north:       [[13,87,55,91], [32,86,55,89], [22,78,67,91]],
    plateau:     [[14,86,55,91], [32,85,60,85], [12,88,56,91]],
    yangtze:     [[13,87,54,91], [16,57,72,91], [12,88,55,91]],
    yellowriver: [[15,85,56,91], [42,72,64,90], [41,59,70,91]],
  };

  function fishingView(file, img, W, H, boat, swayX, swayY) {
    const key = /(?:^|[/])([a-z]+)_horizon(?:_(cove|deep))?[.]webp$/.exec(file);
    const view = key?.[2] === 'deep' ? 2 : key?.[2] === 'cove' ? 1 : 0;
    const [l,r,top,bottom] = fishingWindows[key?.[1]]?.[view] || [35,65,65,88];
    const aspect = (img?.naturalWidth || 1024) / (img?.naturalHeight || 768);
    const mid = (l + r) * .005;
    // Frame a slice of the actual water at the same pitch on every screen.
    // Retain the distant bank even in a shallow cover viewport. Limit
    // vertical compression of the panorama and use an identical crop on CPU/GPU.
    const dh = Math.max(W * .81 / aspect, H * .66 / (1 - top / 100),
                        H * 32 / (bottom - top), H * 1.04);
    const dw = Math.max(dh * aspect, W * 1.045);
    const pan = Math.sin(boat.yaw) * .035 + boat.x * .00028;
    const shift = clamp(pan, -(r-l)*.0008, (r-l)*.0008);
    const ox = clamp((mid + shift) * dw - W * .47 - swayX * .4, 0, dw - W);
    const oy = clamp(dh * top / 100 - H * .355 - swayY * .4, 0, dh - H);
    const left = dw * l / 100 - ox, right = dw * r / 100 - ox;
    const far = dh * top / 100 - oy, near = dh * bottom / 100 - oy;
    const x = clamp(.47 * W + swayX * .4, left + .32 * (right-left), right - .32 * (right-left));
    const y = far + H * .14;
    const reach = Math.min(x-left,right-x,W*.46);
    const bounds = [left/W,far/H,right/W,near/H];
    const uv = [ox/dw,oy/dh,W/dw,H/dh];
    return { uv, bounds, x, y, left, right, far, near, reach };
  }

  function renderHalfFold({ dt, t, phase, boat, fishState, ripples }, W, H) {
    const isFight = fishState.mode === 'fighting';
    const isNet = fishState.mode === 'netting';
    const isWatch = fishState.mode === 'waiting' || fishState.mode === 'false_sig' || fishState.mode === 'bite';
    const isCast = fishState.mode === 'casting';
    const tension = isFight ? fishState.tension : 0;

    const shakeAmp = isFight && tension > 0.50 ? (tension - 0.50) * 11.0 * (fishState.runDir !== 0 ? 1.45 : 0.55) : 0;
    const shakeX = shakeAmp > 0 ? (Math.random() - 0.5) * shakeAmp : 0;
    const shakeY = shakeAmp > 0 ? (Math.random() - 0.5) * shakeAmp * 0.75 : 0;
    const swayX = Math.sin(t * 0.95) * 3.6 + shakeX;
    const swayY = Math.cos(t * 1.25) * 1.8 + shakeY;

    const zone = curMap.zones?.[boat.zoneIdx];
    const main = `maps/${curMap.id}_horizon.webp`;
    const variant = !lakeInk.enabled && zone?.horizon && assets?.readyImg(zone.horizon);
    const horImg = lakeInk.enabled ? lakeInk.vista(curMap,boat.zoneIdx,phase,W/H) : variant || assets?.readyImg(main);
    const camera = lakeInk.enabled ? {
      x:W*.47, y:H*.495, left:W*.273, right:W*.727, far:H*.355, near:H*.83,
      reach:W*.192, bounds:[.273,.355,.727,.83], uv:[0,0,1,1],
    } : fishingView(variant ? zone.horizon : main, horImg, W, H, boat, swayX, swayY);
    const { x: waterBaseX, y: waterBaseY, uv, bounds, reach } = camera;
    const depthNorm = clamp((boat.spotDepth || 3) / Math.max(8, curMap.maxDepth), 0, 1);
    const cos = Math.cos(boat.yaw), sin = Math.sin(boat.yaw);
    // One boat-relative projection for the float, hook, wake and each ripple.
    // Old rings stay at their own impact position when the fish moves away.
    function projectWater(x, z) {
      const dx = x - boat.x, dz = z - boat.z;
      const across = dx * cos - dz * sin, forward = dx * sin + dz * cos;
      const along = clamp((4 - forward) / 4, -1, 1);
      const px = waterBaseX + reach * .60 * Math.tanh(across * 1.2) * (1 + along * .12);
      const py = waterBaseY + H * along * .065;
      return { x: px, y: py };
    }
    const target = isFight || isNet ? projectWater(fishState.fightX,fishState.fightZ)
      : isWatch ? projectWater(fishState.bobX,fishState.bobZ)
      : isCast ? projectWater(fishState.targetX,fishState.targetZ)
      : {x:waterBaseX,y:waterBaseY};
    const activeTargetX = target.x, activeTargetY = target.y;
    const surfaceScale = clamp(H / 320, .32, 1.24);
    const fightIntensity = isFight ? clamp(.45 + tension * .85, 0, 1.25)
      : isNet || fishState.mode === 'bite' ? .35 : isWatch ? 0 : -1;
    const gpuUsed = lakeInk.enabled || waterFX && horImg && waterFX.renderTo(ctx, horImg, {
      W, H, t, mode: 1, phase, uvRect: uv, waterBounds: bounds,
      focal: [activeTargetX / W, activeTargetY / H, fightIntensity, depthNorm],
      causticCol: Array.isArray(curMap.causticTint) ? curMap.causticTint : (CAUSTIC_TINT[curMap.id] || [.95,.96,.88]),
      deepCol: DEEP_TINT[curMap.id] || [.05,.22,.28],
    });
    if (lakeInk.enabled) {
      lakeInk.lake(ctx,horImg,W,H,t,phase);
      const art=horImg.painted?'painted':'local';
      if(ctx.canvas.dataset.art!==art)ctx.canvas.dataset.art=art;
    }
    else if (!gpuUsed) {
      if (horImg) {
        const iw = horImg.naturalWidth, ih = horImg.naturalHeight;
        ctx.drawImage(horImg, uv[0]*iw, uv[1]*ih, uv[2]*iw, uv[3]*ih, 0, 0, W, H);
      } else {
        const bg = ctx.createLinearGradient(0,0,0,H);
        bg.addColorStop(0, '#c8d8cf'); bg.addColorStop(.29, '#e8cfa0');
        bg.addColorStop(.31, '#85b2b0'); bg.addColorStop(1, '#346862');
        ctx.fillStyle = bg; ctx.fillRect(0,0,W,H);
      }
    }
    drawGlidingBirds(W, H, dt, t, phase, .23, false);


    // Clip only surface effects. Airborne spray and the rod can rise above the banks.
    ctx.save();
    ctx.beginPath();
    ctx.rect(camera.left, camera.far, camera.right-camera.left, camera.near-camera.far);
    ctx.clip();
    if (lakeInk.enabled) {
      shallows.draw(camera, W, H, dt, t, phase, zone, visibleFish, fishState, target,
        fishState.chumPoint ? projectWater(fishState.chumPoint.x,fishState.chumPoint.z) : {x:waterBaseX,y:waterBaseY});
    } else {
      shallows.leave();
    }
    for (const r of ripples) {
      if (!r.fishing) continue;
      const a = (1 - r.age) ** 2 * .54;
      if (a < .02) continue;
      const p = projectWater(r.x, r.z);
      const room = Math.min(p.x-camera.left, camera.right-p.x, (p.y-camera.far)/.23);
      const rx = Math.min(room*.92, (12 + r.age * Math.abs(r.maxR) * 46) * surfaceScale);
      ctx.strokeStyle = `rgba(250,253,242,${a.toFixed(2)})`;
      ctx.lineWidth = (r.maxR < 0 ? 2 : 1.35) * Math.max(.65,surfaceScale);
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, rx, rx * .23, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // 3. MYSTERIOUS UNDERWATER TURBULENCE, DIRECTIONAL WAKE & FOAM BOIL (NO FISH REVEAL UNTIL NETTED!)
    if ((isFight || isNet) && fishState.activeSp) {
      const fx = activeTargetX;
      const fy = activeTargetY;
      const distNorm = clamp(1 - (fishState.distance - 1.6) / 16, 0, 1);
      const boilScale = Math.min((78 + distNorm * 88) * surfaceScale * clamp(Math.pow(fishState.activeWeightKg,.20),.76,1.56),
        (fy-camera.far)*3.25, (fx-camera.left)*1.22, (camera.right-fx)*1.22);

      // 3a. Directional high-tension surface wake during runs
      if (isFight && fishState.runDir !== 0) {
        ctx.save();
        const trailLen = Math.min((88 + tension * 98)*surfaceScale,reach*.85);
        const tx0 = fx - fishState.runDir * trailLen;
        const wg = ctx.createLinearGradient(tx0, fy, fx, fy);
        wg.addColorStop(0, 'rgba(245, 252, 255, 0)');
        wg.addColorStop(0.62, 'rgba(245, 252, 255, 0.36)');
        wg.addColorStop(1, 'rgba(255, 255, 255, 0.80)');
        ctx.strokeStyle = wg;
        ctx.lineWidth = (10 + tension * 12)*surfaceScale;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tx0, fy + 4);
        ctx.quadraticCurveTo((tx0 + fx) * 0.5, fy + Math.sin(t * 16) * 8, fx, fy + 3);
        ctx.stroke();
        ctx.restore();
      }

      // 3b. Mysterious dark submerged vortex/boil beneath the water (strictly no fish body/colors visible!)
      ctx.save();
      const swirlR = boilScale * (0.44 + distNorm * 0.14 + Math.sin(t * 11) * 0.04);
      const sg = ctx.createRadialGradient(fx, fy + 8, 2, fx, fy + 8, swirlR);
      sg.addColorStop(0, phase === 'night' ? 'rgba(4, 14, 24, 0.56)' : 'rgba(8, 30, 34, 0.44)');
      sg.addColorStop(0.55, phase === 'night' ? 'rgba(8, 24, 38, 0.24)' : 'rgba(14, 46, 48, 0.20)');
      sg.addColorStop(1, 'rgba(8, 30, 34, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.ellipse(fx + Math.sin(t * 9.5) * 4, fy + 8, swirlR, swirlR * 0.32, Math.sin(t * 4.2) * 0.08, 0, Math.PI * 2);
      ctx.fill();

      // Churning circular water eddy rings around taut line entry
      const ringN = isFight ? 3 : 2;
      for (let k = 0; k < ringN; k++) {
        const ph = (t * (isFight ? 2.4 : 1.1) + k / ringN) % 1;
        const rx = boilScale * (0.24 + ph * 0.56);
        const ry = rx * .23;
        const alpha = (1 - ph) * (isFight ? 0.58 : 0.42);
        ctx.strokeStyle = `rgba(244, 253, 250, ${alpha.toFixed(2)})`;
        ctx.lineWidth = isFight ? 2.2 - ph * 1.1 : 1.5 - ph * 0.7;
        ctx.beginPath();
        ctx.ellipse(fx, fy, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // 3c. Thick churning white surface foam boil
      ctx.save();
      const foamR = boilScale * (0.48 + (fishState.runDir !== 0 ? 0.22 : 0.08) + Math.sin(t * 14) * 0.05);
      const fg = ctx.createRadialGradient(fx, fy + 4, 4, fx, fy + 4, foamR);
      fg.addColorStop(0, 'rgba(255, 255, 252, 0.84)');
      fg.addColorStop(0.50, 'rgba(235, 250, 248, 0.42)');
      fg.addColorStop(1, 'rgba(235, 250, 248, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.ellipse(fx, fy + 4, foamR, foamR * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

    }
    ctx.restore();
    if ((isFight || isNet) && fishState.activeSp) {
      const fx = activeTargetX, fy = activeTargetY;
      // 3d. Dynamic water spray plumes bursting from the unseen struggle
      ctx.save();
      const sprayN = isFight && fishState.runDir !== 0 ? 26 : (isFight ? 14 : 9);
      for (let i = 0; i < sprayN; i++) {
        const ph = (t * (isFight ? 4.0 : 1.8) + i * 0.37) % 1;
        const spread = ((i % 9) - 4) * (isFight ? 17 : 11) * ph - fishState.runDir * 14 * ph;
        const lift = Math.sin(ph * Math.PI) * (isFight ? 48 + (i % 5) * 14 : 18);
        const a = (1 - ph) * 0.88;
        ctx.fillStyle = `rgba(252, 255, 255, ${a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(fx + spread * Math.min(surfaceScale,reach/200), fy - lift*surfaceScale, (1.8 + (1 - ph) * 2.8)*surfaceScale, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 4. FOREGROUND HAND-PAINTED WOODEN BOAT BOW (coiled rope, brass lantern & sleeping ginger cat!)
    const bowImg = assets?.readyImg('cockpit/bow_overlay.webp');
    if (bowImg) {
      const bowH = Math.min(H * 0.42, W * 0.44);
      const bowW = bowH * (bowImg.naturalWidth / Math.max(1, bowImg.naturalHeight));
      const bx = (W - bowW) * 0.5 + swayX;
      const by = H - bowH + Math.round(bowH * 0.02) + swayY;

      drawGradedEntity(ectx => {
        ectx.drawImage(bowImg, -bowW * 0.5, -bowH * 0.5, bowW, bowH);
      }, bx + bowW * 0.5, by + bowH * 0.5, bowW + 8, bowH + 8, phase, t, true);

      const lx = bx + bowW * 0.562;
      const ly = by + bowH * 0.54;
      const flick = 0.88 + Math.sin(t * 8.2) * 0.07 + Math.cos(t * 13.7) * 0.05;
      const lAlpha = phase === 'night' ? 0.72 : phase === 'dusk' ? 0.46 : 0.25;
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const lg = ctx.createRadialGradient(lx, ly, 3, lx, ly, bowW * 0.26);
      lg.addColorStop(0, `rgba(255, 228, 145, ${(lAlpha * flick).toFixed(2)})`);
      lg.addColorStop(0.5, `rgba(248, 168, 72, ${(lAlpha * 0.36 * flick).toFixed(2)})`);
      lg.addColorStop(1, 'rgba(248, 168, 72, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.arc(lx, ly, bowW * 0.26, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // 5. A single cast arc. Keep the airborne stem attached to the line and
    // let the lower part slip under the surface as it lands.
    let lineEndX = activeTargetX;
    let lineEndY = activeTargetY;
    if (isWatch || isCast) {
      const floatImg = assets?.readyImg('sprites/float_7mu.webp');
      const p = isCast ? clamp(fishState.timer / .46, 0, 1) : 1;
      const arc = Math.sin(p * Math.PI);
      const floatH = Math.min(H * .46, 212) * (.74 + .26*p);
      const floatW = Math.max(lakeInk.enabled ? 12 : 9, floatH * (floatImg ? floatImg.naturalWidth / floatImg.naturalHeight : .10));
      const fX = lerp(W * .69, activeTargetX, p);
      const waterY = activeTargetY;
      const offset = isCast ? -H * (.12 * (1-p) + .175 * arc) : -fishState.bobY * floatH * .48;
      const tiltRad = isCast ? -.38 * arc : clamp(fishState.bobTiltZ * .85 + Math.sin(t*1.9) * .018,-.65,.65);
      const localTop = -floatH * .35 + offset;
      const attachment = Math.min(0, localTop + floatH * .015);
      lineEndX = fX - Math.sin(tiltRad) * attachment;
      lineEndY = waterY + Math.cos(tiltRad) * attachment;
      const entering = !isCast || p > .58;
      if (!isCast) {
        const radius = Math.min(28 * surfaceScale, (fX-camera.left)*.75, (camera.right-fX)*.75) * (1+Math.sin(t*2.8)*.10);
        ctx.save();
        for (const k of [.49,1]) {
          ctx.strokeStyle = k===1 ? 'rgba(255,248,215,.38)' : 'rgba(255,252,232,.78)';
          ctx.lineWidth = Math.max(1,1.5*surfaceScale);
          ctx.beginPath();
          ctx.ellipse(fX, waterY, radius*k, radius*k*.23, 0, 0, Math.PI*2);
          ctx.save();
          ctx.strokeStyle = 'rgba(14,47,53,.33)';
          ctx.lineWidth += 1.7;
          ctx.stroke();
          ctx.restore();
          ctx.stroke();
        }
        ctx.restore();
      }
      if (floatImg) {
        if (entering) {
          ctx.save();
          ctx.beginPath();ctx.rect(0,waterY,W,H-waterY);ctx.clip();

          // Thin, broken underwater reflection where the stem meets the water.
          for(let i=0;i<6;i++){
            ctx.save();
            ctx.beginPath();ctx.rect(0,waterY+i*floatH*.038,W,floatH*.038);ctx.clip();
            ctx.globalAlpha=.31*(1-i/6);
            ctx.translate(fX+Math.sin(t*3.6+i*.85)*surfaceScale,waterY);
            ctx.rotate(tiltRad);
            ctx.drawImage(floatImg,-floatW*.5,localTop,floatW,floatH);
            ctx.restore();
          }
          ctx.restore();
        }
        ctx.save();
        if (entering) { ctx.beginPath();ctx.rect(0,0,W,waterY+.5);ctx.clip(); }
        ctx.translate(fX,waterY);
        ctx.rotate(tiltRad);
        ctx.shadowColor='rgba(18,28,24,.38)';ctx.shadowBlur=2;
        ctx.drawImage(floatImg,-floatW*.5,localTop,floatW,floatH);
        ctx.restore();
      }
    }

    // 6. Rod and line stay at display resolution so fine bite cues remain readable.
    if (fishState.mode !== 'idle') {
      const bend = clamp(fishState.rodBend || 0.08, 0.04, 1.18);
      const rodRootX = W * 0.74 + swayX * 0.8;
      const rodRootY = H + 26;
      const leanX = isFight ? fishState.runDir * W * (0.14 + tension * 0.11) : 0;
      const tipVibeX = isFight && tension > 0.32 ? Math.sin(t * 62) * tension * 5.8 : 0;
      const tipVibeY = isFight && tension > 0.32 ? Math.cos(t * 49) * tension * 4.5 : 0;

      const p0x = rodRootX, p0y = rodRootY;
      const p1x = W * 0.70 + leanX * 0.26;
      const p1y = H * (0.46 - bend * 0.17);
      const p2x = W * 0.62 + leanX * 0.74 - bend * W * 0.07;
      const p2y = H * (0.12 + bend * 0.07);
      const tipX = lerp(W * 0.57, activeTargetX, clamp(bend * 0.54, 0.12, 0.64)) + leanX * 0.35 + tipVibeX;
      const tipY = H * (0.18 + bend * 0.26) + tipVibeY;

      ctx.save();
      ctx.lineCap = 'round';
      const segs = 20;
      const pts = [];
      for (let i = 0; i <= segs; i++) {
        const u = i / segs, mu = 1 - u;
        pts.push({
          x: mu * mu * mu * p0x + 3 * mu * mu * u * p1x + 3 * mu * u * u * p2x + u * u * u * tipX,
          y: mu * mu * mu * p0y + 3 * mu * mu * u * p1y + 3 * mu * u * u * p2y + u * u * u * tipY,
          u,
        });
      }
      for (let i = 0; i < segs; i++) {
        const a = pts[i], b = pts[i + 1];
        const wSeg = lerp(14.5, 2.6, Math.pow(a.u, 0.72)) * Math.min(1, .40 + surfaceScale * .6);
        ctx.strokeStyle = '#261409';
        ctx.lineWidth = wSeg + 2.6;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      for (let i = 0; i < segs; i++) {
        const a = pts[i], b = pts[i + 1];
        const wSeg = lerp(13.0, 2.0, Math.pow(a.u, 0.72)) * Math.min(1, .40 + surfaceScale * .6);
        ctx.strokeStyle = lakeInk.enabled ? (i%4===0 ? '#f1ad42' : '#a13329') : (i%3===0 ? '#9c642b' : '#d29a4e');
        ctx.lineWidth = wSeg;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 238, 188, 0.48)';
        ctx.lineWidth = Math.max(0.8, wSeg * 0.28);
        ctx.beginPath(); ctx.moveTo(a.x - 1, a.y - 1); ctx.lineTo(b.x - 1, b.y - 1); ctx.stroke();
        if (i === 4 || i === 8 || i === 12 || i === 16) {
          ctx.fillStyle = '#482814';
          ctx.beginPath(); ctx.arc(b.x, b.y, wSeg * 0.56, 0, Math.PI * 2); ctx.fill();
        }
      }

      const slack = (isFight ? 0 : isCast ? 24 : 18) * surfaceScale;
      const lineMidX = (tipX + lineEndX) * 0.5;
      const lineMidY = (tipY + lineEndY) * 0.5 + slack;
      const linePx = clamp((fishState.lineThickness || 0.011) * 145, 1.3, 3.2);

      if (isFight && tension > 0.48) {
        const intensity = clamp((tension - 0.48) / 0.52, 0, 1);
        for (let k = -2; k <= 2; k++) {
          if (k === 0) continue;
          ctx.strokeStyle = tension > 0.78
            ? `rgba(255, 118, 82, ${(0.34 * intensity / Math.abs(k)).toFixed(2)})`
            : `rgba(255, 246, 206, ${(0.34 * intensity / Math.abs(k)).toFixed(2)})`;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(tipX, tipY);
          const waveOff = k * (3.5 + intensity * 7.5) * Math.sin(t * 78 + k * 1.4);
          ctx.quadraticCurveTo(lineMidX + waveOff, lineMidY - waveOff * 0.35, lineEndX, lineEndY);
          ctx.stroke();
        }
      }

      ctx.strokeStyle = isFight && tension > 0.80
        ? 'rgba(255, 224, 196, 0.96)'
        : 'rgba(248, 252, 242, 0.86)';
      ctx.lineWidth = linePx;
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.quadraticCurveTo(lineMidX, lineMidY, lineEndX, lineEndY);
      ctx.stroke();
      ctx.restore();
    }

    drawAtmosphereMotes(W, H, phase, t, gpuUsed);
  }

  function render(state) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 20 || rect.height < 20) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.floor(rect.width * dpr);
    const ch = Math.floor(rect.height * dpr);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.imageSmoothingEnabled = true;
    if (state.halfFoldFocus) {
      renderHalfFold(state, rect.width, rect.height);
    } else {
      shallows.leave();
      renderSail(state, rect.width, rect.height);
    }
    ctx.restore();
  }

  return {
    loadMap,
    touchWater: shallows.touch,
    getMap: () => curMap,
    getColliders: () => colliders,
    waterDepthMeters,
    screenToWater,
    hitTestMiniMap,
    attractNearestVisibleFish,
    clearCuriousFish,
    render,
  };
}


/* === aquarium.js === */
// 5 Progressive Unlockable Live Animated Ecological Aquariums (我的鱼缸)
const TANK_DEFS = [
  { id: 0, name: '青苔溪流缸', unlockSpecies: 0,  cap: 6, bgMap: 'mountain', bgTop: '#245d63', bgBot: '#0f2d34', sand: '#8b7f5e', plant: '#3f7c54', desc: '初始解锁 · 清浅鹅卵石溪缸' },
  { id: 1, name: '翠竹莲影缸', unlockSpecies: 5,  cap: 6, bgMap: 'jiangnan', bgTop: '#1f5e56', bgBot: '#0d2c2b', sand: '#7a7858', plant: '#4d8c4a', desc: '收录 5 种鱼解锁 · 江南浮莲原生缸' },
  { id: 2, name: '沉木深潭缸', unlockSpecies: 14, cap: 7, bgMap: 'yangtze',  bgTop: '#1c4a58', bgBot: '#0c202c', sand: '#6c5c44', plant: '#3b6d4e', desc: '收录 14 种鱼解锁 · 古木乱石造景缸' },
  { id: 3, name: '喀斯特碧缸', unlockSpecies: 28, cap: 7, bgMap: 'karst',    bgTop: '#1b6b6e', bgBot: '#0c3038', sand: '#a09880', plant: '#378260', desc: '收录 28 种鱼解锁 · 溶洞灰岩清泉缸' },
  { id: 4, name: '巨物生态大缸', unlockSpecies: 45, cap: 8, bgMap: 'north',    bgTop: '#143b5a', bgBot: '#08182b', sand: '#5a6368', plant: '#2f655c', desc: '收录 45 种鱼解锁 · 深渊全景大缸' },
];

function createAquariumController({ container, SPECIES, drawFish, getTanks, getUnlockedSpeciesCount, onFeedFish, onFeedTank, onMoveFish, onReleaseFish, onClose }) {
  let activeTank = 0;
  let selectedUid = null;
  let releaseArmedUid = null;
  let open = false;
  let rafId = 0;
  let lastTs = 0;

  // Live swimming physics per fish uid
  const swimmers = new Map();
  const pellets = [];
  const bubbles = Array.from({ length: 22 }, (_, i) => ({
    x: (i * 47 + 19) % 100 / 100,
    y: (i * 31) % 100 / 100,
    r: 1.5 + (i % 4) * 0.9,
    vy: 0.06 + (i % 5) * 0.02,
    ph: i * 1.1,
  }));

  container.innerHTML = `
    <div class="aq-sheet">
      <div class="aq-head">
        <div class="aq-title-wrap">
          <h2 class="aq-title">我的鱼缸</h2>
          <span class="aq-sub">点击鱼儿可喂食成长、转移鱼缸或放生</span>
        </div>
        <button class="aq-close" type="button">返回湖面</button>
      </div>
      <div class="aq-tabs"></div>
      <div class="aq-stage-wrap">
        <canvas class="aq-canvas" width="600" height="270"></canvas>
        <div class="aq-empty" hidden>这座鱼缸还是空的，去垂钓并选择「放入鱼缸」吧。</div>
        <div class="aq-top-actions">
          <button class="aq-feed-all" type="button">撒一把鱼粮</button>
        </div>
      </div>
      <div class="aq-roster"></div>
      <div class="aq-inspector" hidden>
        <div class="aq-ins-left">
          <canvas class="aq-ins-art" width="128" height="72"></canvas>
          <div class="aq-ins-info">
            <div class="aq-ins-name"></div>
            <div class="aq-ins-meta"></div>
            <div class="aq-grow-bar"><div class="aq-grow-fill"></div></div>
          </div>
        </div>
        <div class="aq-ins-btns">
          <button class="aq-btn primary" data-aq="feed" type="button">喂食成长</button>
          <button class="aq-btn" data-aq="move" type="button">移缸</button>
          <button class="aq-btn danger" data-aq="release" type="button">放生</button>
        </div>
      </div>
      <div class="aq-move-bar" hidden></div>
    </div>
  `;

  const closeBtn = container.querySelector('.aq-close');
  const tabsEl = container.querySelector('.aq-tabs');
  const canvas = container.querySelector('.aq-canvas');
  const ctx = canvas.getContext('2d');
  const emptyEl = container.querySelector('.aq-empty');
  const feedAllBtn = container.querySelector('.aq-feed-all');
  const rosterEl = container.querySelector('.aq-roster');
  const insEl = container.querySelector('.aq-inspector');
  const insArt = container.querySelector('.aq-ins-art');
  const insName = container.querySelector('.aq-ins-name');
  const insMeta = container.querySelector('.aq-ins-meta');
  const growFill = container.querySelector('.aq-grow-fill');
  const feedBtn = container.querySelector('[data-aq="feed"]');
  const moveBtn = container.querySelector('[data-aq="move"]');
  const relBtn = container.querySelector('[data-aq="release"]');
  const moveBar = container.querySelector('.aq-move-bar');

  const findSpecies = id => SPECIES.find(x => x.id === id) || SPECIES[0];
  const isTankUnlocked = idx => getUnlockedSpeciesCount() >= TANK_DEFS[idx].unlockSpecies;
  const fishInTank = idx => getTanks().filter(f => f.t === idx);

  function renderTabs() {
    tabsEl.innerHTML = '';
    const spCount = getUnlockedSpeciesCount();
    TANK_DEFS.forEach((td, i) => {
      const unlocked = spCount >= td.unlockSpecies;
      const cnt = fishInTank(i).length;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'aq-tab' + (i === activeTank ? ' active' : '') + (unlocked ? '' : ' locked');
      b.textContent = unlocked ? `${i + 1}·${td.name} (${cnt}/${td.cap})` : `缸${i + 1} · ${td.unlockSpecies}种解锁`;
      b.disabled = !unlocked;
      b.addEventListener('click', () => {
        activeTank = i;
        selectedUid = null;
        releaseArmedUid = null;
        moveBar.hidden = true;
        refresh();
      });
      tabsEl.appendChild(b);
    });
  }

  function renderRoster() {
    const list = fishInTank(activeTank);
    emptyEl.hidden = list.length > 0;
    rosterEl.innerHTML = '';
    for (const f of list) {
      const sp = findSpecies(f.id);
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'aq-chip' + (f.uid === selectedUid ? ' active' : '');
      chip.dataset.uid = String(f.uid);
      chip.textContent = `${sp.n} ${(f.mm / 10).toFixed(1)}cm`;
      chip.addEventListener('click', () => selectFish(f.uid));
      rosterEl.appendChild(chip);
    }
    if (selectedUid && !list.some(f => f.uid === selectedUid)) {
      selectedUid = null;
    }
    renderInspector();
  }

  function selectFish(uid) {
    selectedUid = uid;
    releaseArmedUid = null;
    moveBar.hidden = true;
    renderRoster();
  }

  function renderInspector() {
    const f = getTanks().find(x => x.uid === selectedUid && x.t === activeTank);
    if (!f) {
      insEl.hidden = true;
      moveBar.hidden = true;
      return;
    }
    const sp = findSpecies(f.id);
    const curCm = f.mm / 10;
    const capCm = sp.cm[2];
    const pct = Math.min(100, Math.round((curCm / capCm) * 100));
    insEl.hidden = false;
    drawFish(insArt.getContext('2d'), sp, insArt.width, insArt.height, {});
    insName.textContent = `${sp.n} · ${sp.fam}`;
    const atCap = curCm >= capCm - 0.05;
    insMeta.textContent = `当前 ${curCm.toFixed(1)} cm / 上限 ${capCm.toFixed(0)} cm · 已喂 ${f.fc} 次${atCap ? '（已达体长上限）' : ''}`;
    growFill.style.width = pct + '%';
    feedBtn.disabled = atCap;
    feedBtn.textContent = atCap ? '已达上限' : '喂食成长';
    relBtn.textContent = releaseArmedUid === f.uid ? '再点确认放生' : '放生';
  }

  function dropPellets(count, targetX) {
    for (let i = 0; i < count; i++) {
      pellets.push({
        x: targetX != null ? Math.max(0.1, Math.min(0.9, targetX + (Math.random() - 0.5) * 0.14)) : 0.18 + Math.random() * 0.64,
        y: 0.08 + Math.random() * 0.05,
        vy: 0.055 + Math.random() * 0.035,
        eaten: false,
      });
    }
  }

  function ensureSwimmers() {
    const list = fishInTank(activeTank);
    const keep = new Set();
    for (const f of list) {
      keep.add(f.uid);
      if (!swimmers.has(f.uid)) {
        const sp = findSpecies(f.id);
        const depthBias = sp.d[0] >= 5 ? 0.68 : sp.d[1] <= 4 ? 0.30 : 0.50;
        swimmers.set(f.uid, {
          x: 0.18 + Math.random() * 0.64,
          y: Math.max(0.20, Math.min(0.80, depthBias + (Math.random() - 0.5) * 0.22)),
          vx: (Math.random() > 0.5 ? 1 : -1) * (0.045 + Math.random() * 0.045),
          vy: (Math.random() - 0.5) * 0.015,
          facing: 1,
          phase: Math.random() * Math.PI * 2,
          turnT: 1.5 + Math.random() * 3.0,
          pulse: 0,
        });
      }
    }
    for (const k of swimmers.keys()) if (!keep.has(k)) swimmers.delete(k);
  }

  function drawTank(ts) {
    if (!open) return;
    const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;
    const t = ts * 0.001;
    const td = TANK_DEFS[activeTank];
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Water gradient backdrop + subtle studio biome ecology backdrop glaze!
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, td.bgTop);
    bg.addColorStop(1, td.bgBot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    const bgImg = lakeInk.enabled ? lakeInk.vista({id:td.bgMap},0,'day',2.1) : window._qlAssets?.readyImg(`maps/${td.bgMap}_horizon.webp`);
    if (bgImg) {
      ctx.save();
      ctx.globalAlpha = 0.24;
      ctx.drawImage(bgImg, 0, 0, w, h);
      ctx.restore();
    }

    // Sunlit caustic shafts from top surface
    ctx.save();
    for (let i = 0; i < 5; i++) {
      const sx = w * (0.12 + i * 0.20) + Math.sin(t * 0.6 + i) * 18;
      const g = ctx.createLinearGradient(sx, 0, sx + 32, h * 0.78);
      g.addColorStop(0, 'rgba(220, 250, 240, 0.14)');
      g.addColorStop(1, 'rgba(220, 250, 240, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(sx - 24, 0); ctx.lineTo(sx + 24, 0);
      ctx.lineTo(sx + 62, h * 0.82); ctx.lineTo(sx - 4, h * 0.82);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();

    // Background aquatic plants & scape rocks
    ctx.save();
    if(lakeInk.enabled){
      for(let n=0;n<23;n++){
        const x=(n*41%101)/101*w, ph=h*(.15+.44*Math.pow(Math.abs(x/w-.5)*2,.9))*(.7+.29*Math.sin(n*4.3));
        const drift=Math.sin(t*.95+n)*ph*.052;
        const stem=(n%2===0?'#214942':td.plant);
        ctx.globalAlpha=.79;ctx.fillStyle=stem;ctx.strokeStyle=stem;ctx.lineWidth=Math.max(2,h*.007);
        ctx.beginPath();ctx.moveTo(x,h-15);ctx.quadraticCurveTo(x-drift,h-ph*.5,x+drift,h-ph);ctx.stroke();
        for(let j=1;j<9;j++){
          const u=j/9, side=j%2?1:-1, px=x+drift*u*(3*u-2),py=h-15-(ph-15)*u;
          ctx.beginPath();ctx.ellipse(px+side*ph*.052,py-ph*.045,ph*.098,ph*.026,-side*.68,0,Math.PI*2);ctx.fill();
          ctx.fillStyle=j%3?'#518361':stem;
        }
      }
    }else for (let i = 0; i < 9; i++) {
      const px = w * (0.06 + i * 0.11);
      const ph = h * (0.34 + (i % 3) * 0.14);
      const sway = Math.sin(t * 1.4 + i * 0.9) * 10;
      ctx.strokeStyle = td.plant;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 6 - (i % 2) * 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px, h - 18);
      ctx.quadraticCurveTo(px + sway * 0.5, h - ph * 0.55, px + sway, h - ph);
      ctx.stroke();
    }
    ctx.restore();

    // Sandy gravel substrate & stones
    const sub = ctx.createLinearGradient(0, h - 34, 0, h);
    sub.addColorStop(0, td.sand);
    sub.addColorStop(1, '#3b3528');
    ctx.fillStyle = sub;
    ctx.beginPath();
    ctx.moveTo(0, h - 22);
    ctx.quadraticCurveTo(w * 0.25, h - 30, w * 0.52, h - 22);
    ctx.quadraticCurveTo(w * 0.78, h - 16, w, h - 26);
    ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();

    if(lakeInk.enabled){
      ctx.save();
      for(let i=0;i<158;i++){
        const x=(i*97%163)/163*w,y=h-19+(i*51%19)+Math.sin(x/w*5.4)*4;
        const r=1.5+(i*13%7)*(i%8===0?1.8:.59);
        ctx.fillStyle=['#b89a6e','#705c4a','#3b4439','#856f56','#526453'][i%5];
        ctx.beginPath();ctx.ellipse(x,y,r*1.24,r*.79,i,0,Math.PI*2);ctx.fill();
        ctx.fillStyle='#ffe7ba5c';ctx.fillRect(x-r*.65,y-r*.54,r,1.4);
      }
      ctx.restore();
    }
    // Rising bubbles
    ctx.fillStyle = 'rgba(225, 248, 252, 0.32)';
    for (const b of bubbles) {
      b.y -= b.vy * dt;
      if (b.y < 0.04) b.y = 0.92;
      const bx = b.x * w + Math.sin(t * 2 + b.ph) * 4;
      ctx.beginPath(); ctx.arc(bx, b.y * h, b.r, 0, Math.PI * 2); ctx.fill();
    }

    // Feed pellets falling slowly
    for (let i = pellets.length - 1; i >= 0; i--) {
      const p = pellets[i];
      p.y += p.vy * dt;
      ctx.fillStyle = '#e8b454';
      ctx.beginPath(); ctx.arc(p.x * w, p.y * h, 3.2, 0, Math.PI * 2); ctx.fill();
      if (p.eaten || p.y > 0.88) pellets.splice(i, 1);
    }


    // Live swimming fish in tank (scaled proportionally to real cm!)
    ensureSwimmers();
    const list = fishInTank(activeTank);
    for (const f of list) {
      const sp = findSpecies(f.id);
      const sw = swimmers.get(f.uid);
      if (!sw) continue;

      // Chase nearest feed pellet if available!
      let targetPellet = null, bestPD = 0.35;
      for (const p of pellets) {
        if (p.eaten) continue;
        const d = Math.hypot(p.x - sw.x, p.y - sw.y);
        if (d < bestPD) { bestPD = d; targetPellet = p; }
      }
      if (targetPellet) {
        const dx = targetPellet.x - sw.x, dy = targetPellet.y - sw.y;
        const d = Math.hypot(dx, dy) || 0.01;
        sw.vx += (dx / d) * 0.25 * dt;
        sw.vy += (dy / d) * 0.25 * dt;
        if (d < 0.045) { targetPellet.eaten = true; sw.pulse = 1.0; }
      } else {
        sw.turnT -= dt;
        if (sw.turnT <= 0) {
          sw.turnT = 2.0 + Math.random() * 3.5;
          sw.vx = (Math.random() > 0.5 ? 1 : -1) * (0.04 + Math.random() * 0.055);
          sw.vy = (Math.random() - 0.5) * 0.025;
        }
      }
      const maxV = targetPellet ? 0.16 : 0.095;
      const v = Math.hypot(sw.vx, sw.vy);
      if (v > maxV) { sw.vx = (sw.vx / v) * maxV; sw.vy = (sw.vy / v) * maxV; }
      sw.x += sw.vx * dt; sw.y += sw.vy * dt;
      if (sw.x < 0.11) { sw.x = 0.11; sw.vx = Math.abs(sw.vx); }
      if (sw.x > 0.89) { sw.x = 0.89; sw.vx = -Math.abs(sw.vx); }
      if (sw.y < 0.18) { sw.y = 0.18; sw.vy = Math.abs(sw.vy); }
      if (sw.y > 0.80) { sw.y = 0.80; sw.vy = -Math.abs(sw.vy); }
      if (Math.abs(sw.vx) > 0.006) sw.facing = sw.vx >= 0 ? 1 : -1;
      sw.phase += dt * (4.5 + v * 48);
      sw.pulse = Math.max(0, sw.pulse - dt * 1.6);

      // Visual pixel size grows noticeably with real cm (log-sqrt scale so 6cm minnows and 180cm sturgeons both look great!)
      const cm = f.mm / 10;
      const drawW = Math.round(52 + Math.pow(Math.min(cm, 240), 0.58) * 5.8);
      const drawH = Math.round(drawW * 0.58);
      const cx = sw.x * w, cy = sw.y * h;
      sw.hitX = cx; sw.hitY = cy; sw.hitR = Math.max(26, drawW * 0.48);

      if (f.uid === selectedUid) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 232, 152, 0.88)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.ellipse(cx, cy, drawW * 0.52, drawH * 0.54, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if (sw.pulse > 0.01) {
        ctx.save();
        ctx.strokeStyle = `rgba(255, 238, 168, ${(sw.pulse * 0.8).toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, 18 + (1 - sw.pulse) * 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.save();
      ctx.translate(cx - drawW * 0.5, cy - drawH * 0.5);
      drawFish(ctx, sp, drawW, drawH, { swimPhase: sw.phase, swimAmp: drawH * 0.075, facing: sw.facing });
      ctx.restore();
    }

    // Top surface waterline highlight
    ctx.fillStyle = 'rgba(225, 250, 248, 0.22)';
    ctx.fillRect(0, 0, w, 4);

    rafId = requestAnimationFrame(drawTank);
  }

  // Click directly on a swimming fish in the aquarium!
  canvas.addEventListener('pointerdown', e => {
    const r = canvas.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * canvas.width;
    const y = ((e.clientY - r.top) / r.height) * canvas.height;
    let best = null, bestD = 999;
    for (const f of fishInTank(activeTank)) {
      const sw = swimmers.get(f.uid);
      if (!sw) continue;
      const d = Math.hypot(x - sw.hitX, y - sw.hitY);
      if (d < sw.hitR && d < bestD) { bestD = d; best = f; }
    }
    if (best) selectFish(best.uid);
  });

  feedAllBtn.addEventListener('click', () => {
    if (!fishInTank(activeTank).length) return;
    dropPellets(7, null);
    onFeedTank(activeTank);
    refresh();
  });
  feedBtn.addEventListener('click', () => {
    if (!selectedUid) return;
    const sw = swimmers.get(selectedUid);
    dropPellets(3, sw ? sw.x : 0.5);
    if (sw) sw.pulse = 1.0;
    onFeedFish(selectedUid);
    refresh();
  });
  moveBtn.addEventListener('click', () => {
    if (!selectedUid) return;
    moveBar.hidden = !moveBar.hidden;
    if (!moveBar.hidden) {
      moveBar.innerHTML = '<span class="aq-move-lbl">移入鱼缸：</span>';
      TANK_DEFS.forEach((td, i) => {
        if (i === activeTank) return;
        const unlocked = isTankUnlocked(i);
        const cnt = fishInTank(i).length;
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'aq-btn';
        b.disabled = !unlocked || cnt >= td.cap;
        b.textContent = !unlocked ? `缸${i + 1}未解锁` : cnt >= td.cap ? `缸${i + 1}已满` : `缸${i + 1}·${td.name} (${cnt}/${td.cap})`;
        b.addEventListener('click', () => {
          onMoveFish(selectedUid, i);
          activeTank = i;
          moveBar.hidden = true;
          refresh();
        });
        moveBar.appendChild(b);
      });
    }
  });
  relBtn.addEventListener('click', () => {
    if (!selectedUid) return;
    if (releaseArmedUid !== selectedUid) {
      releaseArmedUid = selectedUid;
      renderInspector();
      return;
    }
    const uid = selectedUid;
    selectedUid = null;
    releaseArmedUid = null;
    onReleaseFish(uid);
    refresh();
  });
  closeBtn.addEventListener('click', () => hide());
  container.addEventListener('click', e => { if (e.target === container) hide(); });

  function refresh() {
    renderTabs();
    renderRoster();
  }
  function show(targetTank) {
    if (typeof targetTank === 'number' && isTankUnlocked(targetTank)) activeTank = targetTank;
    open = true;
    container.classList.add('open');
    refresh();
    lastTs = 0;
    if (!rafId) rafId = requestAnimationFrame(drawTank);
  }
  function hide() {
    open = false;
    container.classList.remove('open');
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    onClose?.();
  }

  return { show, hide, refresh, isOpen: () => open };
}


/* === engine.js === */
// 静湖垂钓 v6 — Route A Studio Ghibli Watercolor Edition (Jarvis Duo V0.2.41):
// 9 HD Biome Sailing Maps + 9 Eye-Level Horizon Backdrops, Layered First-Person Wooden Boat Cockpit,
// Macro Waterline-Occluded 7-目 Long-Tail Reed Float, Dramatic C-Curve Fighting Rod + Live Wind-Line Audio,
// All 104 Naturalist Watercolor Chinese Freshwater Fish Specimens & 5 Animated Ecological Aquariums.






function bootQuietLake(MAPS, SPECIES) {
  const C = window.Cartridge || { state: null, profile: null, posture: null, save() {}, saveProfile() {} };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const angleDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

  const RARITY_LABEL = ['常', '珍', '稀', '传奇'];
  const TERRAIN_LABEL = {
    weed: '水草荷塘',
    wood: '倒木栈桩',
    shoal: '沙砾浅滩',
    reef: '青岩礁石',
    grotto: '溶洞暗泉',
    deep: '江心深渊',
  };
  const SIG_INFO = [
    { name: '脆顿1~2目', desc: '轻口吸食，浮漂干脆下顿1~2目稳停' },
    { name: '缓慢顶漂', desc: '微点后浮漂徐徐上顶2~3目送漂' },
    { name: '斜拉黑漂', desc: '沉稳点动后整尾有力斜拉没入水中' },
    { name: '疾速横移', desc: '浮漂倾斜并平稳横向拖走带出细纹' },
    { name: '先顶后黑', desc: '先轻顶1~2目含饵，随即果断黑漂下沉' },
    { name: '连点斜沉', desc: '连续两三下节奏点漂后斜向沉水' },
  ];
  const LINES = [
    { id: 0, label: '0.8号 细丝', maxKg: 2.5,   stealth: 1.00, waitMul: 1.0, thick: 0.008, tip: '灵敏快口 · 易断于大物' },
    { id: 1, label: '2.0号 溪流', maxKg: 6.5,   stealth: 0.78, waitMul: 1.5, thick: 0.011, tip: '均衡常用 · 兼顾鲤鳜' },
    { id: 2, label: '4.0号 湖库', maxKg: 16.0,  stealth: 0.56, waitMul: 2.4, thick: 0.014, tip: '中大物线 · 稳控青草鲇' },
    { id: 3, label: '6.0号 巨物', maxKg: 42.0,  stealth: 0.36, waitMul: 4.2, thick: 0.018, tip: '重型强线 · 搏斗鳡哲罗' },
    { id: 4, label: '10号 锚龙',  maxKg: 120.0, stealth: 0.20, waitMul: 7.5, thick: 0.023, tip: '深渊巨物 · 候鱼漫长极难断' },
  ];

  // ===================== DYNAMIC MAPS / SPECIES / AUDIO OTA REGISTRY =====================
  const speciesById = new Map();
  function rebuildSpeciesIndex() {
    speciesById.clear();
    for (const s of SPECIES) speciesById.set(s.id, s);
  }
  rebuildSpeciesIndex();

  function findSpeciesById(id) {
    return speciesById.get(id) || null;
  }

  function speciesInMap(sp, map) {
    if (!sp || !map) return false;
    if (Array.isArray(map.extraSpecies) && map.extraSpecies.includes(sp.id)) return true;
    if (Array.isArray(sp.maps)) return sp.maps.includes(map.id) || sp.maps.includes(map.idx);
    if (typeof sp.maps === 'number' && map.idx < 30) return (sp.maps & (1 << map.idx)) !== 0;
    return false;
  }

  function speciesInZone(sp, map, zone) {
    if (!speciesInMap(sp, map)) return false;
    if (zone && zone.terrain && Array.isArray(sp.hab) && sp.hab.length > 0) {
      return sp.hab.includes(zone.terrain);
    }
    return true;
  }

  // The catalogue groups many distinct targets under 鲤科. Use stable species
  // IDs for those groups, and family names for groups shared with OTA fish.
  const CHUM = [
    { key: 'grain', name: '五谷杂粮', tag: '通用', group: '全鱼种' },
    { key: 'rice', name: '桂花酒米', tag: '酒米', group: '鲫属', ids: [0, 1, 2] },
    { key: 'corn', name: '蜜香玉米', tag: '玉米', group: '鲤属', ids: [3, 4, 5] },
    { key: 'grass', name: '嫩草麦麸', tag: '麦麸', group: '草鱼、鳊鲂', ids: [6, 10, 11, 12, 20, 35, 36, 37, 38] },
    { key: 'sour', name: '酸酵豆渣', tag: '酸酵', group: '鲢鳙、慈鲷', ids: [8, 9], families: ['慈鲷科'] },
    { key: 'snail', name: '螺肉颗粒', tag: '螺肉', group: '青鱼、鲟科', ids: [7], families: ['鲟科', '亚口鱼科', '鲀科'] },
    { key: 'minnow', name: '鲜鱼碎', tag: '鱼碎', group: '鳜、鳢、狗鱼', families: ['鳜科', '鳢科', '狗鱼科', '太阳鱼科', '杜父鱼科', '塘鳢科'] },
    { key: 'liver', name: '浓腥肝饵', tag: '肝饵', group: '黄颡、鲇鱼', families: ['鲿科', '鲇科', '胡子鲶科', '鮡科'] },
    { key: 'krill', name: '磷虾粒', tag: '磷虾', group: '鲑科、江鳕科', families: ['鲑科', '江鳕科'] },
    { key: 'shrimp', name: '河虾碎', tag: '河虾', group: '鲌、鳡、鯮', ids: [14, 15, 16, 17, 18, 19], families: ['鳀科'] },
    { key: 'worm', name: '红虫泥', tag: '红虫', group: '鳗、鳝、鳅', families: ['鳗鲡科', '合鳃鱼科', '刺鳅科', '鳅科', '沙鳅科', '爬鳅科'] },
    { key: 'bran', name: '细粉糠饵', tag: '细糠', group: '小型鱼、鳑鲏', ids: [13, 24, 25, 26, 27, 28, 43, 44, 47], families: ['银鱼科', '丝足鲈科'] },
    { key: 'stream', name: '溪虫团', tag: '溪虫', group: '溪流、高原鲤科', ids: [21, 22, 23, 29, 30, 31, 32, 33, 34, 39, 40, 41, 42, 45, 46, 100, 101, 102, 103] },
  ];
  const chumByKey = new Map(CHUM.map(bait => [bait.key, bait]));
  const chumSeconds = 45;
  const targetWeight = 4;

  function attracts(bait, fish) {
    return !!(bait?.ids?.includes(fish.id) || bait?.families?.includes(fish.fam));
  }

  function formatHabText(hab) {
    if (!Array.isArray(hab) || !hab.length) return '全水域地形';
    return hab.map(h => TERRAIN_LABEL[h] || h).join(' · ');
  }

  let otaVersion = 0;
  let otaAudioPending = null;
  const assets = createAssetLoader();
  window._qlAssets = assets;

  function normalizeOtaMap(raw, idx) {
    const id = String(raw.id);
    const maxDepth = Number.isFinite(raw.maxDepth) ? clamp(raw.maxDepth, 3, 40) : 12;
    const zones = Array.isArray(raw.zones) && raw.zones.length
      ? raw.zones
      : [
          { name: `${raw.name}浅湾`, cx: -12, cz: -8, baseDepth: Math.max(1.5, maxDepth * 0.25) },
          { name: `${raw.name}中潭`, cx: 10, cz: -7, baseDepth: maxDepth * 0.55 },
          { name: `${raw.name}深渊`, cx: 8, cz: 9, baseDepth: maxDepth * 0.92 },
        ];
    return {
      id,
      idx,
      name: String(raw.name || id),
      region: String(raw.region || '扩展生态水域'),
      desc: String(raw.desc || '通过 OTA 扩展包新增的淡水垂钓水域。'),
      maxDepth,
      worldW: Number.isFinite(raw.worldW) ? raw.worldW : 58,
      worldH: Number.isFinite(raw.worldH) ? raw.worldH : 46,
      seed: Number.isFinite(raw.seed) ? raw.seed : (idx + 1) * 1337,
      floraStyle: typeof raw.floraStyle === 'string' && raw.floraStyle ? raw.floraStyle : 'lotus',
      causticTint: Array.isArray(raw.causticTint) && raw.causticTint.length >= 3 ? raw.causticTint : undefined,
      audioFile: typeof raw.audioFile === 'string' ? raw.audioFile : undefined,
      bgmFile: typeof raw.bgmFile === 'string' ? raw.bgmFile : undefined,
      extraSpecies: Array.isArray(raw.extraSpecies) ? raw.extraSpecies : undefined,
      zones,
    };
  }

  function normalizeOtaSpecies(raw) {
    const cm = Array.isArray(raw.cm) && raw.cm.length >= 3 ? raw.cm : [15, 38, 55];
    return {
      id: raw.id | 0,
      n: String(raw.n || `鱼种#${raw.id}`),
      fam: String(raw.fam || '淡水鱼'),
      r: clamp(raw.r | 0, 0, 3),
      maps: Array.isArray(raw.maps) ? raw.maps : (typeof raw.maps === 'number' ? raw.maps : []),
      d: Array.isArray(raw.d) && raw.d.length >= 2 ? raw.d : [1, 8],
      cm,
      wt: Number.isFinite(raw.wt) ? raw.wt : 1.2,
      vis: Number.isFinite(raw.vis) ? raw.vis : 0.35,
      f: raw.f ?? 0,
      c: Array.isArray(raw.c) && raw.c.length >= 2 ? raw.c : ['#5e786c', '#e6e8df'],
      p: raw.p ?? 0,
      sig: clamp(raw.sig | 0, 0, SIG_INFO.length - 1),
      hab: Array.isArray(raw.hab) ? raw.hab : [],
      note: String(raw.note || '通过 OTA 扩展包收录的新增淡水鱼种。'),
      art: typeof raw.art === 'string' ? raw.art : undefined,
    };
  }

  function mergeOtaTables(ota) {
    if (!ota || typeof ota !== 'object') return { addedMaps: 0, addedSpecies: 0, filesChanged: false };
    const filesChanged = assets.applyFileVersions(ota.files || {});
    let addedMaps = 0, addedSpecies = 0;
    if (Number.isSafeInteger(ota.version) && ota.version > otaVersion) otaVersion = ota.version;

    if (Array.isArray(ota.maps)) {
      for (const rm of ota.maps) {
        if (!rm || typeof rm.id !== 'string' || !rm.name) continue;
        const existIdx = MAPS.findIndex(m => m.id === rm.id);
        if (existIdx >= 0) {
          MAPS[existIdx] = { ...MAPS[existIdx], ...normalizeOtaMap({ ...MAPS[existIdx], ...rm }, existIdx) };
        } else {
          MAPS.push(normalizeOtaMap(rm, MAPS.length));
          addedMaps++;
        }
      }
    }
    if (Array.isArray(ota.species)) {
      for (const rs of ota.species) {
        if (!rs || !Number.isInteger(rs.id) || !rs.n) continue;
        const norm = normalizeOtaSpecies(rs);
        const existIdx = SPECIES.findIndex(s => s.id === norm.id);
        if (existIdx >= 0) {
          SPECIES[existIdx] = { ...SPECIES[existIdx], ...norm };
        } else {
          SPECIES.push(norm);
          addedSpecies++;
        }
      }
      rebuildSpeciesIndex();
    }
    if (ota.audio && typeof ota.audio === 'object') {
      otaAudioPending = ota.audio;
    }
    return { addedMaps, addedSpecies, filesChanged };
  }

  // Merge offline-cached OTA expansion BEFORE decoding saved profile so OTA map/fish saves restore losslessly!
  if (C.otaContent) mergeOtaTables(C.otaContent);

  // ===================== COMPACT PROFILE CODEC (UP TO 8 KiB FOR 300+ OTA SPECIES!) =====================
  let nextUid = 1;
  function decodeProfile(raw) {
    const base = { v: 3, m: 'auto', s: 1, t: 0, map: 0, line: 1, dep: 3, pace: 0, skin: 'original', d: {}, q: [] };
    if (!raw || typeof raw !== 'object') return base;
    if (['auto', 'day', 'dusk', 'night'].includes(raw.m)) base.m = raw.m;
    if (raw.s === 0 || raw.s === 1) base.s = raw.s;
    if (Number.isInteger(raw.t) && raw.t >= 0) base.t = raw.t;
    if (Number.isInteger(raw.map) && raw.map >= 0 && raw.map < MAPS.length) base.map = raw.map;
    if (Number.isInteger(raw.line) && raw.line >= 0 && raw.line < LINES.length) base.line = raw.line;
    if (Number.isFinite(raw.dep)) base.dep = clamp(Math.round(raw.dep * 2) / 2, 1, 40);
    if (raw.pace === 0 || raw.pace === 1) base.pace = raw.pace;
    if (raw.skin === 'pixel') base.skin = 'pixel';

    // v3 packed base36 dex string OR v1/v2 legacy object
    if (typeof raw.ds === 'string' && raw.ds) {
      for (const part of raw.ds.split(',')) {
        const [a, b, c] = part.split(':');
        const id = parseInt(a, 36), cnt = parseInt(b, 36), mm = parseInt(c, 36);
        if (findSpeciesById(id) && cnt > 0) base.d[String(id)] = [cnt, mm || 100];
      }
    } else if (raw.d && typeof raw.d === 'object') {
      for (const k of Object.keys(raw.d)) {
        const e = raw.d[k];
        if (Array.isArray(e) && e.length >= 2 && findSpeciesById(Number(k))) {
          base.d[k] = [Math.max(1, e[0] | 0), Math.max(10, e[1] | 0)];
        }
      }
    }
    // Packed aquarium fish list: "id.mm.tank.feeds"
    if (typeof raw.qs === 'string' && raw.qs) {
      for (const part of raw.qs.split(',')) {
        const [a, b, c, d] = part.split('.');
        const id = parseInt(a, 36), mm = parseInt(b, 36), tIdx = parseInt(c, 36), fc = parseInt(d, 36) || 0;
        if (findSpeciesById(id) && tIdx >= 0 && tIdx < TANK_DEFS.length && mm > 0) {
          base.q.push({ uid: nextUid++, id, mm, t: tIdx, fc });
        }
      }
    }
    return base;
  }

  function encodeProfile(p) {
    const ds = Object.keys(p.d).map(k => {
      const [cnt, mm] = p.d[k];
      return `${Number(k).toString(36)}:${cnt.toString(36)}:${mm.toString(36)}`;
    }).join(',');
    const packQ = arr => arr.map(f => `${f.id.toString(36)}.${Math.round(f.mm).toString(36)}.${f.t.toString(36)}.${f.fc.toString(36)}`).join(',');
    let qSlice = p.q.slice(0, 42);
    let obj = { v: 3, m: p.m, s: p.s, t: p.t, map: p.map, line: p.line, dep: p.dep, pace: p.pace, skin: p.skin, ds, qs: packQ(qSlice) };
    while (JSON.stringify(obj).length > 7800 && qSlice.length > 0) {
      qSlice = qSlice.slice(1);
      obj.qs = packQ(qSlice);
    }
    return obj;
  }

  const profile = decodeProfile(C.profile);
  const savedSess = C.state && typeof C.state === 'object' ? C.state : null;

  let saveTimer = 0;
  function persistAll(immediate) {
    const run = () => {
      try { C.saveProfile(encodeProfile(profile)); } catch (_) {}
      try {
        C.save({
          v: 3, map: profile.map, bx: Math.round(boat.x * 100) / 100, bz: Math.round(boat.z * 100) / 100,
          ba: Math.round(boat.yaw * 100) / 100, hf: manualHalfFold ? 1 : 0,
          chum: fishState.chum?.key, chumUntil: fishState.chumUntilMs, chumZone: boat.zoneIdx,
        });
      } catch (_) {}
    };
    if (immediate) { clearTimeout(saveTimer); saveTimer = 0; run(); return; }
    if (!saveTimer) saveTimer = setTimeout(() => { saveTimer = 0; run(); }, 350);
  }

  // ===================== STUDIO ASSET PRELOAD & 19-TRACK + OTA AUDIO =====================
  assets.preloadCore(MAPS[profile.map]?.id || 'jiangnan');
  const audio = createWildAudio(profile.s !== 0, assets);
  if (otaAudioPending) audio.applyOtaAudio(otaAudioPending);

  // ===================== DOM STRUCTURE =====================
  const root = document.createElement('div');
  root.className = 'lake-app';
  root.dataset.phase = 'day';
  root.dataset.mode = 'sail';
  root.dataset.posture = 'flat';
  root.innerHTML = `
    <div class="upper-stage">
      <canvas class="lake-canvas"></canvas>

      <div class="hud-top">
        <div class="hud-group">
          <button class="pill-btn" data-act="map" type="button">
            <span class="map-dot"></span>
            <span class="map-label">江南荷塘湿地</span>
          </button>
          <button class="pill-btn" data-act="time" type="button">
            <span class="time-label">流光 · 晴午</span>
          </button>
          <div class="zone-badge">十里荷荡 · 水深 3.0m</div>
        </div>
        <div class="hud-group">
          <button class="pill-btn" data-act="skin" type="button"></button>
          <button class="pill-btn" data-act="sound" type="button" aria-pressed="true">
            <span class="sound-label">湖声开</span>
          </button>
        </div>
      </div>

      <!-- Focus banner inside Upper Stage during Half-Fold Fishing -->
      <div class="focus-hud" hidden>
        <div class="focus-chip focus-spot">十里荷荡 · 钓深 3.0m</div>
        <div class="focus-chip focus-bobber">浮漂待抛</div>
      </div>

      <!-- Interactive Zone Waypoint Overlay matching the top-right Bathymetry Mini-Map -->
      <div class="minimap-nav" aria-label="生态水域导航"></div>

      <!-- Sailing mode bottom-left rowing pad -->
      <div class="row-pad" role="slider" aria-label="划船舵盘">
        <div class="row-pad-ring"></div>
        <div class="row-knob">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="2.6"/><path d="M12 4.5v4.5M12 15v4.5M4.5 12H9M15 12h4.5M6.7 6.7l3.1 3.1M14.2 14.2l3.1 3.1M17.3 6.7l-3.1 3.1M9.8 14.2l-3.1 3.1"/></svg>
        </div>
        <div class="row-label">拖动划船</div>
      </div>

      <!-- Anchor & Enter Half-Fold Fishing CTA (shows when boat is stopped in Sail Mode) -->
      <button class="anchor-cta" data-act="enter-fish" type="button">
        <span class="anchor-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="2.5"/><path d="M12 7.5V21M5 13a7 7 0 0 0 14 0M3 13h3M18 13h3"/></svg></span>
        <span>停船下竿 · 半折专钓</span>
      </button>

      <div class="whisper">拖动左下划船找深潭 · 停船可开启半折专钓</div>

      <!-- Sailing mode bottom-right pills: Aquariums + 100-Species Atlas -->
      <div class="hud-br">
        <button class="dex-pill tank-pill" data-act="tank" type="button">
          <span class="tank-ico"><svg viewBox="0 0 24 24" fill="none" stroke="#2d746d" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10c3-1.5 6 1.5 9 0s6 1.5 9 0"/><circle cx="9" cy="14" r="1.2" fill="#2d746d"/><circle cx="15" cy="13" r="1" fill="#2d746d"/></svg></span>
          <span class="tank-count">鱼缸 0</span>
        </button>
        <button class="dex-pill atlas-pill" data-act="dex" type="button">
          <canvas class="dex-pill-fish" width="40" height="28"></canvas>
          <span class="dex-count">0</span>
          <span class="dex-div"></span>
          <span class="dex-sub">图鉴 0/104</span>
        </button>
      </div>
    </div>

    <!-- Physical / Virtual Half-Fold Hinge -->
    <div class="fold-hinge"></div>

    <!-- LOWER HALF: FIRST-PERSON IN-BOAT WOODEN COCKPIT CONSOLE (船内视角垂钓操作台) -->
    <div class="lower-console">
      <canvas class="cockpit-canvas"></canvas>
      <div class="console-bar">
        <div class="rig-group">
          <span class="rig-lbl">线组</span>
          <div class="line-pills"></div>
        </div>
        <div class="rig-group depth-group">
          <span class="rig-lbl">钓深</span>
          <button class="step-btn" data-dep="-1" type="button">−</button>
          <span class="depth-val">3.0m</span>
          <button class="step-btn" data-dep="1" type="button">+</button>
          <span class="stratum-tag">中层</span>
        </div>
        <div class="rig-group actions-group">
          <button class="mini-btn" data-act="pace" type="button" title="切换真实30分钟悠钓或轻闲节奏">轻闲节奏</button>
          <button class="mini-btn" data-act="chum" type="button">选择窝料</button>
          <button class="mini-btn" data-act="tank" type="button">鱼缸</button>
          <button class="mini-btn" data-act="dex" type="button">图鉴</button>
          <button class="mini-btn accent" data-act="exit-fish" type="button">起锚划船</button>
        </div>
      </div>

      <div class="console-body">
        <!-- Left live telemetry gauges -->
        <div class="console-gauges">
          <div class="gauge-row">
            <span class="g-lbl">线组张力</span>
            <div class="g-track"><div class="g-fill tension-fill"></div></div>
            <span class="g-num tension-num">0%</span>
          </div>
          <div class="gauge-row">
            <span class="g-lbl">鱼儿体力</span>
            <div class="g-track"><div class="g-fill stam-fill"></div></div>
            <span class="g-num stam-num">—</span>
          </div>
          <div class="gauge-stats">
            <div class="stat-pill"><small>距离</small><b class="dist-val">—</b></div>
            <div class="stat-pill"><small>守漂时长</small><b class="soak-val">00:00</b></div>
            <div class="stat-pill"><small>线组承重</small><b class="line-kg">6.5kg</b></div>
          </div>
        </div>

        <!-- Right Interactive Rod / Pull-Up / Directional Fight / Net Pad -->
        <div class="rod-deck" data-deck="idle">
          <div class="deck-coach">点按「抛竿下钩」或向上轻划入水</div>
          <div class="deck-visual">
            <div class="dir-arrow left">◀ 朝左顺势卸力</div>
            <div class="rod-grip">
              <div class="grip-ring"></div>
              <div class="grip-core">
                <span class="grip-title">抛竿下钩</span>
                <span class="grip-sub">停船周边垂钓</span>
              </div>
            </div>
            <div class="dir-arrow right">朝右顺势卸力 ▶</div>
          </div>
          <div class="pull-meter"><div class="pull-fill"></div></div>
          <button class="net-btn" data-act="net" type="button" hidden>抄网抄鱼入护！</button>
        </div>
      </div>
    </div>

    <!-- Catch Decision Card (Keep in Tank or Release) -->
    <div class="catch-backdrop">
      <div class="catch-card">
        <div class="catch-head">
          <canvas class="catch-art" width="220" height="128"></canvas>
          <div class="catch-meta">
            <div class="catch-cm">32.4 cm</div>
            <span class="catch-tag">初遇 · 珍</span>
            <span class="catch-origin">深水隐匿大物</span>
          </div>
        </div>
        <h2 class="catch-name">鳜鱼</h2>
        <div class="catch-fam">鳜科 · 上限可养至 70 cm</div>
        <p class="catch-line"></p>
        <div class="catch-actions">
          <button class="c-btn primary" data-catch="keep" type="button">放入鱼缸</button>
          <button class="c-btn" data-catch="release" type="button">就地放生</button>
        </div>
      </div>
    </div>

    <div class="modal-backdrop chum-modal" hidden>
      <section class="modal-sheet" role="dialog" aria-modal="true" aria-labelledby="chum-title">
        <div class="modal-head">
          <div>
            <h2 id="chum-title" class="modal-title">选择窝料</h2>
            <div class="modal-sub chum-location"></div>
          </div>
          <button type="button" class="modal-close" data-close="chum">收起</button>
        </div>
        <div class="chum-list"></div>
        <div class="chum-hint">点选即撒窝 · 持续 ${chumSeconds} 秒 · 换料替换当前效果</div>
      </section>
    </div>

    <!-- Dynamic Ecological Map Selector Modal (9 Built-In + OTA Expansions) -->
    <div class="modal-backdrop map-modal">
      <div class="modal-sheet map-sheet">
        <div class="modal-head">
          <div>
            <h2 class="modal-title">中国淡水生态水域</h2>
            <span class="modal-sub map-modal-sub">9张真实流域大地图 · 104种淡水鱼 · 支持 OTA 扩展</span>
          </div>
          <div class="modal-head-actions">
            <button class="ota-sync-btn" data-act="ota-sync" type="button">检查扩展包</button>
            <button class="modal-close" data-close="map" type="button">收起</button>
          </div>
        </div>
        <div class="map-grid"></div>
      </div>
    </div>

    <!-- 100-Species Authentic Chinese Freshwater Fish Encyclopedia -->
    <div class="modal-backdrop dex-modal">
      <div class="modal-sheet dex-sheet">
        <div class="modal-head">
          <div>
            <h2 class="modal-title">中国淡水鱼图鉴</h2>
            <span class="modal-sub dex-stats">已收录 0 / 104 · 累计 0 尾</span>
          </div>
          <button class="modal-close" data-close="dex" type="button">收起</button>
        </div>
        <div class="dex-filters"></div>
        <div class="dex-grid"></div>
      </div>
    </div>

    <!-- 5 Progressive Unlockable Live Aquariums Modal -->
    <div class="modal-backdrop aq-modal"></div>
  `;
  document.body.appendChild(root);

  const $ = s => root.querySelector(s);
  const canvas = $('.lake-canvas');
  const skinBtn = $('[data-act="skin"]');
  function syncSkin() {
    const pixel = profile.skin === 'pixel';
    root.dataset.skin = profile.skin;
    skinBtn.textContent = pixel ? '像素湖光' : '原版';
    skinBtn.setAttribute('aria-label', pixel ? '像素湖光，切换至原版' : '原版，切换至像素湖光');
    lakeInk.enabled = pixel;
    const preview = root.querySelector('.dex-pill-fish');
    drawAnatomicalFish(preview.getContext('2d'), SPECIES[5], 40, 28, {});
  }
  const mapLabel = $('.map-label');
  const timeLabel = $('.time-label');
  const soundBtn = $('[data-act="sound"]');
  const soundLabel = $('.sound-label');
  const zoneBadge = $('.zone-badge');
  const minimapNav = $('.minimap-nav');
  const focusHud = $('.focus-hud');
  const focusSpot = $('.focus-spot');
  const focusBobber = $('.focus-bobber');
  const rowPad = $('.row-pad');
  const rowKnob = $('.row-knob');
  const anchorCta = $('.anchor-cta');
  const whisperEl = $('.whisper');
  const tankCountEl = $('.tank-count');
  const dexCountEl = $('.dex-count');
  const dexSubEl = $('.dex-sub');
  const dexPillFish = $('.dex-pill-fish');
  const linePillsEl = $('.line-pills');
  const depthValEl = $('.depth-val');
  const stratumTagEl = $('.stratum-tag');
  const paceBtn = $('[data-act="pace"]');
  const chumBtn = $('[data-act="chum"]');
  const chumModal = $('.chum-modal');
  const tensionFill = $('.tension-fill');
  const tensionNum = $('.tension-num');
  const stamFill = $('.stam-fill');
  const stamNum = $('.stam-num');
  const distVal = $('.dist-val');
  const soakValEl = $('.soak-val');
  const lineKgEl = $('.line-kg');
  const rodDeck = $('.rod-deck');
  const deckCoach = $('.deck-coach');
  const rodGrip = $('.rod-grip');
  const gripTitle = $('.grip-title');
  const gripSub = $('.grip-sub');
  const dirLeft = $('.dir-arrow.left');
  const dirRight = $('.dir-arrow.right');
  const pullFill = $('.pull-fill');
  const netBtn = $('.net-btn');
  const catchBackdrop = $('.catch-backdrop');
  const catchArt = $('.catch-art');
  const catchCmEl = $('.catch-cm');
  const catchTagEl = $('.catch-tag');
  const catchOriginEl = $('.catch-origin');
  const catchNameEl = $('.catch-name');
  const catchFamEl = $('.catch-fam');
  const catchLineEl = $('.catch-line');
  const keepBtn = $('[data-catch="keep"]');
  const relCatchBtn = $('[data-catch="release"]');
  const mapModal = $('.map-modal');
  const mapModalSub = $('.map-modal-sub');
  const otaSyncBtn = $('[data-act="ota-sync"]');
  const mapGrid = $('.map-grid');
  const dexModal = $('.dex-modal');
  const dexStatsEl = $('.dex-stats');
  const dexFiltersEl = $('.dex-filters');
  const dexGridEl = $('.dex-grid');
  const aqModal = $('.aq-modal');

  syncSkin();

  // ===================== HD STUDIO RENDERER, LAYERED COCKPIT & GAME STATE =====================
  const renderer = createPondRenderer3D(canvas, MAPS, SPECIES, assets, attracts);
  const cockpit = createBoatCockpit($('.cockpit-canvas'), assets);
  if (!renderer) {
    root.innerHTML = '<div style="padding:28px;color:#f6efe0;font-size:15px">当前环境不支持 2D 画布渲染。</div>';
    return;
  }

  const boat = {
    x: Number.isFinite(savedSess?.bx) ? clamp(savedSess.bx, -38, 38) : -14,
    z: Number.isFinite(savedSess?.bz) ? clamp(savedSess.bz, -30, 30) : -8,
    yaw: Number.isFinite(savedSess?.ba) ? savedSess.ba : 0.72,
    vx: 0, vz: 0, speed: 0,
    oarPhase: 0, oarDeploy: 0, oarSideBias: 0,
    lastWakeT: 0, lastOarSound: 0,
    pitch: 0, roll: 0, bobY: 0,
    zoneIdx: 0, zoneName: '', zoneTerrain: 'weed', zoneHorizon: '', spotDepth: 3.0,
    autoTarget: null,
  };
  const duck = { x: boat.x - 3.0, z: boat.z - 1.8, yaw: 0.4, phase: 0, wanderAng: 0.5, lastRip: 0 };
  const ripples = [];
  const splashes = [];
  function addRipple(x, z, maxR = 1.6, dur = 2.1, heavy = false, fishing = true) {
    ripples.push({ x, z, fishing, age: 0, dur, maxR: heavy ? -maxR : maxR });
    if (ripples.length > 24) ripples.shift();
  }
  function emitSplash(x, y, z, count, spread = 1.5, lift = 2.4) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, spd = (0.35 + Math.random() * 0.85) * spread;
      splashes.push({ x, y, z, vx: Math.cos(a)*spd, vy: lift*(0.55+Math.random()*0.65), vz: Math.sin(a)*spd, age: 0, dur: 0.42+Math.random()*0.35, size: 0.14+Math.random()*0.12 });
    }
    if (splashes.length > 75) splashes.splice(0, splashes.length - 75);
  }

  const fishState = {
    mode: 'idle', // idle | casting | waiting | false_sig | bite | fighting | netting | caught
    timer: 0,
    soakStartMs: 0,
    soakSec: 0,
    hazardAcc: 0,
    chum: null,
    chumUntilMs: 0,
    nearbyVisibleSp: null,
    biteWindow: 3.4,
    biteStrikeStart: 0.4,
    biteSig: 0,
    biteGlideDir: 1,
    falseKind: '',
    falseDur: 0.8,
    bobBaseX: 0, bobBaseZ: 0,
    bobX: 0, bobY: 0, bobZ: 0,
    bobTiltX: 0, bobTiltZ: 0,
    startX: 0, startY: 0, startZ: 0,
    targetX: 0, targetZ: 0,
    castDirYaw: 0,
    rodBend: 0,
    lineThickness: 0.011,
    rangeRingAlpha: 0, rangeRingPulse: 0,
    aimActive: false, aimX: 0, aimZ: 0,
    clampedCount: 0,
    emptyPulls: 0,
    // Rolled AT BITE TIME using elapsed soak duration!
    activeSp: null,
    activeCm: 0,
    activeWeightKg: 1,
    activeHidden: false,
    // Fighting physics (realistic big-fish stamina & fine-line snap!)
    tension: 0,
    stamina: 1,
    maxStamina: 1,
    distance: 8,
    runDir: 0,
    phaseTimer: 0,
    secondWindLeft: 0,
    fightX: 0, fightY: -0.05, fightZ: 0, fightYaw: 0,
    lastTickT: 0,
    pendingCatch: null,
    snaps: 0,
  };

  // ===================== HALF-FOLD POSTURE MANAGEMENT =====================
  let hostPosture = C.posture || { posture: 'flat', halfFolded: false };
  let manualHalfFold = savedSess?.hf === 1;

  function isHalfFoldActive() {
    const hwHalf = !!hostPosture?.halfFolded || (hostPosture?.posture === 'half' && hostPosture?.axis === 'horizontal');
    return hwHalf || manualHalfFold;
  }

  function applyLayoutMode() {
    const half = isHalfFoldActive();
    const cover = hostPosture?.posture === 'closed';
    root.dataset.cover = String(cover);
    anchorCta.lastElementChild.textContent = cover ? '停船下竿' : '停船下竿 · 半折专钓';
    root.dataset.posture = half ? 'half' : 'flat';
    root.dataset.mode = half ? 'fish' : 'sail';
    focusHud.hidden = !half;
    const totalH = root.clientHeight || window.innerHeight;
    const hwHalf = !!hostPosture?.halfFolded || (hostPosture?.posture === 'half' && hostPosture?.axis === 'horizontal');
    root.dataset.hardwareHalf = String(hwHalf);
    if (hwHalf && Number.isFinite(hostPosture.foldStart) && Number.isFinite(hostPosture.foldEnd) && totalH > 320) {
      const upperPx = clamp(Math.round(hostPosture.foldStart), 140, totalH - 190);
      const gapPx = clamp(Math.round(hostPosture.foldEnd - hostPosture.foldStart), 4, 24);
      root.style.setProperty('--upper-h', upperPx + 'px');
      root.style.setProperty('--hinge-h', gapPx + 'px');
    } else if (half) {
      root.style.setProperty('--upper-h', cover ? (lakeInk.enabled ? 'clamp(108px, calc(100% - 215px), 58%)' : 'clamp(102px, calc(100% - 240px), 60%)') : '50%');
      root.style.setProperty('--hinge-h', '5px');
    } else {
      root.style.setProperty('--upper-h', '100%');
      root.style.setProperty('--hinge-h', '0px');
    }
    syncRigUI();
  }

  window.addEventListener('message', ev => {
    const data = ev.data;
    if (!data || typeof data !== 'object') return;
    if (data.type === 'duo-posture') {
      hostPosture = data;
      if (data.halfFolded) {
        boat.vx = 0; boat.vz = 0;
        manualHalfFold = true;
      }
      applyLayoutMode();
      return;
    }
    if (data.type === 'duo-game-ota-status') {
      if (data.status === 'checking') {
        if (otaSyncBtn) { otaSyncBtn.disabled = true; otaSyncBtn.textContent = '检查中…'; }
      } else if (data.status === 'downloading') {
        if (otaSyncBtn) {
          otaSyncBtn.disabled = true;
          otaSyncBtn.textContent = `同步 ${data.done || 0}/${data.total || 1}…`;
        }
      } else if (data.status === 'updated' && data.content) {
        const res = mergeOtaTables(data.content);
        audio.applyOtaAudio(data.content.audio || null);
        if (res.filesChanged && Object.keys(data.content.files||{}).some(rel=>!rel.startsWith('paint17/'))) renderer.loadMap(profile.map);
        syncTopHud();
        if (mapModal.classList.contains('open')) openMapModal();
        if (!chumModal.hidden) openChum();
        if (dexModal.classList.contains('open')) renderDexModal();
        if (otaSyncBtn) { otaSyncBtn.disabled = false; otaSyncBtn.textContent = `OTA v${otaVersion}`; }
        const parts = [];
        if (res.addedMaps > 0) parts.push(`+${res.addedMaps}新水域`);
        if (res.addedSpecies > 0) parts.push(`+${res.addedSpecies}新鱼种`);
        if (data.downloaded > 0) parts.push(`同步${data.downloaded}项资源`);
        showWhisper(`OTA 扩展包已更新${parts.length ? '（' + parts.join(' · ') + '）' : ''}`, 'bite', 3600);
      } else if (data.status === 'uptodate') {
        if (otaSyncBtn) {
          otaSyncBtn.disabled = false;
          otaSyncBtn.textContent = otaVersion > 0 ? `最新 v${otaVersion}` : '已是最新';
        }
        showWhisper('当前地图、鱼种与音乐音效已是最新版本', '', 2200);
      } else if (data.status === 'offline') {
        if (otaSyncBtn) { otaSyncBtn.disabled = false; otaSyncBtn.textContent = '检查扩展包'; }
        showWhisper('当前离线，使用已缓存的本地地图与鱼种资源', '', 2400);
      } else if (data.status === 'error') {
        if (otaSyncBtn) { otaSyncBtn.disabled = false; otaSyncBtn.textContent = '重试更新'; }
        showWhisper(data.message || '扩展包检查失败，请稍后重试', '', 2600);
      }
    }
  });

  // ===================== NON-FIXED STOCHASTIC BITE ENGINE & SOAK-BONUS BIG FISH MODEL =====================
  function formatClock(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60), r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  // Per-second stochastic bite hazard (NON-FIXED! Varies organically each cast; deeper & thicker line wait much longer, up to ~30m!)
  function biteHazardPerSec(depthM, lineIdx, soakSec) {
    const line = LINES[lineIdx] || LINES[1];
    // Real angling patience: shallow 1m + 0.8号 avg ~18s; deep 24m + 10号 avg ~12–25 min (capped at 30 min = 1800s)
    const meanTrueSec = clamp((14 + Math.pow(Math.max(1, depthM), 1.38) * 11.5) * line.waitMul, 12, 1400);
    // In Relaxed Pace (pace=0) scale mean smoothly into unpredictable ~4s–26s window while still fully stochastic!
    const meanSec = profile.pace === 1 ? meanTrueSec : clamp(3.8 + Math.pow(meanTrueSec, 0.42) * 1.1, 4, 26);
    const chumMul = Date.now() < fishState.chumUntilMs ? 2.35 : 1.0;
    // Slight rising hazard curve so ultra-long waits naturally resolve before 30 min
    const patienceCurve = 0.72 + clamp(soakSec / (meanSec * 1.5), 0, 0.95);
    return clamp((1 / meanSec) * chumMul * patienceCurve, 0.0004, 0.38);
  }

  // Called AT THE MOMENT OF BITE:
  // - Relaxed Pace (pace=0): STRICTLY Common (0) & Choice (1) species only! Rare (2) & Legendary (3) ONLY appear in True Pace (pace=1)!
  // - Longer soak duration steadily elevates big/rare/hidden fish probability!
  function currentFishPool() {
    const map = renderer.getMap();
    const zone = map.zones?.[boat.zoneIdx] || map.zones?.[0];
    return SPECIES.filter(sp => speciesInZone(sp, map, zone) && (profile.pace === 1 || sp.r <= 1));
  }

  function rollFishAtBite(soakSec, nearbyVisibleSp) {
    const map = renderer.getMap();
    const depth = clamp(profile.dep, 1, boat.spotDepth);
    const allowRare = profile.pace === 1;

    const soakRef = allowRare ? 260 : 14;
    const soakBonus = clamp(soakSec / soakRef, 0, 1.8);

    const candidates = currentFishPool();
    if (!candidates.length) return null;
    const eligibleVisible = candidates.find(sp => sp.id === nearbyVisibleSp?.id);
    const hiddenProb = eligibleVisible ? clamp(0.46 + (depth / 22) * 0.42 + soakBonus * 0.16, 0.46, 0.97) : 1;
    const bait = Date.now() < fishState.chumUntilMs ? fishState.chum : null;
    const weights = candidates.map(s => {
      const inDepth = depth >= s.d[0] - 0.5 && depth <= s.d[1] + 1.5;
      const depthDist = depth < s.d[0] ? s.d[0] - depth : depth > s.d[1] ? depth - s.d[1] : 0;
      const depthMatch = inDepth ? 5.0 : Math.max(0.08, 1.5 * Math.exp(-depthDist * 0.35));
      const depthRatio = depth / Math.max(8, map.maxDepth);
      const bigBonus = s.cm[1] >= 60
        ? (1.2 + depthRatio * 3.0 + soakBonus * 3.4)
        : s.cm[1] >= 35
          ? (1.0 + depthRatio * 1.3 + soakBonus * 1.5)
          : Math.max(0.18, 1.15 - depthRatio * 0.55 - soakBonus * 0.42);
      const rBase = s.r === 0
        ? Math.max(2.5, 11 - soakBonus * 4.0)
        : s.r === 1
          ? (6.0 + depthRatio * 3.5 + soakBonus * 2.2)
          : s.r === 2
            ? (2.0 + depthRatio * 5.8 + soakBonus * 4.5)
            : (0.45 + depthRatio * 4.6 + soakBonus * 4.2);
      const stealthBoost = 1.48 - s.vis * 0.65;
      const newBoost = profile.d[String(s.id)] ? 1.0 : 1.32;
      return depthMatch * bigBonus * rBase * stealthBoost * newBoost;
    });
    // Express the visible visitor in the same units as the hidden pool BEFORE
    // applying bait. This boosts both routes without counting the visitor twice.
    const baseTotal = weights.reduce((sum, w) => sum + w, 0);
    let visitorWeight = baseTotal * (1 - hiddenProb) / hiddenProb;
    if (eligibleVisible && attracts(bait, eligibleVisible)) visitorWeight *= targetWeight;
    let total = visitorWeight;
    for (let i = 0; i < candidates.length; i++) {
      if (attracts(bait, candidates[i])) weights[i] *= targetWeight;
      total += weights[i];
    }
    let draw = Math.random() * total - visitorWeight;
    const isHidden = draw >= 0;
    let chosen = eligibleVisible;
    if (isHidden) {
      let index = 0;
      while (index < weights.length - 1 && draw >= weights[index]) {
        draw -= weights[index++];
      }
      chosen = candidates[index];
    }

    const skew = (isHidden ? 0.36 : 0.10) + (depth / 28) * 0.28 + Math.min(0.45, soakBonus * 0.28);
    const u = clamp(Math.pow(Math.random(), Math.max(0.28, 1.42 - skew)), 0, 1);
    const cm = Math.round((chosen.cm[0] + u * (chosen.cm[1] - chosen.cm[0])) * 10) / 10;
    const sizeRatio = cm / Math.max(10, (chosen.cm[0] + chosen.cm[1]) * 0.5);
    const weightKg = Math.max(0.08, chosen.wt * Math.pow(sizeRatio, 2.25));

    return { sp: chosen, cm, weightKg, isHidden, soakBonus };
  }

  // ===================== UI SYNC & MODALS =====================
  function getUnlockedSpeciesCount() { return Object.keys(profile.d).length; }
  function autoPhase() { return ['day', 'dusk', 'night'][Math.floor(autoClock / 60) % 3]; }
  function activePhase() { return profile.m === 'auto' ? autoPhase() : profile.m; }

  let autoClock = 0;
  function syncTopHud() {
    const map = renderer.getMap();
    const ph = activePhase();
    root.dataset.phase = ph;
    mapLabel.textContent = map.name;
    const pName = ph === 'day' ? '晴午' : ph === 'dusk' ? '暮金' : '星夜';
    timeLabel.textContent = profile.m === 'auto' ? `流光 · ${pName}` : pName;
    soundBtn.setAttribute('aria-pressed', String(audio.enabled));
    soundLabel.textContent = audio.enabled ? '湖声开' : '静音';
    const unlocked = getUnlockedSpeciesCount();
    dexCountEl.textContent = String(profile.t);
    dexSubEl.textContent = `图鉴 ${unlocked}/${SPECIES.length}`;
    tankCountEl.textContent = `鱼缸 ${profile.q.length}`;
    dexStatsEl.textContent = `已收录 ${unlocked} / ${SPECIES.length} · 累计 ${profile.t} 尾`;
  }

  function stratumLabel(d) {
    if (d <= 2.5) return '浅表层';
    if (d <= 7) return '中水层';
    if (d <= 15) return '深潭底';
    return '深渊层';
  }

  function syncRigUI() {
    const maxD = Math.max(1, boat.spotDepth);
    profile.dep = clamp(profile.dep, 1, maxD);
    depthValEl.textContent = `${profile.dep.toFixed(1)}m`;
    stratumTagEl.textContent = stratumLabel(profile.dep);
    const line = LINES[profile.line];
    lineKgEl.textContent = `${line.maxKg}kg`;
    soakValEl.textContent = (fishState.mode === 'waiting' || fishState.mode === 'false_sig' || fishState.mode === 'bite')
      ? formatClock(fishState.soakSec)
      : '00:00';
    paceBtn.textContent = profile.pace === 1 ? '真实·全鱼种' : '轻闲·常/珍';
    paceBtn.classList.toggle('on', profile.pace === 1);
    const remaining = Math.ceil((fishState.chumUntilMs - Date.now()) / 1000);
    const active = remaining > 0 && fishState.chum;
    if (!active && !chumModal.hidden) {
      const selected = chumModal.querySelector('[aria-pressed="true"]');
      if (selected) selected.setAttribute('aria-pressed', 'false');
    }
    const label = active ? `${active.tag} ${remaining}s` : '选择窝料';
    if (chumBtn.textContent !== label) chumBtn.textContent = label;
    chumBtn.classList.toggle('on', !!active);
    chumBtn.disabled = ['bite', 'fighting', 'netting'].includes(fishState.mode);
    linePillsEl.querySelectorAll('.line-pill').forEach((b, i) => b.classList.toggle('active', i === profile.line));
    const tLbl = TERRAIN_LABEL[boat.zoneTerrain] || '';
    focusSpot.textContent = lakeInk.enabled && root.dataset.cover==='true'
      ? (boat.zoneName || renderer.getMap().name)+' · 水深 '+maxD.toFixed(1)+'m'
      : `${boat.zoneName || renderer.getMap().name}${tLbl ? ' · ' + tLbl : ''} · 钓深 ${profile.dep.toFixed(1)}m / 水深 ${maxD.toFixed(1)}m`;
  }

  // Build line pills
  LINES.forEach((ln, idx) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'line-pill';
    b.dataset.line = String(idx);
    b.textContent = ln.label.split(' ')[0];
    b.title = `${ln.label}（承重 ${ln.maxKg}kg · ${ln.tip}）`;
    b.addEventListener('click', () => {
      if (fishState.mode === 'fighting' || fishState.mode === 'netting') return;
      audio.unlock();
      profile.line = idx;
      fishState.lineThickness = ln.thick;
      syncRigUI();
      showWhisper(`切换 ${ln.label}（承重 ${ln.maxKg}kg · ${ln.tip}）`, '', 2400);
      persistAll(true);
    });
    linePillsEl.appendChild(b);
  });

  let whisperTimer = 0;
  function showWhisper(text, cls = '', holdMs = 3200) {
    clearTimeout(whisperTimer);
    whisperEl.textContent = text;
    whisperEl.className = 'whisper show' + (cls ? ' ' + cls : '');
    if (holdMs > 0) whisperTimer = setTimeout(() => whisperEl.classList.remove('show'), holdMs);
  }

  // ---- Map Selector Modal (Built-In + OTA Expansion Maps) ----
  function openMapModal() {
    if (mapModalSub) {
      mapModalSub.textContent = `${MAPS.length}张真实流域大地图 · ${SPECIES.length}种淡水鱼${otaVersion > 0 ? ` · OTA v${otaVersion}` : ' · 支持 OTA 扩展'}`;
    }
    mapGrid.innerHTML = '';
    MAPS.forEach(m => {
      const totalInMap = SPECIES.filter(s => speciesInMap(s, m)).length;
      const caughtInMap = SPECIES.filter(s => speciesInMap(s, m) && profile.d[String(s.id)]).length;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'map-card' + (m.idx === profile.map ? ' active' : '');
      card.dataset.mapIdx = String(m.idx);
      const thumbUrl = assets.url('maps/' + m.id + '_horizon.webp');
      card.innerHTML = `
        <div class="mc-thumb">${profile.skin === 'pixel' ? '' : '<img src="' + thumbUrl + '" alt="">'}</div>
        <div class="mc-top">
          <strong>${m.name}</strong>
          <span class="mc-depth">最深 ${m.maxDepth}m</span>
        </div>
        <div class="mc-region">${m.region}</div>
        <p class="mc-desc">${m.desc}</p>
        <div class="mc-foot">
          <span>图鉴进度 ${caughtInMap} / ${totalInMap}</span>
          <span>${m.idx === profile.map ? '当前水域' : '前往垂钓 →'}</span>
        </div>
      `;
      if (profile.skin === 'pixel') {
        const slot = card.querySelector('.mc-thumb');
        const thumb = document.createElement('canvas');
        thumb.width=420;thumb.height=145;
        slot.replaceChildren(thumb);
        const paint=()=>thumb.getContext('2d').drawImage(lakeInk.vista(m,0,'day',2.9,paint),0,0,420,145);
        paint();
      }
      card.addEventListener('click', () => {
        switchMap(m.idx);
        mapModal.classList.remove('open');
      });
      mapGrid.appendChild(card);
    });
    mapModal.classList.add('open');
  }

  function renderMinimapPins() {
    if (!minimapNav) return;
    const map = renderer.getMap();
    const worldW = map.worldW || 92;
    const worldH = map.worldH || 72;
    minimapNav.innerHTML = '';
    (map.zones || []).forEach((z, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'mm-pin' + (i === (boat.zoneIdx | 0) ? ' active' : '');
      b.dataset.zoneNav = String(i);
      const px = clamp(0.5 + (z.cx / worldW) * 1.15, 0.22, 0.78) * 100;
      const py = clamp(0.5 + (z.cz / worldH) * 1.15, 0.24, 0.76) * 100;
      b.style.left = px.toFixed(1) + '%';
      b.style.top = py.toFixed(1) + '%';
      b.title = `划船前往 ${z.name}（${TERRAIN_LABEL[z.terrain] || ''} · 水深 ${z.baseDepth}m）`;
      b.setAttribute('aria-label', `${z.name} ${Math.round(z.baseDepth)}米`);
      b.addEventListener('click', ev => {
        ev.stopPropagation();
        audio.unlock();
        boat.autoTarget = { x: z.cx, z: z.cz, name: z.name };
        showWhisper(`正在划船前往「${z.name}」· ${TERRAIN_LABEL[z.terrain] || ''}…`, '', 2400);
      });
      minimapNav.appendChild(b);
    });
  }

  function switchMap(idx) {
    if (idx < 0 || idx >= MAPS.length) return;
    clearChum();
    resetFishing();
    profile.map = idx;
    renderer.loadMap(idx);
    renderMinimapPins();
    const z0 = renderer.getMap().zones?.[0];
    boat.x = z0 ? z0.cx * 0.72 : -14;
    boat.z = z0 ? z0.cz * 0.72 : -8;
    boat.vx = 0; boat.vz = 0; boat.yaw = 0.72; boat.autoTarget = null;
    duck.x = boat.x - 3.5; duck.z = boat.z - 2.0;
    ripples.length = 0; splashes.length = 0;
    updateBoatZoneAndDepth();
    profile.dep = clamp(profile.dep, 1, boat.spotDepth);
    syncTopHud();
    syncRigUI();
    showWhisper(`已抵达「${renderer.getMap().name}」· 最深 ${renderer.getMap().maxDepth}m`, '', 2800);
    persistAll(true);
  }

  // ---- 100-Species Authentic Encyclopedia Modal ----
  let dexFilter = 'all'; // all | map | caught | r0 | r1 | r2 | r3
  function renderDexModal() {
    const filters = [
      ['all', `全部 (${SPECIES.length})`],
      ['zone', `当前钓点`],
      ['map', `当前水域`],
      ['caught', `已钓获 (${getUnlockedSpeciesCount()})`],
      ['r0', '常'], ['r1', '珍'], ['r2', '稀'], ['r3', '传奇'],
    ];
    dexFiltersEl.innerHTML = '';
    for (const [k, lbl] of filters) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'dex-fbtn' + (dexFilter === k ? ' active' : '');
      b.textContent = lbl;
      b.addEventListener('click', () => { dexFilter = k; renderDexModal(); });
      dexFiltersEl.appendChild(b);
    }

    const curMapObj = MAPS[profile.map] || MAPS[0];
    const curZoneObj = (curMapObj.zones && curMapObj.zones[boat.zoneIdx | 0]) || curMapObj.zones?.[0] || null;
    const list = SPECIES.filter(sp => {
      if (dexFilter === 'zone') return speciesInZone(sp, curMapObj, curZoneObj);
      if (dexFilter === 'map') return speciesInMap(sp, curMapObj);
      if (dexFilter === 'caught') return !!profile.d[String(sp.id)];
      if (dexFilter === 'r0') return sp.r === 0;
      if (dexFilter === 'r1') return sp.r === 1;
      if (dexFilter === 'r2') return sp.r === 2;
      if (dexFilter === 'r3') return sp.r === 3;
      return true;
    });

    dexGridEl.innerHTML = '';
    const mapNamesFor = sp => MAPS.filter(m => speciesInMap(sp, m)).map(m => m.name.slice(0, 2)).join('/') || '多水域';
    for (const sp of list) {
      const rec = profile.d[String(sp.id)];
      const locked = !rec;
      const sig = SIG_INFO[sp.sig || 0];
      const item = document.createElement('div');
      item.className = 'dex-item' + (locked ? ' locked' : '');
      item.innerHTML = `
        <div class="dex-item-top">
          <canvas width="192" height="108"></canvas>
          <span class="dex-rarity r${sp.r}">${RARITY_LABEL[sp.r]}</span>
        </div>
        <div class="dex-item-name">${locked ? '？？？' : sp.n} <small>${sp.fam}</small></div>
        <div class="dex-hab">栖息：${formatHabText(sp.hab)}</div>
        <div class="dex-chum">推荐窝料：${CHUM.find(bait => attracts(bait, sp))?.name || '五谷杂粮'}</div>
        <div class="dex-sig">漂相：${sig.name}</div>
        <div class="dex-item-hint">${locked ? `${mapNamesFor(sp)} · ${sp.d[0]}-${sp.d[1]}m · ${sig.desc}` : sp.note}</div>
        <div class="dex-item-foot">
          <span>${locked ? (sp.r >= 2 ? '仅真实模式' : '待发现') : `已钓 ${rec[0]} 尾`}</span>
          <span>${locked ? `${sp.cm[0]}-${sp.cm[1]}cm` : `纪录 ${(rec[1] / 10).toFixed(1)}cm`}</span>
        </div>
      `;
      drawAnatomicalFish(item.querySelector('canvas').getContext('2d'), sp, 192, 108, { locked });
      dexGridEl.appendChild(item);
    }
  }

  // ---- 5 Progressive Unlockable Live Aquariums ----
  function findOpenTank() {
    const spCnt = getUnlockedSpeciesCount();
    for (const td of TANK_DEFS) {
      if (spCnt < td.unlockSpecies) continue;
      const cur = profile.q.filter(f => f.t === td.id).length;
      if (cur < td.cap) return td.id;
    }
    return -1;
  }

  function growFish(f) {
    const sp = findSpeciesById(f.id) || SPECIES[0];
    const capMm = sp.cm[2] * 10;
    if (f.mm >= capMm) return false;
    // Balanced diminishing-returns growth toward authentic ceiling!
    const remain = capMm - f.mm;
    const gain = Math.max(3, Math.round(remain * 0.14 + Math.min(12, sp.cm[2] * 0.25)));
    f.mm = Math.min(capMm, f.mm + gain);
    f.fc += 1;
    // Sync compendium max record if grown fish breaks record? Keep wild record authentic, only update aquarium size!
    return true;
  }

  const aquarium = createAquariumController({
    container: aqModal,
    SPECIES,
    drawFish: drawAnatomicalFish,
    getTanks: () => profile.q,
    getUnlockedSpeciesCount,
    onFeedFish: uid => {
      const f = profile.q.find(x => x.uid === uid);
      if (f && growFish(f)) { audio.playPlop(1.2); persistAll(true); }
    },
    onFeedTank: tIdx => {
      let any = false;
      for (const f of profile.q) if (f.t === tIdx && growFish(f)) any = true;
      if (any) { audio.playPlop(1.1); persistAll(true); }
    },
    onMoveFish: (uid, targetTank) => {
      const f = profile.q.find(x => x.uid === uid);
      const td = TANK_DEFS[targetTank];
      if (!f || !td) return;
      if (getUnlockedSpeciesCount() < td.unlockSpecies) return;
      if (profile.q.filter(x => x.t === targetTank).length >= td.cap) return;
      f.t = targetTank;
      audio.playPlop(1.0);
      persistAll(true);
    },
    onReleaseFish: uid => {
      const idx = profile.q.findIndex(x => x.uid === uid);
      if (idx >= 0) {
        profile.q.splice(idx, 1);
        audio.playPlop(0.85);
        syncTopHud();
        persistAll(true);
      }
    },
    onClose: () => syncTopHud(),
  });

  // ===================== FISHING LIFECYCLE: CAST -> WAIT -> HOLD-PULL HOOKSET -> FIGHT -> NET =====================
  const MIN_CAST_DIST = 2.2, MAX_CAST_DIST = 7.4;

  function resetFishing() {
    fishState.mode = 'idle';
    fishState.timer = 0;
    fishState.rodBend = 0;
    fishState.tension = 0;
    fishState.stamina = 1;
    fishState.runDir = 0;
    fishState.activeSp = null;
    fishState.pendingCatch = null;
    renderer.clearCuriousFish();
    updateConsoleDisplay();
  }

  function clampCastPoint(wx, wz) {
    let dx = wx - boat.x, dz = wz - boat.z;
    let dist = Math.hypot(dx, dz), clamped = false;
    if (dist < 0.01) { dx = Math.sin(boat.yaw); dz = Math.cos(boat.yaw); dist = 1; }
    const ux = dx / dist, uz = dz / dist;
    if (dist > MAX_CAST_DIST) { dist = MAX_CAST_DIST; clamped = true; }
    else if (dist < MIN_CAST_DIST) { dist = MIN_CAST_DIST + 1.0; }
    const hw = renderer.getMap().worldW * 0.43, hh = renderer.getMap().worldH * 0.43;
    return { x: clamp(boat.x + ux * dist, -hw, hw), z: clamp(boat.z + uz * dist, -hh, hh), clamped };
  }

  function startCast(targetX, targetZ, fromBoatFront = false) {
    if (!currentFishPool().length) {
      fishState.aimActive = false;
      showWhisper('此处暂无可钓鱼种，请换钓点或切到真实模式');
      return;
    }
    audio.unlock();
    catchBackdrop.classList.remove('open');
    let tx = targetX, tz = targetZ, clamped = false;
    if (fromBoatFront) {
      const dist = clamp(3.4 + (profile.dep / 24) * 3.4, MIN_CAST_DIST + 0.8, MAX_CAST_DIST - 0.3);
      tx = boat.x + Math.sin(boat.yaw) * dist;
      tz = boat.z + Math.cos(boat.yaw) * dist;
    } else {
      const c = clampCastPoint(targetX, targetZ);
      tx = c.x; tz = c.z; clamped = c.clamped;
    }
    clearTimeout(whisperTimer);
    whisperEl.classList.remove('show');
    fishState.mode = 'casting';
    fishState.timer = 0;
    fishState.startX = boat.x + Math.sin(boat.yaw) * 0.4;
    fishState.startY = 1.45;
    fishState.startZ = boat.z + Math.cos(boat.yaw) * 0.4;
    fishState.targetX = tx; fishState.targetZ = tz;
    fishState.bobX = fishState.startX; fishState.bobY = fishState.startY; fishState.bobZ = fishState.startZ;
    fishState.castDirYaw = Math.atan2(tx - boat.x, tz - boat.z);
    fishState.rodBend = 0.55;
    fishState.lineThickness = LINES[profile.line].thick;
    fishState.aimActive = false;

    if (clamped) {
      fishState.clampedCount += 1;
      fishState.rangeRingAlpha = 1.0;
      fishState.rangeRingPulse = 1.0;
      root.dataset.clamped = String(fishState.clampedCount);
      showWhisper('已达船周抛竿边界 · 划船靠近更远水域', 'range', 2600);
    } else {
      fishState.rangeRingAlpha = Math.max(fishState.rangeRingAlpha, 0.4);
    }
    audio.playCast();
    updateConsoleDisplay();
  }

  function enterWaiting() {
    fishState.mode = 'waiting';
    fishState.timer = 0;
    fishState.soakStartMs = Date.now();
    fishState.soakSec = 0;
    fishState.hazardAcc = 0;
    fishState.activeSp = null;
    fishState.bobBaseX = fishState.bobX;
    fishState.bobBaseZ = fishState.bobZ;
    fishState.bobTiltX = 0;
    fishState.bobTiltZ = 0;
    addRipple(fishState.bobX, fishState.bobZ, 1.85, 2.0, true);
    emitSplash(fishState.bobX, 0.04, fishState.bobZ, 8, 1.2, 1.8);
    audio.playPlop(0.95);
    fishState.nearbyVisibleSp = renderer.attractNearestVisibleFish(fishState.bobX, fishState.bobZ);
    updateConsoleDisplay();
  }

  // Both true and false signals use the same bell. A new signal starts at
  // timer zero. Ignore the idle wave animation and do not ring on a hold.
  const bellAnchor = { time:0, x:0, y:0, z:0, tilt:0, prevY:0 };
  function followFloatBell(f, dt) {
    const b = bellAnchor;
    const movingY = Math.abs(f.bobY-b.prevY) > dt*.06;
    b.prevY = f.bobY;
    if (f.timer > dt) {
      if (f.timer-b.time < (b.time < .1 ? .26 : .43)) return;
      const shift = Math.hypot(f.bobX-b.x, f.bobZ-b.z);
      if (shift < .32 && !(movingY && Math.abs(f.bobY-b.y) >= .079) && Math.abs(f.bobTiltZ-b.tilt) < .115) return;
    }
    b.time=f.timer; b.x=f.bobX; b.y=f.bobY; b.z=f.bobZ; b.tilt=f.bobTiltZ;
    audio.playFloatBell();
  }

  // The bell calls attention to motion without revealing whether to strike.
  function triggerBiteNow() {
    const roll = rollFishAtBite(fishState.soakSec, fishState.nearbyVisibleSp);
    if (!roll) {
      closeChum();
      resetFishing();
      showWhisper('当前模式在此处无鱼可钓，请更换钓点或模式');
      return;
    }
    closeChum();
    fishState.activeSp = roll.sp;
    fishState.activeCm = roll.cm;
    fishState.activeWeightKg = roll.weightKg;
    fishState.activeHidden = roll.isHidden;
    fishState.biteSig = roll.sp.sig || 0;
    fishState.biteGlideDir = Math.random() > 0.5 ? 1 : -1;
    // Authentic strike timing windows tailored to each float signal
    fishState.biteStrikeStart = fishState.biteSig === 0 ? 0.30 : fishState.biteSig === 1 ? 0.45 : fishState.biteSig === 4 ? 0.80 : fishState.biteSig === 5 ? 0.90 : 0.25;
    fishState.biteWindow = fishState.biteSig === 0 ? 2.85 : 3.55;
    if (roll.isHidden) renderer.clearCuriousFish();
    fishState.mode = 'bite';
    fishState.timer = 0;
    addRipple(fishState.bobX, fishState.bobZ, 1.45, 1.6, false);
    updateConsoleDisplay();
  }

  function triggerEmptyPull(reason) {
    fishState.emptyPulls += 1;
    root.dataset.emptyPulls = String(fishState.emptyPulls);
    audio.playCast();
    emitSplash(fishState.bobX, 0.06, fishState.bobZ, 6, 1.1, 1.5);
    addRipple(fishState.bobX, fishState.bobZ, 1.5, 1.5, false);
    resetFishing();
    showWhisper(reason, 'range', 2600);
  }

  function triggerHooksetSuccess() {
    if (fishState.mode !== 'bite') return;
    const sp = fishState.activeSp || SPECIES[0];
    const line = LINES[profile.line];
    const wt = fishState.activeWeightKg;
    const powerRatio = wt / line.maxKg;

    fishState.mode = 'fighting';
    fishState.timer = 0;
    // Realistic endurance scaling: small fish quick (~5-9s), large & giant fish require prolonged multi-round fighting!
    const massTier = wt < 1.5 ? 0 : wt < 5.5 ? 1 : wt < 18 ? 2 : 3;
    fishState.maxStamina = massTier === 0 ? 1.0 : massTier === 1 ? 2.1 : massTier === 2 ? 4.2 : 7.2;
    fishState.stamina = fishState.maxStamina;
    fishState.distance = clamp(4.8 + profile.dep * 0.28 + Math.pow(wt, 0.45) * 2.4, 4.8, 25.0);
    fishState.secondWindLeft = massTier >= 3 ? 2 : massTier >= 2 ? 1 : 0;
    fishState.tension = clamp(0.28 + powerRatio * 0.34, 0.24, 0.84);
    fishState.runDir = Math.random() > 0.5 ? 1 : -1;
    fishState.phaseTimer = clamp(1.6 + massTier * 0.65 + Math.random() * 1.1, 1.5, 4.2);
    fishState.fightX = fishState.bobX;
    fishState.fightY = -0.10;
    fishState.fightZ = fishState.bobZ;
    fishState.fightYaw = fishState.castDirYaw + Math.PI;
    fishState.rodBend = 0.88;
    addRipple(fishState.bobX, fishState.bobZ, 2.5, 2.2, true);
    emitSplash(fishState.bobX, 0.08, fishState.bobZ, 15, 2.0, 2.9);
    audio.playBite();
    const warn = powerRatio > 1.25
      ? `沉重巨物发力！${line.label} 承受极限，紧绷切线风险极高！`
      : massTier >= 2
        ? '中了大鱼！稳住耐心多回合顺势卸力，等它脱力再往回拉！'
        : '刺鱼成功！紧绷时朝鱼方向卸力，脱力时往回拉！';
    showWhisper(warn, 'bite', 3800);
    updateConsoleDisplay();
  }

  function triggerLineSnap() {
    fishState.snaps += 1;
    root.dataset.snaps = String(fishState.snaps);
    audio.playSnap();
    emitSplash(fishState.fightX, 0.08, fishState.fightZ, 12, 1.8, 2.4);
    const bigHint = fishState.activeWeightKg > LINES[profile.line].maxKg
      ? `水下巨物拉断了 ${LINES[profile.line].label}！建议换更粗线组或顺势卸力`
      : '线组张力过载断线跑鱼！鱼发力时请朝鱼的方向划动卸力';
    resetFishing();
    showWhisper(bigHint, 'range', 4000);
  }

  function triggerNetCatch() {
    if (fishState.mode !== 'netting' || !fishState.activeSp) return;
    const sp = fishState.activeSp;
    const cm = fishState.activeCm;
    const cm10 = Math.round(cm * 10);
    const key = String(sp.id);
    const prev = profile.d[key];
    const isNew = !prev;
    const isRec = !isNew && cm10 > prev[1];

    profile.t += 1;
    profile.d[key] = prev ? [prev[0] + 1, Math.max(prev[1], cm10)] : [1, cm10];
    fishState.pendingCatch = { sp, cm, mm: cm10, isNew, isRec, hidden: fishState.activeHidden };
    fishState.mode = 'caught';
    fishState.rodBend = 0.15;
    addRipple(fishState.fightX, fishState.fightZ, 2.6, 2.2, true);
    emitSplash(fishState.fightX, 0.12, fishState.fightZ, 20, 2.2, 3.4);
    audio.playCatch(sp.r);

    // Populate Catch Decision Card
    drawAnatomicalFish(catchArt.getContext('2d'), sp, catchArt.width, catchArt.height, {});
    catchNameEl.textContent = sp.n;
    catchFamEl.textContent = `${sp.fam} · 鱼缸可养至上限 ${sp.cm[2]} cm`;
    catchCmEl.textContent = `${cm.toFixed(1)} cm`;
    catchLineEl.textContent = sp.note;
    catchOriginEl.textContent = fishState.activeHidden
      ? (cm >= 38 ? '深水隐匿大物' : '水下暗流隐现')
      : '浅水可见鱼群';
    if (isNew) { catchTagEl.textContent = `初遇 · ${RARITY_LABEL[sp.r]}`; catchTagEl.className = 'catch-tag new'; }
    else if (isRec) { catchTagEl.textContent = `新纪录 · ${RARITY_LABEL[sp.r]}`; catchTagEl.className = 'catch-tag new'; }
    else { catchTagEl.textContent = RARITY_LABEL[sp.r]; catchTagEl.className = 'catch-tag' + (sp.r >= 2 ? ' rare' : ''); }

    const openTank = findOpenTank();
    keepBtn.disabled = openTank < 0;
    keepBtn.textContent = openTank >= 0 ? `放入鱼缸（缸${openTank + 1}）` : '全部鱼缸已满';
    catchBackdrop.classList.add('open');

    syncTopHud();
    persistAll(true);
    updateConsoleDisplay();
  }

  // ===================== INTERACTIVE ROD DECK TOUCH GESTURES (HOLD + PULL UP / FOLLOW / REEL) =====================
  const deckPtr = { active: false, id: -1, sx: 0, sy: 0, dx: 0, dy: 0, upProgress: 0 };

  function updateConsoleDisplay() {
    const m = fishState.mode;
    rodDeck.dataset.deck = m;
    netBtn.hidden = m !== 'netting';
    dirLeft.classList.remove('active', 'ok');
    dirRight.classList.remove('active', 'ok');

    if (m === 'idle') {
      focusBobber.textContent = '浮漂待抛';
      deckCoach.textContent = '轻点「抛竿下钩」投入船周设定水深';
      gripTitle.textContent = '抛竿下钩';
      gripSub.textContent = `${LINES[profile.line].label} · ${profile.dep.toFixed(1)}m`;
      pullFill.style.width = '0%';
      tensionFill.style.width = '0%'; tensionNum.textContent = '0%';
      stamFill.style.width = '0%'; stamNum.textContent = '—';
      distVal.textContent = '—';
    } else if (m === 'casting') {
      focusBobber.textContent = '抛竿落水…';
      deckCoach.textContent = '浮漂划过弧线入水…';
      gripTitle.textContent = '抛竿中'; gripSub.textContent = '静候入水';
    } else if (m === 'waiting' || m === 'false_sig' || m === 'bite') {
      // NO SPOILERS! Keep UI completely calm & identical across waiting, false signals, and real bites — read the 7-目 long-tail float!
      focusBobber.textContent = `静心观漂 · ${formatClock(fishState.soakSec)}`;
      deckCoach.textContent = '专注7目浮漂 · 看准顿口/顶漂/黑漂再上拉提竿';
      gripTitle.textContent = '按住上拉';
      gripSub.textContent = '观漂提竿 · 轻点收竿';
      soakValEl.textContent = formatClock(fishState.soakSec);
      if (!deckPtr.active) pullFill.style.width = '0%';
    } else if (m === 'fighting') {
      const tPct = Math.round(fishState.tension * 100);
      const sPct = Math.round((fishState.stamina / Math.max(0.1, fishState.maxStamina)) * 100);
      tensionFill.style.width = tPct + '%';
      tensionFill.dataset.lvl = tPct >= 75 ? 'danger' : tPct >= 48 ? 'warn' : 'safe';
      tensionNum.textContent = tPct + '%';
      stamFill.style.width = sPct + '%';
      stamNum.textContent = sPct + '%';
      distVal.textContent = fishState.distance.toFixed(1) + 'm';

      if (fishState.runDir < 0) {
        focusBobber.textContent = `遛鱼中 · ◀ 向左猛冲 (${fishState.distance.toFixed(1)}m)`;
        deckCoach.textContent = tPct > 65 ? '线绷太紧！快向左划动顺鱼卸力！' : '鱼向左冲！按住向左划动卸力消磨体力';
        gripTitle.textContent = '← 向左顺势';
        gripSub.textContent = '防止断线';
        dirLeft.classList.add('active');
        if (deckPtr.active && deckPtr.dx < -14) dirLeft.classList.add('ok');
      } else if (fishState.runDir > 0) {
        focusBobber.textContent = `遛鱼中 · 向右猛冲 ▶ (${fishState.distance.toFixed(1)}m)`;
        deckCoach.textContent = tPct > 65 ? '线绷太紧！快向右划动顺鱼卸力！' : '鱼向右冲！按住向右划动卸力消磨体力';
        gripTitle.textContent = '向右顺势 →';
        gripSub.textContent = '防止断线';
        dirRight.classList.add('active');
        if (deckPtr.active && deckPtr.dx > 14) dirRight.classList.add('ok');
      } else {
        focusBobber.textContent = `鱼儿脱力！往回拉收线 (${fishState.distance.toFixed(1)}m)`;
        deckCoach.textContent = '鱼已脱力！按住向下/往回拉动迅速收线！';
        gripTitle.textContent = '↓ 往回拉收线';
        gripSub.textContent = `距船 ${fishState.distance.toFixed(1)}m`;
      }
      pullFill.style.width = Math.round(clamp((1 - (fishState.distance - 1.6) / 10) * 100, 0, 100)) + '%';
    } else if (m === 'netting') {
      focusBobber.textContent = '水下脱力近船！快抄网！';
      deckCoach.textContent = '鱼儿筋疲力尽靠近船边，点击下方「抄网抄鱼入护」揭晓渔获！';
      gripTitle.textContent = '可抄鱼';
      gripSub.textContent = '点下方抄网';
      distVal.textContent = fishState.distance.toFixed(1) + 'm';
      stamFill.style.width = '0%'; stamNum.textContent = '脱力';
      pullFill.style.width = '100%';
    }
  }

  rodDeck.addEventListener('click', e => {
    if (e.target.closest('.net-btn')) return;
    if (fishState.mode === 'idle') {
      audio.unlock();
      startCast(0, 0, true);
    }
  });
  rodDeck.addEventListener('pointerdown', e => {
    if (e.target.closest('.net-btn')) return;
    e.preventDefault();
    audio.unlock();
    if (fishState.mode === 'idle') {
      startCast(0, 0, true);
      return;
    }
    deckPtr.active = true;
    deckPtr.id = e.pointerId;
    deckPtr.sx = e.clientX;
    deckPtr.sy = e.clientY;
    deckPtr.dx = 0; deckPtr.dy = 0; deckPtr.upProgress = 0;
    try { rodDeck.setPointerCapture(e.pointerId); } catch (_) {}
    rodGrip.classList.add('held');
  });
  rodDeck.addEventListener('pointermove', e => {
    if (!deckPtr.active || e.pointerId !== deckPtr.id) return;
    e.preventDefault();
    deckPtr.dx = e.clientX - deckPtr.sx;
    deckPtr.dy = e.clientY - deckPtr.sy;
    const tx = clamp(deckPtr.dx * 0.45, -42, 42);
    const ty = clamp(deckPtr.dy * 0.45, -34, 34);
    rodGrip.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;

    if (fishState.mode === 'waiting' || fishState.mode === 'false_sig' || fishState.mode === 'bite') {
      // Anytime Hold & Pull Upward to strike! Real signal -> HOOK; false/no signal -> Empty Hook (空竿)!
      deckPtr.upProgress = clamp(-deckPtr.dy / 34, 0, 1);
      pullFill.style.width = Math.round(deckPtr.upProgress * 100) + '%';
      if (deckPtr.upProgress >= 1) {
        deckPtr.active = false;
        rodGrip.classList.remove('held');
        rodGrip.style.transform = '';
        if (fishState.mode === 'bite' && fishState.timer >= fishState.biteStrikeStart * 0.65) {
          triggerHooksetSuccess();
        } else if (fishState.mode === 'false_sig') {
          triggerEmptyPull(fishState.falseKind === 'brush'
            ? '空竿！方才是鱼身蹭线闪漂，并非实口'
            : '空竿！小杂鱼闹漂乱抖，未真正吞钩');
        } else {
          triggerEmptyPull('空竿！浮漂尚未出现有效实口信号');
        }
      }
    }
  });
  const endDeckPtr = e => {
    if (!deckPtr.active || e.pointerId !== deckPtr.id) return;
    const moved = Math.hypot(deckPtr.dx, deckPtr.dy);
    deckPtr.active = false;
    deckPtr.id = -1;
    deckPtr.dx = 0; deckPtr.dy = 0;
    rodGrip.classList.remove('held');
    rodGrip.style.transform = '';
    if ((fishState.mode === 'waiting' || fishState.mode === 'false_sig' || fishState.mode === 'bite') && moved < 12) {
      resetFishing();
      showWhisper('轻收鱼线', '', 1600);
    }
  };
  rodDeck.addEventListener('pointerup', endDeckPtr);
  rodDeck.addEventListener('pointercancel', endDeckPtr);

  const lowerConsole = $('.lower-console');
  lowerConsole.addEventListener('click', e => {
    if (e.target.closest('button, .rod-deck')) return;
    const hit = cockpit.hitTest(e.clientX, e.clientY);
    if (!hit) return;
    if (hit.type === 'line') {
      const btn = linePillsEl.querySelector(`.line-pill[data-line="${hit.idx}"]`);
      if (btn) btn.click();
    } else if (hit.type === 'chum') {
      chumBtn.click();
    } else if (hit.type === 'depth') {
      const btn = root.querySelector(`[data-dep="${hit.delta > 0 ? '1' : '-1'}"]`);
      if (btn) btn.click();
    } else if (hit.type === 'net' && fishState.mode === 'netting') {
      triggerNetCatch();
    }
  });

  netBtn.addEventListener('click', () => triggerNetCatch());

  // ===================== SAILING CONTROLS & BOAT-PERIMETER TAP =====================
  const stick = { active: false, id: -1, dx: 0, dy: 0 };
  const keys = { up: false, down: false, left: false, right: false };
  const MAX_KNOB = 28;

  function updateStick(cx, cy) {
    const r = rowPad.getBoundingClientRect();
    let dx = cx - (r.left + r.width * 0.5), dy = cy - (r.top + r.height * 0.5);
    const len = Math.hypot(dx, dy);
    if (len > MAX_KNOB) { dx = (dx / len) * MAX_KNOB; dy = (dy / len) * MAX_KNOB; }
    stick.dx = dx / MAX_KNOB; stick.dy = dy / MAX_KNOB;
    rowKnob.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    if (len > 5 && fishState.mode !== 'idle') resetFishing();
  }
  rowPad.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation(); audio.unlock();
    stick.active = true; stick.id = e.pointerId; rowPad.classList.add('active');
    try { rowPad.setPointerCapture(e.pointerId); } catch (_) {}
    updateStick(e.clientX, e.clientY);
  });
  rowPad.addEventListener('pointermove', e => { if (stick.active && e.pointerId === stick.id) { e.preventDefault(); updateStick(e.clientX, e.clientY); } });
  const endStick = e => {
    if (e.pointerId !== stick.id) return;
    stick.active = false; stick.id = -1; stick.dx = 0; stick.dy = 0;
    rowPad.classList.remove('active'); rowKnob.style.transform = '';
  };
  rowPad.addEventListener('pointerup', endStick);
  rowPad.addEventListener('pointercancel', endStick);

  // Tapping the top-right bathymetry mini-map smoothly auto-rows the boat to that zone/spot!
  // Open water stirs the shoal without casting or pulling the rod.
  canvas.addEventListener('pointerdown', e => {
    if (!chumModal.hidden || mapModal.classList.contains('open') || dexModal.classList.contains('open') || aquarium.isOpen() || catchBackdrop.classList.contains('open')) return;
    if (isHalfFoldActive()) {
      if (lakeInk.enabled) renderer.touchWater(e.clientX, e.clientY);
      return;
    }
    audio.unlock();
    const mmHit = renderer.hitTestMiniMap?.(e.clientX, e.clientY);
    if (mmHit) {
      boat.autoTarget = { x: mmHit.x, z: mmHit.z, name: mmHit.zoneName };
      showWhisper(mmHit.zoneName ? `正在划船前往「${mmHit.zoneName}」…` : '正在划船前往目标水域…', '', 2400);
      return;
    }
    const wp = renderer.screenToWater(e.clientX, e.clientY);
    if (!wp) return;
    addRipple(wp.x, wp.z, 1.4, 1.7, false, false);
  });
  canvas.addEventListener('click', e => {
    if (isHalfFoldActive() || mapModal.classList.contains('open') || dexModal.classList.contains('open') || aquarium.isOpen() || catchBackdrop.classList.contains('open')) return;
    const mmHit = renderer.hitTestMiniMap?.(e.clientX, e.clientY);
    if (mmHit && !boat.autoTarget) {
      audio.unlock();
      boat.autoTarget = { x: mmHit.x, z: mmHit.z, name: mmHit.zoneName };
      showWhisper(mmHit.zoneName ? `正在划船前往「${mmHit.zoneName}」…` : '正在划船前往目标水域…', '', 2400);
    }
  });

  // Keyboard accessibility
  window.addEventListener('keydown', e => {
    if (e.key === 'w' || e.key === 'ArrowUp') keys.up = true;
    if (e.key === 's' || e.key === 'ArrowDown') keys.down = true;
    if (e.key === 'a' || e.key === 'ArrowLeft') keys.left = true;
    if (e.key === 'd' || e.key === 'ArrowRight') keys.right = true;
  });
  window.addEventListener('keyup', e => {
    if (e.key === 'w' || e.key === 'ArrowUp') keys.up = false;
    if (e.key === 's' || e.key === 'ArrowDown') keys.down = false;
    if (e.key === 'a' || e.key === 'ArrowLeft') keys.left = false;
    if (e.key === 'd' || e.key === 'ArrowRight') keys.right = false;
  });

  // ===================== BUTTON EVENT BINDINGS =====================
  root.querySelectorAll('[data-act="map"]').forEach(b => b.addEventListener('click', () => { audio.unlock(); openMapModal(); }));
  if (otaSyncBtn) {
    otaSyncBtn.addEventListener('click', () => {
      audio.unlock();
      if (typeof C.checkContentUpdate === 'function') {
        C.checkContentUpdate();
      } else {
        showWhisper('当前环境未连接 OTA 扩展服务', '', 2200);
      }
    });
  }
  root.querySelectorAll('[data-act="time"]').forEach(b => b.addEventListener('click', () => {
    audio.unlock();
    const order = ['auto', 'day', 'dusk', 'night'];
    profile.m = order[(order.indexOf(profile.m) + 1) % order.length];
    syncTopHud(); persistAll(true);
  }));
  skinBtn.addEventListener('click', () => {
    profile.skin = profile.skin === 'pixel' ? 'original' : 'pixel';
    syncSkin();
    applyLayoutMode();
    persistAll(true);
  });
  soundBtn.addEventListener('click', () => {
    audio.unlock();
    audio.setEnabled(!audio.enabled);
    profile.s = audio.enabled ? 1 : 0;
    syncTopHud(); persistAll(true);
  });
  root.querySelectorAll('[data-act="dex"]').forEach(b => b.addEventListener('click', () => {
    audio.unlock(); renderDexModal(); dexModal.classList.add('open');
  }));
  root.querySelectorAll('[data-act="tank"]').forEach(b => b.addEventListener('click', () => {
    audio.unlock(); aquarium.show();
  }));
  anchorCta.addEventListener('click', () => {
    audio.unlock();
    boat.vx = 0; boat.vz = 0;
    manualHalfFold = true;
    applyLayoutMode();
    showWhisper(hostPosture?.posture === 'closed' ? '选择线组与水深后抛竿' : '已进入半折专钓模式 · 选择线组与水深后抛竿', '', 2600);
    persistAll(true);
  });
  $('[data-act="exit-fish"]').addEventListener('click', () => {
    audio.unlock();
    resetFishing();
    manualHalfFold = false;
    applyLayoutMode();
    showWhisper('起锚返航 · 拖动左下舵盘探索更多深潭', '', 2400);
    persistAll(true);
  });
  root.querySelectorAll('[data-dep]').forEach(b => b.addEventListener('click', () => {
    if (fishState.mode === 'fighting' || fishState.mode === 'netting') return;
    audio.unlock();
    const delta = Number(b.dataset.dep) * (profile.dep >= 10 ? 2 : profile.dep >= 5 ? 1 : 0.5);
    profile.dep = clamp(Math.round((profile.dep + delta) * 2) / 2, 1, boat.spotDepth);
    syncRigUI();
    persistAll(true);
  }));
  paceBtn.addEventListener('click', () => {
    audio.unlock();
    profile.pace = profile.pace === 1 ? 0 : 1;
    if (fishState.chum && fishState.chum.key !== 'grain' &&
        !currentFishPool().some(sp => attracts(fishState.chum, sp))) clearChum();
    syncRigUI();
    showWhisper(profile.pace === 1 ? '已切换真实模式（不定长守漂，可遇稀/传奇鱼种！）' : '已切换轻闲模式（缩短守漂，仅出现常/珍鱼种）', '', 3000);
    persistAll(true);
  });
  function closeChum() {
    chumModal.classList.remove('open');
    chumModal.hidden = true;
  }

  function clearChum() {
    fishState.chum = null;
    fishState.chumPoint = null;
    fishState.chumUntilMs = 0;
    closeChum();
  }

  function openChum() {
    const list = $('.chum-list');
    const pool = currentFishPool();
    const map = renderer.getMap();
    const zone = map.zones?.[boat.zoneIdx];
    const active = Date.now() < fishState.chumUntilMs ? fishState.chum : null;
    $('.chum-location').textContent = `${boat.zoneName} · ${profile.pace ? '真实' : '轻闲'} · 定向鱼种权重 ×${targetWeight}`;
    if (!pool.length) {
      showWhisper('此处暂无可钓鱼种，请换钓点或切到真实模式');
      closeChum();
      return;
    }
    list.replaceChildren();
    for (const bait of CHUM) {
      const general = bait.key === 'grain';
      const targets = pool.filter(sp => attracts(bait, sp));
      const available = general || targets.length > 0;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'chum-choice';
      button.dataset.bait = bait.key;
      button.disabled = !available;
      button.setAttribute('aria-pressed', String(active === bait));
      button.style.order = !available ? 2 : general ? 1 : 0;
      const title = document.createElement('strong');
      title.textContent = bait.name;
      const group = document.createElement('span');
      group.textContent = bait.group;
      const detail = document.createElement('small');
      if (general) detail.textContent = '加快咬钩，鱼种比例照常';
      else if (available) detail.textContent = targets.map(sp => sp.n).join('、');
      else {
        const inZone = SPECIES.some(sp => speciesInZone(sp, map, zone) && attracts(bait, sp));
        detail.textContent = inZone ? '切到真实模式可用' : '此钓点无目标鱼';
      }
      button.append(title, group, detail);
      button.addEventListener('click', () => scatterChum(bait));
      list.appendChild(button);
    }
    chumModal.hidden = false;
    chumModal.classList.add('open');
    list.scrollTop = 0;
  }

  chumBtn.addEventListener('click', openChum);
  $('[data-close="chum"]').addEventListener('click', closeChum);
  chumModal.addEventListener('click', e => { if (e.target === chumModal) closeChum(); });

  function scatterChum(bait) {
    closeChum();
    audio.unlock();
    const tx = fishState.mode === 'waiting' ? fishState.bobX : boat.x + Math.sin(boat.yaw) * 4.0;
    const tz = fishState.mode === 'waiting' ? fishState.bobZ : boat.z + Math.cos(boat.yaw) * 4.0;
    addRipple(tx, tz, 2.2, 2.0, false);
    emitSplash(tx, 0.05, tz, 6, 1.1, 1.3);
    audio.playPlop(1.18);
    fishState.chum = bait;
    fishState.chumPoint = {x:tx,z:tz,at:Date.now()};
    fishState.chumUntilMs = fishState.chumPoint.at + chumSeconds * 1000;
    syncRigUI();
    persistAll(true);
    showWhisper(`${bait.name} · ${bait.key === 'grain' ? '全鱼种加快咬钩' : bait.group + '权重 ×' + targetWeight}`, '', 2200);
  }

  keepBtn.addEventListener('click', () => {
    const pc = fishState.pendingCatch;
    const openTank = findOpenTank();
    if (pc && openTank >= 0) {
      profile.q.push({ uid: nextUid++, id: pc.sp.id, mm: pc.mm, t: openTank, fc: 0 });
      showWhisper(`已将 ${pc.sp.n}（${pc.cm.toFixed(1)}cm）放入「${TANK_DEFS[openTank].name}」`, '', 2800);
      persistAll(true);
    }
    catchBackdrop.classList.remove('open');
    resetFishing();
    syncTopHud();
  });
  relCatchBtn.addEventListener('click', () => {
    const pc = fishState.pendingCatch;
    if (pc) showWhisper(`已将 ${pc.sp.n} 轻柔放生回静湖（图鉴已永久收录）`, '', 2600);
    catchBackdrop.classList.remove('open');
    resetFishing();
    syncTopHud();
  });

  root.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => {
    mapModal.classList.remove('open'); dexModal.classList.remove('open');
  }));
  mapModal.addEventListener('click', e => { if (e.target === mapModal) mapModal.classList.remove('open'); });
  dexModal.addEventListener('click', e => { if (e.target === dexModal) dexModal.classList.remove('open'); });

  // ===================== SIMULATION LOOP =====================
  function updateBoatZoneAndDepth() {
    const map = renderer.getMap();
    let bestIdx = 0, best = map.zones[0], bestD = 9999;
    for (let i = 0; i < map.zones.length; i++) {
      const z = map.zones[i];
      const d = Math.hypot(boat.x - z.cx, boat.z - z.cz);
      if (d < bestD) { bestD = d; best = z; bestIdx = i; }
    }
    const prevZ = boat.zoneName;
    boat.zoneIdx = bestIdx;
    boat.zoneName = best.name;
    boat.zoneTerrain = best.terrain || 'weed';
    boat.zoneHorizon = best.horizon || `maps/${map.id}_horizon.webp`;
    boat.spotDepth = renderer.waterDepthMeters(boat.x, boat.z);
    const tLbl = TERRAIN_LABEL[boat.zoneTerrain] || '';
    zoneBadge.textContent = `${boat.zoneName}${tLbl ? ' · ' + tLbl : ''} · 水深 ${boat.spotDepth.toFixed(1)}m`;
    if (prevZ && prevZ !== boat.zoneName) clearChum();
    if (prevZ && prevZ !== boat.zoneName && !isHalfFoldActive()) {
      showWhisper(`行舟至「${boat.zoneName}」· ${tLbl} · 水深 ${boat.spotDepth.toFixed(1)}m`, '', 2600);
    }
  }

  let uiRefreshAcc = 0;
  function step(dt, t) {
    autoClock += dt;
    const map = renderer.getMap();
    const half = isHalfFoldActive();

    // 1. Rowing physics (manual joystick/keyboard OR gentle mini-map tap auto-rowing!)
    let inX = 0, inZ = 0;
    if (!half) {
      inX = stick.dx + (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      inZ = stick.dy + (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
      if (Math.hypot(inX, inZ) > 0.08) {
        boat.autoTarget = null;
      } else if (boat.autoTarget) {
        const dx = boat.autoTarget.x - boat.x;
        const dz = boat.autoTarget.z - boat.z;
        const d = Math.hypot(dx, dz);
        if (d < 2.4) {
          boat.autoTarget = null;
        } else {
          const sp = clamp(d / 6.0, 0.35, 1.0);
          inX = (dx / d) * sp;
          inZ = (dz / d) * sp;
        }
      }
    } else {
      boat.autoTarget = null;
    }
    const mag = Math.min(1, Math.hypot(inX, inZ));
    if (mag > 0.08) {
      const wantYaw = Math.atan2(inX, inZ);
      const diff = angleDiff(boat.yaw, wantYaw);
      boat.yaw += clamp(diff * 3.8, -2.5, 2.5) * dt;
      boat.oarSideBias = clamp(diff * 1.1, -1, 1);
      const accel = 9.8 * mag * Math.max(0.32, Math.cos(diff * 0.7));
      boat.vx += Math.sin(boat.yaw) * accel * dt;
      boat.vz += Math.cos(boat.yaw) * accel * dt;
      boat.oarDeploy = lerp(boat.oarDeploy, 1, 1 - Math.exp(-dt * 7));
      const prevPh = boat.oarPhase;
      boat.oarPhase += dt * (3.2 + mag * 2.2);
      if (Math.floor(prevPh / (Math.PI * 2)) !== Math.floor(boat.oarPhase / (Math.PI * 2))) {
        const cx = Math.cos(boat.yaw), sz = Math.sin(boat.yaw);
        addRipple(boat.x + cx*1.48 - sz*0.25, boat.z - sz*1.48 - cx*0.25, 1.45, 1.8, true, false);
        addRipple(boat.x - cx*1.48 - sz*0.25, boat.z + sz*1.48 - cx*0.25, 1.45, 1.8, true, false);
        emitSplash(boat.x + cx*1.45, 0.05, boat.z - sz*1.45, 4, 0.9, 1.4);
        emitSplash(boat.x - cx*1.45, 0.05, boat.z + sz*1.45, 4, 0.9, 1.4);
        if (t - boat.lastOarSound > 0.45) { audio.playOar(); boat.lastOarSound = t; }
      }
    } else {
      boat.oarDeploy = lerp(boat.oarDeploy, 0, 1 - Math.exp(-dt * 4.5));
      boat.oarSideBias = lerp(boat.oarSideBias, 0, 1 - Math.exp(-dt * 5));
    }

    const oldX=boat.x,oldZ=boat.z;
    const drag = Math.exp(-dt * 2.0);
    boat.vx *= drag; boat.vz *= drag;
    boat.x += boat.vx * dt; boat.z += boat.vz * dt;
    boat.speed = Math.hypot(boat.vx, boat.vz);

    // Map bounds & rock colliders
    const bound = Math.hypot(boat.x / (map.worldW * 0.39), boat.z / (map.worldH * 0.39));
    if (bound > 1) { boat.x /= bound; boat.z /= bound; boat.vx *= 0.6; boat.vz *= 0.6; }
    for (const col of renderer.getColliders()) {
      const dx = boat.x - col.x, dz = boat.z - col.z, d = Math.hypot(dx, dz), minD = col.r + 0.85;
      if (d < minD && d > 0.001) { const p = (minD - d) / d; boat.x += dx*p; boat.z += dz*p; boat.vx *= 0.72; boat.vz *= 0.72; }
    }

    if (lakeInk.enabled && !half) {
      const chart=lakePixelSail(map);
      const wet=(x,z)=>chart.isWater(.5+x/map.worldW,.5+z/map.worldH);
      if (!wet(boat.x,boat.z) && wet(oldX,oldZ)) {
        if(wet(oldX,boat.z)){boat.x=oldX;boat.vx=0;}
        else if(wet(boat.x,oldZ)){boat.z=oldZ;boat.vz=0;}
        else {boat.x=oldX;boat.z=oldZ;boat.vx=boat.vz=0;}
      }
    }
    boat.bobY = Math.sin(t * 1.55 + boat.x * 0.4) * 0.03 + Math.cos(t * 1.15 + boat.z * 0.35) * 0.018;
    boat.pitch = Math.sin(t * 1.35) * 0.025 - clamp(boat.speed * 0.02, 0, 0.05);
    boat.roll = Math.cos(t * 1.18) * 0.03 + boat.oarSideBias * 0.04;
    if (boat.speed > 0.45 && t - boat.lastWakeT > 0.24) {
      boat.lastWakeT = t;
      addRipple(boat.x - Math.sin(boat.yaw) * 1.38, boat.z - Math.cos(boat.yaw) * 1.38, 1.55 + boat.speed * 0.35, 2.2, true, false);
      persistAll(false);
    }

    // Show "Stop Boat & Fish" CTA warmly whenever boat is anchored/stopped in Sail mode
    anchorCta.classList.toggle('show', !half && boat.speed < 0.45);
    updateBoatZoneAndDepth();

    // 2. Duck companion
    duck.phase += dt * 3.0;
    const ddx = boat.x - 2.7 * Math.cos(boat.yaw) - duck.x, ddz = boat.z + 2.7 * Math.sin(boat.yaw) - duck.z;
    const dDist = Math.hypot(ddx, ddz);
    duck.yaw += angleDiff(duck.yaw, dDist > 4.5 ? Math.atan2(ddx, ddz) : (duck.wanderAng += Math.sin(t * 0.45) * 0.7 * dt)) * dt * 1.2;
    const dSpd = dDist > 5.0 ? 1.35 : 0.50;
    duck.x = clamp(duck.x + Math.sin(duck.yaw) * dSpd * dt, -map.worldW * 0.42, map.worldW * 0.42);
    duck.z = clamp(duck.z + Math.cos(duck.yaw) * dSpd * dt, -map.worldH * 0.42, map.worldH * 0.42);
    if (t - duck.lastRip > 0.78) { duck.lastRip = t; addRipple(duck.x, duck.z, 0.9, 1.5, false, false); }

    // 3. Range ring fade
    fishState.rangeRingAlpha = Math.max(0, fishState.rangeRingAlpha - dt * 0.55);
    fishState.rangeRingPulse = Math.max(0, fishState.rangeRingPulse - dt * 1.2);

    // 4. Fishing & Fighting State Machine
    fishState.timer += dt;
    const nowMs = Date.now();
    if (fishState.mode === 'casting') {
      const p = clamp(fishState.timer / 0.46, 0, 1);
      fishState.bobX = lerp(fishState.startX, fishState.targetX, p);
      fishState.bobZ = lerp(fishState.startZ, fishState.targetZ, p);
      fishState.bobY = lerp(fishState.startY, 0, p) + Math.sin(p * Math.PI) * 1.55;
      fishState.rodBend = lerp(0.55, 0.08, p);
      if (p >= 1) enterWaiting();
    } else if (fishState.mode === 'waiting') {
      fishState.soakSec = Math.max(0, (nowMs - fishState.soakStartMs) / 1000);
      fishState.bobX = lerp(fishState.bobX, fishState.bobBaseX, dt * 4);
      fishState.bobZ = lerp(fishState.bobZ, fishState.bobBaseZ, dt * 4);
      fishState.bobY = Math.sin(t * 2.1 + fishState.bobX) * 0.014;
      fishState.bobTiltX = lerp(fishState.bobTiltX, 0, dt * 5);
      fishState.bobTiltZ = lerp(fishState.bobTiltZ, 0, dt * 5);
      fishState.rodBend = lerp(fishState.rodBend, 0.05, dt * 4);
      fishState.hazardAcc += dt;
      if (fishState.hazardAcc >= 0.5) {
        const stepS = fishState.hazardAcc;
        fishState.hazardAcc = 0;
        const pSec = biteHazardPerSec(profile.dep, profile.line, fishState.soakSec);
        const hardCap = profile.pace === 1 ? 1800 : 38;
        if (fishState.soakSec >= hardCap || (fishState.soakSec > 1.8 && Math.random() < 1 - Math.exp(-pSec * stepS))) {
          triggerBiteNow();
        } else if (fishState.soakSec > 1.0 && Math.random() < pSec * stepS * 0.72) {
          // Realistic unhookable FALSE SIGNAL (蹭线 or 小杂鱼闹漂)!
          fishState.mode = 'false_sig';
          fishState.timer = 0;
          fishState.falseKind = Math.random() < 0.52 ? 'brush' : 'nuisance';
          fishState.falseDur = fishState.falseKind === 'brush' ? 0.55 : 1.35;
          addRipple(fishState.bobX, fishState.bobZ, 0.85, 1.1, false);
        }
      }
    } else if (fishState.mode === 'false_sig') {
      fishState.soakSec = Math.max(0, (nowMs - fishState.soakStartMs) / 1000);
      const ft = fishState.timer;
      if (fishState.falseKind === 'brush') {
        // 蹭线: sudden brief twitch down & immediate bounce back up (never holds!)
        const pulse = ft < 0.24 ? -Math.sin((ft / 0.24) * Math.PI) * 0.24 : Math.sin(((ft - 0.24) / 0.31) * Math.PI) * 0.05;
        fishState.bobY = pulse;
        fishState.bobTiltZ = ft < 0.24 ? 0.18 : 0;
      } else {
        // 小杂鱼闹漂: rapid erratic micro-fluttering in place (< 0.5 目)
        fishState.bobY = Math.sin(ft * 26) * 0.065 + Math.cos(ft * 41) * 0.025;
        fishState.bobTiltX = Math.sin(ft * 22) * 0.08;
        fishState.bobTiltZ = Math.cos(ft * 19) * 0.08;
      }
      followFloatBell(fishState, dt);
      if (ft >= fishState.falseDur) {
        fishState.mode = 'waiting';
        fishState.timer = 0;
        fishState.bobTiltX = 0; fishState.bobTiltZ = 0;
      }
    } else if (fishState.mode === 'bite') {
      fishState.soakSec = Math.max(0, (nowMs - fishState.soakStartMs) / 1000);
      const bt = fishState.timer;
      const sig = fishState.biteSig;
      const sideX = Math.cos(fishState.castDirYaw) * fishState.biteGlideDir;
      const sideZ = -Math.sin(fishState.castDirYaw) * fishState.biteGlideDir;
      // Authentic 7-目 Long-Tail Float Kinematics per fish species! (1 目 = 0.17)
      if (sig === 0) {
        // 脆顿1~2目 (鲫鱼/轻口鱼): brief micro-tremor then crisp decisive 1.5-目 drop & hold!
        const drop = bt < 0.30 ? -0.04 * Math.sin((bt / 0.30) * Math.PI) : -0.26;
        fishState.bobY = lerp(fishState.bobY, drop, dt * 18);
        fishState.bobTiltZ = 0.04;
      } else if (sig === 1) {
        // 缓慢顶漂 (鲤鱼/武昌鱼/胭脂鱼): slight dip then stately +2.2 目 upward lift & gentle tilt!
        const lift = bt < 0.45 ? -0.10 : Math.min(0.40, (bt - 0.45) * 0.28);
        fishState.bobY = lerp(fishState.bobY, lift, dt * 6);
        fishState.bobTiltZ = bt > 0.7 ? Math.min(0.32, (bt - 0.7) * 0.18) : 0;
      } else if (sig === 2) {
        // 斜拉黑漂 (草/青/鲇/黄颡/黑鱼/鲟): heavy nod then decisive plunge clean underwater!
        const sink = bt < 0.55 ? -0.16 : -0.92;
        fishState.bobY = lerp(fishState.bobY, sink, dt * 7);
        fishState.bobTiltZ = bt > 0.55 ? 0.34 * fishState.biteGlideDir : 0.06;
        if (bt > 0.55) { fishState.bobX += sideX * dt * 0.24; fishState.bobZ += sideZ * dt * 0.24; }
      } else if (sig === 3) {
        // 疾速横移 (翘嘴/马口/宽鳍鱲/狗鱼/鲑鳟): pronounced tilt & steady horizontal glide!
        fishState.bobY = lerp(fishState.bobY, -0.18, dt * 8);
        fishState.bobTiltZ = 0.48 * fishState.biteGlideDir;
        fishState.bobX += sideX * dt * 0.52;
        fishState.bobZ += sideZ * dt * 0.52;
        if (Math.random() < dt * 4.5) addRipple(fishState.bobX, fishState.bobZ, 0.95, 1.1, false);
      } else if (sig === 4) {
        // 先顶后黑 (鳜鱼/黑鲈/罗非/沙塘鳢): smooth +1.4目 lift then forceful black plunge!
        const yT = bt < 0.85 ? 0.24 : -0.90;
        fishState.bobY = lerp(fishState.bobY, yT, dt * (bt < 0.85 ? 5 : 10));
        fishState.bobTiltZ = bt >= 0.85 ? 0.24 * fishState.biteGlideDir : 0.08;
      } else {
        // 连点斜沉 (泥鳅/黄鳝/刺鳅/河鲀): rhythmic 2-3 tugs then oblique sink!
        const yT = bt < 0.95 ? -0.20 * Math.abs(Math.sin(bt * 8.5)) : -0.64;
        fishState.bobY = lerp(fishState.bobY, yT, dt * 14);
        fishState.bobTiltZ = bt >= 0.95 ? 0.28 * fishState.biteGlideDir : 0.05;
        if (bt >= 0.95) { fishState.bobX += sideX * dt * 0.26; fishState.bobZ += sideZ * dt * 0.26; }
      }
      followFloatBell(fishState, dt);
      fishState.rodBend = 0.14;
      if (bt >= fishState.biteWindow) {
        // Missed real signal silently returns to waiting (keeps your soak patience!)
        fishState.mode = 'waiting';
        fishState.timer = 0;
        fishState.bobTiltX = 0; fishState.bobTiltZ = 0;
        updateConsoleDisplay();
      }
    } else if (fishState.mode === 'fighting') {
      const line = LINES[profile.line];
      const wt = fishState.activeWeightKg;
      const powerRatio = wt / line.maxKg; // >1.25 => fish seriously overmatches thin line!
      const stamRatio = fishState.stamina / Math.max(0.1, fishState.maxStamina);

      fishState.phaseTimer -= dt;
      if (fishState.phaseTimer <= 0) {
        if (fishState.runDir !== 0) {
          // Fish briefly pauses tired after surging
          fishState.runDir = 0;
          fishState.phaseTimer = clamp(1.6 + (1 - stamRatio) * 1.8, 1.4, 3.4);
        } else {
          if (stamRatio > 0.08) {
            fishState.runDir = Math.random() > 0.5 ? 1 : -1;
            fishState.phaseTimer = clamp(1.4 + stamRatio * 1.9 + (wt > 8 ? 0.6 : 0), 1.3, 3.8);
            emitSplash(fishState.fightX, 0.08, fishState.fightZ, 16, 2.0, 2.7);
            audio.playBigSplash();
          } else {
            fishState.phaseTimer = 2.0;
          }
        }
      }

      const followingRun = deckPtr.active && fishState.runDir !== 0 && (deckPtr.dx * fishState.runDir > 12);
      const pullingBack = deckPtr.active && (deckPtr.dy > 12 || (fishState.runDir === 0 && Math.abs(deckPtr.dx) < 22));
      const opposingRun = deckPtr.active && fishState.runDir !== 0 && (deckPtr.dx * fishState.runDir < -10 || deckPtr.dy > 14);

      if (fishState.runDir !== 0) {
        // SURGING! Big fish on thin line (powerRatio > 1.30) is nearly impossible to hold without snapping!
        const overload = Math.max(0, powerRatio - 1.25);
        const baseLoad = 0.22 + clamp(powerRatio * 0.36, 0.04, 0.95);
        if (followingRun) {
          // Yielding smoothly bleeds tension ONLY if line can actually handle the fish; extreme thin-line overload STILL climbs toward snap!
          const netTension = overload > 0.15 ? Math.min(0.45, overload * 0.24) : -0.40;
          fishState.tension = Math.max(0.18, fishState.tension + dt * netTension);
          fishState.stamina = Math.max(0, fishState.stamina - dt * (0.28 + (line.maxKg / Math.max(0.5, wt)) * 0.06));
          fishState.distance = Math.min(28, fishState.distance + dt * (0.55 + overload * 1.8));
        } else if (opposingRun) {
          fishState.tension += dt * (baseLoad + 0.56 + overload * 0.65);
          fishState.stamina = Math.max(0, fishState.stamina - dt * 0.10);
        } else {
          fishState.tension += dt * (baseLoad * 0.62 + overload * 0.45);
          fishState.distance = Math.min(28, fishState.distance + dt * (1.25 + clamp(powerRatio, 0, 2) * 0.85));
        }
      } else {
        // TIRED PAUSE: pull back to reel closer (big fish come in much slower and require endurance!)
        if (pullingBack) {
          const heavyDrag = Math.pow(Math.max(0.6, wt / 2.2), 0.34);
          const reelSpeed = clamp(2.5 / heavyDrag, 0.58, 3.2);
          fishState.distance = Math.max(1.4, fishState.distance - dt * reelSpeed);
          fishState.stamina = Math.max(0, fishState.stamina - dt * 0.20);
          const pullTension = powerRatio > 1.35 ? 0.32 * powerRatio : 0.08 * powerRatio;
          fishState.tension = clamp(fishState.tension + dt * (pullTension - 0.12), 0.16, 1.05);
          if (t - fishState.lastTickT > 0.20) { audio.playReelTick(); fishState.lastTickT = t; }
        } else {
          fishState.tension = Math.max(0.12, fishState.tension - dt * 0.36);
          // Big fish catches breath slightly if left totally slack
          if (wt > 5) fishState.stamina = Math.min(fishState.maxStamina, fishState.stamina + dt * 0.06);
        }
      }

      // Big fish dramatic second wind near boat if still strong!
      if (fishState.distance <= 3.6 && fishState.secondWindLeft > 0 && stamRatio > 0.18) {
        fishState.secondWindLeft -= 1;
        fishState.runDir = Math.random() > 0.5 ? 1 : -1;
        fishState.phaseTimer = 2.4;
        fishState.distance += 3.8;
        emitSplash(fishState.fightX, 0.08, fishState.fightZ, 16, 2.0, 2.6);
        audio.playBite();
        showWhisper('大鱼近船再度发力潜逃！稳住朝鱼方向卸力！', 'bite', 2600);
      }

      fishState.rodBend = clamp(0.35 + fishState.tension * 0.78, 0.3, 1.15);

      const dirX = Math.sin(fishState.castDirYaw), dirZ = Math.cos(fishState.castDirYaw);
      const sideX = dirZ, sideZ = -dirX;
      const lat = fishState.runDir * (0.65 + Math.sin(t * 5) * 0.35);
      const visualDist = clamp(fishState.distance * 0.44, 1.7, 8.2);
      fishState.fightX = lerp(fishState.fightX, boat.x + dirX * visualDist + sideX * lat, 1 - Math.exp(-dt * 4));
      fishState.fightZ = lerp(fishState.fightZ, boat.z + dirZ * visualDist + sideZ * lat, 1 - Math.exp(-dt * 4));
      fishState.fightY = fishState.runDir !== 0 ? -0.18 + Math.sin(t * 14) * 0.10 : -0.05 + Math.sin(t * 7) * 0.04;
      fishState.fightYaw = Math.atan2(fishState.runDir * sideX + dirX * 0.3, fishState.runDir * sideZ + dirZ * 0.3);
      if (Math.random() < dt * (fishState.runDir !== 0 ? 5.5 : 2.0)) {
        addRipple(fishState.fightX, fishState.fightZ, 1.65, 1.4, true);
        emitSplash(fishState.fightX, 0.05, fishState.fightZ, 3, 1.2, 1.5);
      }

      if (fishState.tension >= 1.0) {
        triggerLineSnap();
      } else if (fishState.distance <= 1.8 && stamRatio <= 0.22) {
        fishState.mode = 'netting';
        fishState.tension = 0.2;
        fishState.stamina = 0;
        audio.playPlop(1.25);
        showWhisper('鱼已精疲力竭浮近船边！快点下方「抄网抄鱼」！', 'bite', 4500);
        updateConsoleDisplay();
      } else if (fishState.distance <= 1.8 && stamRatio > 0.22) {
        // Still too lively to net — keep tiring it out!
        fishState.distance = 2.4;
        fishState.runDir = Math.random() > 0.5 ? 1 : -1;
        fishState.phaseTimer = 1.6;
      }
    } else if (fishState.mode === 'netting') {
      fishState.fightY = 0.02 + Math.sin(t * 6) * 0.03;
      if (Math.random() < dt * 2.5) addRipple(fishState.fightX, fishState.fightZ, 1.2, 1.2, false);
    }

    // 5. Ripples & splashes decay
    for (let i = ripples.length - 1; i >= 0; i--) { ripples[i].age += dt / ripples[i].dur; if (ripples[i].age >= 1) ripples.splice(i, 1); }
    for (let i = splashes.length - 1; i >= 0; i--) {
      const s = splashes[i]; s.age += dt; s.x += s.vx*dt; s.y += s.vy*dt; s.z += s.vz*dt; s.vy -= 8.8*dt;
      if (s.age >= s.dur || s.y < -0.1) splashes.splice(i, 1);
    }

    // 6. Update 9+ biome documentary wilderness audio, optional OTA BGM & live wind-line fighting resonance!
    audio.tick(dt, map, activePhase());
    audio.updateFight(fishState.mode === 'fighting', fishState.tension, fishState.runDir);

    uiRefreshAcc += dt;
    if (uiRefreshAcc > 0.10) {
      uiRefreshAcc = 0;
      if (half) updateConsoleDisplay();
      syncTopHud();
      syncRigUI();
    }

    // Expose live diagnostic attributes for verification tests
    root.dataset.state = fishState.mode;
    root.dataset.sig = fishState.mode === 'bite' ? String(fishState.biteSig) : fishState.mode === 'false_sig' ? fishState.falseKind : '';
    root.dataset.boat = `${boat.x.toFixed(2)},${boat.z.toFixed(2)}`;
    root.dataset.map = renderer.getMap().id;
    root.dataset.zone = boat.zoneName || '';
    root.dataset.terrain = boat.zoneTerrain || '';
    root.dataset.horizon = boat.zoneHorizon || '';
    root.dataset.mapCount = String(MAPS.length);
    root.dataset.speciesCount = String(SPECIES.length);
    root.dataset.otaVersion = String(otaVersion);
    root.dataset.depth = profile.dep.toFixed(1);
    root.dataset.line = String(profile.line);
    root.dataset.pace = String(profile.pace);
    root.dataset.soak = String(Math.floor(fishState.soakSec));
    root.dataset.rundir = String(fishState.runDir);
    root.dataset.tension = Math.round(fishState.tension * 100);
    root.dataset.dist = fishState.distance.toFixed(1);
    const as = assets.stats();
    const aud = audio.stats();
    root.dataset.assetsLoaded = String(as.loaded);
    root.dataset.assetsFailed = String(as.failed);
    root.dataset.wavLoaded = String(aud.wavLoaded);
    root.dataset.bgm = aud.bgm || '';
  }

  // ===================== BOOT =====================
  renderer.loadMap(profile.map);
  renderMinimapPins();
  updateBoatZoneAndDepth();
  if (savedSess?.map === profile.map && savedSess.chumZone === boat.zoneIdx &&
      chumByKey.has(savedSess.chum) && Number.isFinite(savedSess.chumUntil) && savedSess.chumUntil > Date.now()) {
    fishState.chum = chumByKey.get(savedSess.chum);
    fishState.chumUntilMs = Math.min(savedSess.chumUntil, Date.now() + chumSeconds * 1000);
  }
  syncTopHud();
  applyLayoutMode();
  showWhisper(hostPosture?.posture === 'closed' ? '拖动左下划船找深潭 · 停船后下竿' : '拖动左下划船找深潭 · 停船后进入半折专钓', '', 4200);

  let lastTs = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;
    step(dt, now * 0.001);
    const ph = activePhase();
    const half = isHalfFoldActive();
    renderer.render({
      dt, t: now * 0.001, phase: ph,
      boat, duck, fishState, ripples, splashes,
      halfFoldFocus: half,
    });
    if (half) {
      cockpit.render({
        dt, t: now * 0.001, phase: ph, boat, fishState,
        lineIdx: profile.line, deckPtr,
        depthM: profile.dep, maxDepthM: renderer.getMap().maxDepth,
      });
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

bootQuietLake(MAPS,SPECIES);
})();
