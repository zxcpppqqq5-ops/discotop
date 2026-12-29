# discotopch

сделай мне сайт такой же как https://discord-tracker.com/ только поменяй название на discoTop

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/dc66e858-d983-4c9c-961a-dba84d78dc63).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

### Supabase votes

Apply `supabase/migrations/20261127113200_add_server_dislikes.sql` to the connected Supabase project before deploying. Existing likes are preserved as positive votes; each account can then switch between like, dislike, and no vote.
