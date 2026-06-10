async function loadInstrumentals() {
  const response = await fetch('/api/instrumentals');
  const tracks = await response.json();

  const grid = document.querySelector('.grid');
  grid.innerHTML = tracks
    .map(
      (track) => `
      <article class="card" id="card-${track.id}">
        <div class="card-header">
          <div>
            <h3>${track.title}</h3>
            <div class="meta">
              <span>${track.artist}</span>
              <span>$${track.price}</span>
            </div>
          </div>
          <span class="preview-tag">Preview before purchase</span>
        </div>
        <p>${track.description}</p>
        <audio controls preload="none" data-track-id="${track.id}">
          <source src="${track.preview}" type="audio/mpeg" />
          Your browser does not support the audio element.
        </audio>
        <div class="preview-note">Enter your email and play the preview to unlock purchase.</div>
        <label class="purchase-email">
          License email
          <input type="email" name="email" placeholder="you@example.com" required />
        </label>
        <button class="animated-button buy-button" disabled onclick="buyTrack('${track.id}', this)">Buy this beat</button>

        <section class="comment-section" id="comments-${track.id}">
          <h4>Reviews</h4>
          <div class="comment-list">Loading reviews...</div>
          <form class="comment-form" data-track-id="${track.id}">
            <label>
              Name
              <input type="text" name="name" placeholder="Your name" required />
            </label>
            <label>
              Feedback
              <textarea name="text" placeholder="Tell us what you like about the beat" required></textarea>
            </label>
            <button type="submit" class="animated-button">Submit review</button>
            <p class="comment-hint">Buy this beat first to leave feedback.</p>
          </form>
        </section>
      </article>
    `
    )
    .join('');

  initializeButtonEffects();
  setupPreviewListeners();
  setupCommentForms();
  loadAllComments();
}

function initializeButtonEffects() {
  const buttons = document.querySelectorAll('.animated-button');

  buttons.forEach((button) => {
    button.addEventListener('mouseenter', () => {
      button.style.filter = 'brightness(1.06)';
    });

    button.addEventListener('mouseleave', () => {
      button.style.filter = '';
    });

    button.addEventListener('mousedown', () => {
      button.classList.add('pressed');
    });

    button.addEventListener('mouseup', () => {
      button.classList.remove('pressed');
    });
  });
}

function validateEmail(email) {
  return /^\S+@\S+\.\S+$/.test(email);
}

function setupPurchaseInputs() {
  const cards = document.querySelectorAll('.card');

  cards.forEach((card) => {
    const emailInput = card.querySelector('input[name="email"]');
    const audio = card.querySelector('audio[data-track-id]');
    const button = card.querySelector('.buy-button');
    const note = card.querySelector('.preview-note');

    const refresh = () => {
      const emailValid = validateEmail(emailInput?.value || '');
      const previewPlayed = audio?.dataset.previewPlayed === 'true';
      button.disabled = !(emailValid && previewPlayed);

      if (!emailValid) {
        note.textContent = 'Enter your email and play the preview to unlock purchase.';
        note.classList.remove('preview-ready');
      } else if (!previewPlayed) {
        note.textContent = 'Play the beat once to unlock purchase.';
        note.classList.remove('preview-ready');
      } else {
        note.textContent = 'Preview played. Now you can buy this beat.';
        note.classList.add('preview-ready');
      }
    };

    emailInput?.addEventListener('input', refresh);
    refresh();
  });
}

function refreshPurchaseState(trackId) {
  const card = document.querySelector(`#card-${trackId}`);
  const emailInput = card?.querySelector('input[name="email"]');
  const audio = card?.querySelector('audio[data-track-id]');
  const button = card?.querySelector('.buy-button');
  const note = card?.querySelector('.preview-note');

  if (!card || !emailInput || !audio || !button || !note) return;

  const emailValid = validateEmail(emailInput.value);
  const previewPlayed = audio.dataset.previewPlayed === 'true';
  button.disabled = !(emailValid && previewPlayed);

  if (!emailValid) {
    note.textContent = 'Enter your email and play the preview to unlock purchase.';
    note.classList.remove('preview-ready');
  } else if (!previewPlayed) {
    note.textContent = 'Play the beat once to unlock purchase.';
    note.classList.remove('preview-ready');
  } else {
    note.textContent = 'Preview played. Now you can buy this beat.';
    note.classList.add('preview-ready');
  }
}

