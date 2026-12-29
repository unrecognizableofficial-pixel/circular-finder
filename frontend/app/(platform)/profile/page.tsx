"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Award, Bookmark, Check, ChevronDown, Heart, ImagePlus, MessageCircle, Star, Upload, UserRound, UsersRound } from "lucide-react";
import { usePlatform } from "@/components/platform-state";
import { beginOAuth, type OAuthProvider } from "@/lib/api";

type AvatarHairStyle = "crop" | "curls" | "bob" | "long";

type AvatarCustomization = {
  hairStyle: AvatarHairStyle;
  skinColor: string;
  hairColor: string;
  clothingColor: string;
  backgroundColor: string;
};

type StoredAvatarSelection = {
  key: string;
  source?: string;
  presetId?: string;
  customization?: AvatarCustomization;
} | null;

const builtInAvatars: Array<{ id: string; label: string; src: string; defaults: AvatarCustomization }> = [
  {
    id: "forest",
    label: "Forest",
    src: "/images/avatars/forest.svg",
    defaults: { hairStyle: "curls", skinColor: "#a75e42", hairColor: "#20231f", clothingColor: "#173a2a", backgroundColor: "#b4cdb5" }
  },
  {
    id: "sand",
    label: "Sand",
    src: "/images/avatars/sand.svg",
    defaults: { hairStyle: "long", skinColor: "#d99a70", hairColor: "#33251f", clothingColor: "#6b8d70", backgroundColor: "#e8d6b8" }
  },
  {
    id: "coral",
    label: "Coral",
    src: "/images/avatars/coral.svg",
    defaults: { hairStyle: "bob", skinColor: "#f0bd9b", hairColor: "#8d4d40", clothingColor: "#355b51", backgroundColor: "#edb9ab" }
  },
  {
    id: "violet",
    label: "Violet",
    src: "/images/avatars/violet.svg",
    defaults: { hairStyle: "crop", skinColor: "#754530", hairColor: "#292623", clothingColor: "#b48777", backgroundColor: "#c8bbdb" }
  },
  {
    id: "ocean",
    label: "Ocean",
    src: "/images/avatars/ocean.svg",
    defaults: { hairStyle: "curls", skinColor: "#c9865f", hairColor: "#282a25", clothingColor: "#d39b46", backgroundColor: "#a9ccd1" }
  },
  {
    id: "amber",
    label: "Amber",
    src: "/images/avatars/amber.svg",
    defaults: { hairStyle: "long", skinColor: "#e1a77f", hairColor: "#362721", clothingColor: "#8e6b86", backgroundColor: "#e8c885" }
  }
];

const avatarHairStyles: Array<{ value: AvatarHairStyle; label: string }> = [
  { value: "crop", label: "Short" },
  { value: "curls", label: "Curly" },
  { value: "bob", label: "Bob" },
  { value: "long", label: "Long" }
];

const avatarColorChoices = {
  skinColor: [
    { label: "Sienna", value: "#a75e42" },
    { label: "Warm tan", value: "#c9865f" },
    { label: "Golden", value: "#d99a70" },
    { label: "Peach", value: "#f0bd9b" },
    { label: "Deep brown", value: "#754530" },
    { label: "Light tan", value: "#e1a77f" }
  ],
  hairColor: [
    { label: "Black", value: "#20231f" },
    { label: "Espresso", value: "#33251f" },
    { label: "Chestnut", value: "#8d4d40" },
    { label: "Honey", value: "#b88442" },
    { label: "Silver", value: "#a6a8a3" },
    { label: "Berry", value: "#693d57" }
  ],
  clothingColor: [
    { label: "Forest", value: "#173a2a" },
    { label: "Sage", value: "#6b8d70" },
    { label: "Coral", value: "#c47a66" },
    { label: "Ocean", value: "#397c86" },
    { label: "Amber", value: "#d39b46" },
    { label: "Violet", value: "#8e6b86" }
  ],
  backgroundColor: [
    { label: "Sage", value: "#b4cdb5" },
    { label: "Sand", value: "#e8d6b8" },
    { label: "Coral", value: "#edb9ab" },
    { label: "Lavender", value: "#c8bbdb" },
    { label: "Sky", value: "#a9ccd1" },
    { label: "Gold", value: "#e8c885" }
  ]
} satisfies Record<keyof Omit<AvatarCustomization, "hairStyle">, Array<{ label: string; value: string }>>;

const MAX_AVATAR_FILE_SIZE = 8 * 1024 * 1024;

