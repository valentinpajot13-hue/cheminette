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
  apiKey: process.env.OPENAI_API_KEY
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
    const models = await client.models.list();

    res.json({
      ok: true
    });
  } catch (err) {
    console.error(err);

    res.json({
      ok: false,
      error: err.message
    });
  }
});

app.post('/transcribe', upload.single('audio'), async (req, res) => {
  console.log('Requete /transcribe recue');

  if (!req.file) {
    console.log('Aucun fichier audio recu');
    return res.status(400).json({ text: '' });
  }

  try {
    console.log('Fichier audio recu :', req.file.path);

    const transcription = await client.audio.transcriptions.create({
      file: fs.createReadStream(req.file.path),
      model: 'whisper-1',
      language: 'fr'
    });

    fs.unlinkSync(req.file.path);

    console.log('Texte reconnu :', transcription.text);

    res.json({
      text: transcription.text || ''
    });
  } catch (err) {
    console.error('Erreur OpenAI :', err);

    try {
      fs.unlinkSync(req.file.path);
    } catch {}

    res.status(500).json({
      text: '',
      error: 'transcription_failed'
    });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Backend cheminette vocale actif sur port ${PORT}`);
});
