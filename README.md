# Mini E-Commerce App (Corner Desk Store)

A small demo shop built with HTML, CSS and vanilla JavaScript. Everything on the page is rendered from a JavaScript array of products. No real products, no real payments.

## Features
- 10 made-up products with category filters, rendered from the `products` array
- Shopping cart: add, increase, decrease and remove items, clear the cart, live item count
- Totals with `reduce`: subtotal, delivery fee (Rs 40 below Rs 500, free from Rs 500) and grand total, formatted with `toLocaleString('en-IN')`
- Friendly empty-cart message
- Checkout preview in a `<dialog>`, clearly labelled as a demonstration (no payment, no card details)
- Cart saved in localStorage and restored on reload; corrupted data is ignored
- Responsive layout; the cart table turns into cards on phones

## Files
- `index.html` - page structure and dialog
- `style.css` - styles
- `app.js` - data, cart logic and rendering

## Run locally
Use the VS Code Live Server extension, or open `index.html` in a browser.

## Live site
Add your GitHub Pages link here.
