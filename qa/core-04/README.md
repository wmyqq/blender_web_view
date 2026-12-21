# 干净检出冒烟检查

从仓库根目录运行 `npm ci`、`npm run build`，再运行
`node qa/core-04/fresh-checkout-smoke.mjs`。若 npm 默认缓存不可写，可给
`npm ci` 加 `--cache ./.local-npm-cache`；不要修改锁文件或提交缓存。

系统找不到 Blender 时，先指定已安装的可执行文件。例如 Windows CMD：

```bat
set "BLENDER_BIN=D:\Apps\Blender 5.3.1\blender.exe"
node qa\core-04\fresh-checkout-smoke.mjs
```

这只是 Windows 路径配置示例，不代表该 D 盘安装已运行或验收。启动预检
识别曾通过后端回归的 4.3.2 和 5.3.1 正式版；其他版本显示未验证，不自动安装
或替换。冒烟脚本只在独立临时目录使用仓库夹具，监听随机本机端口，不读取
或覆盖用户工程。它验证静态资源、工作进程、R0 原生下载和 Blender 回读，
不代替浏览器交互、Windows 兼容或全量回归。
