export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatSliceLabel(sliceY: number, maxSliceY: number): string {
  return sliceY >= maxSliceY ? '显示到 全部' : `显示到 第 ${sliceY} 层`;
}

export class SessionGuard {
  private gen = 0;

  current(): number {
    return this.gen;
  }

  invalidate(): number {
    this.gen += 1;
    return this.gen;
  }

  isCurrent(token: number): boolean {
    return token === this.gen;
  }
}
