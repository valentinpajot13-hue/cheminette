import express from 'express';
import cors from 'cors';
import multer from 'multer';
import fs from 'fs';
import dotenv from 'dotenv';
import OpenAI from 'openai';

dotenv.config();

const app = express();
const upload = multer({ dest: 'uploads/' });
const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

app.use(cors());

app.post('/transcribe', upload.single('audio'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ text: '' });
  }

  try {
    const transcription = await client.audio.transcriptions.create({
      file: fs.createReadStream(req.file.path),
      model: 'gpt-4o-mini-transcribe',
      language: 'fr'
    });

    fs.unlinkSync(req.file.path);

    res.json({
      text: transcription.text || ''
    });
  } catch (err) {
    console.error(err);

    try {
      fs.unlinkSync(req.file.path);
    } catch {}

    res.status(500).json({ text: '' });
  }
});

app.listen(process.env.PORT || 3010, () => {
  console.log(`Backend cheminette vocale actif sur port ${process.env.PORT || 3010}`);
});
