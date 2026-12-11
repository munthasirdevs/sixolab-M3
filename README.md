# SIXOLAB Digital Flagship

The site uses plain HTML, CSS, and JavaScript, compiled Tailwind CSS, and local copies of GSAP and ScrollTrigger. It includes the homepage narrative, a Transformation Lab on the contact page, a searchable capability catalogue, a workflow assessment, a Business Builder, and an inquiry flow.

## Run locally

Open `index.html` directly for a static preview, or serve this folder from a static web host. The generated HTML, styles, fonts, and browser scripts are included.

For shared browser storage across pages, online inquiries, and staff access, use Node.js 22.13 or later. Run `npm start` from this folder and open [the local site](http://127.0.0.1:4173/).

After changing page templates, JavaScript, or Tailwind classes, run `npm install` and `npm run build`. Page templates live in `src/site.mjs`, the capability library lives in `src/catalog.mjs`, and custom styles live in `assets/site.css`.

## Enable inquiries

For a local installation that accepts and stores inquiries, set these environment variables before running `npm start`.

| Variable | Purpose |
| --- | --- |
| `SIXOLAB_LEADS_DB` | SQLite path outside the public site, such as `.data/sixolab.sqlite`. Use `:memory:` for temporary verification. |
| `SIXOLAB_ADMIN_TOKEN` | A private, high-entropy staff token for the inbox at `/staff/`. |
| `SIXOLAB_CALENDLY_URL` | Approved Calendly event URL. |
| `SIXOLAB_FOUNDER_IMAGE` | Approved founder portrait at `/assets/filename.webp` or an HTTPS URL. |
| `SIXOLAB_WORK_DESKTOP` | Approved FameWoven desktop screenshot at `/assets/filename.webp` or an HTTPS URL. |
| `SIXOLAB_WORK_MOBILE` | Approved FameWoven mobile screenshot. Set with the desktop screenshot to enable the preview switch. |
| `SIXOLAB_HOST`, `PORT` | Bind address and port. Defaults to `127.0.0.1` and `4173`. |

Without a database, the inquiry form offers a downloadable draft and links to SIXOLAB on LinkedIn. With a database, it confirms after saving the inquiry. Staff can update stages, owners, next actions, and notes. Email notifications are not connected.

The homepage hero uses responsive WebP artwork generated for SIXOLAB, with a GSAP entrance and a reduced-motion view. The founder and work sections use type and brand artwork until approved photography and screenshots are configured.

The website runs locally. Production launch still requires hosting, TLS, staff access and retention policies, notification delivery, and validation of approved imagery, scope, and booking details.

## Hero artwork prompt

Generated with ImageGen. The responsive WebP files are in `assets`.

<details>
<summary>Generation prompt</summary>

Use case: stylized-concept. Create one original wide panoramic cutout artwork for the SIXOLAB homepage hero below its text. Two very large, anatomically legible hands reaching toward one another from opposite edges, like an editorial reinterpretation of The Creation of Adam. From the left, a meticulously engineered silver and charcoal robotic hand with brushed metal shells, visible tendons, wired mechanical joints, arm clipped at the left edge, index finger aiming slightly upward toward center. From the right, a natural human hand and bare forearm with realistic grayscale skin and relaxed fingers, arm clipped at the right edge, index finger aiming slightly downward toward center. The fingertips should stop with a distinct narrow negative-space gap near the exact center of the image, without touching. Both hands and wrists occupy the entire width with no large empty margins left or right. Arrange the fingers and scale so the near-touching gesture stays very clear when shrunk to 350 pixels wide. Printmaking art direction: black-and-white analogue editorial realism, sharp photographic detail, ink-like deep blacks, luminous ivory highlights, subtle engraved stipple and photogravure grain with a contemporary industrial-design magazine feel. Interesting opposing diagonal wrists, natural gesture, convincing 3D form. Soft neutral studio light. Place the hands around the horizontal centerline, leave only modest breathing room above and below. Transparent background, genuine alpha everywhere outside the two hands and forearms, no white matte, checkerboard, panel, ground, backdrop, cast shadow or glow. Black and gray tones only. No text, letters, logos, labels, decoration or UI. Deliver only the cutout hero artwork, as wide as possible.

</details>

