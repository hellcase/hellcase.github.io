# 读到几点

[打开小说阅读时间计算器](https://hellcase.github.io/)

输入一本小说的总字数和已读进度，估算还需要读多久。数字可以改，估算按实际剩余量向上取整。比如 100 万字、每分钟 500 字、每天半小时，读到第 67 天还需要 20 分钟。

- [阅读测速](https://hellcase.github.io/speed.html)提供两篇原创短文，整篇计时，回答细节问题的时间另计。
- [字数统计](https://hellcase.github.io/count.html)区分汉字、文字与含标点的字符。正文只留在当前页面，带入估时页的只有数字。
- [阅读计划](https://hellcase.github.io/plan.html)按截止日均分页数、章节或字数，支持跳过周末和下载 CSV。
- [百万字指南](https://hellcase.github.io/million.html)列出通勤、按章阅读和追连载的算例。

## 本地运行

使用 Node.js 24 或更新版本，无需安装依赖。修改 `build.mjs` 中的模板和内容后重新生成静态文件，再运行测试。

```sh
node build.mjs
node --test test.mjs
python3 -m http.server 8000 --bind 127.0.0.1
```

浏览器打开本地服务器的根路径。页面使用原生 ES 模块。共享公式在 `reading.js`，交互在 `app.js`，排版在 `style.css`。HTML、站点地图和抓取规则与源码一起提交，GitHub Pages 从主分支根目录发布。站点地址在 `build.mjs` 的 `origin` 中设置。
