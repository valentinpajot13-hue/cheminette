import express from 'express';
import cors from 'cors';
import multer from 'multer';
import fs from 'fs';
import dotenv from 'dotenv';
import OpenAI from 'openai';

dotenv.config();

const app = express();
const upload = multer({ dest: 'uploads/' });

const PORT = process.env.PORT || 8080;

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  timeout: 60000,
  maxRetries: 3
});

app.use(cors());

app.get('/', (req, res) => {
  res.send('Backend cheminette vocale actif');
});

app.get('/status', (req, res) => {
  res.json({
    ok: true,
    message: 'Backend vocal actif',
    port: PORT
  });
});

app.get('/test-openai', async (req, res) => {
  try {
    await client.models.list();
    res.json({ ok: true });
  } catch (err) {
    console.error('Erreur test OpenAI :', err);
    res.json({
      ok: false,
      message: err.message,
      code: err.code || null
    });
  }
});

app.post('/transcribe', upload.single('audio'), async (req, res) => {
  console.log('Requete /transcribe recue');

  if (!req.file) {
    console.log('Aucun fichier audio recu');
    return res.status(400).json({ text: '', error: 'no_audio' });
  }

  console.log('Fichier audio recu :', req.file.path);
  console.log('Taille audio :', req.file.size);
  console.log('Type audio :', req.file.mimetype);

  if (!req.file.size || req.file.size < 500) {
    try { fs.unlinkSync(req.file.path); } catch {}
    return res.status(400).json({
      text: '',
      error: 'audio_too_small'
    });
  }

  try {
    const transcription = await client.audio.transcriptions.create({
      file: fs.createReadStream(req.file.path),
      model: 'whisper-1',
      language: 'fr'
    });

    try { fs.unlinkSync(req.file.path); } catch {}

    console.log('Texte reconnu :', transcription.text);

    return res.json({
      text: transcription.text || ''
    });

  } catch (err) {
    console.error('Erreur OpenAI :', err);

    try { fs.unlinkSync(req.file.path); } catch {}

    return res.status(500).json({
      text: '',
      error: 'transcription_failed',
      message: err.message,
      code: err.code || null
    });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Backend cheminette vocale actif sur port ${PORT}`);
});
