# Frontend image assets

Put images that belong to the React app in this folder, then import them from a component:

```jsx
import heroImage from "./assets/hero-home.jpg";

<img src={heroImage} alt="Modern home in Kigali" />
```

For CSS backgrounds, reference images relative to `frontend/styles.css`, for example:

```css
background-image: url("./src/assets/hero-home.jpg");
```

Use `frontend/public/` for files that need a fixed URL, such as the current logo at `/giza-logo.png`.
Property photos added through the admin dashboard are uploaded and stored as URLs; they do not need to be copied here.

## Rebero construction story

The five `rebero-progress-*` images are supplied by Giza Properties, which has confirmed permission to use them on this site. The first four are presented as construction progress photos, ordered by visible stage rather than filename. `rebero-progress-5.jpg` is an architectural design visualization of a proposed exterior, not a photograph of the completed property; the homepage labels it accordingly.
