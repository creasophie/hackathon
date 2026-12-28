/**
 * The privacy statement, in the words used on the join form. The three bracketed items are filled in
 * by the organisers: set PRIVACY_ORGANISATION, PRIVACY_CONTACT and PRIVACY_RETENTION in the environment.
 * Until then the placeholders stay visible on purpose, so nobody publishes the page by accident.
 */
export const privacyFacts = {
  organisation: process.env.PRIVACY_ORGANISATION || "World Peace Goes Public core team",
  contact: process.env.PRIVACY_CONTACT || "info@worldpeacegoespublic.com",
  retention: process.env.PRIVACY_RETENTION || "Two years after your last contact with us.",
};

export const PRIVACY_SHORT = [
  "Your expertise is shared on the platform, so people can find the right skills in the room.",
  "Your name is yours to share. You choose below whether it is shown. If you stay anonymous, your expertise still counts.",
  "Your ideas are edited and combined into the work of the hackathon. They are not linked to your name, unless you ask us to credit you.",
  "We never sell your information or pass it on. We use it only to organise World Peace Goes Public.",
];

export const PRIVACY_SECTIONS: { title: string; body: string }[] = [
  { title: "What we ask for", body: "Your name, your email address, a few lines about you, your fields of expertise and anything else you choose to share." },
  { title: "What is shown on the platform", body: "Your fields of expertise, so people can find the right skills. Your name only if you choose to be shown. Your email address is never shown." },
  { title: "What happens to your ideas", body: "Ideas are edited and combined into the work of the hackathon. They are not linked to your name, unless you ask us to credit you." },
  { title: "What we never do", body: "We never sell your information, rent it out or pass it on to advertisers or other third parties." },
  { title: "What we make together", body: "All products developed at the hackathon fall under an open source licence." },
  { title: "Your choices", body: "Choose to appear with your name or with your expertise only. You can change your mind, ask to see what we hold, or ask us to delete it, at any time." },
];
