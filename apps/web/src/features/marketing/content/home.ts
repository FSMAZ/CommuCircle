export const homeCopy = {
  hero: {
    title: "The safest way to share your daily commute.",
    description:
      "Ride with people from your company or campus, on the same roads, at the same hour, with trust built in before the engine starts.",
  },
  problem: {
    eyebrow: "The quiet fear",
    title: "You shouldn’t have to brave a stranger to share a seat.",
    description:
      "Every morning, millions of empty passenger seats pass the same gates. And still, most of us drive alone, not because we love traffic, but because trust feels too expensive to risk.",
    points: [
      {
        title: "A marketplace is not a neighborhood",
        body: "When anyone can request a ride, you inherit anyone’s risk. Availability is not the same as belonging.",
      },
      {
        title: "One trip, zero context",
        body: "A person you’ll never see again asks for your route, your time, your calm. That is a heavy ask for a Tuesday morning.",
      },
      {
        title: "Noise where you need quiet",
        body: "Surge language and stranger chat don’t make you feel safer. They make you feel hurried.",
      },
    ],
  },
  solution: {
    eyebrow: "A different promise",
    title: "A circle of people who already share your road.",
    description:
      "CommuCircle is for colleagues and classmates with overlapping daily routes. We don’t start with a map pin. We start with who you already belong to.",
    pull:
      "Trust is the product. Community is the product. The ride is simply how you arrive.",
  },
  steps: [
    {
      step: "01",
      title: "Enter through your door",
      body: "Join with your company or university circle. Membership means something before anyone offers a seat.",
    },
    {
      step: "02",
      title: "Find your rhythm",
      body: "Share the commute you already take, the exit, the hour, the familiar stretch of road.",
    },
    {
      step: "03",
      title: "Travel with faces you can place",
      body: "Confirm, meet, and ride with clear identities and accountability that lives inside your circle.",
    },
  ],
  trust: {
    eyebrow: "Emotional safety",
    title: "Safety you can feel before you buckle in.",
    description:
      "We design for the moment your hand hesitates on the door handle, and remove that hesitation with clarity, not slogans.",
    points: [
      {
        title: "Verified circles",
        body: "Access is tied to real workplaces and campuses, not anonymous open lists.",
      },
      {
        title: "Repeated routes",
        body: "Familiar patterns beat one-off roulette. Same roads. Same rhythm. Growing recognition.",
      },
      {
        title: "Human accountability",
        body: "Ratings and reporting that matter because you’ll see these people again.",
      },
      {
        title: "Calm product craft",
        body: "No pressure theater. Clear choices. Time to decide without a countdown clock.",
      },
    ],
  },
  stats: [
    { value: 1, suffix: "", label: "Seat filled can spare one lonely drive" },
    { value: 2, suffix: "×", label: "Eyes on the road when you ride together" },
    { value: 100, suffix: "%", label: "Focus on trust before the trip begins" },
  ],
  audiences: [
    {
      title: "For companies",
      body: "A commute benefit people actually use, fewer solo cars at the gate, more colleagues arriving as humans.",
      href: "/companies",
      label: "Explore for workplaces",
    },
    {
      title: "For universities",
      body: "Safer student mobility between home, campus, and internship corridors, with an institution behind the circle.",
      href: "/universities",
      label: "Explore for campuses",
    },
  ],
  voices: [
    {
      quote:
        "I stopped calculating risk in the parking lot. Same badge. Same exit. Same quiet drive.",
      name: "Amina R.",
      role: "Product designer · early circle",
    },
    {
      quote:
        "It feels like the carpool your parents talked about, just built for people who share a building.",
      name: "Daniel K.",
      role: "Operations lead · early circle",
    },
    {
      quote:
        "Late campus runs stopped feeling lonely. I knew who was picking me up, and why we both belonged there.",
      name: "Sofia M.",
      role: "Graduate student · early circle",
    },
  ],
  faqs: [
    {
      q: "Is this another taxi app?",
      a: "No. CommuCircle is for people who already share a workplace or campus and a daily route. We organize trust first, then the ride.",
    },
    {
      q: "Who gets in?",
      a: "Members join through verified company or university circles. Anonymous open-market matching is not our model.",
    },
    {
      q: "What makes it feel safer?",
      a: "Circle-level verification, clear identities, route familiarity, and accountability among people who share a real institution.",
    },
    {
      q: "When can I join?",
      a: "We’re opening circles carefully. Reach out if your workplace or campus wants to be among the first.",
    },
  ],
} as const;
