# The server that writes the read (optional, and off)

**The public site does not use this.** It writes reads from its own standard notes,
which cost nothing. Everything below is only for turning on AI-written reads, and
**you would pay for every visitor's**.

One small Cloudflare Worker. It exists to keep your Claude API key private: a key
placed in the app itself could be copied by any visitor.

## Set it up (about 15 minutes, once)

1. **Get a Claude API key** at https://platform.claude.com. Add a little credit and
   set a monthly spending limit there, so a surprise can't become a large bill.
2. **Make a free Cloudflare account** at https://dash.cloudflare.com/sign-up.
3. In `wrangler.jsonc`, replace `YOUR-GITHUB-NAME` with your GitHub name, so only
   your site can ask for reads.
4. In a terminal, from this `server` folder:

   ```bash
   npx wrangler login
   npx wrangler secret put ANTHROPIC_API_KEY   # paste the key when asked
   npx wrangler deploy
   ```

   The last command prints an address like
   `https://design-friend-read.your-name.workers.dev`.
5. On GitHub, open your repository's **Settings > Secrets and variables > Actions >
   Variables**. Add one called `READ_URL` with that address. Then, in
   `.github/workflows/deploy.yml`, add these two lines under `run: npm run build`,
   lined up with `run`, and deploy again:

   ```yaml
        env:
          VITE_READ_URL: ${{ vars.READ_URL }}
   ```

Until step 5 is done, the app still works and uses its standard notes.

## What it does

- Accepts requests only from the sites in `ALLOWED_ORIGINS`, at most 5 a minute
  from one visitor.
- Takes swipes, circled items and short notes, and works out the facts itself.
  Nobody can use it to ask Claude about something else.
- Checks the answer (length, tone, quotes) and asks once more if it fails.
- Stores nothing, and never logs notes or answers.

An origin check stops other websites, not a determined person with a script. The
rate limit and your spending limit are what cap the cost.

## Change the model or the tone

The model is `MODEL` in `wrangler.jsonc`. The tone rules are in
`src/lib/editor.js`; run `npm run test:run` and deploy again after editing them.
