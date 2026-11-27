# Online Application & Registration Form

A web application built with **HTML5, CSS3, JavaScript, jQuery, and PHP** for an online application / registration form that validates input, submits via AJAX to PHP, and displays a formatted, printable registration receipt in the browser upon success.

## Project Files

- `index.html` — Semantic HTML5 registration form with jQuery integration and result display container.
- `style.css` — Responsive styling, validation states, confirmation receipt layout, and `@media print` rules.
- `script.js` — Client-side validation, live character counter, jQuery AJAX submission, and formatted summary rendering.
- `submit.php` — Server-side PHP validation, sanitization, reference ID generation, and JSON / HTML response handling.

## How to Run

Because this application uses a PHP backend (`submit.php`), serve the folder using a PHP-capable web server:

### Option 1: PHP Built-in Server
```bash
cd "c:\Users\reeha\OneDrive\Documents\registration project"
php -S localhost:8000
```
Then open `http://localhost:8000` in your browser.

### Option 2: XAMPP / WAMP / Laragon
1. Copy the project folder into your web root (e.g., `C:\xampp\htdocs\registration-project`).
2. Start Apache in your control panel.
3. Open `http://localhost/registration-project/` in your browser.
