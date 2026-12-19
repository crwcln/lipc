# Long Island Pickleball Center website

The site for longislandpickleballcenter.com. Court booking stays on CourtReserve; this site explains everything around it and collects lesson, junior, seasonal and contact requests.

## Updating the site (no code)

1. Go to **https://app.pagescms.org** and sign in with GitHub.
2. Open the `lipc` repository.
3. Pick what you want to change in the left menu:
   - **Announcements**: the yellow bar at the top of every page. Give each one a *Show from* and *Hide after* date. It disappears by itself after the end date, so old promos never get left up.
   - **Hours & contact**: hours, peak hours, phone numbers, email, address, social links, homepage photo.
   - **Lesson prices**: lesson packages and prices.
   - **Coaches**: add, remove or reorder coaches, swap photos, edit bios.
   - **Junior program**: season, weekly session times, elite team roster, summer camp status.
   - **Booking & courts**: booking steps, court list, policies, seasonal court details.
   - **FAQ**: questions and answers on the Visit page.
4. Click **Save**. The live site updates in about a minute.

You can't break the layout from there. Only the words, numbers, dates and photos are editable.

## Things to check before launch

- [ ] **Confirm the front-desk phone number.** The old site listed 914-266-0377 as both "General" and "Front Desk", and 516-916-3965 as "Front Desk" too. The new site uses 914-266-0377. Change it under *Hours & contact* if that's wrong.
- [ ] **Junior levels.** The old junior flyer said "all levels welcome", but the junior page said beginner to advanced beginner. The new site says beginner to advanced beginner, with a form option to ask about advanced training. Adjust under *Junior program*.
- [ ] **Court rates.** These aren't listed anywhere (the site sends people to CourtReserve for the live price). If you want them shown, add them to the FAQ or ask for a rates table.

## One-time setup (moving off Squarespace)

Do these in order.

1. **Netlify (hosting, free).** Sign up at netlify.com → *Add new site* → *Import an existing project* → GitHub → pick `lipc`. The build settings are picked up automatically from `netlify.toml`. Deploy.
2. **Form emails.** In Netlify: *Site configuration → Notifications → Emails and webhooks → Form submission notifications → Add notification → Email*, and enter 2024lipc@gmail.com. Do this once, for "any form". Submissions also appear under the *Forms* tab. (Free plan: 100 submissions a month.)
3. **Save the photos. Do this BEFORE cancelling Squarespace.** The photos currently load from Squarespace's servers and will vanish when the subscription ends. On GitHub, open the repo → **Actions** tab → **Save images from Squarespace** → **Run workflow**. It copies every photo into the repo and updates the site to use the copies.
4. **Pages CMS.** Sign in at app.pagescms.org with GitHub and open the repo (step above). Anyone else who should edit the site needs a GitHub account added as a collaborator on the repo.
5. **Domain.** In Netlify: *Domain management → Add a domain* → `longislandpickleballcenter.com`, then follow Netlify's DNS instructions at wherever the domain is registered (if it was bought through Squarespace, you change the DNS records in Squarespace's *Domains* panel). Guide: https://docs.netlify.com/domains-https/custom-domains/
6. **Cancel Squarespace** only after the new site loads on the real domain and step 3 is done.

Old Squarespace addresses (like `/new-page-1` or `/private-lessons`) redirect to the new pages automatically (`src/_redirects`).

## For developers

```bash
npm install
npm start          # local dev server at http://localhost:8080
npm run build      # outputs to _site/
PREVIEW=1 npm run build   # flat build with relative links (book.html), for static previews
```

- **Content:** `src/_data/*.yml` (this is what Pages CMS edits; `.pages.yml` defines the admin forms). Keep the two in sync when adding a field.
- **Templates:** `src/_includes/base.njk` (head, header, footer, announcement bar) and `src/*.njk` (one per page).
- **Styles/script:** `src/assets/css/site.css`, `src/assets/js/site.js` (mobile nav, open-now badge, announcement date checks, form submission to Netlify Forms).
- **Announcements expire twice over:** the build drops ones past their end date, and `site.js` hides any whose dates are out of range in New York time, so they disappear on time even without a rebuild.
