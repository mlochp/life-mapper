# Life Mapper (prototype)

Static site: plain HTML, CSS and JavaScript. No build step.

## Test locally
Open `index.html` in a browser, or run `python3 -m http.server` in this folder and visit http://localhost:8000.

## Test on GitHub
1. Create a repo and upload everything in this folder (keep the `css/` and `js/` folders).
2. Settings > Pages > Deploy from a branch > `main` / root > Save.
3. Visit `https://<your-username>.github.io/<repo-name>/`.

## Login link
Edit `js/config.js`:
```js
window.LIFE_MAPPER_CONFIG = { LOGIN_REDIRECT: "dashboard.html" };
```
Use any relative path to a file in the repo (e.g. `"app/home.html"`). Keep it relative so it works on both localhost and GitHub Pages project URLs.

## Notes
- Login is a **mock**: any non-empty username and password works. Dashboard pages redirect to login if you haven't "signed in" this session. This is not real security; add a backend before using real data.
- All sample content is in `js/data.js`.
