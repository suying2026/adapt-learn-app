# Learning App · data/

本目录是**手动同步**的"学习数据导出/导入"目的地。

## 怎么用

### 导出学习进度
1. 打开 `index.html`,进入任何页面
2. 点击右上角「⤓ 导出进度」按钮(待 Task 14 实现)
3. 浏览器会下载一个 JSON 文件,默认名 `lumen-learn-2026-06-25.json`
4. 把这个文件**拖/复制到本目录**(覆盖或保留历史都行)

### 导入学习进度
1. 把你想恢复的 JSON 文件放在本目录
2. 打开 `index.html#library` 页面
3. 点击「⤒ 导入进度」,选那个 JSON 文件
4. 当前 state 会被覆盖

### 同步建议
- 每次完成一个章节学习后导出 1 次,文件名叫 `lumen-learn-YYYY-MM-DD.json`
- 换设备/换浏览器时,拷贝整个 `data/` 目录过去 → 在新设备导入最新文件
- 旧文件保留作为历史快照,文件名带日期

## 文件格式(参考)
```json
{
  "version": 1,
  "exportedAt": "2026-06-25T18:30:00Z",
  "user": { "name": "苏律师", "avatar": "SS", "streak": 3, "totalStars": 12 },
  "materials": [ ... ],
  "progress": { "todayDone": 0, "lastDate": "2026-06-25" },
  "quiz": { "history": [ ... ] }
}
```

## 未来升级
等后端/LLM 接入后,这个目录会被云端同步替代(待办)。
