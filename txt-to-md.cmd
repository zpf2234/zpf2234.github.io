@echo off
chcp 65001 >nul
cd /d "%~dp0"
if "%~1"=="" (
  echo 请把一个或多个 .txt 文件直接拖到本脚本上，即可在同目录自动生成 .md 文档。
  echo 命令行用法：npm run txt:md -- "你的笔记.txt" [--post]
  pause
  exit /b 0
)
node tools\txt-to-md.cjs %*
echo.
pause
