import { useEffect, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

const APP_ASSET_SELECTOR = 'script[type="module"][src], link[rel="stylesheet"][href]';
const UPDATE_CHECK_INTERVAL_MS = 60_000;

function getAppAssetPaths(doc: Document): string[] {
  return Array.from(doc.querySelectorAll<HTMLScriptElement | HTMLLinkElement>(APP_ASSET_SELECTOR))
    .map((element) => {
      const source = element.getAttribute(element instanceof HTMLLinkElement ? 'href' : 'src');
      if (!source) return null;

      const assetUrl = new URL(source, window.location.origin);
      return assetUrl.origin === window.location.origin
        ? `${assetUrl.pathname}${assetUrl.search}`
        : null;
    })
    .filter((path): path is string => path !== null);
}

export function AppUpdateBanner() {
  const [availableEntry, setAvailableEntry] = useState<string | null>(null);
  const [dismissedEntry, setDismissedEntry] = useState<string | null>(null);

  useEffect(() => {
    const currentAssets = getAppAssetPaths(document);
    if (!currentAssets.length) return;
    const currentVersion = JSON.stringify(currentAssets);

    let checking = false;
    let disposed = false;

    const checkForUpdate = async () => {
      if (checking || disposed) return;
      checking = true;

      try {
        const shellResponse = await fetch(new URL('/', window.location.origin), {
          cache: 'no-store',
          credentials: 'same-origin',
          headers: { Accept: 'text/html' },
        });
        if (!shellResponse.ok) return;

        const shellHtml = await shellResponse.text();
        const latestAssets = getAppAssetPaths(new DOMParser().parseFromString(shellHtml, 'text/html'));
        if (disposed || !latestAssets.length) return;
        const latestVersion = JSON.stringify(latestAssets);

        if (latestVersion === currentVersion) {
          setAvailableEntry(null);
          return;
        }

        const availableResponses = await Promise.all(latestAssets.map((assetPath) =>
          fetch(new URL(assetPath, window.location.origin), {
            method: 'HEAD',
            cache: 'no-store',
            credentials: 'same-origin',
          }),
        ));
        if (!disposed && availableResponses.every((response) => response.ok)) {
          setAvailableEntry(latestVersion);
        }
      } catch {
        // A temporary network issue should not interrupt normal app use.
      } finally {
        checking = false;
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') void checkForUpdate();
    };

    void checkForUpdate();
    const intervalId = window.setInterval(checkForUpdate, UPDATE_CHECK_INTERVAL_MS);
    window.addEventListener('focus', checkForUpdate);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      disposed = true;
      window.clearInterval(intervalId);
      window.removeEventListener('focus', checkForUpdate);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  if (!availableEntry || availableEntry === dismissedEntry) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="sticky top-14 z-30 flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/95 px-3 py-2.5 text-foreground sm:px-4"
    >
      <div className="flex min-w-0 items-center gap-2">
        <RefreshCw className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <span className="text-sm font-medium">A new version is available</span>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <Button size="sm" onClick={() => window.location.reload()}>
          Reload
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-12 w-12 shrink-0 sm:h-10 sm:w-10"
          aria-label="Dismiss update notice"
          onClick={() => setDismissedEntry(availableEntry)}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}