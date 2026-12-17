import {
  CalendarDays,
  Car,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  EyeOff,
  Footprints,
  Handshake,
  IdCard,
  MapPin,
  MessageCircle,
  Plus,
  Route,
  Search,
  Send,
  UserCheck,
  Users,
} from "lucide-react";

import type { FeatureLandingContent } from "@/components/app/feature-landing";

/**
 * The page each dashboard tool opens on the first time. Tabs listed here show
 * this instead of the small intro card.
 */
export const memberFeatureLandings: Record<string, FeatureLandingContent> = {
  find: {
    icon: Search,
    eyebrow: "Find a ride",
    title: "Someone's already driving your way.",
    body: "Captains here drive the same road every day and have a seat going spare. Tell us where your day starts and ends, and we'll show you who passes by.",
    image: "/images/landing/cc-find-woman.jpg",
    imageAlt: "A commuter waiting by the roadside in the morning",
    badge: {
      icon: UserCheck,
      title: "Look before you ask",
      text: "Car, timings and reviews on every Captain.",
    },
    steps: [
      {
        icon: MapPin,
        title: "Set your route",
        text: "Home and work, or wherever your day actually runs.",
      },
      {
        icon: UserCheck,
        title: "Pick a Captain",
        text: "See their car, when they leave and what riders say.",
      },
      {
        icon: Send,
        title: "Ask for a seat",
        text: "They accept or decline. Nothing is fixed until they say yes.",
      },
    ],
    cta: "Find my seat",
  },
  driver: {
    icon: Car,
    eyebrow: "Share a ride",
    title: "Your empty seats can cover the petrol.",
    body: "You already drive this road. Add your car and your route, and people heading the same way can ask to ride along. You decide who gets in.",
    image: "/images/landing/cc-share-driver.jpg",
    imageAlt: "A driver behind the wheel on a city road",
    badge: {
      icon: CheckCircle2,
      title: "You say yes or no",
      text: "Every seat request waits for your answer.",
    },
    steps: [
      {
        icon: IdCard,
        title: "Tell us who you are",
        text: "CNIC, licence and a clear photo, checked before you go live.",
      },
      {
        icon: Car,
        title: "Add your car",
        text: "Make, model, plate and a couple of photos.",
      },
      {
        icon: Route,
        title: "Set your route and seats",
        text: "When you leave, where you go and how many seats are free.",
      },
    ],
    cta: "Add my car",
  },
  "need-driver": {
    icon: Handshake,
    eyebrow: "Hire a driver",
    title: "Keep your car. Hand over the wheel.",
    body: "If you'd rather not fight traffic every day, post your car, your route and your hours. Drivers who suit your shift can show interest, and you choose who to meet.",
    image: "/images/landing/cc-pg-hire.jpg",
    imageAlt: "A man in a suit opening the door of a dark sedan",
    badge: {
      icon: Handshake,
      title: "Meet first",
      text: "Nothing is agreed until you've met them.",
    },
    steps: [
      {
        icon: Car,
        title: "Your car",
        text: "Make, model, year and whether it's manual or automatic.",
      },
      {
        icon: Clock3,
        title: "Route and hours",
        text: "Where they'll drive you, and on which days.",
      },
      {
        icon: ClipboardCheck,
        title: "What you need",
        text: "Experience, licence type and what you're paying.",
      },
    ],
    cta: "Post my request",
  },
  walking: {
    icon: Footprints,
    eyebrow: "Walking partner",
    title: "That last stretch is better with company.",
    body: "Plenty of us walk the same few hundred metres to a stop or an office gate. Post when you walk, and people on the same stretch can find you.",
    image: "/images/landing/cc-walk-women.jpg",
    imageAlt: "Two women walking together along a footpath",
    badge: {
      icon: EyeOff,
      title: "Go invisible any time",
      text: "Switch it off and nobody sees your walks.",
    },
    steps: [
      {
        icon: Footprints,
        title: "Post your walk",
        text: "Where you meet and what time you set off.",
      },
      {
        icon: Users,
        title: "See who walks it too",
        text: "Matched on your road, your days and your pace.",
      },
      {
        icon: MessageCircle,
        title: "Walk together",
        text: "Ask to join them. They can say no, and so can you.",
      },
    ],
    cta: "Find a walking partner",
  },
  "my-routes": {
    icon: Route,
    eyebrow: "Route builder",
    title: "Draw your commute once. Use it every day.",
    body: "Put in where you start, where you finish and any stops on the way. We match people on your road from this, so the closer it is to real life, the better.",
    image: "/images/landing/cc-real-highway.jpg",
    imageAlt: "A busy city road seen from above",
    badge: {
      icon: Route,
      title: "Drawn on real roads",
      text: "The line follows the streets you take.",
    },
    steps: [
      {
        icon: MapPin,
        title: "Start and finish",
        text: "Search a place or drop a pin on the map.",
      },
      {
        icon: Plus,
        title: "Add stops",
        text: "Spots where a car can actually pull over.",
      },
      {
        icon: CalendarDays,
        title: "Set your days",
        text: "Weekly times for your commute, or a one-off trip.",
      },
    ],
    cta: "Build my route",
  },
};
