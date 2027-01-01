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
 * 颜色跟随 currentColor，由调用处控制。
 */
export default function WingsEmblem({ width = 48, height, className, style }: Props) {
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
        {/* 右翼：三片羽 */}
        <path d="M60 30 C68 14 82 6 102 2 C92 10 80 20 66 34 Z" opacity="1" />
        <path d="M60 34 C72 22 88 16 108 16 C96 22 82 30 64 38 Z" opacity="0.75" />
        <path d="M60 38 C72 32 88 30 102 32 C90 36 76 40 62 42 Z" opacity="0.55" />
        {/* 左翼：镜像 */}
        <g transform="translate(120 0) scale(-1 1)">
          <path d="M60 30 C68 14 82 6 102 2 C92 10 80 20 66 34 Z" opacity="1" />
          <path d="M60 34 C72 22 88 16 108 16 C96 22 82 30 64 38 Z" opacity="0.75" />
          <path d="M60 38 C72 32 88 30 102 32 C90 36 76 40 62 42 Z" opacity="0.55" />
        </g>
        {/* 中央菱形 */}
        <path d="M60 20 L66 30 L60 42 L54 30 Z" opacity="1" />
      </g>
    </svg>
  );
}
