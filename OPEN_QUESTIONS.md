# Open questions

Decisions that still need input from the organisers or the community. Source: the working conversation
between the organisers (December 2026, "wpgp-gesprek Martha"), plus questions that came up while building.
Nothing below has been built as if it were decided.

## Event format

1. **Date and time.** The conversation works with an afternoon (13:00–17:00). The platform still shows the
   `date` key decision as "Mid-January 2027 (to be decided)". Who confirms the date, and when?
2. **Capacity.** The conversation assumes about fifty invited people in groups of four or five, while the
   `capacity` key decision still says "300–800". Update the key decision once decided.
3. **Venue.** The conversation names De Waag (Waag Society, Amsterdam). The production database still has
   "De Beurs" as the proposed venue. An organiser can add De Waag on `/venue`, mark it preferred, and update
   the `venue` key decision on `/decide`. This has deliberately not been changed in production by the build.
4. **Group forming.** How are groups formed on the day: by theme, by a mix of disciplines, by choice? Should
   every group have at least one person with AI experience and a laptop with an AI subscription? Groups now
   show their mix of fields, and hackathon teams get a gentle hint when nobody brings Technology & AI; nothing
   is enforced.
5. **Group rotation.** Do people stay in one group, or rotate between groups and subthemes? (Exploratory.)
6. **The interactive introduction** (a circle where people step forward when a question applies to them):
   should the platform support it live, e.g. by showing the community map on the big screen, filtered per question?
   For now `/programme#circle` collects question suggestions from the community.
6a. **Day format.** `/programme#format` shows a draft day (13:00–17:00) based on the conversation, editable
   by stewards, with comments for additions. Which parts are confirmed?

## Selection, jury and prizes (exploratory)

7. **Jury or vote.** Is there a jury, a vote by participants, both, or neither? Who sits on a jury?
8. **Prize money.** Is there a prize, how large, and who funds it? The "Prize ideas" page collects ideas only.

## Funding (exploratory)

9. **Personal contribution.** A contribution from every participant (around €100 was mentioned): yes or no,
   and for what?
10. **Community fund.** A shared fund (in the spirit of a bread fund), a blockchain-based structure, or
    financial tokens linked to peace initiatives? None of this is implemented: no wallets, deposits, tokens
    or smart contracts. The organisers agreed to work this out with Jasper for a next meeting.
11. **Legal entity.** Who receives and accounts for money if it is ever collected? (See the `organisation`
    key decision.)

## Growth and access

12. **Who may invite?** Decided for now: every member can invite three people with personal, single-use
    links (`MEMBER_INVITE_QUOTA` in `src/lib/invitations.ts`); stewards and admins without limit, and only
    they can pre-select roles or make multi-use links. Is three the right number?
13. **Public visibility.** Visitors who are not signed in can see the community map, themes and experts (as
    before). Should parts of this become members-only?
14. **International / multi-city.** A yearly, worldwide or simultaneous multi-city edition was discussed. Not
    built; the data model does not assume a single event beyond the existing key decisions.
15. **Language.** The interface is English. If a Dutch (or other) version is wanted, copy needs to move out of
    the components into message files; the structure (taxonomy, editable content blocks) already allows it.

## AI in the Lab

16. **AI provider and cost.** The Lab works without an API key (groups paste a prompt into their own AI). To
    let the platform call Claude directly, set `ANTHROPIC_API_KEY` (and optionally `LAB_AI_MODEL`). Who pays
    for usage, and is there a budget?
17. **Recordings and transcription.** Uploading audio and transcribing on the platform needs storage (e.g.
    Vercel Blob) and a transcription engine, plus consent and retention rules for recordings. Until decided,
    groups add a transcript as text. Who keeps recordings, for how long?
18. **Privacy of transcripts.** Conversations are readable by everyone who can open the platform. Should a
    transcript be visible only to its group and the organisers?
19. **Full AI-assisted solution generation** beyond summaries and directions (e.g. generating prototypes) is
    exploratory and not built.

## Design

20. **Geneva typeface.** Geneva is an Apple system font: it is used where installed (macOS/iOS) and falls
    back to similar humanist sans-serifs elsewhere. If the exact face must appear everywhere, a licensed web
    font is needed. The organisers also mentioned collecting "clean contemporary art" references and a
    Playground-like style: those references are not in the repository yet.
21. **Dark mode.** The new identity is light. A dark theme can be added on the same tokens if wanted.
22. **Art collection.** The curated artworks (Nicolas Bets, JVDE) now appear less prominently. Keep, reduce,
    or replace with new work?