export default function ProfilePage() {
  const {
    bootstrap,
    login,
    register,
    logout,
    updateAccountProfile,
    error,
    loading,
    bodyProfiles,
    selectedProfileId,
    selectedRole,
    accountRole,
    token,
    impactPoints,
    streak,
    followedProfileIds,
    likedPosts,
    favoritedPosts,
    savedPosts,
    userLabel
  } = usePlatform();
  const [loginForm, setLoginForm] = React.useState({ email: "", password: "" });
  const [registerForm, setRegisterForm] = React.useState({ fullName: "", email: "", password: "" });
  const [registerConsent, setRegisterConsent] = React.useState({
    acceptedTerms: true,
    ageConfirmed: true,
    marketingConsent: false
  });
  const [status, setStatus] = React.useState("Connect an account to sync your personal wardrobe and marketplace activity.");
  const [profileForm, setProfileForm] = React.useState({ fullName: "", bio: "", location: "", nearbyEnabled: false, stylePreferences: "" });
  const [profileSaveStatus, setProfileSaveStatus] = React.useState("");
  const [savingProfile, setSavingProfile] = React.useState(false);
  const [avatarSelection, setAvatarSelection] = React.useState<StoredAvatarSelection>(null);
  const [personalProfileOpen, setPersonalProfileOpen] = React.useState(true);
  const [profileDetailsOpen, setProfileDetailsOpen] = React.useState(true);
  const [profilePictureOpen, setProfilePictureOpen] = React.useState(true);
  const [profileSettingsOpen, setProfileSettingsOpen] = React.useState(true);
  const [personalStatsOpen, setPersonalStatsOpen] = React.useState(true);
  const [communityActivityOpen, setCommunityActivityOpen] = React.useState(true);
  const [avatarGalleryOpen, setAvatarGalleryOpen] = React.useState(false);
  const [avatarGuidelinesAccepted, setAvatarGuidelinesAccepted] = React.useState(false);
  const [avatarStatus, setAvatarStatus] = React.useState("");
  const [providerAuthStatus, setProviderAuthStatus] = React.useState("");
  const [accountAccessMode, setAccountAccessMode] = React.useState<"login" | "register" | null>(null);
  const [accountAccessFeedback, setAccountAccessFeedback] = React.useState("");
  const avatarFileInputRef = React.useRef<HTMLInputElement>(null);
  const accountDialogRef = React.useRef<HTMLDivElement>(null);
  const loginEmailInputRef = React.useRef<HTMLInputElement>(null);
  const registerNameInputRef = React.useRef<HTMLInputElement>(null);

  const openAccountAccess = React.useCallback((form: "login" | "register") => {
    setAccountAccessFeedback("");
    setProviderAuthStatus("");
    setAccountAccessMode(form);
  }, []);

  const accountProfile = bootstrap?.user?.profile;
  const avatarStorageKey = `circular-finder-profile-avatar:${token ? accountProfile?.email ?? "signed-in" : "guest"}`;
  const currentAvatar = avatarSelection?.key === avatarStorageKey ? avatarSelection : null;
  const avatarUrl = currentAvatar?.source ?? null;
  const activeAvatarPreset = currentAvatar?.presetId
    ? builtInAvatars.find((avatar) => avatar.id === currentAvatar.presetId) ?? null
    : null;
  const avatarCustomization = activeAvatarPreset
    ? currentAvatar?.customization ?? activeAvatarPreset.defaults
    : null;
  const currentRole = token ? accountRole : selectedRole;
  const accountProfileName = accountProfile?.fullName;
  const accountProfileBio = accountProfile?.bio;
  const accountProfileLocation = accountProfile?.location;
  const accountProfileNearbyEnabled = accountProfile?.nearbyEnabled;
  const accountProfileStylePreferences = accountProfile?.stylePreferences?.join(", ") ?? "";
  const displayName = accountProfile?.fullName || "Your Circular profile";
  const initials = accountProfile?.fullName
    ? accountProfile.fullName.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()
    : "P";
  const personalStats = [
    { label: "Impact Points", value: impactPoints.toLocaleString(), icon: Award, href: "/profile/impact-points" },
    { label: "Streak", value: `${streak.days} days`, icon: UserRound, href: "/profile/streak" },
    { label: "Posts liked", value: likedPosts.length.toLocaleString(), icon: Heart, href: "/profile/posts-likes" },
    { label: "Posts favorited", value: favoritedPosts.length.toLocaleString(), icon: Star, href: "/profile/posts-favorites" },
    { label: "Posts saved", value: savedPosts.length.toLocaleString(), icon: Bookmark, href: "/profile/posts-saves" }
  ];
  const activityCategories = [
    { label: "Liked Posts", detail: "Posts you liked", icon: Heart, href: "/profile/liked-posts" },
    { label: "Favorited Posts", detail: "Posts you favorited", icon: Star, href: "/profile/favorited-posts" },
    { label: "Commented Posts", detail: "Posts you commented on", icon: MessageCircle, href: "/profile/commented-posts" },
    { label: "Posts Saved", detail: "Posts saved for later", icon: Bookmark, href: "/profile/posts-saved" }
  ];
  const socialProviders = [
    { provider: "google" as const, name: "Google", mark: "G", markClass: "text-[#4285f4]" },
    { provider: "apple" as const, name: "Apple", mark: "A", markClass: "text-stone-900" },
    { provider: "facebook" as const, name: "Facebook", mark: "f", markClass: "text-[#1877f2]" }
  ];
  const startProviderAuth = (provider: OAuthProvider) => {
    setProviderAuthStatus("");
    try {
      beginOAuth(provider);
    } catch (nextError) {
      setProviderAuthStatus(nextError instanceof Error ? nextError.message : "Could not start provider authentication.");
    }
  };

  React.useEffect(() => {
    if (accountProfileName === undefined) return;
    setProfileForm({
      fullName: accountProfileName,
      bio: accountProfileBio ?? "",
      location: accountProfileLocation ?? "",
      nearbyEnabled: accountProfileNearbyEnabled ?? false,
      stylePreferences: accountProfileStylePreferences
    });
  }, [accountProfileBio, accountProfileLocation, accountProfileName, accountProfileNearbyEnabled, accountProfileStylePreferences]);

  React.useEffect(() => {
    if (window.location.hash === "#account-access") setAccountAccessMode("login");
  }, []);

  React.useEffect(() => {
    if (!accountAccessMode) return;

    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusFrame = window.requestAnimationFrame(() => {
      (accountAccessMode === "login" ? loginEmailInputRef.current : registerNameInputRef.current)?.focus();
    });
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setAccountAccessMode(null);
        return;
      }
      if (event.key !== "Tab") return;

      const focusable = accountDialogRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(focusFrame);
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [accountAccessMode]);

  React.useEffect(() => {
    try {
      const stored = window.localStorage.getItem(avatarStorageKey);
      if (!stored) {
        setAvatarSelection(null);
        return;
      }
      if (stored.startsWith("data:") || stored.startsWith("/")) {
        setAvatarSelection({ key: avatarStorageKey, source: stored });
        return;
      }
      const parsed = JSON.parse(stored) as Omit<NonNullable<StoredAvatarSelection>, "key">;
      setAvatarSelection({ key: avatarStorageKey, ...parsed });
    } catch {
      setAvatarSelection(null);
    }
  }, [avatarStorageKey]);

  const saveAvatarSelection = React.useCallback((selection: Omit<NonNullable<StoredAvatarSelection>, "key"> | null, message: string) => {
    setAvatarSelection(selection ? { key: avatarStorageKey, ...selection } : null);
    try {
      if (selection) {
        window.localStorage.setItem(avatarStorageKey, JSON.stringify(selection));
      } else {
        window.localStorage.removeItem(avatarStorageKey);
      }
      setAvatarStatus(message);
    } catch {
      setAvatarStatus("Profile picture updated for this session. Browser storage is unavailable.");
    }
  }, [avatarStorageKey]);

  const selectAvatar = React.useCallback((src: string | null) => {
    saveAvatarSelection(src ? { source: src } : null, src ? "Profile picture updated." : "Profile picture removed.");
  }, [saveAvatarSelection]);

  const selectBuiltInAvatar = React.useCallback((avatar: (typeof builtInAvatars)[number]) => {
    saveAvatarSelection({ presetId: avatar.id, customization: avatar.defaults }, `${avatar.label} avatar selected.`);
  }, [saveAvatarSelection]);

  const customizeBuiltInAvatar = React.useCallback((field: keyof AvatarCustomization, value: string) => {
    if (!activeAvatarPreset || !avatarCustomization) return;
    saveAvatarSelection({
      presetId: activeAvatarPreset.id,
      customization: { ...avatarCustomization, [field]: value }
    }, "Avatar customization saved.");
  }, [activeAvatarPreset, avatarCustomization, saveAvatarSelection]);

  const handleAvatarUpload = React.useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;

    if (!avatarGuidelinesAccepted) {
      setAvatarStatus("Please confirm your upload follows the Community Guidelines first.");
      return;
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setAvatarStatus("Choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > MAX_AVATAR_FILE_SIZE) {
      setAvatarStatus("Choose an image smaller than 8 MB.");
      return;
    }

    try {
      const resizedAvatar = await resizeAvatarImage(file);
      selectAvatar(resizedAvatar);
      setAvatarGalleryOpen(false);
    } catch {
      setAvatarStatus("That image could not be opened. Please choose another file.");
    }
  }, [avatarGuidelinesAccepted, selectAvatar]);

  return (
    <section className="grid gap-5" aria-labelledby="personal-profile-title">
      <header className="theme-shell rounded-[1.5rem] border border-white/70 bg-gradient-to-br from-sage-100/90 via-white to-sand-100/90 p-6 shadow-soft sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="cf-eyebrow tracking-[0.24em]">Personal profile</p>
            <h1 id="personal-profile-title" className="mt-2 text-4xl font-semibold tracking-tight text-forest-900 sm:text-5xl">
              Your profile
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-7 text-stone-700">
              Your identity, fit preferences, and personal activity live here. Find creators, brands, and members to follow in Community.
            </p>
          </div>
          <Link href="/feed" className="cf-button-pill cf-button-primary min-h-12 shrink-0 px-5">
            Find people in Community
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </header>

      <section className="theme-shell rounded-[1.5rem] border border-white/70 bg-white/70 p-3 shadow-soft sm:p-4" aria-labelledby="personal-profile-panel-title">
        <button
          type="button"
          id="personal-profile-toggle"
          aria-expanded={personalProfileOpen}
          aria-controls="personal-profile-content"
          onClick={() => setPersonalProfileOpen((open) => !open)}
          className="flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl px-3 text-left transition hover:bg-white/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-700"
        >
          <span>
            <span className="block text-sm font-semibold text-stone-950" id="personal-profile-panel-title">Your personal profile</span>
            <span className="mt-1 block text-xs text-stone-600">Profile details, picture, settings, and activity</span>
          </span>
          <ChevronDown aria-hidden="true" className={`h-5 w-5 shrink-0 text-forest-800 transition-transform ${personalProfileOpen ? "rotate-180" : ""}`} />
        </button>
        <div id="personal-profile-content" className={personalProfileOpen ? "mt-3 grid gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(20rem,0.8fr)]" : "hidden"}>
        <article className="theme-shell rounded-[1.5rem] border border-white/70 bg-white/85 p-5 shadow-soft backdrop-blur-xl sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex min-w-0 items-center gap-4">
              <div className="flex h-[4.5rem] w-[4.5rem] shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-forest-800 to-sage-500 text-xl font-semibold text-white shadow-sm">
                {activeAvatarPreset && avatarCustomization ? (
                  <AvatarIllustration avatar={activeAvatarPreset} customization={avatarCustomization} />
                ) : avatarUrl ? (
                  <img src={avatarUrl} alt={`${displayName} profile picture`} className="h-full w-full object-cover" />
                ) : initials}
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-2xl font-semibold tracking-tight text-stone-950">{displayName}</h2>
                <p className="mt-1 text-sm text-stone-600">{currentRole?.label ?? (token ? "Loading assigned role…" : "Circular Finder member")}</p>
              </div>
            </div>
            {accountProfile ? (
              <button type="button" onClick={logout} className="cf-button-pill cf-button-secondary">
                Sign out
              </button>
            ) : (
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => openAccountAccess("login")} className="cf-button-pill cf-button-primary min-h-10">
                  Sign in
                </button>
                <button type="button" onClick={() => openAccountAccess("register")} className="cf-button-pill cf-button-secondary min-h-10">
                  Create an account
                </button>
              </div>
            )}
          </div>

          <div className="mt-6">
            <button
              type="button"
              aria-expanded={profileDetailsOpen}
              aria-controls="profile-details-content"
              onClick={() => setProfileDetailsOpen((open) => !open)}
              className="flex min-h-10 w-full items-center justify-between gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-700"
            >
              <span className="text-sm font-semibold text-stone-950">Profile details</span>
              <ChevronDown aria-hidden="true" className={`h-5 w-5 shrink-0 text-forest-800 transition-transform ${profileDetailsOpen ? "rotate-180" : ""}`} />
            </button>
            <dl id="profile-details-content" className={profileDetailsOpen ? "mt-3 grid gap-3 sm:grid-cols-2" : "hidden"}>
              <ProfileMetric label="Email" value={accountProfile?.email ?? userLabel} />
              <ProfileMetric label="Current role" value={currentRole?.label ?? (token ? "Loading…" : "Member")} />
              <ProfileMetric label="Fit profiles" value={bodyProfiles.length.toLocaleString()} />
              <ProfileMetric label="Account session" value={accountProfile ? "Connected" : "Demo"} />
            </dl>
          </div>

          <div className="cf-card-muted mt-4">
            <button
              type="button"
              aria-expanded={profilePictureOpen}
              aria-controls="profile-picture-content"
              onClick={() => setProfilePictureOpen((open) => !open)}
              className="flex min-h-10 w-full items-center justify-between gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-700"
            >
              <span>
                <span className="block text-sm font-semibold text-stone-950">Profile picture</span>
                <span className="mt-1 block text-xs leading-5 text-stone-600">Upload your own image or choose one of the built-in avatars.</span>
              </span>
              <ChevronDown aria-hidden="true" className={`h-5 w-5 shrink-0 text-forest-800 transition-transform ${profilePictureOpen ? "rotate-180" : ""}`} />
            </button>
            <div id="profile-picture-content" className={profilePictureOpen ? "mt-4 grid gap-4" : "hidden"}>
              <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                <input
                  ref={avatarFileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) => void handleAvatarUpload(event)}
                  className="sr-only"
                  aria-label="Upload a profile picture"
                />
                <button
                  type="button"
                  onClick={() => avatarFileInputRef.current?.click()}
                  disabled={!avatarGuidelinesAccepted}
                  className="cf-button-pill cf-button-primary min-h-10 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Upload aria-hidden="true" className="h-4 w-4" />
                  Upload photo
                </button>
                <button
                  type="button"
                  onClick={() => setAvatarGalleryOpen((open) => !open)}
                  aria-expanded={avatarGalleryOpen}
                  className="cf-button-pill cf-button-secondary min-h-10"
                >
                  <ImagePlus aria-hidden="true" className="h-4 w-4" />
                  {avatarGalleryOpen ? "Close gallery" : "Choose an avatar"}
                </button>
                {currentAvatar ? (
                  <button type="button" onClick={() => selectAvatar(null)} className="cf-button-pill cf-button-secondary min-h-10">
                    Remove photo
                  </button>
                ) : null}
              </div>
            </div>

            <label className="flex items-start gap-3 rounded-2xl border border-stone-200 bg-white px-4 py-3 text-xs leading-5 text-stone-600">
              <input
                type="checkbox"
                checked={avatarGuidelinesAccepted}
                onChange={(event) => setAvatarGuidelinesAccepted(event.target.checked)}
                className="mt-1"
              />
              <span>I confirm my uploaded image is mine to use and follows the Community Guidelines. Avoid hateful, explicit, or violent content.</span>
            </label>

            {avatarGalleryOpen ? (
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-6" aria-label="Built-in avatar gallery">
                {builtInAvatars.map((avatar) => {
                  const selected = activeAvatarPreset?.id === avatar.id;
                  return (
                    <button
                      key={avatar.id}
                      type="button"
                      onClick={() => selectBuiltInAvatar(avatar)}
                      aria-label={`Choose ${avatar.label} avatar`}
                      aria-pressed={selected}
                      className={[
                        "relative aspect-square overflow-hidden rounded-2xl border-2 bg-white transition hover:-translate-y-0.5",
                        selected ? "border-forest-800 ring-2 ring-forest-200" : "border-transparent"
                      ].join(" ")}
                    >
                      <img src={avatar.src} alt="" className="h-full w-full object-cover" />
                      {selected ? (
                        <span className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-forest-900 text-white">
                          <Check aria-hidden="true" className="h-4 w-4" />
                        </span>
                      ) : null}
                      <span className="sr-only">{avatar.label}</span>
                    </button>
                  );
                })}
              </div>
            ) : null}
            {activeAvatarPreset && avatarCustomization ? (
              <div className="grid gap-4 rounded-2xl border border-stone-200 bg-white p-4">
                <div>
                  <p className="text-sm font-semibold text-stone-950">Customize {activeAvatarPreset.label}</p>
                  <p className="mt-1 text-xs text-stone-600">Change the hairstyle and colors; your preview updates as you choose.</p>
                </div>
                <label className="cf-field">
                  Hair style
                  <select
                    value={avatarCustomization.hairStyle}
                    onChange={(event) => customizeBuiltInAvatar("hairStyle", event.target.value as AvatarHairStyle)}
                    className="cf-input"
                  >
                    {avatarHairStyles.map((style) => <option key={style.value} value={style.value}>{style.label}</option>)}
                  </select>
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <AvatarColorPicker
                    field="skinColor"
                    label="Skin tone"
                    value={avatarCustomization.skinColor}
                    onChange={(value) => customizeBuiltInAvatar("skinColor", value)}
                  />
                  <AvatarColorPicker
                    field="hairColor"
                    label="Hair color"
                    value={avatarCustomization.hairColor}
                    onChange={(value) => customizeBuiltInAvatar("hairColor", value)}
                  />
                  <AvatarColorPicker
                    field="clothingColor"
                    label="Clothing"
                    value={avatarCustomization.clothingColor}
                    onChange={(value) => customizeBuiltInAvatar("clothingColor", value)}
                  />
                  <AvatarColorPicker
                    field="backgroundColor"
                    label="Background"
                    value={avatarCustomization.backgroundColor}
                    onChange={(value) => customizeBuiltInAvatar("backgroundColor", value)}
                  />
                </div>
              </div>
            ) : null}
            {avatarStatus ? <p className="text-xs text-stone-600" role="status">{avatarStatus}</p> : null}
              <p className="text-[11px] leading-5 text-stone-500">Your selected picture is stored in this browser for this profile.</p>
            </div>
          </div>

          {accountProfile ? (
            <form
              className="cf-card-muted mt-4 grid gap-3"
              onSubmit={(event) => {
                event.preventDefault();
                setSavingProfile(true);
                setProfileSaveStatus("");
                const nextProfile = {
                  fullName: profileForm.fullName.trim(),
                  bio: profileForm.bio.trim(),
                  location: profileForm.location.trim(),
                  nearbyEnabled: profileForm.nearbyEnabled,
                  stylePreferences: profileForm.stylePreferences.split(",").map((value) => value.trim()).filter(Boolean)
                };
                void updateAccountProfile(nextProfile)
                  .then(() => {
                    setProfileForm({
                      ...nextProfile,
                      stylePreferences: nextProfile.stylePreferences.join(", ")
                    });
                    setProfileSaveStatus("Your profile settings were saved.");
                  })
                  .catch((nextError) => setProfileSaveStatus(nextError instanceof Error ? nextError.message : "Could not save profile settings."))
                  .finally(() => setSavingProfile(false));
              }}
            >
              <button
                type="button"
                aria-expanded={profileSettingsOpen}
                aria-controls="personal-profile-settings-content"
                onClick={() => setProfileSettingsOpen((open) => !open)}
                className="flex min-h-10 w-full items-center justify-between gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-700"
              >
                <span>
                  <span className="block text-sm font-semibold text-stone-950">Personal profile settings</span>
                  <span className="mt-1 block text-xs leading-5 text-stone-600">These details belong to your account and stay available when your role changes.</span>
                </span>
                <ChevronDown aria-hidden="true" className={`h-5 w-5 shrink-0 text-forest-800 transition-transform ${profileSettingsOpen ? "rotate-180" : ""}`} />
              </button>
              <div id="personal-profile-settings-content" className={profileSettingsOpen ? "grid gap-3" : "hidden"}>
              <label className="cf-field">Display name
                <input required maxLength={120} value={profileForm.fullName} onChange={(event) => setProfileForm((current) => ({ ...current, fullName: event.target.value }))} className="cf-input" />
              </label>
              <label className="cf-field">Bio
                <textarea maxLength={500} rows={3} value={profileForm.bio} onChange={(event) => setProfileForm((current) => ({ ...current, bio: event.target.value }))} className="cf-input" />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="cf-field">Location
                  <input maxLength={120} value={profileForm.location} onChange={(event) => setProfileForm((current) => ({ ...current, location: event.target.value }))} className="cf-input" />
                </label>
                <label className="cf-field">Fit and style preferences
                  <input value={profileForm.stylePreferences} onChange={(event) => setProfileForm((current) => ({ ...current, stylePreferences: event.target.value }))} className="cf-input" placeholder="minimal, tailored" />
                </label>
              </div>
              <label className="flex items-start gap-3 rounded-2xl border border-stone-200 bg-white px-4 py-3 text-sm leading-6 text-stone-700">
                <input type="checkbox" checked={profileForm.nearbyEnabled} onChange={(event) => setProfileForm((current) => ({ ...current, nearbyEnabled: event.target.checked }))} className="mt-1" />
                <span>Include my profile in nearby discovery.</span>
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <button type="submit" disabled={savingProfile || !profileForm.fullName.trim()} className="cf-button-pill cf-button-primary min-h-10 disabled:cursor-wait disabled:opacity-60">
                  {savingProfile ? "Saving…" : "Save profile settings"}
                </button>
                {profileSaveStatus ? <p className="text-sm text-stone-600" role="status">{profileSaveStatus}</p> : null}
              </div>
              </div>
            </form>
          ) : null}

          {error ? <p className="mt-4 text-sm text-rose-600">{error}</p> : null}
        </article>

        <section aria-label="Your activity" className="grid content-start gap-3">
          <button
            type="button"
            aria-expanded={personalStatsOpen}
            aria-controls="personal-activity-links"
            onClick={() => setPersonalStatsOpen((open) => !open)}
            className="flex min-h-12 items-center justify-between gap-3 rounded-2xl border border-white/70 bg-white/85 px-4 text-left shadow-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-700"
          >
            <span className="text-sm font-semibold text-stone-950">Your activity shortcuts</span>
            <ChevronDown aria-hidden="true" className={`h-5 w-5 shrink-0 text-forest-800 transition-transform ${personalStatsOpen ? "rotate-180" : ""}`} />
          </button>
          <div id="personal-activity-links" className={personalStatsOpen ? "grid grid-cols-2 gap-3" : "hidden"}>
          {personalStats.map(({ label, value, icon: Icon, href }) => (
            <Link key={label} href={href} aria-label={`${label}: ${value}`} className="theme-shell group flex min-h-32 flex-col justify-between rounded-[1.5rem] border border-white/70 bg-white/85 p-4 text-left shadow-soft transition duration-200 hover:-translate-y-0.5 hover:border-sage-300 hover:bg-white hover:shadow-soft active:translate-y-0 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-700 focus-visible:ring-offset-2 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-medium uppercase tracking-[0.15em] text-stone-500">{label}</p>
                <Icon className="h-5 w-5 text-forest-700 transition-transform group-hover:scale-110" />
              </div>
              <p className="mt-5 text-2xl font-semibold tracking-tight text-stone-950">{value}</p>
            </Link>
          ))}
          </div>
        </section>
      </div>
      </section>

      <section className="theme-shell rounded-[1.5rem] border border-white/70 bg-white/85 p-5 shadow-soft sm:p-6" aria-labelledby="profile-activity-title">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex items-center gap-3">
            <div>
            <p className="cf-eyebrow">Community</p>
            <h2 id="profile-activity-title" className="cf-title-md mt-2">Your activity</h2>
            </div>
            <button
              type="button"
              aria-label={communityActivityOpen ? "Collapse community activity" : "Expand community activity"}
              aria-expanded={communityActivityOpen}
              aria-controls="community-activity-links"
              onClick={() => setCommunityActivityOpen((open) => !open)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-forest-800 transition hover:bg-sand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-700"
            >
              <ChevronDown aria-hidden="true" className={`h-5 w-5 transition-transform ${communityActivityOpen ? "rotate-180" : ""}`} />
            </button>
          </div>
          <Link href="/feed" className="inline-flex min-h-10 items-center gap-1 rounded-full px-3 text-sm font-semibold text-forest-800 transition hover:bg-sand-50 active:scale-[0.98]">
            Open Community <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div id="community-activity-links" className={communityActivityOpen ? "mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4" : "hidden"}>
          {activityCategories.map(({ label, detail, icon: Icon, href }) => (
            <Link key={label} href={href} className="group flex min-h-[5.5rem] items-center justify-between gap-3 rounded-2xl border border-stone-200/70 bg-sand-50 px-4 py-3 transition duration-200 hover:-translate-y-0.5 hover:border-sage-300 hover:bg-white hover:shadow-sm active:translate-y-0 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-700 focus-visible:ring-offset-2">
              <span className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-forest-800 shadow-sm"><Icon className="h-4 w-4" /></span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-stone-900">{label}</span>
                  <span className="mt-0.5 block truncate text-xs text-stone-500">{detail}</span>
                </span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-forest-700 transition-transform group-hover:translate-x-0.5" />
            </Link>
          ))}
        </div>
      </section>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(18rem,0.72fr)]">
        <section className="theme-shell rounded-[1.5rem] border border-white/70 bg-white/85 p-5 shadow-soft backdrop-blur-xl sm:p-6" aria-labelledby="fit-profiles-title">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="cf-eyebrow">Personal fit</p>
              <h2 id="fit-profiles-title" className="cf-title-md mt-2">Your saved fit profiles</h2>
              <p className="cf-body mt-2">These preferences are yours and help personalize fit recommendations.</p>
            </div>
            <Link href="/styling" className="cf-button-pill cf-button-secondary">
              Manage fit
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {bodyProfiles.length ? (
              bodyProfiles.map((profile) => {
                const selected = profile.id === selectedProfileId;
                return (
                  <article key={profile.id} className="cf-card-muted">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-lg font-semibold tracking-tight text-stone-950">{profile.name}</h3>
                      {selected ? <span className="cf-chip bg-white text-forest-800">Selected</span> : null}
                    </div>
                    <p className="mt-2 text-sm leading-6 text-stone-600">
                      {profile.heightCm} cm · {profile.preferredFit} fit
                    </p>
                    <p className="mt-1 text-sm leading-6 text-stone-600">{profile.stylePreferences.join(" · ")}</p>
                  </article>
                );
              })
            ) : (
              <div className="cf-card-muted border-dashed text-sm leading-6 text-stone-600 md:col-span-2">
                Save a fit profile in Fit & Style to personalize recommendations.
              </div>
            )}
          </div>
        </section>

        <aside className="grid gap-4">
          <section className="theme-shell rounded-[1.5rem] border border-white/70 bg-white/85 p-5 shadow-soft" aria-labelledby="your-community-title">
            <p className="cf-eyebrow">Your community</p>
            <h2 id="your-community-title" className="cf-title-md mt-2">People you follow</h2>
            <div className="cf-card-muted mt-4 flex items-center justify-between gap-3 px-4 py-3">
              <div className="flex items-center gap-3">
                <UsersRound className="h-4 w-4 text-forest-700" />
                <span className="text-sm text-stone-700">Following</span>
              </div>
              <span className="text-sm font-semibold text-stone-950">{followedProfileIds.length.toLocaleString()}</span>
            </div>
            <p className="cf-body mt-3">Your follows are part of your profile. Find more creators, brands, and people in Community.</p>
            <Link href="/feed" className="cf-button-pill cf-button-secondary mt-4 w-full">
              Open Community
              <ArrowRight className="h-4 w-4" />
            </Link>
          </section>

          <section className="theme-shell rounded-[1.5rem] border border-white/70 bg-gradient-to-br from-forest-900 to-sage-800 p-5 text-white shadow-soft">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-white/70">Account status</p>
            <p className="mt-2 text-lg font-semibold">{accountProfile ? "Connected" : "Demo session"}</p>
            <p className="mt-1 text-sm leading-6 text-white/80">{status}</p>
          </section>
        </aside>
      </div>

      {accountAccessMode ? (
        <div
          className="fixed inset-0 z-[9999] grid place-items-center overflow-y-auto overscroll-contain bg-stone-950/65 p-4 backdrop-blur-sm"
          onClick={(event) => {
            if (event.target === event.currentTarget) setAccountAccessMode(null);
          }}
        >
          <div
            ref={accountDialogRef}
            id="account-access"
            role="dialog"
            aria-modal="true"
            aria-labelledby="account-access-title"
            className="my-auto max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-[1.5rem] border border-white/80 bg-white p-5 shadow-shell sm:p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="cf-eyebrow">Personal profile</p>
                <h2 id="account-access-title" className="cf-title-md mt-2">
                  {accountAccessMode === "login" ? "Sign in" : "Create an account"}
                </h2>
                <p className="cf-body mt-2">Connect your account to sync wardrobe and marketplace data with this personal profile.</p>
              </div>
              <button type="button" onClick={() => setAccountAccessMode(null)} className="cf-button-pill cf-button-secondary shrink-0" aria-label="Close account popup">
                Close
              </button>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2 rounded-full bg-sand-100 p-1" aria-label="Choose account action">
              <button
                type="button"
                aria-pressed={accountAccessMode === "login"}
                onClick={() => openAccountAccess("login")}
                className={`cf-button-pill min-h-10 justify-center ${accountAccessMode === "login" ? "cf-button-primary" : "cf-button-secondary"}`}
              >
                Sign in
              </button>
              <button
                type="button"
                aria-pressed={accountAccessMode === "register"}
                onClick={() => openAccountAccess("register")}
                className={`cf-button-pill min-h-10 justify-center ${accountAccessMode === "register" ? "cf-button-primary" : "cf-button-secondary"}`}
              >
                Create an account
              </button>
            </div>

            {accountAccessMode === "login" ? (
              <form
                className="mt-5 grid gap-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  void login(loginForm.email, loginForm.password)
                    .then(() => {
                      setStatus("Signed in to the live platform.");
                      setAccountAccessMode(null);
                    })
                    .catch((nextError) => setAccountAccessFeedback(nextError instanceof Error ? nextError.message : "Could not sign in."));
                }}
              >
                <p className="cf-body mt-2">
                  Review the <Link href="/trust#terms-policies" className="font-semibold text-forest-800 underline underline-offset-4">Terms & Policies</Link> and privacy controls in <Link href="/trust#privacy-center" className="font-semibold text-forest-800 underline underline-offset-4">Trust Center</Link>.
                </p>
                <div className="mt-4">
                  <p className="text-sm font-semibold text-stone-800">Continue with</p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-3">
                    {socialProviders.map((provider) => (
                      <button
                        key={provider.name}
                        type="button"
                        onClick={() => startProviderAuth(provider.provider)}
                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-stone-200 bg-white px-3 text-sm font-semibold text-stone-800 transition hover:border-sage-400 hover:bg-sage-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-700"
                      >
                        <span aria-hidden="true" className={`text-lg font-bold leading-none ${provider.markClass}`}>{provider.mark}</span>
                        <span>{provider.name}</span>
                      </button>
                    ))}
                  </div>
                  {providerAuthStatus ? <p className="mt-3 text-xs leading-5 text-stone-600" role="status">{providerAuthStatus}</p> : null}
                  <div className="my-4 flex items-center gap-3 text-xs text-stone-500" aria-hidden="true">
                    <span className="h-px flex-1 bg-stone-200" />
                    <span>or use email</span>
                    <span className="h-px flex-1 bg-stone-200" />
                  </div>
                </div>
                <div className="mt-4 grid gap-4">
                  <label className="cf-field">
                    Email
                    <input
                      ref={loginEmailInputRef}
                      type="email"
                      autoComplete="email"
                      value={loginForm.email}
                      onChange={(event) => setLoginForm((current) => ({ ...current, email: event.target.value }))}
                      placeholder="name@company.com"
                      className="cf-input"
                    />
                  </label>
                  <label className="cf-field">
                    Password
                    <input
                      type="password"
                      autoComplete="current-password"
                      value={loginForm.password}
                      onChange={(event) => setLoginForm((current) => ({ ...current, password: event.target.value }))}
                      placeholder="Enter your password"
                      className="cf-input"
                    />
                  </label>
                  <button type="submit" className="cf-button cf-button-primary">
                    {loading ? "Loading..." : "Sign in"}
                  </button>
                </div>
                {accountAccessFeedback ? <p className="text-sm text-rose-700" role="status">{accountAccessFeedback}</p> : null}
              </form>
            ) : (
              <form
                className="mt-5 grid gap-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  void register(registerForm.fullName, registerForm.email, registerForm.password)
                    .then(() => {
                      setStatus("Account created and signed in.");
                      setAccountAccessMode(null);
                    })
                    .catch((nextError) => setAccountAccessFeedback(nextError instanceof Error ? nextError.message : "Could not create account."));
                }}
              >
                <p className="cf-body mt-2">
                  Review privacy, security, and AI transparency details in the <Link href="/trust" className="font-semibold text-forest-800 underline underline-offset-4">Trust Center</Link>.
                </p>
                <div className="mt-4">
                  <p className="text-sm font-semibold text-stone-800">Create an account with</p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-3">
                    {socialProviders.map((provider) => (
                      <button
                        key={provider.name}
                        type="button"
                        disabled={!registerConsent.acceptedTerms || !registerConsent.ageConfirmed}
                        onClick={() => startProviderAuth(provider.provider)}
                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-stone-200 bg-white px-3 text-sm font-semibold text-stone-800 transition hover:border-sage-400 hover:bg-sage-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <span aria-hidden="true" className={`text-lg font-bold leading-none ${provider.markClass}`}>{provider.mark}</span>
                        <span>{provider.name}</span>
                      </button>
                    ))}
                  </div>
                  {providerAuthStatus ? <p className="mt-3 text-xs leading-5 text-stone-600" role="status">{providerAuthStatus}</p> : null}
                  <div className="my-4 flex items-center gap-3 text-xs text-stone-500" aria-hidden="true">
                    <span className="h-px flex-1 bg-stone-200" />
                    <span>or use email</span>
                    <span className="h-px flex-1 bg-stone-200" />
                  </div>
                </div>
                <div className="mt-4 grid gap-4">
                  <label className="cf-field">
                    Full name
                    <input
                      ref={registerNameInputRef}
                      autoComplete="name"
                      value={registerForm.fullName}
                      onChange={(event) => setRegisterForm((current) => ({ ...current, fullName: event.target.value }))}
                      placeholder="Jamie Rivera"
                      className="cf-input"
                    />
                  </label>
                  <label className="cf-field">
                    Email
                    <input
                      type="email"
                      autoComplete="email"
                      value={registerForm.email}
                      onChange={(event) => setRegisterForm((current) => ({ ...current, email: event.target.value }))}
                      placeholder="jamie@example.com"
                      className="cf-input"
                    />
                  </label>
                  <label className="cf-field">
                    Password
                    <input
                      type="password"
                      autoComplete="new-password"
                      value={registerForm.password}
                      onChange={(event) => setRegisterForm((current) => ({ ...current, password: event.target.value }))}
                      placeholder="At least 8 characters"
                      className="cf-input"
                    />
                  </label>
                  <ConsentField checked={registerConsent.acceptedTerms} onChange={(checked) => setRegisterConsent((current) => ({ ...current, acceptedTerms: checked }))}>
                    I agree to the <Link href="/trust#terms-policies" className="font-semibold text-forest-800 underline underline-offset-4">Terms & Policies</Link> and understand how my account data is used.
                  </ConsentField>
                  <ConsentField checked={registerConsent.ageConfirmed} onChange={(checked) => setRegisterConsent((current) => ({ ...current, ageConfirmed: checked }))}>
                    I confirm that I am at least 13 years old and can use Circular Finder under the platform age policy.
                  </ConsentField>
                  <ConsentField checked={registerConsent.marketingConsent} onChange={(checked) => setRegisterConsent((current) => ({ ...current, marketingConsent: checked }))}>
                    Send me product, marketplace, and Impact Points™ updates. I can change this later in <Link href="/trust#privacy-center" className="font-semibold text-forest-800 underline underline-offset-4">Privacy Center</Link>.
                  </ConsentField>
                  <button
                    type="submit"
                    disabled={!registerConsent.acceptedTerms || !registerConsent.ageConfirmed}
                    className="cf-button cf-button-secondary text-stone-900"
                  >
                    Create account
                  </button>
                </div>
                {accountAccessFeedback ? <p className="text-sm text-rose-700" role="status">{accountAccessFeedback}</p> : null}
              </form>
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}

