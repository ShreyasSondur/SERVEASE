export interface AdSlotConfig {
  position: string;
  badge: string;
  title: string;
  placement: string;
  recommendedWidth: number;
  recommendedHeight: number;
  mobileNote?: string;
  aspectNote: string;
  orientation: "horizontal" | "vertical";
}

export const FEED_AD_POSITIONS = ["feed1", "feed2", "feed3", "feed4"] as const;
export const HERO_AD_POSITIONS = ["hero1", "hero2"] as const;

export const AD_SLOTS: AdSlotConfig[] = [
  {
    position: "hero1",
    badge: "Hero 1 • Upper",
    title: "Hero Banner Ad 1",
    placement: "Displayed directly underneath the search bar on the Home page.",
    recommendedWidth: 900,
    recommendedHeight: 130,
    mobileNote: "Max 896px width × 130px desktop / 100px mobile",
    aspectNote: "Wide hero banner (~7:1)",
    orientation: "horizontal",
  },
  {
    position: "hero2",
    badge: "Hero 2 • Lower",
    title: "Hero Banner Ad 2",
    placement: "Displayed directly below Hero Banner Ad 1 on the Home page.",
    recommendedWidth: 900,
    recommendedHeight: 130,
    mobileNote: "Max 896px width × 130px desktop / 100px mobile",
    aspectNote: "Wide hero banner (~7:1)",
    orientation: "horizontal",
  },
  {
    position: "feed1",
    badge: "Slot 1 • Top",
    title: "In-Feed Ad 1 (Before Card #1)",
    placement: "First banner at the very top of Services & Deals pages (always visible even if 0 listings).",
    recommendedWidth: 1000,
    recommendedHeight: 250,
    mobileNote: "Full card width × 250px desktop / 220px mobile",
    aspectNote: "4:1 landscape",
    orientation: "horizontal",
  },
  {
    position: "feed2",
    badge: "Slot 2 • After #3",
    title: "In-Feed Ad 2 (After 3rd Card)",
    placement: "Appears right after the 3rd listing on Services & Deals pages (or stacked if fewer listings).",
    recommendedWidth: 1000,
    recommendedHeight: 250,
    mobileNote: "Full card width × 250px desktop / 220px mobile",
    aspectNote: "4:1 landscape",
    orientation: "horizontal",
  },
  {
    position: "feed3",
    badge: "Slot 3 • After #6",
    title: "In-Feed Ad 3 (After 6th Card)",
    placement: "Appears right after the 6th listing on Services & Deals pages (or stacked if fewer listings).",
    recommendedWidth: 1000,
    recommendedHeight: 250,
    mobileNote: "Full card width × 250px desktop / 220px mobile",
    aspectNote: "4:1 landscape",
    orientation: "horizontal",
  },
  {
    position: "feed4",
    badge: "Slot 4 • After #9",
    title: "In-Feed Ad 4 (After 9th Card)",
    placement: "Appears right after the 9th listing on Services & Deals pages (followed by cards #10–15).",
    recommendedWidth: 1000,
    recommendedHeight: 250,
    mobileNote: "Full card width × 250px desktop / 220px mobile",
    aspectNote: "4:1 landscape",
    orientation: "horizontal",
  },
  {
    position: "add1",
    badge: "Sidebar",
    title: "Right Sidebar Ad",
    placement: "Vertical sticky sidebar ad on desktop Services & Deals pages (and top mobile banner).",
    recommendedWidth: 300,
    recommendedHeight: 680,
    aspectNote: "Vertical sidebar",
    orientation: "vertical",
  },
  {
    position: "add2",
    badge: "Footer",
    title: "Bottom Footer Ad",
    placement: "Wide horizontal banner placed above the footer on Services & Deals pages.",
    recommendedWidth: 1200,
    recommendedHeight: 250,
    aspectNote: "Wide landscape",
    orientation: "horizontal",
  },
];
