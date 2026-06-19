# El-Rico-Piura

This is a [Next.js](https://nextjs.org) project bootstrapped with [v0](https://v0.app).

## Built with v0

This repository is linked to a [v0](https://v0.app) project. You can continue developing by visiting the link below -- start new chats to make changes, and v0 will push commits directly to this repo. Every merge to `main` will automatically deploy.

[Continue working on v0 →](https://v0.app/chat/projects/prj_lxogUHMJWyjQ8qNJAizn5qo7CkQj)

## Getting Started

Create a local environment file from the example and fill it with the values
from your Supabase project settings:

```bash
cp .env.example .env.local
```

Required variables:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

In Vercel/v0, make sure those exact `NEXT_PUBLIC_*` variables are present in
the project environment. The code also accepts the older
`NEXT_PUBLIC_SUPABASE_ANON_KEY` name. Supabase now commonly labels new browser
keys as publishable keys. Server-only aliases such as `SUPABASE_URL` do not
reach client components in the browser.

If you add a service role key for backend tasks, keep it server-only:

```bash
SUPABASE_SERVICE_ROLE_KEY=
```

Never use `NEXT_PUBLIC_` for the service role key.

Install dependencies and run the development server with pnpm:

```bash
corepack enable
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

## Learn More

To learn more, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.
- [v0 Documentation](https://v0.app/docs) - learn about v0 and how to use it.

<a href="https://v0.app/chat/api/kiro/clone/Yamcom5/El-Rico-Piura" alt="Open in Kiro"><img src="https://pdgvvgmkdvyeydso.public.blob.vercel-storage.com/open%20in%20kiro.svg?sanitize=true" /></a>
