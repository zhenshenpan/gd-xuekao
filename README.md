# 广东春季高考 · 学考刷题站

参考 `math.cxyonly.fans` 的苹果风呈现方式，为广东春季高考（学考）语数英三科做的纯静态刷题网站。

- 纯静态、免登录：学习进度只存在浏览器 `localStorage`（可导出/导入备份 JSON）
- 浅色 / 深色 / 跟随系统 + 标准 / 大字号
- 手机、电脑同等适配（桌面端左侧边栏，移动端底部 Tab 栏）
- 可直接部署到 GitHub Pages / 任意静态托管

## 目录

```
F:\gd-xuekao\
├─ web\                 ← 站点根目录（部署时发布此目录）
│  ├─ index.html
│  ├─ manifest.webmanifest
│  ├─ assets\           app.js / style.css / icon.svg / icon-180,192,512.png
│  └─ data\
│     ├─ manifest.json  站点索引（科目、30 套试卷、考点统计）
│     ├─ knowledge.json 三科 21 章考点精讲 + 公式速查
│     ├─ math\          real-2017..2026.json（10 套）
│     ├─ english\       real-2017..2026.json（10 套）
│     └─ chinese\       real-2017..2026.json（10 套）
├─ tools\               ← 题库数字化脚本（OCR → 解析 → manifest）
│  ├─ ocr_all.py        批量 RapidOCR（原始扫描 PDF → raw\ocr\*.json）
│  ├─ parse_math_real.py / parse_english_real.py / parse_english_new.py / parse_chinese_real.py
│  ├─ build_manifest.py 打考点/分值标签并生成 manifest.json
│  ├─ make_icons.py     PWA 图标
│  └─ e2e_test*.py      端到端冒烟测试（playwright + 本机 Chrome）
└─ raw\                 ← 文字层抽取与 OCR 中间产物（体积大，可不部署）
```

## 本地预览

```powershell
cd F:\gd-xuekao\web
python -m http.server 8765 --bind 127.0.0.1
# 浏览器打开 http://127.0.0.1:8765/
```

## 数据来源与已知情况

原始题库：`D:\打白工\春季高考`（语数英 2017–2026 真题 PDF + 2027 版模拟卷 PDF）。

| 科目 | 真题套数 | 题目数 | 2027 模拟卷 | 说明 |
|---|---|---|---|---|
| 数学 | 10 | 216 | 16 套（原卷图片版） | 2017–2026；7 道几何/函数图题原卷选项是图片，目前只有题干文字（缺选项图）；模拟卷含全真模拟一~六 + 考前冲刺一~十，答案册 38 页 |
| 英语 | 10 | 460 | 16 套（原卷图片版） | 2017–2026，含七选五、语法填空、书面表达；2023 卷 OCR 噪声较多（少数错字）；模拟卷答案册 69 页 |
| 语文 | 10 | 233 | 16 套（原卷图片版） | 2017–2026；2024 年答案册是 2 页速查版，仅语用 10 题、默写、翻译、诗歌、作文立意有答案，文言 12–14 与现代文 17–22 暂无参考答案；模拟卷答案册 67 页 |

- 原始扫描件分辨率约 1080×1496（≈135 DPI），OCR 后不可避免有少量错字。
- 英语听力题未录入（与需求一致）；语文/英语主观题按「录入参考答案、看答案自评」处理。
- **2027 版模拟卷**：原始 PDF 为纯图片扫描件，数学公式/分式/根号 OCR 乱码严重，英语选项错位、语文题号丢失；为保证可用性，三科模拟卷均以**原卷图片版**收录（`web\data\img\mock\<科目>\paper` 与 `answer`，A3 对开扫描 JPG，点图可放大），在站内「题库 → 2027 模拟卷（原卷图片版）」查看并展开答案册。
