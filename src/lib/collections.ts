// Pages for one kind of site each (/collections/purple-websites), written for people who arrive from a search engine.
// The intros are written by hand; the sites come from the category, style tag or background colour.

export type CollectionSource =
  | { category: string }
  | { style: string }
  /** Any of these colours in the main background, from showcase_descriptions. */
  | { background: string[] };

export type CollectionGroup = "colour" | "style" | "topic";
export type Collection = {
  slug: string;
  /** The page's heading and title. */
  title: string;
  /** Short name for links: "Purple". */
  label: string;
  group: CollectionGroup;
  source: CollectionSource;
  intro: string;
};

export const COLLECTION_GROUPS: { id: CollectionGroup; label: string }[] = [
  { id: "colour", label: "By colour" },
  { id: "style", label: "By style" },
  { id: "topic", label: "By type of site" },
];

const colour = (slug: string, label: string, intro: string, words = [slug]): Collection => ({
  slug: `${slug}-websites`, title: `${label} websites`, label, group: "colour", source: { background: words }, intro,
});
const style = (id: string, slug: string, title: string, label: string, intro: string): Collection => ({ slug, title, label, group: "style", source: { style: id }, intro });
const topic = (id: string, slug: string, title: string, label: string, intro: string): Collection => ({ slug, title, label, group: "topic", source: { category: id }, intro });

