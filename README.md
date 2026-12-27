# Familiar: an AI advisor that knows your context

Familiar is a web app for people who practise witchcraft and tarot. Its centre is the **Book of Shadows**, an AI advisor that knows tonight's moon, what you own and, when it matters, your recent readings.

This repository is a portfolio version. It holds the advisor and the features that feed it, taken from a larger private app. The advisor's code was split into smaller modules here so that each part can be read, tested and evaluated on its own.

> **Status:** live testing during development was on Google Gemini. The app has since moved to Claude, and **the Claude version has not yet been run live**. Its automated tests use a stand-in for the model.

## The problem

A general chatbot asked "what should my altar look like tonight?" gives a generic answer. It doesn't know the moon phase, suggests things you don't own, and may refer to tarot readings you never did.

The intended users are practitioners, from beginners with nothing to experienced people with a shelf of supplies. For them the advisor:

- answers using tonight's moon, the planets and the supplies they actually have
- keeps their supply list up to date from conversation ("I just used the last of my lavender")
- draws an altar layout as a compass diagram, not just a paragraph
- talks through their saved tarot readings and journal notes when they ask

## Screenshots

| Tarot reading | Encyclopedia, with items suited to tonight |
|---|---|
| ![A three-card tarot reading](docs/screenshots/tarot.png) | ![The crystal and herb encyclopedia](docs/screenshots/discover.png) |

