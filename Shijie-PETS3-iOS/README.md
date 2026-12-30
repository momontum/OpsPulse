# 拾阶英语 · iPhone 和 iPad

这是拾阶英语 1.4.0 的 iOS 通用工程。一个 Xcode 目标同时支持 iPhone 和 iPad，最低系统版本为 iOS 16.0 或 iPadOS 16.0。学习记录仅限本设备。横屏和分屏按可用宽度自动切换布局。阅读、模考、写作与真题支持宽屏双栏。

## 1.4.0 大纲专项

首页或题库中点“今日大纲推荐”。每日给出一组听力、一组阅读和一项写作或口语。各阶段按本地日期独立安排，四天可接触全部九类，十二天可轮到各类的三个主题。组内有未答完的练习时先续答，其次优先处理往日错题，因此实际覆盖进度因人而异。今日已生成的推荐保持固定。常规学习计划另行保留。

| 专项 | 每档 | 三档合计 |
| --- | ---: | ---: |
| 听力选择、听力填空 | 12 + 15 | 81 |
| 阅读理解、观点匹配、选词填空 | 15 + 15 + 30 | 180 |
| 图表写作 | 3 | 9 |
| 朗读、讨论协商、个人陈述 | 3 + 3 + 3 | 27 |

- 专项共 81 组、297 项，叠加原有 605 项共 902 项。每个填空或选择计一题，每次写作或口语任务计一项。朗读复用同主题阅读文章，材料数与任务数不同。模拟整卷与历史卷另计。
- 客观题按组核对，可继续未答完的一组、只订正错题或重练全组。报告保留每组最近一次核对结果，核对一次记一次学习活动。作文支持批改及草稿恢复。口语可计时或录音，协商题提供预设搭档发言，个人陈述使用文字情景卡。自查记录独立于客观正确率。
- 安卓与苹果采用相同的 syllabus-bank.js、syllabus.js、training.js、listening.js，界面和资料均在本地使用。无云端账号，设备之间不传输答题记录。修改题目时保留已发布的主题代码和题型索引。
- 版本与考试时间参考中国教育考试网的[大纲教材](https://pets.neea.edu.cn/html1/folder/16093/1175-1.htm)及[考生须知](https://pets.neea.edu.cn/html1/folder/1507/1557-1.htm)，题型划分参考[公开题型解读](https://www.yeyulingfeng.com/a/1515752.html)。三级 2025 版大纲从 2026 年下半年启用。本模块为原创缩短练习，每日组数、难度、轮换与用时建议由应用制定，不保证覆盖完整大纲或命中试题。

## 学习指南

- 在首页设置考试日期，查看倒计时。“学习报告”显示近 7 天的学习次数、各阶段四项累计正确率和历次模考记录。点某一项可直接练 6 题。
- 点首页 DAY 旁的学习方式，选“薄弱项优先”。每项至少安排 1 题，剩余题量按历史错误率、未订正错题和到期题分配。当天已经生成的计划保持原顺序。
- 在听力专项或交卷后的听力解析中点“逐句精听”，可调速、回放、听写并核对单词和顺序。核对忽略大小写和句末标点，切换句子保留输入，关闭精听后清空。
- 进入“复习 → 模考错题与标记”，可按试卷查看答错、漏答和标记的题目。每道题答对后从待订正列表移除。重新开考会清除该卷上一次的订正进度。
- 首页显示最早到时的未交答卷。交卷后可查看五类客观题的答对数，点对应题型重练错题。

- 在“题库”中切换初级、中级或高级，每级 199 项，整卷试题另计。进入分类后可搜索、按练习状态筛选或随机抽题。新题带有主题或考点，旧题仍沿用原编号。
- 在“考试”中点“只看押题”，选择数字生活与智能学习、绿色城市与出行、职场协作与终身学习、社区健康与文化交流。押题均为原创情境训练，无法预测正式试题或保证命中。
- 交卷后可单独重练答错或漏答的客观题。重练不覆盖原答卷、成绩和作文。历年真题与原创模拟卷分开列出。

## 在 Mac 上运行

1. 用 Xcode 16 或更新版本打开本目录。完整工程 ZIP 已包含依赖，解压后可直接打开 Shijie.xcodeproj。GitHub 源码版需先在工程目录执行 `python3 Scripts/restore.py`，或运行 `bash Open-in-Xcode.command` 自动准备依赖并打开 Xcode。
2. 选择 Shijie 方案及 iPhone 或 iPad 模拟器，按 ⌘R。模拟器无需开发者签名。
3. 真机运行时，在 Xcode 的 Settings → Accounts 中登录自己的 Apple 账号。在 Signing & Capabilities 中勾选 Automatically manage signing，选择自己的 Team。若标识已被占用，可改为自己唯一的 Bundle Identifier。同一设备升级时保持标识和签名团队不变。
4. 连接设备并信任这台 Mac，按设备提示启用开发者模式。在 Xcode 中选择目标设备，按 ⌘R。个人团队签名可能需要定期重新安装。详见[Apple 账号说明](https://developer.apple.com/help/account/basics/about-your-developer-account)。

工程不含私钥、团队身份和描述文件。未签名的设备编译结果不能直接安装。iPhone 与 iPad 分别在本机保存进度，暂无跨设备或安卓同步。不要将签名文件上传到仓库。

## 学习功能

- 三级备考分为初级、中级、高级，可选均衡、通勤、阅读和薄弱项优先四种学习安排。基础题库 605 项训练（含 8 道摸底题）、错题复习、收藏和草稿。
- 六套原创 100 分钟模拟笔试，每卷 55 道客观题和 1 篇图表作文。离开后继续计时，到期交卷。成绩按正确题数展示，作文修改稿独立保存。
- 19 套历史试卷来自[南京大学网站](https://eol.nju.edu.cn/pets/index.html)，范围是 2010 年 9 月至 2019 年 9 月。首次通过 HTTPS 读取 PDF，缓存可清理。对照原卷录入答案后核对。16 套原站听力是 WMA 文件，系统浏览器可能需要借助支持该格式的播放器。试卷和录音未打包分发。
- 系统英语语音朗读。选择录音后才请求麦克风权限，单次最多 120 秒，重录或离开该题后删除录音，可随时改用计时练习。
- 本地模型按句生成语言建议，搭配、篇幅与结构提示由本地规则补充。每次最多 350 词、36 句和 6000 字符。建议可能改变含义，请逐句核对。系统不会上传作文或提供官方评分。

## 构建与验证

应用采用 UIKit、WKWebView、AVFoundation、Core Graphics 和 C++17。原生桥接仅接受本地学习界面的消息。资料站的链接由原生层根据期次生成。学习记录写入应用支持目录，PDF 存入缓存目录，卸载后本机数据会丢失。

源码版从 NuGet 获取 Microsoft.ML.OnnxRuntime 1.20.0，从 Hugging Face 获取固定版本的 Xenova/grammar-synthesis-small 量化模型。仅在构建准备阶段下载。校验清单在 Scripts/restore.py 中。许可与归属见 Resources/licenses。

在 macOS 和 Xcode 下，可使用以下命令。最后一项会临时创建并清理两个模拟器，测试启动后的课程、桥接、模考和真题目录。无需输入任何账号或密码。

```bash
python3 Scripts/restore.py --offline
bash Scripts/build.sh simulator
bash Scripts/build.sh device
python3 Scripts/simulator.py
```

在已安装 Node.js、Python 3 和 Playwright 的环境运行界面测试。需要时将 WEBKIT 设置为 WebKit 可执行文件路径。网页测试通过模拟消息校验交互，不包含麦克风、扬声器和真实系统权限。

```bash
node Tests/check_bank.js
python3 -m playwright install webkit
python3 Tests/test_study.py
python3 Tests/test_all_items.py
python3 Tests/test_exam.py
python3 Tests/test_expansion.py
python3 Tests/test_training.py
python3 Tests/test_syllabus.py
python3 Tests/test_apple.py
```

可选的独立 C++ 模型测试需要桌面版 ONNX Runtime 1.20.0 共享库。将 ORT_LIB 设为库所在目录后运行 `bash Tests/test-grammar.sh`。
