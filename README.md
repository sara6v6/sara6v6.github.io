# Xiala Dilimulati — Research & Design Portfolio

A static, Apple-inspired academic portfolio for research projects, interactive media works, educational technology projects, awards, certificates, papers, videos, and code.

The site uses only HTML, CSS, and JavaScript. It is ready to deploy directly from the root of a GitHub Pages repository.

## Preview locally

You can open `index.html` directly in a browser. For a more accurate local preview, run a simple local server from the repository folder:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## File structure

```text
.
├── index.html
├── style.css
├── script.js
├── assets/
│   ├── images/        # Public, privacy-safe images
│   ├── thumbnails/    # Public project and video thumbnails
│   ├── certificates/  # Redacted public certificates only
│   └── pdf/           # Public CV, portfolio, and paper PDFs
├── projects/          # Optional future project detail pages
└── data/              # Optional future structured project data
```

## Adding public materials later

Only add files that are ready for public release:

- Put general project images in `assets/images/`.
- Put optimized project or video preview images in `assets/thumbnails/`.
- Put **redacted public versions only** in `assets/certificates/`.
- Put the public CV, portfolio, papers, and other PDFs in `assets/pdf/`.
- Put future individual project HTML pages in `projects/`.
- Replace the relevant placeholder buttons in `index.html` with links to the new files or pages.

Example:

```html
<a href="assets/pdf/xiala-dilimulati-cv.pdf">View CV</a>
```

Use lowercase, descriptive file names with hyphens. Optimize images and PDFs before publishing so the site remains fast.

## Privacy checklist

Before committing any public asset, confirm that it does **not** contain:

- Private original certificates
- Unredacted score reports
- ID numbers
- Addresses
- Birth dates
- QR codes
- Appointment numbers
- Personal photos not intended for public use

Certificate numbers and personal identifiers should be partially redacted. Keep original documents outside this public repository and provide them privately only when requested.

## Deploy with GitHub Pages

For a repository named `sara6v6.github.io`, GitHub Pages publishes the root of the default branch automatically. In the repository settings, confirm that **Settings → Pages → Build and deployment** is set to deploy from the `main` branch and `/ (root)`.

## GitHub Desktop workflow

If this folder is already your local `sara6v6.github.io` checkout:

1. Open GitHub Desktop and add it with **File → Add Local Repository**.
2. Review the changed files in the left sidebar.
3. Enter a summary such as `Create first portfolio website`.
4. Select **Commit to main**.
5. Select **Push origin**.
6. After GitHub Pages finishes deploying, open `https://sara6v6.github.io`.

If this folder is not yet a Git repository, first use **File → Clone Repository** in GitHub Desktop to clone `sara6v6/sara6v6.github.io`, then move these site files into the cloned repository root and follow the commit steps above.

## Design and accessibility

- Responsive desktop and mobile layouts
- System font stack with no external font requests
- Subtle scroll reveals with reduced-motion support
- Semantic sections and accessible navigation
- No tracking, backend, login, or external build tools
