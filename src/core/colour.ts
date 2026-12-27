/**
 * A colour the user picked, deepened if need be until white writing reads on it (and it reads on
 * white). The hue stays theirs.
 */
export function readable(hex: string): string {
  let rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  // relative luminance, as contrast is measured (WCAG); 0.3 gives white text 3:1
  const light = () =>
    rgb
      .map((c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4))
      .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i]!, 0);
  while (light() > 0.3) rgb = rgb.map((c) => Math.floor(c * 0.94));
  return "#" + rgb.map((c) => c.toString(16).padStart(2, "0")).join("");
}
