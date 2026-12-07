const form = document.querySelector('#booking-form');
const status = document.querySelector('#booking-status');
const button = form.querySelector('button');

const dateFormatter = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Kathmandu', year: 'numeric', month: '2-digit', day: '2-digit',
});
form.elements.date.min = dateFormatter.format(new Date());

for (const link of document.querySelectorAll('[data-service]')) {
  link.addEventListener('click', () => {
    form.elements.service.value = link.dataset.service;
  });
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  button.disabled = true;
  status.hidden = true;
  status.classList.remove('error');

  try {
    const response = await fetch(form.action, {
      method: 'POST',
      body: new URLSearchParams(new FormData(form)),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error);
    status.textContent = 'Request received. Your reference is #' + result.id + '. The studio will use your phone number to confirm the appointment.';
    form.reset();
  } catch (error) {
    status.classList.add('error');
    status.textContent = error instanceof TypeError ? 'Could not reach the studio site. Please try again.' : error.message;
  } finally {
    status.hidden = false;
    button.disabled = false;
  }
});