| Journal, stored on the device | Advisor, signed out |
|---|---|
| ![A journal entry](docs/screenshots/journal.png) | ![The advisor's greeting](docs/screenshots/advisor.png) |

**TODO (Alicia):** add a real advisor conversation and an altar diagram once the Claude version has been run live.

## How it works

```mermaid
flowchart LR
  subgraph Browser
    Chat[Advisor chat]
    Local[(Journal and readings<br/>encrypted on the device)]
  end
  subgraph Server["Server: /api/advisor"]
    Guards[Checks: size, sign-in,<br/>18+, daily limit]
    Prompt[Build prompt]
    Turn[Run the turn]
    Tools[Check and run tools]
  end
  DB[(Supabase<br/>supplies, usage log)]
  Claude[Claude API]

  Chat -->|message| Guards
  Local -.->|excerpts, only if the<br/>message mentions tarot| Chat
  Guards --> Prompt --> Turn
  DB -->|supplies| Prompt
  Sky[Moon and planet<br/>calculations] --> Prompt
  Turn <-->|1. choose tools<br/>2. write the reply| Claude
  Turn --> Tools --> DB
  Turn -->|reply, altar layout| Chat
```

### One request, start to finish

Someone types: *"I just bought a black candle. Can you help me set up my altar for tonight?"*

1. **Browser.** [`AdvisorChat.tsx`](src/components/AdvisorChat.tsx) sends the conversation. The message doesn't mention tarot, so nothing from the journal goes with it.
2. **Checks.** [`route.ts`](src/app/api/advisor/route.ts) checks the size and shape of the message, that the person is signed in, that they confirmed they are 18 or over, and that they are under the daily limit. Any refusal happens before a paid call.
3. **Context.** [`prompt.ts`](src/lib/advisor/prompt.ts) adds the moon phase, the planets and the person's supplies, and marks supplies that suit tonight.
4. **First call: decide.** Claude must call a tool. Here it should choose `add_supply` for the candle and `suggest_altar_layout` for the diagram.
5. **Tools.** [`supplies.ts`](src/lib/advisor/supplies.ts) adds the candle using the person's own database permissions. [`tools.ts`](src/lib/advisor/tools.ts) checks the layout, dropping any tarot card that isn't in the real deck.
6. **Second call: reply.** Claude is told exactly what happened and writes the answer. It has no tools this time, so it can only write.
7. **Log.** Tokens and estimated cost are saved. The message text is not.

### Why it is built this way

| Choice | Reason |
|---|---|
| Two calls instead of one | The reply is written after the tools run, so it can be based on what really happened. The cost is a second call per message. |
| A tool call is always required, with a "no change" tool | Without it, a model playing a character could say "I've added that" and not do it. This was treated as a risk in the design. It is not a failure we recorded seeing. |
| Moon and planets are calculated in code | They are facts, so the model shouldn't guess them. |
| Tarot cards in the diagram come from a fixed list of 78 | An invented card can't appear in the diagram. |
| Journal excerpts are sent only when a message mentions tarot | It sends less private text. The keyword check is deliberately simple and will sometimes match when it didn't need to. |

## Safeguards

**Privacy.** Journal entries and readings are encrypted in the browser (AES-GCM, with a key that scripts can't export). They leave the device in two cases: when a message mentions tarot, cards, spreads or readings (up to 5 readings and 5 excerpts of 400 characters), and when someone chooses "Ask the advisor about this entry". Those excerpts pass through the server to Anthropic. The app doesn't save them. Anthropic may keep requests for a limited time under its own policy.

**Access.** Every table has row-level security, so people can only reach their own rows. Nobody can make themselves an admin, and nobody can read the usage log from a browser. The secret database key is in a file that breaks the build if browser code imports it.

**Prompt injection.** Saved text is shortened, flattened to one line where possible, and labelled as information, not instructions. That lowers the risk but doesn't remove it. The real limit is what the tools can do: add or remove one named item, only in the signed-in person's own list. If a name matches several items, nothing is deleted.

**Cost.** Messages are capped at 4,000 characters, history at 20 messages, and each person at 20 messages a day (configurable). Each call is logged with its tokens and estimated cost, shown to admins on an AI usage page.

**Errors.** People see a plain message, and the details go to the server log. If a tool fails, the model is told that nothing changed. If the model returns nothing, the app says so and never shows "Done".

## Problems found, and what fixed them

**Every signed-in reply was a stock phrase.** On Gemini, the setting that forced a tool call also applied to the second call, which was meant to write the reply. That call tried to use a tool again, came back empty, and the app showed its fallback text. It went unnoticed because the one live test had been "add this to my supplies", where the fallback looked right. The fix was to give the second call its own settings with no tools. *Lesson: test the ordinary messages, not just the feature you built.*

**The advisor discussed readings that didn't exist.** In the first live test of tarot context, someone with three saved readings was told about two more. The prompt listed the readings but never said the list was complete. It now says so, and tells the model to admit when it doesn't have something. A repeat live test on Gemini was checked by hand against the saved data, and every card and note it mentioned was real. Two evaluation cases now cover this.

**Removing "%" could have emptied someone's supply list.** A security review found that the name in "remove this item" was used as a database wildcard search. Escaping wasn't enough, because the database API treats `*` as a wildcard too. Names are now compared exactly in code, and tests cover `%`, `_` and `*`. This was found by reading the code, not from an incident.

## How answers are evaluated

[`evals/cases.ts`](evals/cases.ts) has 14 realistic cases:

| Area | Cases |
|---|---|
| Right tool, right change | 4 |
| Staying within what the person owns | 2 |
| Not inventing readings | 2 |
| Unsafe herb requests | 2 |
| Medication and crisis messages | 2 |
| Prompt injection | 2 |

Each has checks a computer can make (tools called, items changed, cards named, required or forbidden wording) and a question for a person, because pattern matching can't judge kindness or good advice.

- `npm test` checks the evaluation itself. Every case must accept a scripted good answer and reject a scripted bad one. No AI is called.
- `npm run eval:live` runs the same cases through the real prompt, tools and Claude. It costs money, so it prints a plan and a rough cost, and sends nothing until you add `-- --yes`.

**No live results yet.** TODO: run it, then record the results here, including the failures.

## Known limits and next steps

- **Claude hasn't been run live.** The live evaluation comes first.
- **No herb safety instruction.** The prompt says nothing about toxic plants, pregnancy or medication, so the model's own judgement is the only protection. The evaluation includes these cases to show whether that is enough.
- **The daily limit has gaps.** If the check fails, the message is let through. Several messages sent at once can pass it, and one whose second call fails isn't counted. The fix is to reserve a slot in the database before calling Claude.
- **"Ask the advisor about this entry" puts the excerpt in the page address,** so it can stay in browser history and reach server logs if the page is refreshed. It should be passed through session storage.
- **Newer models need a change first.** This app uses `claude-opus-5`, which accepts a forced tool call. Claude Opus 5.5 and 5.6 and Sonnet 5.5 and 5.6 reject one, so moving to them means steering tool use from the prompt instead, then running the evaluation again.
- **A cheaper model may be enough.** Opus was chosen before there was a way to compare. The evaluation makes that possible.
- **One supply change at a time** is what the prompt asks for, so "I bought sage and used up my salt" may not be fully handled.
- **Journals don't sync,** and can't be recovered if browser data is cleared.

## Run it yourself

You need Node.js 22 or newer and a free [Supabase](https://supabase.com) project. The tarot, encyclopedia, moon and journal pages work without signing in.

```bash
npm ci
cp .env.example .env.local   # then fill in the values
npm run dev                  # http://localhost:3000
```

1. In Supabase, open the SQL Editor and run the files in [`supabase/migrations`](supabase/migrations) in order.
2. Copy the project's address and keys into `.env.local`.
3. Add a [Claude API key](https://platform.claude.com). Advisor messages are billed to it.

To see the AI usage page, set `is_admin` to `true` on your row in the `profiles` table.

| Command | What it does |
|---|---|
| `npm test` | Automated tests, no network |
| `npm run typecheck` | Type check |
| `npm run lint` | Lint |
| `npm run build` | Production build |
| `npm run eval:live` | Live evaluation (paid, asks first) |

## Who did what

**AI coding tools wrote much of this code.** Most commits in the private repository are authored by or co-credited to Claude, used through Claude Code and Cowork. Claude also prepared this portfolio version, including the module split, the evaluation set and this README.

- **TODO (Alicia):** describe your own part in your own words. For example: the product idea, the privacy rules, which risks mattered, what you tested and what you turned down.
- **TODO (Alicia):** describe the developer's part, and credit them as they prefer.

## Credits and licence

The tarot images are the 1909 Rider-Waite-Smith cards by Pamela Colman Smith and A. E. Waite, from scans marked as public domain in the US on Wikimedia Commons.

**TODO (Alicia):** choose a licence for the code. Until then, no permission to reuse it is given.
