export function mountBookPage(opts?: {
  pageId?: string;
  slug?: string;
  title?: string;
  spa?: boolean;
  initialHash?: string;
  onNavigate?: (href: string) => void;
}): () => void;