function AvatarIllustration({
  avatar,
  customization
}: {
  avatar: (typeof builtInAvatars)[number];
  customization: AvatarCustomization;
}) {
  const hairBackPaths: Record<AvatarHairStyle, string> = {
    crop: "M47 75C43 46 56 26 81 26c26 0 38 19 34 49l-8 18H55z",
    curls: "M47 83C38 67 42 43 56 31c15-13 38-11 51 2 14 13 16 35 7 51l-5 12H52z",
    bob: "M47 73C45 43 59 25 82 25c24 0 37 19 35 48l-4 36H51z",
    long: "M47 73C45 42 59 25 82 25c24 0 37 19 35 48l5 58-16 7-5-41H59l-5 41-16-7z"
  };
  const hairTopPaths: Record<AvatarHairStyle, string> = {
    crop: "M49 68C50 41 61 27 82 27c20 0 31 15 33 39-11-2-17-9-20-18-12 12-26 18-46 20z",
    curls: "M44 65C45 38 59 24 80 24c22 0 37 16 38 42-9-1-15-6-18-13-7 9-16 12-22 8-7 9-20 12-34 4z",
    bob: "M49 66C50 40 62 26 82 26c20 0 32 15 33 40-10-3-16-10-19-19-12 12-26 18-47 19z",
    long: "M49 66C50 40 62 26 82 26c20 0 32 15 33 40-10-3-16-10-19-19-12 12-26 18-47 19z"
  };

  return (
    <svg viewBox="0 0 160 160" role="img" aria-label={`${avatar.label} customized avatar`} className="h-full w-full">
      <circle cx="80" cy="80" r="80" fill={customization.backgroundColor} />
      <path d="M21 160c5-32 27-49 59-49s54 17 59 49" fill={customization.clothingColor} />
      <path d={hairBackPaths[customization.hairStyle]} fill={customization.hairColor} />
      <path d="M70 99h24v23H70z" fill={customization.skinColor} />
      <ellipse cx="82" cy="77" rx="28" ry="34" fill={customization.skinColor} />
      <path d={hairTopPaths[customization.hairStyle]} fill={customization.hairColor} />
      <circle cx="71" cy="77" r="2.3" fill="#30241f" />
      <circle cx="94" cy="77" r="2.3" fill="#30241f" />
      <path d="M70 89c4 4 8 6 13 6s10-2 14-6" fill="none" stroke="#744d3b" strokeLinecap="round" strokeWidth="3" />
    </svg>
  );
}

