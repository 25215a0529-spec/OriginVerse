const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const Discovery = require('./models/Discovery');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Helper: Extract etymology, earliest year, and timeline milestones from Wikipedia full text
function extractOriginData(fullText) {
  if (!fullText) {
    return { originYear: null, etymology: null, timeline: [] };
  }

  const sentences = fullText
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 30 && s.length < 240);

  // 1. Find a sentence explaining word origin / etymology
  const etymologyRegex =
    /(etymology|derived from|comes from|word .+ from|coined|greek|latin|old english|old french|sanskrit|arabic|czech)/i;
  const etymologySentence = sentences.find((s) => etymologyRegex.test(s)) || null;

  // 2. Extract sentences that contain a 4-digit historical year (1000–2026)
  const yearRegex = /\b(1[0-9]{3}|20[0-2][0-6])\b/;
  const seenYears = new Set();
  const events = [];

  for (const sentence of sentences) {
    const match = sentence.match(yearRegex);
    if (!match) continue;

    const year = match[1];
    if (seenYears.has(year)) continue;

    seenYears.add(year);
    events.push({
      year,
      event: sentence,
    });
  }

  // Sort chronologically and take up to 6 key milestones
  events.sort((a, b) => Number(a.year) - Number(b.year));
  const timeline = events.slice(0, 6);

  return {
    originYear: timeline.length > 0 ? timeline[0].year : null,
    etymology: etymologySentence,
    timeline,
  };
}

// Helper: Clean Wikipedia links into clickable related concepts
function extractRelatedLinks(pageObj, mainTitle) {
  const links = pageObj?.links || [];
  const skipPattern =
    /^(List of|History of|Outline of|Index of|Wikipedia:|Category:|Template:|Portal:|Help:|File:|\d+$|.*\b(century|BCE|AD|BC)\b)/i;

  return links
    .map((l) => l.title)
    .filter(
      (title) =>
        title &&
        title.toLowerCase() !== mainTitle.toLowerCase() &&
        !title.includes('(identifier)') &&
        !title.includes('(disambiguation)') &&
        !skipPattern.test(title)
    )
    .slice(0, 8);
}

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'OriginVerse API is running!' });
});

app.get('/api/search', async (req, res) => {
  const query = req.query.q?.trim();

  if (!query) {
    return res.status(400).json({ error: 'Please provide a search term.' });
  }

  try {
    // 1. Check MongoDB first (only reuse if it already has timeline & related links)
    const existing = await Discovery.findOne({
      title: { $regex: new RegExp(`^${query}$`, 'i') },
    });

    if (
      existing &&
      existing.timeline &&
      existing.timeline.length > 0 &&
      existing.related &&
      existing.related.length > 0
    ) {
      return res.json(existing);
    }

    // 2. Fetch Wikipedia summary (clean title, description, thumbnail, short extract)
    const summaryUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(query)}`;
    const summaryRes = await fetch(summaryUrl);

    if (!summaryRes.ok) {
      return res.status(404).json({ error: `No origin info found for "${query}".` });
    }

    const summaryData = await summaryRes.json();

    // 3. Fetch full plain-text extract + related links from Wikipedia API
    const detailsUrl = `https://en.wikipedia.org/w/api.php?action=query&prop=extracts|links&explaintext=1&exlimit=1&plnamespace=0&pllimit=40&titles=${encodeURIComponent(summaryData.title)}&format=json&origin=*`;
    const detailsRes = await fetch(detailsUrl);
    const detailsJson = await detailsRes.json();
    const pages = detailsJson?.query?.pages || {};
    const firstPage = Object.values(pages)[0];
    const fullText = firstPage?.extract || summaryData.extract;

    const { originYear, etymology, timeline } = extractOriginData(fullText);
    const related = extractRelatedLinks(firstPage, summaryData.title);

    // 4. Save/update in MongoDB
    const saved = await Discovery.findOneAndUpdate(
      { title: summaryData.title },
      {
        title: summaryData.title,
        description: summaryData.description || 'Concept / Topic',
        extract: summaryData.extract,
        thumbnail: summaryData.thumbnail?.source || null,
        sourceUrl: summaryData.content_urls?.desktop?.page || null,
        originYear,
        etymology,
        timeline,
        related,
      },
      { upsert: true, new: true }
    );

    res.json(saved);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Something went wrong while fetching data.' });
  }
});

app.get('/api/discoveries', async (req, res) => {
  try {
    const discoveries = await Discovery.find()
      .sort({ updatedAt: -1 })
      .limit(8);
    res.json(discoveries);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Could not load recent discoveries.' });
  }
});
app.delete('/api/discoveries/:id', async (req, res) => {
  try {
    const deleted = await Discovery.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Discovery not found.' });
    }
    res.json({ message: 'Deleted successfully', id: req.params.id });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Could not delete discovery.' });
  }
});
mongoose
  .connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 })
  .then(() => {
    console.log('Connected to MongoDB!');
    app.listen(PORT, () => {
      console.log(`Server is running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err.message);
  });