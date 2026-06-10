const express = require('express');
const path = require('path');
const crypto = require('crypto');
const nodemailer = require('nodemailer');

const app = express();
const port = process.env.PORT || 3000;
const VENMO_USERNAME = process.env.VENMO_USERNAME || 'AllUpBeats';
const LICENSE_SECRET = process.env.LICENSE_SECRET || 'change-me-please';
const SMTP_HOST = process.env.SMTP_HOST;
const SMTP_PORT = parseInt(process.env.SMTP_PORT || '587', 10);
const SMTP_SECURE = process.env.SMTP_SECURE === 'true';
const SMTP_USER = process.env.SMTP_USER;
const SMTP_PASS = process.env.SMTP_PASS;
const EMAIL_FROM = process.env.EMAIL_FROM || 'license@allupinit.com';

const transporter = SMTP_HOST && SMTP_USER && SMTP_PASS
  ? nodemailer.createTransport({
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure: SMTP_SECURE,
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASS
      }
    })
  : null;

app.use(express.json());
const instrumentals = [
  {
    id: 'beat-01',
    title: 'Neon Nights',
    artist: 'AllUp Beats',
    price: 29,
    preview: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
    description: 'A smooth lo-fi beat with warm keys and a deep groove.'
  },
  {
    id: 'beat-02',
    title: 'Skyline Groove',
    artist: 'AllUpinit Beats',
    price: 35,
    preview: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
    description: 'Bright synths and punchy drums for cinematic hooks.'
  },
  {
    id: 'beat-03',
    title: 'Studio Bounce',
    artist: 'AllUp Beats',
    price: 24,
    preview: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
    description: 'An energetic rhythm full of bounce and modern flair.'
  }
];

const comments = {};

function createLicensePayload(item, email) {
  const licenseId = crypto.randomUUID();
  const issuedAt = new Date().toISOString();
  const signature = crypto
    .createHmac('sha256', LICENSE_SECRET)
    .update(`${licenseId}|${item.id}|${email}|${issuedAt}`)
    .digest('hex');

  return {
    licenseId,
    trackId: item.id,
    trackTitle: item.title,
    email,
    licenseType: 'exclusive',
    rights: 'exclusive rights for the purchaser only',
    issuedAt,
    signature
  };
}

function encryptLicense(payload) {
  const key = crypto.createHash('sha256').update(LICENSE_SECRET).digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(payload, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();

  return `${iv.toString('base64')}:${encrypted.toString('base64')}:${tag.toString('base64')}`;
}

async function sendLicenseEmail(email, item, licenseText) {
  const message = {
    from: EMAIL_FROM,
    to: email,
    subject: `Your ALLUPINIT exclusive license for ${item.title}`,
    text: licenseText,
    html: `<p>Your exclusive license for <strong>${item.title}</strong> is attached.</p><pre>${licenseText}</pre>`,
    attachments: [
      {
        filename: `${item.id}-license.txt`,
        content: licenseText
      }
    ]
  };

  if (!transporter) {
    console.log('No SMTP configuration provided. License email fallback:');
    console.log(message);
    return { success: false };
  }

  try {
    await transporter.sendMail(message);
    return { success: true };
  } catch (error) {
    console.error('Failed to send license email:', error);
    return { success: false };
  }
}

app.use(express.static(path.join(__dirname, '../public')));

app.get('/api/instrumentals', (req, res) => {
  res.json(instrumentals);
});

app.get('/api/comments/:id', (req, res) => {
  const trackComments = comments[req.params.id] || [];
  res.json(trackComments);
});

app.post('/api/comments/:id', (req, res) => {
  const item = instrumentals.find((track) => track.id === req.params.id);
  if (!item) {
    return res.status(404).json({ success: false, message: 'Instrumental not found.' });
  }

  const { name, text } = req.body;
  if (!name || !text) {
    return res.status(400).json({ success: false, message: 'Name and comment text are required.' });
  }

  const trackComments = comments[req.params.id] || [];
  const comment = {
    name: name.trim().slice(0, 30),
    text: text.trim().slice(0, 300),
    createdAt: new Date().toISOString()
  };

  comments[req.params.id] = [comment, ...trackComments];
  res.json({ success: true, comment });
});

app.post('/api/purchase/:id', async (req, res) => {
  const item = instrumentals.find((track) => track.id === req.params.id);
  if (!item) {
    return res.status(404).json({ success: false, message: 'Instrumental not found.' });
  }

  const email = (req.body.email || '').toString().trim();
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ success: false, message: 'A valid email is required for license delivery.' });
  }

  const licensePayload = createLicensePayload(item, email);
  const encryptedLicense = encryptLicense(JSON.stringify(licensePayload));
  const licenseText = `License ID: ${licensePayload.licenseId}\nTrack: ${item.title}\nArtist: ${item.artist}\nEmail: ${email}\nLicense type: Exclusive rights only\nRights: Exclusive use by licensed account only\nIssued: ${licensePayload.issuedAt}\nSignature: ${licensePayload.signature}\n\nEncrypted license token:\n${encryptedLicense}`;

  const emailResult = await sendLicenseEmail(email, item, licenseText);
  const amount = item.price.toFixed(2);
  const note = encodeURIComponent(`Purchase of ${item.title} from ALLUPINIT`);
  const venmoUrl = `https://venmo.com/${VENMO_USERNAME}?txn=pay&amount=${amount}&note=${note}`;

  res.json({
    success: true,
    message: `Purchase initiated for ${item.title}. Your exclusive license has been ${emailResult.success ? 'emailed' : 'queued for fallback delivery'}.`,
    venmoUrl,
    licenseSent: emailResult.success
  });
});

app.listen(port, () => {
  console.log(`ALLUPINIT website is running at http://localhost:${port}`);
});