function AvatarColorPicker({
  field,
  label,
  value,
  onChange
}: {
  field: keyof typeof avatarColorChoices;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const choices = avatarColorChoices[field];
  return (
    <fieldset className="grid gap-2">
      <legend className="text-xs font-semibold text-stone-700">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {choices.map((choice) => {
          const selected = value === choice.value;
          return (
            <button
              key={choice.value}
              type="button"
              onClick={() => onChange(choice.value)}
              aria-label={`${label}: ${choice.label}`}
              aria-pressed={selected}
              title={choice.label}
              className={[
                "flex h-9 w-9 items-center justify-center rounded-full border-2 transition",
                selected ? "border-forest-900 ring-2 ring-forest-200 ring-offset-1" : "border-white shadow-sm"
              ].join(" ")}
              style={{ backgroundColor: choice.value }}
            >
              {selected ? <Check aria-hidden="true" className="h-4 w-4 text-white drop-shadow" /> : null}
            </button>
          );
        })}
      </div>
      <span className="text-[11px] text-stone-500">{choices.find((choice) => choice.value === value)?.label ?? "Custom"}</span>
    </fieldset>
  );
}

async function resizeAvatarImage(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const image = new window.Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("Could not read image."));
      image.src = objectUrl;
    });

    const cropSize = Math.min(image.naturalWidth, image.naturalHeight);
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const context = canvas.getContext("2d");
    if (!context || !cropSize) throw new Error("Could not resize image.");

    context.drawImage(
      image,
      (image.naturalWidth - cropSize) / 2,
      (image.naturalHeight - cropSize) / 2,
      cropSize,
      cropSize,
      0,
      0,
      512,
      512
    );
    return canvas.toDataURL("image/jpeg", 0.84);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function ProfileMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="cf-card-stat">
      <dt className="text-xs uppercase tracking-[0.18em] text-stone-500">{label}</dt>
      <dd className="mt-2 text-base font-semibold tracking-tight text-stone-900">{value}</dd>
    </div>
  );
}

function ConsentField({ checked, onChange, children }: { checked: boolean; onChange: (checked: boolean) => void; children: React.ReactNode }) {
  return (
    <label className="cf-card-muted flex items-start gap-3 px-4 py-3 text-sm leading-6 text-stone-700">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="mt-1" />
      <span>{children}</span>
    </label>
  );
}
