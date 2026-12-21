# Lagadapati-Sai-Nagarjuna-portfolio
An open-source, customizable developer portfolio template featuring an interactive paper-inspired UI, a private admin dashboard, dynamic content management, and responsive design built with Next.js, TypeScript, Tailwind CSS and Supabase.


A single-page Next.js portfolio with eight ticket-style sections and a separate /admin editor. The initial data and AI-generated placeholder portrait are examples. Replace them before sharing. The code is reusable under MIT.

## Local preview

Use Node.js 24. Run these commands in the folder containing package.json.

    npm ci
    npm run dev

Open http://localhost:3000 and http://localhost:3000/admin in the same browser. Without environment variables the development editor saves only to browser storage. Refresh the homepage after saving. Small images work best. Browser storage is limited and this development mode has no login. Local changes do not migrate to Supabase. In production without Supabase the homepage shows sample data and editing is disabled.

## Independent publishing

1. In a fresh Supabase project, enable the email provider. In Authentication → Users, create a confirmed owner account with an email you control and a unique password. Disable public signups. Supabase Auth handles password hashing. Never put a password or hash in portfolio content, environment variables or source code.
2. Copy the owner UUID from Users and substitute it for REPLACE_WITH_OWNER_USER_UUID in schema.sql. Run the script once in this fresh project. The database and uploads check the owner UUID independently of the sign-in form.
3. Copy .env.example to .env.local. Set the Supabase URL and publishable key. For a password-only form, set NEXT_PUBLIC_ADMIN_EMAIL to the owner email only if you are comfortable making that address public in browser code. Leave it blank to type the email at sign-in. Restart development. Sign in at /admin and verify that other accounts cannot publish.
4. Edit your name, caption, photo, availability, email and links. Expand Experience and add one entry per internship. Enter dates such as June 2026 – Present. Clear the visibility checkbox to hide a section. Use Projects to add screenshots, captions, a description, demo URL and repository. Use full https links. Preview and publish. Publishing replaces the complete record. Edit from one tab at a time.
5. All published data including hidden sections is publicly readable. Uploads go straight to public storage, even before publishing. Use only public images and PDFs up to 5 MB each. Removing a reference does not delete its file. Clean up unused files in Storage.
6. Run npm run check and npm run build. Import your own repository in Vercel, set the same public environment variables there and deploy. Each copy needs a separate project and owner.

To customize defaults edit app/data.ts. Layout and styling live in app/portfolio.tsx and app/style.css. The sample artwork comes from public/paper.png. Always replace sample identity data in the source before distributing a customized fork.
