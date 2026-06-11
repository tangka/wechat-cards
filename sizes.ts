// 尺寸(画布):统一宽 1080,字号在 themes 里定。long = 高度自适应。
export interface Size { w: number; h: number; full?: boolean }

export const SIZES: Record<string, Size> = {
  "4x3": { w: 1080, h: 810 }, // 评论区横版(微信缩略图 4:3 居中裁剪)
  "3x4": { w: 1080, h: 1440 }, // 正文竖版
  "1x1": { w: 1080, h: 1080 }, // 方图(朋友圈/头图)
  long: { w: 1080, h: 1080, full: true }, // 长图,高度随内容自适应
};
