export function importImageWarning(diagnostics) {
  const n=diagnostics?.unpackedRelativeImages;
  return Number.isSafeInteger(n)&&n>0
    ? n+' 个相对路径图片未打包，下载的 .blend 可能缺图。'
    : '';
}
