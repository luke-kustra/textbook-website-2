import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

export default function handler(req, res) {
  try {
    const filePath = join(__dirname, '..', 'data', 'textbooks.json');
    const textbooks = JSON.parse(readFileSync(filePath, 'utf8'));
    const { subject } = req.query;
    if (subject) {
      return res.json(
        textbooks.filter(
          (b) => b.subject.toLowerCase() === subject.toLowerCase()
        )
      );
    }
    res.json(textbooks);
  } catch {
    res.status(500).json({ error: 'Could not read textbooks.json' });
  }
}
