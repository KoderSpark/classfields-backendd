import Provider from '../models/Provider.js';

export const listCategories = async (req, res, next) => {
  try {
    // get distinct categories
    const categories = await Provider.distinct('category');

    const result = [];
    for (const name of categories) {
      if (!name) continue;
      const subcats = await Provider.distinct('subcategory', { category: name });
      result.push({ id: name, name, subcategories: subcats.filter(Boolean) });
    }

    res.json(result);
  } catch (err) {
    next(err);
  }
};
