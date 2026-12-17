"""Device, width and route matrix for the CommuCircle mobile QA harness.

Every device here is an *emulated* configuration (Playwright device descriptor or a
custom descriptor). None of them is a physical phone. iPhone/iPad entries run on
Playwright's WebKit build (closest available engine to iOS Safari, not Safari itself);
Android entries run on Chromium with mobile UA + touch; Firefox entries run Gecko at
a phone viewport (Playwright's Firefox has no isMobile/touch emulation).
"""

# id, label, engine, playwright descriptor name or None, overrides
DEVICES = [
    # ---- Android (Chromium, mobile UA, touch) ----
    ("s24-ultra", "Samsung Galaxy S24 Ultra (custom descriptor)", "chromium", "Galaxy S24",
     {"viewport": {"width": 384, "height": 824}, "device_scale_factor": 3.75}),
    ("s24", "Samsung Galaxy S24", "chromium", "Galaxy S24", {}),
    ("a15", "Samsung Galaxy A15 (custom descriptor)", "chromium", "Galaxy A55",
     {"viewport": {"width": 384, "height": 832}, "device_scale_factor": 2.8125}),
    ("a55", "Samsung Galaxy A55", "chromium", "Galaxy A55", {}),
    ("pixel9pro", "Google Pixel 9 Pro", "chromium", "Pixel 9 Pro", {}),
    ("pixel7", "Google Pixel 7", "chromium", "Pixel 7", {}),
    ("pixel7a", "Google Pixel 7a", "chromium", "Pixel 7a", {}),
    ("android-small", "Small Android (Nexus 5, 360x640)", "chromium", "Nexus 5", {}),
    ("android-compact", "Compact Android (Galaxy Z Fold 6 cover screen)", "chromium", "Galaxy Z Fold 6 Cover", {}),
    ("android-tablet", "Android tablet (Galaxy Tab S9)", "chromium", "Galaxy Tab S9", {}),
    # ---- iOS / iPadOS (WebKit, mobile UA, touch) ----
    ("iphone-se", "iPhone SE (3rd gen)", "webkit", "iPhone SE (3rd gen)", {}),
    ("iphone13", "iPhone 13", "webkit", "iPhone 13", {}),
    ("iphone14pro", "iPhone 14 Pro", "webkit", "iPhone 14 Pro", {}),
    ("iphone15", "iPhone 15", "webkit", "iPhone 15", {}),
    ("iphone16pro", "iPhone 16 Pro", "webkit", "iPhone 16 Pro", {}),
    ("iphone16promax", "iPhone 16 Pro Max", "webkit", "iPhone 16 Pro Max", {}),
    ("ipad-mini", "iPad Mini", "webkit", "iPad Mini", {}),
    ("ipad", "iPad (gen 11)", "webkit", "iPad (gen 11)", {}),
    # ---- Firefox (Gecko engine at phone viewport, no mobile UA/touch) ----
    ("firefox-390", "Firefox engine @ 390x844 (viewport only)", "firefox", None,
     {"viewport": {"width": 390, "height": 844}}),
    ("firefox-360", "Firefox engine @ 360x780 (viewport only)", "firefox", None,
     {"viewport": {"width": 360, "height": 780}}),
]

WIDTHS = [320, 360, 375, 390, 393, 412, 430, 480, 540, 768, 820, 1024]

PUBLIC_ROUTES = [
    "/", "/about", "/safety", "/companies", "/universities", "/faq", "/contact",
    "/careers", "/careers/junior-social-media-content-creator",
    "/careers/junior-social-media-content-creator/apply", "/privacy", "/terms",
    "/sign-in", "/sign-up", "/forgot-password", "/reset-password",
    "/share/route", "/mobility-preview", "/maps-lab", "/this-route-does-not-exist",
]

AUTH_ROUTES = [
    "/onboarding", "/onboarding/verify-email", "/onboarding/consents",
    "/onboarding/rider", "/onboarding/driver", "/onboarding/find-seat",
    "/onboarding/share-car", "/onboarding/weekly-schedule", "/onboarding/ready",
    "/pre-launch", "/rides", "/rides/requests",
    "/dashboard", "/join", "/join/profile", "/rider", "/routes", "/routes/new",
    "/schedule", "/setup", "/captain-setup",
    "/admin", "/admin/careers", "/admin/pricing",
] + [f"/join?tab={t}" for t in (
    "find", "my-routes", "chat", "driver", "requests", "schedule", "history", "savings",
    "walking", "need-driver", "wallet", "reviews", "leaderboard", "profile", "settings")
] + [f"/dashboard?tab={t}" for t in ("requests", "riders", "profile")]

# Core set used for the full 20-device matrix (keeps evidence volume sane).
CORE_ROUTES = ["/", "/about", "/safety", "/faq", "/contact", "/careers",
               "/sign-in", "/sign-up", "/forgot-password"]
CORE_AUTH_ROUTES = ["/dashboard", "/join", "/join?tab=find", "/join?tab=chat", "/join?tab=walking",
                    "/join?tab=settings", "/routes", "/routes/new", "/schedule", "/rides"]
