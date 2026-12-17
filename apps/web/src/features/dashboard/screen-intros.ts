import {
  Bell,
  CalendarDays,
  Car,
  Footprints,
  History,
  Home,
  MessageCircle,
  PiggyBank,
  Route,
  Search,
  Settings,
  UserRound,
  Users,
} from "lucide-react";

import type { ScreenIntroContent } from "@/components/app/screen-intro";

/** First-visit explainer for each dashboard tab, keyed by tab id. */
export const memberScreenIntros: Record<string, ScreenIntroContent> = {
  home: {
    icon: Home,
    eyebrow: "Your dashboard",
    title: "This is your commute, at a glance.",
    body: "Everything about today's trip starts here. Come back each morning and it'll show what's next.",
    points: [
      "Your next pickup and who's driving",
      "Your saved routes, marked when one runs today",
      "Captains who match your road",
    ],
    cta: "Show me my dashboard",
  },
  find: {
    icon: Search,
    eyebrow: "Find",
    title: "Find a seat, or offer one.",
    body: "Two paths from here. Pick the one that fits how you travel today.",
    points: [
      "Need a seat? See Captains already driving your route",
      "Have a car? Register as a Captain and share your empty seats",
      "Track every seat request you've sent",
    ],
  },
  "my-routes": {
    icon: Route,
    eyebrow: "My routes",
    title: "The roads you travel, saved once.",
    body: "Save your usual routes here so matching works without you searching every day.",
    points: [
      "Build a route with your start, stops and destination",
      "See Captains who drive along it",
      "Edit or add a different route any time",
    ],
  },
  route: {
    icon: Route,
    eyebrow: "Route builder",
    title: "Draw the way you actually go.",
    body: "Pick your start and end on the map, then add the stops where people can join you.",
    points: [
      "Tap the map or search a place to set points",
      "Add stops along the way",
      "Save it and we'll match you on it",
    ],
  },
  chat: {
    icon: MessageCircle,
    eyebrow: "Connect",
    title: "Talk before you ride.",
    body: "Your conversations with Captains and riders live here, so you can sort out timings and the stop.",
    points: [
      "Every chat you've started, in one list",
      "Confirm the pickup point and time",
      "Keep it about the commute, and report anything off",
    ],
  },
  driver: {
    icon: Car,
    eyebrow: "Become a Captain",
    title: "Your empty seats can cover your petrol.",
    body: "A few steps and our team reviews your details. Once approved, riders on your route can find you.",
    points: [
      "Your CNIC and driving licence",
      "Your car's details, number plate and photos",
      "Your fuel average and per-km rate",
    ],
    cta: "Let's start",
  },
  requests: {
    icon: Bell,
    eyebrow: "Requests",
    title: "Every seat request, and every reply.",
    body: "When you ask for a seat, or a Captain makes you an offer, it shows up here.",
    points: [
      "See which requests are pending or accepted",
      "Review fare offers from Captains",
      "Open a request for the full details",
    ],
  },
  schedule: {
    icon: CalendarDays,
    eyebrow: "Schedule",
    title: "Tell us when you travel.",
    body: "Your days and times are what make a match work. Set them once, change them whenever.",
    points: [
      "Pick the days you go to work or class",
      "Set when you leave and when you come back",
      "Build a route for each schedule",
    ],
  },
  history: {
    icon: History,
    eyebrow: "History",
    title: "Your past rides, kept for you.",
    body: "Each completed ride is listed here with who drove and where you were picked up.",
    points: [
      "Look back at who you've ridden with",
      "Find a Captain you'd like to ride with again",
    ],
  },
  savings: {
    icon: PiggyBank,
    eyebrow: "Amount saved",
    title: "See what sharing saves you.",
    body: "A simple calculator for what your commute costs alone versus shared.",
    points: [
      "Enter your distance and fuel cost",
      "Compare driving alone with sharing",
      "An estimate only, your real costs may differ",
    ],
  },
  walking: {
    icon: Footprints,
    eyebrow: "Walking partner",
    title: "Nobody has to walk that stretch alone.",
    body: "Find someone who walks the same part of your route, at the same time.",
    points: [
      "Set where you start walking and when",
      "Choose your pace and how far you'll walk",
      "Hide yourself from matches whenever you like",
    ],
  },
  "need-driver": {
    icon: Users,
    eyebrow: "Hire a driver",
    title: "Your car, someone else at the wheel.",
    body: "Describe what you need and we'll introduce checked drivers as they join. This is in early access.",
    points: [
      "Your car, route and shift times",
      "How you'd like to pay, and your budget",
      "The licence and experience you want",
    ],
  },
  profile: {
    icon: UserRound,
    eyebrow: "Profile",
    title: "This is how others see you.",
    body: "A clear photo and real details help people say yes to riding with you.",
    points: [
      "Update your photo and name",
      "Keep your work details current",
      "Your CNIC is never shown to other members",
    ],
  },
  settings: {
    icon: Settings,
    eyebrow: "Settings",
    title: "Your account, your way.",
    body: "Notifications, preferences and account options are all here.",
    points: [
      "Choose what you're notified about",
      "Manage your account and sign out",
    ],
  },
};
