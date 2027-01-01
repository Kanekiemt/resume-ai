import type { CSSProperties } from 'react';

interface Props {
  width?: number;
  height?: number;
  className?: string;
  style?: CSSProperties;
}

/**
 * 自由之翼风格徽记（原创几何线条，非版权图）：
 * 左右双翼各三片羽向上展开，中央一枚菱形——致敬调查兵团的自由之翼。
 * 重画版：每片羽是独立的细长叶片，羽与羽之间留出真空隙；
 * 中央菱形放大加粗，与羽根拉开距离；整体按 120x56 画布铺满，
 * 小尺寸下也能一眼认出是翅膀而不是海鸥。
 * 颜色跟随 currentColor，由调用处控制。
 */
export default function WingsEmblem({ width = 64, height, className, style }: Props) {
  return (
    <svg
      width={width}
      height={height ?? Math.round((width * 56) / 120)}
      viewBox="0 0 120 56"
      fill="none"
      className={className}
      style={style}
      aria-hidden="true"
    >
      <g fill="currentColor">
        {/* 中央菱形：放大加粗，16 宽 x 28 高 */}
        <path d="M60 16 L68 30 L60 44 L52 30 Z" />
        {/* 右翼：三片独立叶片，羽尖分别指向上、斜上、平展，羽间留空隙 */}
        <path d="M72 28 C84 18 96 8 106 3 C99 15 89 26 76 34 Z" />
        <path d="M74 36 C86 30 100 25 112 21 C101 28 88 35 78 41 Z" />
        <path d="M74 43 C86 41 97 40 106 41 C96 45 85 48 76 49 Z" />
        {/* 左翼：镜像 */}
        <g transform="translate(120 0) scale(-1 1)">
          <path d="M72 28 C84 18 96 8 106 3 C99 15 89 26 76 34 Z" />
          <path d="M74 36 C86 30 100 25 112 21 C101 28 88 35 78 41 Z" />
          <path d="M74 43 C86 41 97 40 106 41 C96 45 85 48 76 49 Z" />
        </g>
      </g>
    </svg>
  );
}
