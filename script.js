// Contact form. The site is a static GitHub Pages deploy with no backend, so a
// validated submission hands off to the visitor's mail client with the message
// pre-composed.

const CONTACT_ADDRESS = 'laukikxpatade@gmail.com';
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const form = document.getElementById('contact-form');
const note = document.getElementById('form-note');

function setInvalid(field, invalid) {
    field.closest('.field').classList.toggle('invalid', invalid);
}

if (form) {
    const name = form.elements.name;
    const email = form.elements.email;
    const message = form.elements.message;

    [name, email, message].forEach(field => {
        field.addEventListener('input', () => {
            setInvalid(field, false);
            note.textContent = '';
        });
    });

    form.addEventListener('submit', event => {
        event.preventDefault();

        const problems = [];

        if (!name.value.trim()) {
            problems.push({ field: name, text: 'Name is required' });
        }
        if (!EMAIL_PATTERN.test(email.value.trim())) {
            problems.push({ field: email, text: 'Enter a valid email address' });
        }
        if (!message.value.trim()) {
            problems.push({ field: message, text: 'Message is required' });
        }

        [name, email, message].forEach(field => setInvalid(field, false));

        if (problems.length) {
            problems.forEach(p => setInvalid(p.field, true));
            note.textContent = problems[0].text;
            problems[0].field.focus();
            return;
        }

        const subject = `Portfolio enquiry — ${name.value.trim()}`;
        const body = `${message.value.trim()}\n\n—\n${name.value.trim()}\n${email.value.trim()}`;

        window.location.href =
            `mailto:${CONTACT_ADDRESS}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

        note.textContent = 'Opening your mail client…';
    });
}