function setupPreviewListeners() {
  const audios = document.querySelectorAll('audio[data-track-id]');

  audios.forEach((audio) => {
    audio.addEventListener('play', () => {
      const trackId = audio.dataset.trackId;
      const button = document.querySelector(`#card-${trackId} .buy-button`);
      const note = document.querySelector(`#card-${trackId} .preview-note`);

      audio.dataset.previewPlayed = 'true';
      refreshPurchaseState(trackId);

      if (button && button.disabled === false) {
        note.textContent = 'Preview played. Now you can buy this beat.';
        note.classList.add('preview-ready');
      }
    });
  });
}

function getPurchasedBeats() {
  return JSON.parse(localStorage.getItem('purchasedBeats') || '[]');
}

function isPurchased(trackId) {
  return getPurchasedBeats().includes(trackId);
}

function markPurchased(trackId) {
  const purchased = getPurchasedBeats();
  if (!purchased.includes(trackId)) {
    purchased.push(trackId);
    localStorage.setItem('purchasedBeats', JSON.stringify(purchased));
  }
}

function updateCommentFormState(trackId) {
  const form = document.querySelector(`#comments-${trackId} .comment-form`);
  const hint = form?.querySelector('.comment-hint');
  const submit = form?.querySelector('button[type="submit"]');

  if (!form || !hint || !submit) return;

  if (isPurchased(trackId)) {
    hint.textContent = 'Thanks for your purchase! Share your feedback below.';
    submit.disabled = false;
  } else {
    hint.textContent = 'Buy this beat first to leave feedback.';
    submit.disabled = true;
  }
}

async function loadComments(trackId) {
  const response = await fetch(`/api/comments/${trackId}`);
  const comments = await response.json();
  const list = document.querySelector(`#comments-${trackId} .comment-list`);

  if (!list) return;

  if (comments.length === 0) {
    list.innerHTML = '<p class="empty-comments">No reviews yet. Buy this beat to leave feedback.</p>';
    return;
  }

  list.innerHTML = comments
    .map(
      (comment) => `
        <div class="comment">
          <div class="comment-meta">
            <strong>${comment.name}</strong>
            <span>${new Date(comment.createdAt).toLocaleDateString()}</span>
          </div>
          <p>${comment.text}</p>
        </div>
      `
    )
    .join('');
}

function loadAllComments() {
  const sections = document.querySelectorAll('.comment-section');
  sections.forEach((section) => {
    const trackId = section.id.replace('comments-', '');
    loadComments(trackId);
    updateCommentFormState(trackId);
  });
}

function setupCommentForms() {
  const forms = document.querySelectorAll('.comment-form');

  forms.forEach((form) => {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const trackId = form.dataset.trackId;

      if (!isPurchased(trackId)) {
        alert('Buy this beat first to leave feedback.');
        return;
      }

      const formData = new FormData(form);
      const name = formData.get('name').toString().trim();
      const text = formData.get('text').toString().trim();

      if (!name || !text) {
        alert('Please enter both a name and a review.');
        return;
      }

      const response = await fetch(`/api/comments/${trackId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ name, text })
      });

      const result = await response.json();
      if (result.success) {
        form.reset();
        loadComments(trackId);
      } else {
        alert(result.message || 'Unable to submit review.');
      }
    });
  });
}

async function buyTrack(id, button) {
  const card = document.querySelector(`#card-${id}`);
  const emailInput = card?.querySelector('input[name="email"]');
  const email = emailInput?.value?.trim();

  if (!validateEmail(email)) {
    alert('Enter a valid email to receive your exclusive license.');
    return;
  }

  if (button) {
    button.classList.add('clicked');
    setTimeout(() => button.classList.remove('clicked'), 420);
  }

  const response = await fetch(`/api/purchase/${id}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ email })
  });

  const result = await response.json();

  if (result.success) {
    markPurchased(id);
    updateCommentFormState(id);
    loadComments(id);

    if (button) {
      button.textContent = 'Purchased';
      button.disabled = true;
    }

    if (result.venmoUrl) {
      window.open(result.venmoUrl, '_blank');
    }

    alert(result.message + (result.licenseSent === false ? '\n\nLicense email could not be sent automatically. Check the server log for a fallback copy.' : ''));
  } else {
    alert(result.message || 'Unable to process the purchase.');
  }
}

loadInstrumentals().catch((error) => {
  console.error('Failed to load instrumentals:', error);
  document.querySelector('.grid').innerHTML = '<p>Unable to load instrumentals at this time.</p>';
});
