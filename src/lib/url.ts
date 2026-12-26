/**
 * 统一安全解码路由参数。
 *
 * Next 16 里 page 组件拿到的 params 是 percent-encoded 的
 * （例如 "随笔" 会变成 "%E9%9A%8F%E7%AC%94"），而 generateMetadata
 * 里拿到的可能已经是解码后的值。这个函数两种都接受：
 * 已经解码过的文本原样返回，非法的百分号序列也不会抛错。
 */
export function decodeRouteParam(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
