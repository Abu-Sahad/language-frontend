# English45: frontend

A website that teaches English to Bangla speakers, from zero to C1. The course is a book of 50 chapters in 7 levels. This is the Next.js app; the lessons, the learners and the AI come from the API in the [backend repository](https://github.com/Abu-Sahad/language-backend).

Live: https://english45-ivory.vercel.app

## Run it

You need Node.js 22.13 or newer, and the backend running on port 4000.

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

If the backend is somewhere else, copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_API_URL`. The address is built into the pages, so build again after changing it.

| Command | What it does |
|---|---|
| `npm run dev` | development server |
| `npm run build` | production build |
| `npm run start` | serve the build |
| `npm run lint` | ESLint |

## Where things are

- `src/app/`: the pages. `/levels` is the table of contents, `/chapter/[n]` a chapter, `/session` what to do today, `/review` the spaced revision of words.
- `src/components/`: the parts of the pages. `WordDrill` is the "remember it yourself" exercise, `Session` today's steps, `ChapterMap` the learner's place in the book.
- `src/lib/api.ts`: every call to the API. `src/lib/types.ts`: the shapes it returns.
- `src/lib/judgeWord.ts`: decides whether a typed or spoken word is right.

The interface is in Bangla, with Bangla digits: use `bnNum` from `src/lib/bn.ts`.

There is no lesson text here. To change or add content, edit `src/data/` in the backend, which checks all of it when it starts.

## Deploy

Vercel, project `english45`, with `NEXT_PUBLIC_API_URL` set to the live API. When a change needs both, deploy the backend first and this right after it.
