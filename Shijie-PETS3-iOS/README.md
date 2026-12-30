# 拾阶英语 · iPhone 和 iPad

这是拾阶英语 1.2.0 的 iOS 通用工程。一个 Xcode 目标同时支持 iPhone 和 iPad，最低系统版本为 iOS 16.0 或 iPadOS 16.0。学习记录仅限本设备。横屏和分屏按可用宽度自动切换布局。阅读、模考、写作与真题支持宽屏双栏。

## 1.2.0 练习指南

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

- 三级备考分为初级、中级、高级，可选均衡、通勤、阅读三种学习安排。内置 605 项训练（含 8 道摸底题）、错题复习、收藏和草稿。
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
python3 Tests/test_apple.py
```

可选的独立 C++ 模型测试需要桌面版 ONNX Runtime 1.20.0 共享库。将 ORT_LIB 设为库所在目录后运行 `bash Tests/test-grammar.sh`。