export const COLLECTIONS: Collection[] = [
  colour("black", "Black", "Sites that open on a black background. Look at how they keep text readable, and how little colour they need to point at one button."),
  colour("blue", "Blue", "Sites that open on blue, from pale sky to deep navy. Compare how the shade changes the message: light blues read as calm, navy as serious."),
  colour("purple", "Purple", "Sites with a purple background, from soft lilac to deep violet. Compare the ones that blend it into a gradient with the ones that keep a single flat shade."),
  colour("green", "Green", "Sites that open on green. Dark greens carry food, finance and nature brands; the bright ones are there to be noticed."),
  colour("pink", "Pink", "Sites with a pink background, from pale blush to hot magenta. Useful when you want warmth or attitude without going red."),
  colour("orange", "Orange", "Sites that open on orange. It is a loud choice, so look at how each one keeps the rest of the page simple."),
  colour("yellow", "Yellow", "Sites with a yellow background. White text is hard to read on yellow, so look at what each one uses instead."),
  colour("red", "Red", "Sites that open on red. A full red screen is hard to ignore, so look at how they give the eye somewhere to rest."),
  colour("beige", "Beige and cream", "Sites on beige, cream and other warm off-whites. A gentle alternative to plain white that suits food, interiors and editorial work.", ["beige", "cream"]),
  colour("gradient", "Gradient", "Sites with a gradient background, from a faint tint to full colour. Compare how many colours each one blends and where the text sits on it.", ["gradient"]),

  style("dark", "dark-mode-websites", "Dark mode websites", "Dark mode", "Sites designed dark from the start. Look at the greys they use for panels and borders, and how bright the main text really is."),
  style("minimal", "minimalist-websites", "Minimalist websites", "Minimalist", "Sites that leave most things out. With so few elements, spacing and type do the work, so they are good for studying both."),
  style("monochrome", "black-and-white-websites", "Black and white websites", "Black and white", "Sites that stick to black, white and grey, or to one single hue. Layout, type and photography have to carry the whole design."),
  style("bold", "bold-typography-websites", "Bold typography websites", "Bold typography", "Sites where oversized or unusual type leads the page. Often the headline is the picture."),
  style("brutalist", "brutalist-websites", "Brutalist websites", "Brutalist", "Raw, blunt sites: visible grids, default-looking fonts, hard edges. Useful for seeing how far the rules can bend before a page stops working."),
  style("retro", "retro-websites", "Retro websites", "Retro", "Sites that borrow from older print, early computers and the first years of the web, from pixel art to vintage posters."),
  style("playful", "playful-websites", "Playful websites", "Playful", "Sites with a sense of fun: odd characters, bouncy shapes, small surprises. Many of them still sell something serious."),
  style("futuristic", "futuristic-websites", "Futuristic websites", "Futuristic", "Sites with a sci-fi or high-tech look: glow, glass, dark space and technical detail. Common in AI, games and hardware."),
  style("luxury", "luxury-websites", "Luxury websites", "Luxury", "Refined sites for high-end brands, hotels and studios. They tend to say little, show large photographs and take their time."),
  style("illustrated", "illustrated-websites", "Illustrated websites", "Illustrated", "Sites where drawing leads instead of photography, from simple line art to full painted scenes."),
  style("immersive", "3d-websites", "3D and animated websites", "3D and animated", "Sites built around 3D scenes, video or heavy motion. The pictures here are stills, so open the live site to see them move."),
  style("editorial", "editorial-style-websites", "Editorial style websites", "Editorial style", "Sites laid out like a magazine, with a strong order of headlines, columns and captions. Not only for publishers."),
  style("pastel", "pastel-websites", "Pastel websites", "Pastel", "Sites in soft, light colours. Look at how they keep buttons and text dark enough to read against such pale tones."),
  style("bento", "bento-grid-websites", "Bento grid websites", "Bento grid", "Sites that arrange content in rounded boxes of different sizes, like a lunch box. A handy way to show many features on one screen."),
  style("split", "split-screen-websites", "Split screen websites", "Split screen", "Sites whose first screen is divided in two, usually words on one side and a picture on the other. Check how each one stacks on a phone."),

  topic("portfolio", "portfolio-websites", "Portfolio websites", "Portfolios", "Personal sites of designers, developers, photographers and other makers. Compare how quickly each one gets you to the work."),
  topic("agency", "agency-websites", "Agency and studio websites", "Agencies and studios", "Sites of design studios, branding agencies and creative teams. They are often where new layout and motion ideas show up first."),
  topic("product", "saas-websites", "SaaS websites", "SaaS", "Home pages of software products. Compare the headline, the first screenshot and what each main button asks for."),
  topic("shop", "ecommerce-websites", "E-commerce websites", "E-commerce", "Online shops, from single products to full stores. Look at how much each one shows before asking you to buy."),
  topic("editorial", "blog-and-magazine-websites", "Blog and magazine websites", "Blogs and magazines", "Publications, journals and blogs. Good for studying reading width, headline sizes and how to list many stories."),
  topic("event", "event-websites", "Event and conference websites", "Events", "Sites for conferences, festivals and exhibitions. The good ones answer when, where and how to get a ticket at once."),
  topic("ai", "ai-websites", "AI company websites", "AI", "Sites of AI products and labs. Notice which ones explain what the product does, and which rely on a glowing shape."),
  topic("finance", "fintech-websites", "Fintech and finance websites", "Finance", "Banks, payment tools and investing products. They have to look trustworthy first, so differences are in the details."),
  topic("web3", "web3-websites", "Crypto and web3 websites", "Crypto and web3", "Sites of blockchain projects, wallets and NFT collections. Expect dark backgrounds, 3D objects and bright accents."),
  topic("dev", "developer-tool-websites", "Developer tool websites", "Developer tools", "Sites for APIs, databases and coding tools. Many show real code on the first screen instead of a picture."),
  topic("health", "health-and-wellness-websites", "Health and wellness websites", "Health and wellness", "Clinics, fitness brands and mental health products. Look at how they stay calm and clear without looking clinical."),
  topic("food", "food-and-drink-websites", "Food and drink websites", "Food and drink", "Restaurants, coffee roasters, wineries and snack brands. Photography and packaging usually lead the design."),
  topic("fashion", "fashion-and-beauty-websites", "Fashion and beauty websites", "Fashion and beauty", "Clothing, skincare and jewellery brands. Large pictures and small type are the norm, so the exceptions stand out."),
  topic("space", "architecture-and-interior-websites", "Architecture and interior design websites", "Architecture and interiors", "Architects, interior designers, furniture makers and property sites. Most let photographs of the work fill the screen."),
  topic("travel", "travel-and-hotel-websites", "Travel and hotel websites", "Travel and hotels", "Hotels, tours and travel brands. Compare how each one sets the scene and how close the booking button is."),
  topic("culture", "music-film-and-game-websites", "Music, film and game websites", "Music, film and games", "Artists, record labels, films and games. These sites are allowed to be strange, which makes them worth a look."),
  topic("education", "education-websites", "Education websites", "Education", "Schools, courses and learning tools. Look at how they speak to students, parents and teachers on the same page."),
  topic("impact", "nonprofit-and-climate-websites", "Nonprofit and climate websites", "Nonprofit and climate", "Charities, foundations and climate projects. The strong ones make the problem clear and the next step easy."),
];

export const findCollection = (slug: string) => COLLECTIONS.find((c) => c.slug === slug);

/** The collection that shows the same thing as one filter on the home page, if there is one. */
export const collectionForFilter = (filter: { category: string } | { style: string }) =>
  COLLECTIONS.find((c) => ("category" in filter ? "category" in c.source && c.source.category === filter.category : "style" in c.source && c.source.style === filter.style));
