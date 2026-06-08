export function quoteAndroidShellArg(value: string): string {
  return `'${value.replace(/'/g, `'\\''`)}'`
}

export function buildOpenUrlCommand(url: string): string {
  return `am start -a android.intent.action.VIEW -d ${quoteAndroidShellArg(url)}`
}

export function buildLaunchPackageCommand(packageName: string): string {
  return `monkey -p ${quoteAndroidShellArg(packageName)} -c android.intent.category.LAUNCHER 1`
}

export function buildInputTapCommand(x: number, y: number): string {
  return `input tap ${Math.round(x)} ${Math.round(y)}`
}

export function buildInputSwipeCommand(fromX: number, fromY: number, toX: number, toY: number, durationMs: number): string {
  return `input swipe ${Math.round(fromX)} ${Math.round(fromY)} ${Math.round(toX)} ${Math.round(toY)} ${Math.round(durationMs)}`
}
