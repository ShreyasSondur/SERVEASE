import React from "react";
import { FEED_AD_POSITIONS } from "@/lib/ads";

export interface AdRecord {
  position?: string;
  image_url?: string | null;
  redirect_url?: string | null;
  is_active?: boolean;
}

export function isAdActive(ad?: AdRecord | null): ad is AdRecord & { image_url: string } {
  return Boolean(ad?.is_active && ad?.image_url);
}

export default function AdBanner({
  ad,
  variant = "feed",
}: {
  ad?: AdRecord | null;
  variant?: "feed" | "hero";
}) {
  if (!isAdActive(ad)) return null;

  const heightClasses =
    variant === "hero"
      ? "h-[100px] sm:h-[115px] md:h-[130px]"
      : "h-[220px] md:h-[250px]";

  const content = (
    <div
      className={`relative w-full ${heightClasses} rounded-2xl overflow-hidden border border-[#2a2a2a] bg-[#151515] shadow-lg group`}
    >
      <img
        src={ad.image_url}
        alt="Sponsored Advertisement"
        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.01]"
      />
      <span className="absolute top-2.5 left-2.5 bg-black/70 backdrop-blur-sm text-[10px] font-semibold uppercase tracking-wider text-white/80 px-2.5 py-0.5 rounded-full border border-white/10 pointer-events-none">
        Sponsored
      </span>
    </div>
  );

  if (ad.redirect_url) {
    return (
      <a
        href={ad.redirect_url}
        target="_blank"
        rel="noopener noreferrer"
        className="block w-full cursor-pointer"
      >
        {content}
      </a>
    );
  }

  return content;
}

/**
 * Returns which feed ad slot (if any) should be inserted immediately after item at `index`,
 * plus any remaining active feed ads that did not trigger inline (e.g. when 0..8 items exist).
 */
export function getInlineFeedAdSlot(
  ads: Record<string, AdRecord>,
  index: number
): AdRecord | null {
  if (index === 2) return ads.feed2 || null;
  if (index === 5) return ads.feed3 || null;
  if (index === 8) return ads.feed4 || null;
  return null;
}

export function getTrailingFeedAds(
  ads: Record<string, AdRecord>,
  itemCount: number
): AdRecord[] {
  const remainingPositions: string[] = [];
  if (itemCount < 3) remainingPositions.push("feed2");
  if (itemCount < 6) remainingPositions.push("feed3");
  if (itemCount < 9) remainingPositions.push("feed4");

  return remainingPositions
    .map((pos) => ads[pos])
    .filter((ad): ad is AdRecord & { image_url: string } => isAdActive(ad));
}

export function hasAnyActiveFeedAd(ads: Record<string, AdRecord>): boolean {
  return FEED_AD_POSITIONS.some((pos) => isAdActive(ads[pos]));
}

interface FeedItemsWithAdsProps<T> {
  items: T[];
  ads: Record<string, AdRecord>;
  emptyMessage: string;
  getKey: (item: T) => React.Key;
  renderItem: (item: T, index: number) => React.ReactNode;
}

export function FeedItemsWithAds<T>({
  items,
  ads,
  emptyMessage,
  getKey,
  renderItem,
}: FeedItemsWithAdsProps<T>) {
  const trailingAds = getTrailingFeedAds(ads, items.length);

  return (
    <>
      {isAdActive(ads.feed1) && (
        <div className="flex flex-col">
          <AdBanner ad={ads.feed1} />
          <div className="w-full h-px bg-white/10 mt-8 md:mt-14" />
        </div>
      )}

      {items.length === 0 ? (
        <div className="flex flex-col">
          <div className="text-white text-center py-10">{emptyMessage}</div>
          {trailingAds.map((ad, idx) => (
            <div key={ad.position || `empty-ad-${idx}`} className="flex flex-col">
              <div className="w-full h-px bg-white/10 mb-8 md:mb-14" />
              <AdBanner ad={ad} />
            </div>
          ))}
        </div>
      ) : (
        <>
          {items.map((item, index) => {
            const inlineAd = getInlineFeedAdSlot(ads, index);
            const hasInlineAd = isAdActive(inlineAd);
            const hasNextItemOrTrailing = index < items.length - 1 || trailingAds.length > 0;

            return (
              <div key={getKey(item)} className="flex flex-col">
                {renderItem(item, index)}

                {hasInlineAd && (
                  <>
                    <div className="w-full h-px bg-white/10 my-8 md:my-14" />
                    <AdBanner ad={inlineAd} />
                  </>
                )}

                {hasNextItemOrTrailing && (
                  <div className="w-full h-px bg-white/10 mt-8 md:mt-14" />
                )}
              </div>
            );
          })}

          {trailingAds.map((ad, idx) => (
            <div key={ad.position || `trailing-ad-${idx}`} className="flex flex-col">
              <AdBanner ad={ad} />
              {idx < trailingAds.length - 1 && (
                <div className="w-full h-px bg-white/10 mt-8 md:mt-14" />
              )}
            </div>
          ))}
        </>
      )}
    </>
  );
}
