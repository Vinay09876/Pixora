# Pixora

**AI image, video & clip studio.**
Generate images, create videos and clip long-form content into shareable highlights, all from one AI-powered workspace.

🔗 **Live:** https://pixora.vinaycode.com
*(Hosted on a free plan, so the first load may take up to a minute.)*

> Status: Early access. All three tools are in active development.

## Features

### AI Image Generator
Turn a written idea into visuals: choose styles and aspect ratios, generate variations side by side, and download in high resolution.

### AI Video Generator
Short AI-generated videos from a text prompt, with control over duration and framing, exported for social and web.

### AI Video Clipper
Upload long-form content (podcasts, streams, webinars) and get short, shareable highlights: automatic highlight detection, vertical-ready clips, and trimming before export.

### Platform
- **Accounts:** register and log in, with a personal dashboard
- **One credit balance** for images, videos and clips; every generation shows its cost before it runs
- **Generation history:** prompts, settings and outputs saved to revisit or download later
- Terms of Service, Privacy Policy and Acceptable Use pages

## Tech stack

- [Next.js](https://nextjs.org/) with TypeScript
- [Tailwind CSS](https://tailwindcss.com/)
- [Prisma](https://www.prisma.io/) ORM with PostgreSQL ([Supabase](https://supabase.com/))
- Docker (a `Dockerfile` is included)
- GitHub Actions workflows
- Deployed on [Render](https://render.com/)

## Run locally

1. Clone and install:

   ```bash
   git clone https://github.com/Vinay09876/Pixora.git
   cd Pixora
   npm install
   ```

2. Copy `.env.example` to `.env` and fill in the values.
3. Generate the Prisma client and apply the schema to your database (see the `prisma/` folder):

   ```bash
   npx prisma generate
   ```

4. Start the dev server:

   ```bash
   npm run dev
   ```

5. Open http://localhost:3000

## Author

**Vinay Ippakayala**
[Portfolio](https://ai-portfolio-psi-black.vercel.app) · [GitHub](https://github.com/Vinay09876) · [LinkedIn](https://www.linkedin.com/in/vinayippakayala)
