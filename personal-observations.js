// 根据作者公开作品整理的手记。source 指向对应的代码行、制作说明、投稿或原图。
export const observations = [
  // 现有手记
  {
    section: "story",
    text: "接到 0x07，我写的固件就把第一路灯带设成蓝色。",
    source: "https://github.com/xddcore/WS2812B_Bluetooth_Controller/blob/446bb76ace8b15f8a614d1bc455b9e0b39b3055a/code/main.c#L259-L266"
  },
  {
    section: "projects",
    text: "掌上电脑的外壳拧上四颗螺丝，还能透过开槽看见板上的丝印。",
    underline: "四颗螺丝",
    source: "https://xddcore.github.io/#feature-photo"
  },
  {
    section: "projects",
    text: "我用 TensorFlow 的输出核对过硬件仿真的结果。",
    source: "https://github.com/xddcore/OpenNNA/blob/8749ede1c109c5e4c4e1fb0a4469e88f0ec93845/README.md#L85-L89"
  },
  {
    section: "projects",
    text: "我做的那块手表，里面两块电路板靠一条排线连着。",
    underline: "一条排线",
    source: "https://github.com/xddcore/PineconePiWatch/blob/7a9590fc76d097764f160e3f19c850248ae6c32b/README.md#L18-L25"
  },
  {
    section: "interests",
    text: "沙丘那张照片里，脚印从左下方斜着走向沙脊。",
    source: "https://xddcore.github.io/assets/photography/dunes.webp"
  },
  {
    section: "interests",
    text: "隔着绿窗框拍海岸，画面左边刚好有个行人。",
    underline: "绿窗框",
    source: "https://xddcore.github.io/assets/photography/green-window.webp"
  },

  // 学生时代的电路与社区
  {
    section: "story",
    text: "初三暑假，我用 App Inventor 做了个安卓遥控器，专门调五路灯带。",
    source: "https://github.com/xddcore/WS2812B_Bluetooth_Controller/blob/446bb76ace8b15f8a614d1bc455b9e0b39b3055a/README.md#L3-L9"
  },
  {
    section: "story",
    text: "翻看当年的灯带程序，橙色在高、低亮度两张表里，填的是同一组数。",
    source: "https://github.com/xddcore/WS2812B_Bluetooth_Controller/blob/446bb76ace8b15f8a614d1bc455b9e0b39b3055a/code/main.c#L14-L30"
  },
  {
    section: "story",
    text: "高二做的插座能按星期重复开关，我也给它留了手动开关。",
    source: "https://github.com/xddcore/IOT_WiFi_Socket/blob/268dbab3f28458d213e5565a30418dedd9ffac59/README.md#L8-L16"
  },
  {
    section: "story",
    text: "那只 Wi-Fi 插座里还有个霍尔传感器，能读出电器用了多大电流。",
    source: "https://github.com/xddcore/IOT_WiFi_Socket/blob/268dbab3f28458d213e5565a30418dedd9ffac59/README.md#L15-L20"
  },
  {
    section: "story",
    text: "那年周末做的智能家居，一套里有灯泡、插座，还有环境检测仪。",
    source: "https://community.aijishu.com/a/1060000000448167"
  },
  {
    section: "story",
    text: "高三暑假，我第一次用上 Jetson Nano，开始试着让小板子跑 AI。",
    source: "https://community.aijishu.com/a/1060000000448167"
  },
  {
    section: "story",
    text: "给社团学弟学妹移植的联网协议，后来用在了我的远程开机棒上。",
    source: "https://www.bilibili.com/video/BV16x411974D/"
  },
  {
    section: "story",
    text: "上大学前，我把松果派的板子摆上桌，录下了这一年做开源硬件的经历。",
    source: "https://xddcore.github.io/videos/#pinecone-film"
  },
  {
    section: "story",
    text: "小董董工作室三周年时，我把一块电路板做成了纪念尺。",
    underline: "纪念尺",
    source: "https://github.com/xddcore/PCB_Ruler/blob/8f201a5f82bfef722d6ba4154023b3f11a7ca942/README.md#L1-L9"
  },
  {
    section: "story",
    text: "我做过一张能跑 Linux 的名片，还拍了视频给大家看。",
    source: "https://www.bilibili.com/video/BV177411n7Hd/"
  },

  // 松果派开发板、飞控与手表
  {
    section: "projects",
    text: "松果派 Nano 可以直接插进面包板，八颗 LED 就在板上。",
    underline: "八颗 LED",
    source: "https://github.com/PineconePi/Pinecone_Pi_Nano/blob/435a3aa4a0f038fd18001c6cd9a3fad62b71eae3/README.md#L2-L7"
  },
  {
    section: "projects",
    text: "给松果派 Nano 接线，可以摊开仓库里的引脚卡，照着位置找。",
    source: "https://github.com/PineconePi/Pinecone_Pi_Nano/blob/435a3aa4a0f038fd18001c6cd9a3fad62b71eae3/README.md#L2-L15"
  },
  {
    section: "projects",
    text: "做松果派 ONE 时，我们把 MicroPython 的源码和板上能用的固件一起公开了。",
    source: "https://github.com/PineconePi/PineconePi_ONE/blob/d91b3d86a02cd2b1fa37c4ed4d7a796ed6be1e39/README.md#L27-L40"
  },
  {
    section: "projects",
    text: "松果派 ONE 上那套飞控，是我们和航模爱好者一起做的，固定翼、四旋翼都有。",
    source: "https://github.com/PineconePi/PineconePi_Pilot/blob/281a2da06370b506498304bf31dc2a61457f8995/README.md#L8-L18"
  },
  {
    section: "projects",
    text: "手表上的传感器把读数交给副芯片，再由它转给 ESP32。",
    source: "https://github.com/xddcore/PineconePiWatch/blob/7a9590fc76d097764f160e3f19c850248ae6c32b/README.md#L25-L31"
  },
  {
    section: "projects",
    text: "手表能从 Type-C 口充电，电量够不够，看那四格指示灯就知道。",
    underline: "四格指示灯",
    source: "https://github.com/xddcore/PineconePiWatch/blob/7a9590fc76d097764f160e3f19c850248ae6c32b/README.md#L25-L27"
  },

  // 掌上 Linux 电脑
  {
    section: "projects",
    text: "做掌上电脑时，我把跑 Linux 的芯片和 RP2040 放进一块 49 毫米见方的板子。",
    underline: "49 毫米见方",
    source: "https://github.com/xddcore/Zero_Linux_Board/blob/540fcfae243e9fa5f6f44f13af081e72a59218ba/README.md#L20-L26"
  },
  {
    section: "projects",
    text: "掌上电脑的 Type-C 插头翻个面，就能从 USB 切到串口终端。",
    underline: "插头翻个面",
    source: "https://github.com/xddcore/Zero_Linux_Board/blob/540fcfae243e9fa5f6f44f13af081e72a59218ba/README.md#L164-L168"
  },
  {
    section: "projects",
    text: "掌上电脑里的 Linux 芯片，可以直接给旁边的 RP2040 写程序。",
    source: "https://github.com/xddcore/Zero_Linux_Board/blob/540fcfae243e9fa5f6f44f13af081e72a59218ba/README.md#L23-L26"
  },
  {
    section: "projects",
    text: "画透明外壳时，我把电池和扬声器的位置都留在了里面。",
    source: "https://github.com/xddcore/Zero_Linux_Board/blob/540fcfae243e9fa5f6f44f13af081e72a59218ba/README.md#L125-L132"
  },
  {
    section: "projects",
    text: "给掌上电脑加工外壳，图纸上的 5.9 是厘米，要先和厂家对好单位。",
    source: "https://github.com/xddcore/Zero_Linux_Board/blob/540fcfae243e9fa5f6f44f13af081e72a59218ba/README.md#L127-L132"
  },
  {
    section: "projects",
    text: "在掌上电脑上放歌，先得用程序打开板上的音频放大器。",
    source: "https://github.com/xddcore/Zero_Linux_Board/blob/540fcfae243e9fa5f6f44f13af081e72a59218ba/README.md#L1598-L1608"
  },
  {
    section: "projects",
    text: "我给掌上电脑移植了登月游戏。左右倾斜能侧推，点一下屏幕就向上喷气。",
    underline: "点一下屏幕",
    source: "https://github.com/xddcore/TinyLander-Linux-fb/blob/093ed7e2e14e4b1f14e065ae8ac9730031b5d226/README.md#L12-L31"
  },
  {
    section: "projects",
    text: "掌上电脑的小游戏里，倾斜板子能让字母 P 穿过点阵，挪到目标 T。",
    source: "https://github.com/xddcore/Zero_Linux_Board/blob/540fcfae243e9fa5f6f44f13af081e72a59218ba/README.md#L1011-L1012"
  },
  {
    section: "projects",
    text: "我给掌上电脑写的示例，会把自己的推理框架算出的结果显示在小屏上。",
    source: "https://github.com/xddcore/Zero_Linux_Board/blob/540fcfae243e9fa5f6f44f13af081e72a59218ba/README.md#L1703-L1727"
  },

  // OpenNNA 与 FPGA 工具
  {
    section: "projects",
    text: "做本科毕设时，原先选的网络太大，我转向了参数更少的 LeNet。",
    source: "https://github.com/xddcore/OpenNNA/blob/8749ede1c109c5e4c4e1fb0a4469e88f0ec93845/README.md#L348-L356"
  },
  {
    section: "projects",
    text: "初代加速器的演示里，板子认的是电脑字体的数字。",
    source: "https://www.bilibili.com/video/BV1hU4y1F7qV/"
  },
  {
    section: "projects",
    text: "测初代加速器时，电脑通过网络发图片，板子算完再把结果传回来。",
    source: "https://github.com/xddcore/OpenNNA/blob/8749ede1c109c5e4c4e1fb0a4469e88f0ec93845/README.md#L389-L393"
  },
  {
    section: "projects",
    text: "为了在 FPGA 上用定点数算模型，我先把训练数据缩放到 0 和 1 之间。",
    source: "https://github.com/xddcore/OpenNNA/blob/8749ede1c109c5e4c4e1fb0a4469e88f0ec93845/README.md#L383-L389"
  },
  {
    section: "experience",
    text: "本科毕业后的那个暑假，我接着做 OpenNNA，想让毕设更容易被别人用起来。",
    source: "https://github.com/xddcore/OpenNNA2.0/blob/d9f36c039eb208b8e82e2537a4baccf9a28bd096/README.md#L10-L18"
  },
  {
    section: "projects",
    text: "第二版 OpenNNA 里，一个算子占一个 C 文件，想自己写算子就有地方下手。",
    underline: "一个 C 文件",
    source: "https://github.com/xddcore/OpenNNA2.0/blob/d9f36c039eb208b8e82e2537a4baccf9a28bd096/README.md#L25-L31"
  },
  {
    section: "projects",
    text: "我在 STM32 上识别手写数字，分别测了浮点模型和八位整数模型。",
    source: "https://github.com/xddcore/OpenNNA2.0/blob/d9f36c039eb208b8e82e2537a4baccf9a28bd096/README.md#L130-L162"
  },
  {
    section: "projects",
    text: "移植 OpenNNA 到新板子，我在说明里留的第一道测试是单个算子的推理。",
    source: "https://github.com/xddcore/OpenNNA2.0/blob/d9f36c039eb208b8e82e2537a4baccf9a28bd096/README.md#L103-L113"
  },
  {
    section: "projects",
    text: "老工具只认十六位数据。我在做三十二位处理器，就写了自己的 ROM 文件生成器。",
    source: "https://github.com/xddcore/Mif_Generator/blob/7a4c0db203dcd0b08ed66384cb1f1203ad872e7f/README.md#L1-L7"
  },

  // 工程实践
  {
    section: "experience",
    text: "大一实习时，我既写自动训练脚本，也写了整理数据集的工具。",
    source: "https://github.com/xddcore/DataAssitant/blob/335a32b50ff80a8bae12a95549f1dfd05787beda/README.md#L9-L13"
  },
  {
    section: "experience",
    text: "我的数据集工具最早只管图片分类，后来加上了给检测目标预标注的功能。",
    source: "https://github.com/xddcore/DataAssitant/blob/335a32b50ff80a8bae12a95549f1dfd05787beda/README.md#L43-L48"
  },
  {
    section: "experience",
    text: "给自平衡小车采数据，连续几天都是阴天。一放晴，我又去补拍了一批。",
    source: "https://www.bilibili.com/video/BV19E411H7v8/"
  },
  {
    section: "experience",
    text: "做口罩识别时，我用 TensorRT 优化训练好的模型，再把它放到边缘设备上。",
    source: "https://community.aijishu.com/a/1060000000448167"
  },
  {
    section: "experience",
    text: "我给稚晖君的桌面机器人画过 Linux 版电路板，也改了外壳来配合它。",
    source: "https://github.com/xddcore/ElectronBot-Linux/blob/c3d01670fb52cd041efaf969706ed8e84bf73209/README.md#L12-L30"
  },
  {
    section: "experience",
    text: "做光固化打印机助手时，我用树莓派录下模型离开薄膜的声音，攒成训练数据。",
    source: "https://github.com/xddcore/SLA3DPrinterAssistant/blob/ef497b24b43c527e74755c469b4feb018c03bcd9/README.md#L8-L22"
  },
  {
    section: "experience",
    text: "在树莓派上边录边判断打印声音，一次推理算得太久，就可能漏掉下一声。",
    underline: "漏掉下一声",
    source: "https://github.com/xddcore/SLA3DPrinterAssistant/blob/ef497b24b43c527e74755c469b4feb018c03bcd9/README.md#L20-L23"
  },
  {
    section: "experience",
    text: "SleepPanda 是我们合做的课设，我负责的部分包括蜂鸣器和触摸屏界面。",
    source: "https://github.com/xddcore/SleepPanda/blob/02376419639e46c1f5a0dd416a0eb42fe7d3e716/README.md#L51-L82"
  },
  {
    section: "experience",
    text: "测 SleepPanda 的蜂鸣器时，程序要等人亲耳听见，按下 Y，才算过关。",
    underline: "按下 Y",
    source: "https://github.com/xddcore/SleepPanda/blob/02376419639e46c1f5a0dd416a0eb42fe7d3e716/README.md#L550-L555"
  },
  {
    section: "experience",
    text: "我们的手机通话翻译器接在 USB 口上，通话双方仍然用自己原来的 App。",
    source: "https://xddcore.github.io/#phone-translator"
  },

  // 参赛与写作
  {
    section: "honors",
    text: "在安宁中学，我们「南极城」队用温差发电机回应比赛出的气候变暖题目。",
    source: "https://www.kunming.cn/news/c/2019-03-01/12590685.shtml"
  },
  {
    section: "honors",
    text: "那次创·造大赛，我们「南极城」队拿到一等奖，四个队员也各有一份院士特别奖。",
    source: "https://www.kunming.cn/zhuanti/c/2019-06-24/12670087.shtml"
  },
  {
    section: "honors",
    text: "我用「松果俊」署名写的那篇开发者故事，讲的是从单片机走到边缘计算的经历。",
    source: "https://community.aijishu.com/a/1060000000448167"
  },

  // 摄影、徒步与音乐
  {
    section: "interests",
    text: "山脊那张照片里，两根铁轨越靠近远山，彼此看起来就越近。",
    underline: "两根铁轨",
    source: "https://xddcore.github.io/assets/photography/ridge-rail.webp"
  },
  {
    section: "interests",
    text: "山谷里，水面被两侧的山坡收窄，一座桥刚好横过这段水面。",
    source: "https://xddcore.github.io/assets/photography/valley-bridge.webp"
  },
  {
    section: "interests",
    text: "湖面那张照片里，船几乎只是一个点，身后却拖出两道长长的水纹。",
    underline: "两道长长的水纹",
    source: "https://xddcore.github.io/assets/photography/wake.webp"
  },
  {
    section: "interests",
    text: "拍风机的那张竖幅里，小路在草坡上拐了几次弯，行人还在半坡上。",
    source: "https://xddcore.github.io/assets/photography/wind-path.webp"
  },
  {
    section: "interests",
    text: "薄雪那张照片里，近处的草地是亮的，往山谷里看却是一大片山影。",
    underline: "一大片山影",
    source: "https://xddcore.github.io/assets/photography/snow-ridge.webp"
  },
  {
    section: "interests",
    text: "山脚那张照片里，天还是蓝的，屋檐底下已经亮起了暖灯。",
    underline: "暖灯",
    source: "https://xddcore.github.io/assets/photography/town-lights.webp"
  },
  {
    section: "interests",
    text: "我第一次拍徒步视频是在英国峰区。那天大雾，从 Edale 走到 Hope。",
    source: "https://www.bilibili.com/video/BV1XZ4y1o7Rm/"
  },
  {
    section: "interests",
    text: "那次架起 35 毫米镜头拍星星，现场光污染很重，成片也做了后期。",
    source: "https://www.bilibili.com/video/BV1TU4y1H7ds/"
  },
  {
    section: "interests",
    text: "高三时拍的航拍短片，前后用了一个多月才把素材拍下来。",
    source: "https://www.bilibili.com/video/BV1Q4411Z79f/"
  },
  {
    section: "interests",
    text: "我给打击垫整理过一套演奏工程，公开时把音源移出，留给下一位演奏者自己配。",
    source: "https://github.com/xddcore/LaunchPad_Standard_Project/blob/ace099f8fe9b888444476277b2af14da2410fc1e/README.md#L1-L11"
  },

  // 公开教程与交流
  {
    section: "contact",
    text: "我拍给小学生看的 MicroPython 第一课，从让板上的灯亮起来开始。",
    source: "https://www.bilibili.com/video/BV1e4411t7Jz/"
  },
  {
    section: "contact",
    text: "第一次做互动编程课，我让观众在视频里扮演「松果俊」，也请他们来提意见。",
    source: "https://www.bilibili.com/video/BV19441127RW/"
  },
  {
    section: "contact",
    text: "我拍过把图案放上电路板的教程，也把用到的脚本链接贴在视频下面。",
    source: "https://www.bilibili.com/video/BV15b41167zJ/"
  },
  {
    section: "contact",
    text: "那个用单片机做的 MP3 播放器，跑的是我给松果派 Nano 写的库函数。",
    source: "https://www.bilibili.com/video/BV16t41187Tt/"
  }
];
