# Vanakkam 27

The guest website for Code. Create. Connect. '27 at Rajalakshmi Engineering College, Chennai: a welcome page, digital passes for guests and volunteers, a page about the people with a small game for each of them, the volunteer rota, a hostel guide and a campus map in 3D and flat. It builds to one HTML file that makes no network requests.

## Checking in

Every pass is locked with its owner's code. The code arrives as a QR code or a link (`#/in/CODE`); the page takes it out of the address straight away, checks in that one person, and a wall of switches turns over to spell the guest's name.

There is no server, so the lock has to be real:

- Each code has 50 random bits. PBKDF2 (SHA-512, 300,000 rounds) stretches it into an AES-256-GCM key and a label. The label finds the lock, the key opens it.
- Names, photos, introductions, contacts, rooms, the day plan and the rota exist in this repository only in encrypted form (`src/data/vault.json`).
- A code opens its owner's pass, plus what everyone who has checked in shares: the people, the volunteers' tags, the plan and the contacts.
- The page's content security policy blocks every outside connection.

What it does not do: it cannot tell the office who has checked in, it cannot stop someone passing on their own code, and a code that is replaced still opens the older file kept in the git history. A running clock beside the pass shows that it is live and not a screenshot. The pass is a keepsake, not an ID card.

## Building

    npm install
    npm run build                                 # dist/index.html, one file that opens offline
    npm run pages                                 # docs/, the hosted copy

    node tools/seal.mjs ../private                # lock everyone again after a change
    node tools/seal.mjs ../private --new ID       # new code for one person
    node tools/check.mjs ../private               # make sure nothing private can be read here

`private/` sits outside the repository: `people.json`, `codes.json` and `photos/<id>.webp` (520 x 650, background removed). Public words are in `src/data/programme.ts`, `src/data/places.ts` and `src/data/rules.ts`. Aadhi, the college's blackbuck, is modelled in `tools/aadhi.py` and drawn as black dots; he also answers questions in `src/lib/talk.ts`, by rules, with nothing sent anywhere. Portraits for the leaders go in `src/assets/leaders/`. Hostel rooms are written only in their owner's lock and in a list the desk code opens. People who run a programme are in `people.json` under `leads`: each gets a code for the page in `src/pages/Programme.tsx`, and their names are never written to the site.

Add `?at=2027-01-04T12:40` to the address to see the site as it will look at that moment in Chennai.

## Credits

Ink, opening and scroll sections adapted from "Molten Ink"; first page from "Point Bust"; switch field and unfolding rows from "Switchboard Folio", all by Kedhareswer Naidu, MIT (see `licences/`). Campus model from [REC Campus 3D](https://github.com/Naeha-S/rec-3d), MIT; map data © OpenStreetMap contributors, ODbL. Typefaces: Anek (Ek Type) and Kalam (Indian Type Foundry), SIL Open Font License.
