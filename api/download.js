const ARCHIVE_UA = 'UWB-Textbook-Website/1.0 (uwbstartupclub@gmail.com)';

export default async function handler(req, res) {
  const { ia } = req.query;
  if (!ia || !ia.trim()) {
    return res.status(400).json({ error: 'Query parameter "ia" is required' });
  }

  try {
    const response = await fetch(
      `https://archive.org/metadata/${encodeURIComponent(ia)}`,
      { headers: { 'User-Agent': ARCHIVE_UA } }
    );

    if (!response.ok) {
      return res.status(502).json({ error: 'Internet Archive request failed' });
    }

    const data = await response.json();
    const files = data.files || [];

    const pdfFile = files.find(
      (f) =>
        f.format === 'Text PDF' ||
        f.format === 'Additional Text PDF' ||
        (typeof f.name === 'string' && f.name.endsWith('.pdf'))
    );

    if (pdfFile) {
      return res.json({
        downloadUrl: `https://archive.org/download/${ia}/${pdfFile.name}`,
      });
    }

    res.json({ downloadUrl: null });
  } catch {
    res.status(500).json({ error: 'Failed to reach Internet Archive' });
  }
}
