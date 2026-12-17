import { Home, Inbox, UserRound, Users } from "lucide-react";

import type { ScreenIntroContent } from "@/components/app/screen-intro";

/** First-visit explainer for each Captain dashboard tab. */
export const captainScreenIntros: Record<string, ScreenIntroContent> = {
  home: {
    icon: Home,
    eyebrow: "Captain home",
    title: "Your drive, and the seats in it.",
    body: "Today's route is shown on the map. Start the trip when you leave, and riders can follow along.",
    points: [
      "Start, pause and finish today's trip",
      "See new seat requests as they come in",
      "Edit your route and stops any time",
    ],
    cta: "Show me my drive",
  },
  requests: {
    icon: Inbox,
    eyebrow: "Requests",
    title: "People asking for a seat.",
    body: "Each request shows who's asking and where they'd join. You decide, and nothing is fixed until you accept.",
    points: [
      "Look at the profile before you accept",
      "Accept or decline, no reason needed",
      "Accepted riders move to Seats",
    ],
  },
  riders: {
    icon: Users,
    eyebrow: "Seats",
    title: "Who's riding with you.",
    body: "Your accepted riders, their stops and a quick way to message them.",
    points: [
      "See each rider's pickup stop",
      "Message a rider about timing",
      "Keep an eye on how many seats are left",
    ],
  },
  profile: {
    icon: UserRound,
    eyebrow: "Profile",
    title: "What riders see before they ask.",
    body: "A clear photo, your car and your plate help riders recognise you at the stop.",
    points: [
      "Keep your car details and photos current",
      "Your CNIC is never shown to riders",
    ],
  },
};
