# 路上与海上会动的东西

## 怎么用链接

先起开发服务（`PORT=41800 pnpm dev`），在浏览器打开 `http://127.0.0.1:41800/` 加上表里的链接，等画面出来后按一次回车。链接会把旅人挪到现场，并把梦中时刻调到能看见的时候。这是测试入口，会改掉当前存档的位置和时刻。

同一项的近景和远景：把名字前面加上 `near,` 或 `far,`，例如 `index.html?moving=near,skai`。

表里的“时刻”是梦中时刻（现实两分钟是梦里一小时，二十八天一个月，第十四天满月）。

## 商队

兽队全天沿路来回走，走到最后一户人家就掉头。挡在路上的旅人，它们从旁边绕过去。

| 是什么 | 在哪里 | 时刻 | 链接 |
| --- | --- | --- | --- |
| 骆驼队 | 斯凯河路，乌撒以南 | 全天（链接停在 10:39） | `index.html?moving=skai` |
| 骆驼队 | 去哈提格-科拉的路 | 全天（15:41） | `index.html?moving=hatheg` |
| 斑马队，驮着熔岩 | 奥瑞巴岛大路 | 全天（8:26） | `index.html?moving=oriab` |
| 骆驼队 | 塔纳利亚丘陵路 | 全天（15:43） | `index.html?moving=tanarian` |
| 牦牛队 | 缟玛瑙路，乌格一带 | 全天（10:18） | `index.html?moving=urg` |
| 牦牛队 | 瑟拉的大路 | 全天（14:35） | `index.html?moving=selarn` |
| 南方商队的彩绘货车，一队四辆 | 斯凯河路，乌撒以南 | 只在个别黄昏出现（第 9 天 18:15） | `index.html?moving=wagons` |
| 车上的猫首、鹰首、羊首、狮首人像 | 同上 | 同上 | `index.html?moving=cat,wagons`、`hawk,wagons`、`ram,wagons`、`lion,wagons` |

## 船

| 是什么 | 在哪里 | 时刻 | 链接（从船上看） | 从岸上看 |
| --- | --- | --- | --- | --- |
| 金色桨帆船 | 狄拉斯-琳到巴哈那的海路 | 全天（17:12） | `index.html?moving=baharna` | `index.html?moving=shore,baharna`（15:45） |
| 金色桨帆船 | 塞勒菲斯到雷纳的海路 | 全天（11:30） | `index.html?moving=rinar` | `index.html?moving=shore,rinar`（10:11） |
| 渔船，夜里点灯 | 扎尔外海 | 全天（17:59） | `index.html?moving=nets` | `index.html?moving=shore,nets`（16:52） |
| 渔船 | 修拉外海 | 全天（9:59） | `index.html?moving=xura` | |
| 黑色桨帆船，桨动得太齐太快，没有声音，追它就掉头远去 | 南方天际 | 全天（17:49） | `index.html?moving=south` | |

## 猫与兽

| 是什么 | 在哪里 | 时刻 | 链接 |
| --- | --- | --- | --- |
| 猫聚上屋脊，一只接一只跃向月亮 | 乌撒旅店的瓦顶 | 夜里约 20:40–21:50（第 14 天 20:55） | `index.html?moving=tiles` |
| 同上 | 乌撒的茅草顶 | 夜里约 21:55–23:00（第 14 天 22:07） | `index.html?moving=thatch` |
| 麦格鸟，七彩，每七十二秒惊起一群 | 亚斯湖路边的橘树 | 全天（9:01） | `index.html?moving=magah` |
| 伯帕斯，出林饮水，被看见就退回去 | 奥克诺斯河浅滩 | 黄昏 16:54–18:20（17:22） | `index.html?moving=buopoth` |
| 鹭 | 同一处浅滩 | 全天（16:52） | `index.html?moving=heron` |
| 鸥群 | 扎尔的海滩 | 全天（15:07） | `index.html?moving=gull` |
| 鸦群 | 瑟拉的大路 | 全天（10:27） | `index.html?moving=raven` |
| 一雄一雌两头鹿 | 奥克诺斯河一带的园野 | 全天（8:15） | `index.html?moving=deer` |
| 一行夏塔克鸟 | 灰峰远处 | 全天（13:26） | `index.html?moving=shantaks` |
| 夜魇无声列队掠过月亮 | 奥瑞巴岛东北的石滩上看 | 每月第 14 天 21:42 前后，只有一回 | `index.html?moving=gaunts` |
| 乌尼斯，只闻其声 | 恩格拉尼克山脚的水塘 | 夜里 19:00–次日 5:00，约每分钟一声（21:00） | `index.html?moving=voonith` |

天空里的稀有奇象不在这张表里。
