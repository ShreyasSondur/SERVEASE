import { useState, useEffect } from "react";
import { Save, Image as ImageIcon, Loader2, UploadCloud, Maximize2, LayoutGrid, PanelRight, Sparkles } from "lucide-react";
import api from "@/lib/api";
import { AD_SLOTS, AdSlotConfig } from "@/lib/ads";

interface AdFormState {
  image_url: string;
  redirect_url: string;
  is_active: boolean;
}

type AdTab = "feed" | "hero" | "layout";

export default function AdsManagement() {
  const [activeTab, setActiveTab] = useState<AdTab>("feed");
  const [forms, setForms] = useState<Record<string, AdFormState>>({});
  const [loading, setLoading] = useState(true);
  const [savingPosition, setSavingPosition] = useState<string | null>(null);
  const [uploadingPosition, setUploadingPosition] = useState<string | null>(null);
  const [detectedSizes, setDetectedSizes] = useState<Record<string, { w: number; h: number }>>({});
  const [message, setMessage] = useState({ type: "", text: "" });

  const createDefaultForms = (): Record<string, AdFormState> => {
    const initial: Record<string, AdFormState> = {};
    AD_SLOTS.forEach((slot) => {
      initial[slot.position] = { image_url: "", redirect_url: "", is_active: false };
    });
    return initial;
  };

  useEffect(() => {
    fetchAds();
  }, []);

  const fetchAds = async () => {
    try {
      setLoading(true);
      const res = await api.get("/ads/");
      const nextForms = createDefaultForms();
      if (Array.isArray(res.data)) {
        res.data.forEach((ad: any) => {
          if (ad?.position) {
            nextForms[ad.position] = {
              image_url: ad.image_url || "",
              redirect_url: ad.redirect_url || "",
              is_active: Boolean(ad.is_active),
            };
          }
        });
      }
      setForms(nextForms);
    } catch (err) {
      console.error("Failed to fetch ads", err);
    } finally {
      setLoading(false);
    }
  };

  const updateFormField = (position: string, patch: Partial<AdFormState>) => {
    setForms((prev) => ({
      ...prev,
      [position]: {
        ...(prev[position] || { image_url: "", redirect_url: "", is_active: false }),
        ...patch,
      },
    }));
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, position: string) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

    if (!cloudName || !uploadPreset) {
      setMessage({ type: "error", text: "Cloudinary configuration missing" });
      return;
    }

    setUploadingPosition(position);
    setMessage({ type: "", text: "" });

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("upload_preset", uploadPreset);

      const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (data.secure_url) {
        updateFormField(position, { image_url: data.secure_url });
        if (data.width && data.height) {
          setDetectedSizes((prev) => ({
            ...prev,
            [position]: { w: data.width, h: data.height },
          }));
        }
      } else {
        setMessage({
          type: "error",
          text: "Upload failed: " + (data.error?.message || "Unknown error"),
        });
      }
    } catch (err) {
      console.error("Upload error", err);
      setMessage({ type: "error", text: "Network error during upload" });
    } finally {
      setUploadingPosition(null);
      e.target.value = "";
    }
  };

  const handleSave = async (position: string, overrideState?: AdFormState) => {
    const state = overrideState || forms[position] || { image_url: "", redirect_url: "", is_active: false };
    try {
      setSavingPosition(position);
      setMessage({ type: "", text: "" });
      const res = await api.patch(`/ads/${position}`, {
        image_url: state.image_url,
        redirect_url: state.redirect_url,
        is_active: state.is_active,
      });

      if (res.status === 200) {
        setMessage({ type: "success", text: `${position} updated successfully!` });
        setTimeout(() => setMessage({ type: "", text: "" }), 3000);
      } else {
        setMessage({ type: "error", text: `Failed to update ${position}` });
      }
    } catch (err) {
      console.error("Error saving ad", err);
      setMessage({ type: "error", text: "Network error occurred while saving." });
    } finally {
      setSavingPosition(null);
    }
  };

  const feedSlots = AD_SLOTS.filter((s) => s.position.startsWith("feed"));
  const heroSlots = AD_SLOTS.filter((s) => s.position.startsWith("hero"));
  const layoutSlots = AD_SLOTS.filter((s) => !s.position.startsWith("feed") && !s.position.startsWith("hero"));
  const visibleSlots =
    activeTab === "feed" ? feedSlots : activeTab === "hero" ? heroSlots : layoutSlots;

  const activeFeedCount = feedSlots.filter((s) => forms[s.position]?.is_active && forms[s.position]?.image_url).length;
  const activeHeroCount = heroSlots.filter((s) => forms[s.position]?.is_active && forms[s.position]?.image_url).length;
  const activeLayoutCount = layoutSlots.filter((s) => forms[s.position]?.is_active && forms[s.position]?.image_url).length;

  const renderSlotCard = (slot: AdSlotConfig) => {
    const state = forms[slot.position] || { image_url: "", redirect_url: "", is_active: false };
    const isUploading = uploadingPosition === slot.position;
    const isSaving = savingPosition === slot.position;
    const detected = detectedSizes[slot.position];

    return (
      <div
        key={slot.position}
        className={`bg-[#151515] border p-6 rounded-2xl flex flex-col gap-5 relative overflow-hidden transition-colors ${
          state.is_active ? "border-[#d4933a]/40" : "border-[#222]"
        }`}
      >
        {/* Top Row: Clear Placement Badge + Status + Toggle */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#d4933a]/15 text-[#d4933a] border border-[#d4933a]/30">
                {slot.badge}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${
                  state.is_active
                    ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                    : "bg-white/5 text-[#777] border border-[#2a2a2a]"
                }`}
              >
                {state.is_active ? "Live" : "Off"}
              </span>
            </div>
            <h3 className="text-white text-lg font-semibold tracking-wide mt-0.5">{slot.title}</h3>
            <p className="text-[#888] text-xs sm:text-sm leading-relaxed">{slot.placement}</p>
          </div>

          <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-0.5">
            <input
              type="checkbox"
              className="sr-only peer"
              checked={state.is_active}
              onChange={async (e) => {
                const checked = e.target.checked;
                const nextState = { ...state, is_active: checked };
                updateFormField(slot.position, { is_active: checked });
                await handleSave(slot.position, nextState);
              }}
            />
            <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#d4933a]"></div>
          </label>
        </div>

        {/* Dimensions Specification Badge */}
        <div className="bg-black/60 border border-[#2c2c2c] rounded-xl p-3 flex flex-col gap-1">
          <div className="flex items-center gap-2 text-xs text-[#d4933a] font-semibold">
            <Maximize2 className="w-3.5 h-3.5 shrink-0" />
            <span>
              Recommended Dimensions: Width {slot.recommendedWidth}px × Height {slot.recommendedHeight}px
            </span>
          </div>
          <p className="text-[11px] text-[#888]">
            {slot.mobileNote ? `${slot.mobileNote} • ` : ""}
            {slot.aspectNote} • Supports JPG, PNG, WebP &amp; Animated GIF
          </p>
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-white">Upload Image or GIF</label>
            <label className="cursor-pointer bg-[#222] hover:bg-[#333] border border-[#333] text-white px-4 py-3 rounded-xl text-sm transition-colors flex items-center justify-center gap-2 relative">
              {isUploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <UploadCloud className="w-5 h-5" />}
              <span className="font-medium">
                {isUploading ? "Uploading..." : "Upload Image / GIF"}
              </span>
              <input
                type="file"
                className="hidden"
                accept="image/png,image/jpeg,image/webp,image/gif,image/*"
                onChange={(e) => handleFileUpload(e, slot.position)}
                disabled={isUploading}
              />
            </label>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-white">Image / GIF URL</label>
            <input
              type="text"
              value={state.image_url}
              onChange={(e) => updateFormField(slot.position, { image_url: e.target.value })}
              placeholder="https://... (.png, .jpg, .webp, .gif)"
              className="w-full bg-black border border-[#333] text-white p-3 rounded-xl text-xs focus:border-[#d4933a] focus:ring-1 focus:ring-[#d4933a] outline-none transition-all placeholder:text-[#555]"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-white">Redirect URL (Optional)</label>
            <input
              type="text"
              value={state.redirect_url}
              onChange={(e) => updateFormField(slot.position, { redirect_url: e.target.value })}
              placeholder="https://example.com/promotion"
              className="w-full bg-black border border-[#333] text-white p-3 rounded-xl text-sm focus:border-[#d4933a] focus:ring-1 focus:ring-[#d4933a] outline-none transition-all placeholder:text-[#555]"
            />
          </div>
        </div>

        {state.image_url && (
          <div className="flex flex-col gap-1.5">
            <div
              className={
                slot.orientation === "vertical"
                  ? "w-full max-w-[200px] h-[280px] bg-black rounded-xl overflow-hidden relative border border-[#333] self-center"
                  : "w-full h-[140px] bg-black rounded-xl overflow-hidden relative border border-[#333]"
              }
            >
              <img
                src={state.image_url}
                alt={`${slot.title} Preview`}
                onLoad={(e) => {
                  const img = e.currentTarget;
                  if (img.naturalWidth && img.naturalHeight) {
                    setDetectedSizes((prev) => ({
                      ...prev,
                      [slot.position]: { w: img.naturalWidth, h: img.naturalHeight },
                    }));
                  }
                }}
                className="w-full h-full object-cover"
              />
            </div>
            {detected && (
              <p className="text-[11px] text-[#888] text-center">
                Uploaded image size: <span className="text-white/80">{detected.w}px × {detected.h}px</span>
              </p>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={() => handleSave(slot.position)}
          disabled={isSaving}
          className="w-full mt-auto bg-white/10 hover:bg-white/20 text-white font-medium py-3 rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          {isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
          Save {slot.badge.split(" •")[0]}
        </button>
      </div>
    );
  };

  if (loading) {
    return <div className="text-[#888]">Loading Ads Configuration...</div>;
  }

  return (
    <div className="animate-fade-in max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-3 mb-1.5">
            <ImageIcon className="w-7 h-7 text-[#d4933a]" />
            <h2 className="text-2xl font-medium text-white tracking-wide">Advertisement Management</h2>
          </div>
          <p className="text-[#888] text-sm">
            Switch between In-Feed Ads, Hero Ads, and Side &amp; Footer Ads below.
          </p>
        </div>
      </div>

      {/* Sub-navigation Bubble Switcher */}
      <div className="inline-flex flex-wrap items-center gap-2 p-1.5 rounded-full bg-[#151515] border border-[#262626] mb-6">
        <button
          type="button"
          onClick={() => setActiveTab("feed")}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold transition-all cursor-pointer ${
            activeTab === "feed"
              ? "bg-[#d4933a] text-white shadow-[0_0_16px_rgba(212,147,58,0.3)]"
              : "text-[#aaa] hover:text-white hover:bg-white/5"
          }`}
        >
          <LayoutGrid className="w-4 h-4" />
          <span>In-Feed Ads</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
              activeTab === "feed" ? "bg-black/25 text-white" : "bg-[#222] text-[#888]"
            }`}
          >
            {activeFeedCount}/4 Live
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("hero")}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold transition-all cursor-pointer ${
            activeTab === "hero"
              ? "bg-[#d4933a] text-white shadow-[0_0_16px_rgba(212,147,58,0.3)]"
              : "text-[#aaa] hover:text-white hover:bg-white/5"
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>Hero Ads</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
              activeTab === "hero" ? "bg-black/25 text-white" : "bg-[#222] text-[#888]"
            }`}
          >
            {activeHeroCount}/2 Live
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("layout")}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold transition-all cursor-pointer ${
            activeTab === "layout"
              ? "bg-[#d4933a] text-white shadow-[0_0_16px_rgba(212,147,58,0.3)]"
              : "text-[#aaa] hover:text-white hover:bg-white/5"
          }`}
        >
          <PanelRight className="w-4 h-4" />
          <span>Side &amp; Footer Ads</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
              activeTab === "layout" ? "bg-black/25 text-white" : "bg-[#222] text-[#888]"
            }`}
          >
            {activeLayoutCount}/2 Live
          </span>
        </button>
      </div>

      {message.text && (
        <div
          className={`p-4 rounded-xl mb-6 font-medium flex items-center justify-between ${
            message.type === "success"
              ? "bg-green-500/10 text-green-500 border border-green-500/20"
              : "bg-red-500/10 text-red-500 border border-red-500/20"
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {visibleSlots.map(renderSlotCard)}
      </div>
    </div>
  );
}
