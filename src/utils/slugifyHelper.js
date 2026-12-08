const slugify = require('slugify');

async function generateUniqueSlug(Model, sourceText, excludeId = null) {
  const base = slugify(String(sourceText || 'item'), {
    lower: true,
    strict: true,
    trim: true,
  }) || 'item';

  let candidate = base;
  let counter = 1;

  while (true) {
    const query = { slug: candidate };
    if (excludeId) {
      query._id = { $ne: excludeId };
    }
    const exists = await Model.exists(query);
    if (!exists) return candidate;
    counter += 1;
    candidate = `${base}-${counter}`;
  }
}

module.exports = { generateUniqueSlug };
