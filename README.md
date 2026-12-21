# Lagadapati-Sai-Nagarjuna-portfolio
An open-source, customizable developer portfolio template featuring an interactive paper-inspired UI, a private admin dashboard, dynamic content management, and responsive design built with Next.js, TypeScript, Tailwind CSS and Supabase.


A single-page Next.js portfolio with eight ticket-style sections and a separate /admin editor. The initial data and AI-generated placeholder portrait are examples. Replace them before sharing. The code is reusable under MIT.

## Local preview

Use Node.js 24. Run these commands in the folder containing package.json.

    npm ci
    npm run dev

Open http://localhost:3000 and http://localhost:3000/admin in the same browser. Without environment variables the development editor saves only to browser storage. Refresh the homepage after saving. Small images work best. Browser storage is limited and this development mode has no login. Local changes do not migrate to Supabase. In production without Supabase the homepage shows sample data and editing is disabled.

## Independent publishing

1. Create your own Supabase project. Enable Google sign-in, configure your Google OAuth client with the callback shown in Supabase, and allow your deployed /admin URL under authentication redirects. Allow localhost /admin for local testing if needed.
2. Copy .env.example to .env.local. Set the two public values from your Supabase project. Never use a service role or secret key. Restart development. Sign in once at /admin to register your account. Access stays blocked until the schema is installed.
3. Find your own user UUID in Supabase Authentication. Replace REPLACE_WITH_OWNER_USER_UUID in schema.sql with it. Execute the SQL once in your fresh project. Reload /admin. Test with a second account to verify access is denied.
4. Edit your name, caption, photo, availability, email and links. Expand Experience and add one entry per internship. Enter dates such as June 2026 – Present. Clear the visibility checkbox to hide a section. Use Projects to add screenshots, captions, a description, demo URL and repository. Use full https links. Preview and publish. Publishing replaces the complete record. Edit from one tab at a time.
5. All published data including hidden sections is publicly readable. Uploads go straight to public storage, even before publishing. Use only public images and PDFs up to 5 MB each. Removing a reference does not delete its file. Clean up unused files in Storage.
6. Run npm run check and npm run build. Import your own repository in Vercel, add the same two public variables there, check authentication redirects and deploy. Each copy needs a separate project and owner.

To customize defaults edit app/data.ts. Layout and styling live in app/portfolio.tsx and app/style.css. The sample artwork comes from public/paper.png. Always replace sample identity data in the source before distributing a customized fork.
