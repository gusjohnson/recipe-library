export interface BookmarkEntry {
  url: string;
  title: string;
  likelyRecipe: boolean;
}

const RECIPE_DOMAINS = [
  "allrecipes.com",
  "seriouseats.com",
  "bonappetit.com",
  "epicurious.com",
  "foodnetwork.com",
  "food52.com",
  "simplyrecipes.com",
  "tastycookery.com",
  "delish.com",
  "tasty.co",
  "cookieandkate.com",
  "minimalistbaker.com",
  "budgetbytes.com",
  "skinnytaste.com",
  "halfbakedharvest.com",
  "smittenkitchen.com",
  "thekitchn.com",
  "kingarthurbaking.com",
  "sallysbakingaddiction.com",
  "recipetineats.com",
  "damndelicious.net",
  "pinchofyum.com",
  "loveandlemons.com",
  "cafedelites.com",
  "joyfoodsunshine.com",
  "natashaskitchen.com",
  "gimmesomeoven.com",
  "therecipecritic.com",
  "wellplated.com",
  "hostthetoast.com",
  "cooking.nytimes.com",
  "bbcgoodfood.com",
  "jamieoliver.com",
];

const RECIPE_KEYWORDS = [
  "recipe",
  "recipes",
  "cook",
  "cooking",
  "bake",
  "baking",
  "roast",
  "grill",
  "stew",
  "soup",
  "salad",
  "pasta",
  "chicken",
  "beef",
  "casserole",
  "dessert",
  "cake",
  "bread",
  "curry",
  "stir-fry",
  "marinade",
  "sauce",
  "instant pot",
  "instantpot",
  "instant-pot",
  "crock pot",
  "crockpot",
  "crock-pot",
  "slow cook",
  "slowcook",
  "slow-cook",
  "pressure cook",
  "pressurecook",
  "pressure-cook",
  "air fryer",
  "airfryer",
  "air-fryer",
  "skillet",
  "dutch oven",
];

const NON_RECIPE_DOMAINS = [
  "github.com",
  "stackoverflow.com",
  "youtube.com",
  "twitter.com",
  "x.com",
  "reddit.com",
  "amazon.com",
  "google.com",
  "facebook.com",
  "instagram.com",
  "linkedin.com",
  "wikipedia.org",
  "medium.com",
  "notion.so",
  "figma.com",
  "slack.com",
  "discord.com",
  "docs.google.com",
  "drive.google.com",
  "mail.google.com",
  "maps.google.com",
  "netflix.com",
  "spotify.com",
  "apple.com",
  "microsoft.com",
  "zoom.us",
  "jira.com",
  "atlassian.com",
  "npmjs.com",
  "vercel.com",
  "netlify.com",
  "heroku.com",
  "aws.amazon.com",
];

function getDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function isLikelyRecipe(url: string, title: string): boolean {
  const domain = getDomain(url);
  const lower = `${url} ${title}`.toLowerCase();

  // Known recipe sites are very likely recipes
  if (RECIPE_DOMAINS.some((d) => domain === d || domain.endsWith("." + d))) {
    return true;
  }

  // Known non-recipe sites are very unlikely
  if (NON_RECIPE_DOMAINS.some((d) => domain === d || domain.endsWith("." + d))) {
    return false;
  }

  // Check for recipe keywords in URL or title
  return RECIPE_KEYWORDS.some((kw) => lower.includes(kw));
}

export function parseBookmarksHtml(html: string): BookmarkEntry[] {
  const entries: BookmarkEntry[] = [];
  const regex = /<A\s+[^>]*HREF="([^"]+)"[^>]*>([^<]*)<\/A>/gi;
  let match;

  while ((match = regex.exec(html)) !== null) {
    const url = match[1];
    const title = match[2].trim();
    if (url.startsWith("http://") || url.startsWith("https://")) {
      entries.push({ url, title, likelyRecipe: isLikelyRecipe(url, title) });
    }
  }

  return entries;
}
