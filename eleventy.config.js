const yaml = require("js-yaml");

// Today's date in New York as YYYY-MM-DD (the center's local time).
function todayNY() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit"
  }).format(new Date());
}

module.exports = function (eleventyConfig) {
  // CORE_SCHEMA keeps dates as plain "YYYY-MM-DD" strings (no timezone surprises).
  eleventyConfig.addDataExtension("yml,yaml", (contents) =>
    yaml.load(contents, { schema: yaml.CORE_SCHEMA })
  );

  eleventyConfig.addPassthroughCopy("src/assets");
  eleventyConfig.addPassthroughCopy({ "src/_redirects": "_redirects" });
  eleventyConfig.addPassthroughCopy("src/favicon.png");
  eleventyConfig.addPassthroughCopy("src/apple-touch-icon.png");
  eleventyConfig.addPassthroughCopy("src/robots.txt");

  // Drop announcements that have already ended. (site.js also hides them in
  // the browser, so they disappear on time even if nobody triggers a rebuild.)
  eleventyConfig.addFilter("notExpired", (list) => {
    const today = todayNY();
    return (list || []).filter((a) => a && a.text && (!a.end || String(a.end) >= today));
  });

  // "914-266-0377" -> "+19142660377"
  eleventyConfig.addFilter("tel", (s) => {
    const d = String(s || "").replace(/\D/g, "");
    return "+" + (d.length === 10 ? "1" + d : d);
  });

  // 120 -> "120", 1250 -> "1,250"
  eleventyConfig.addFilter("money", (n) => Number(n).toLocaleString("en-US"));

  eleventyConfig.addFilter("json", (v) => JSON.stringify(v));
  eleventyConfig.addFilter("isoToday", () => todayNY());

  // PREVIEW=1 builds a flat, relative-link copy (book.html, assets/...) for
  // hosts that can't serve /book/ style URLs or load remote images.
  const PREVIEW = !!process.env.PREVIEW;
  eleventyConfig.addGlobalData("preview", PREVIEW);

  // Internal URL helper: u("/book/") -> "/book/" normally, "book.html" in preview.
  eleventyConfig.addFilter("u", (path) => {
    if (!PREVIEW) return path;
    const [p, hash] = String(path).split("#");
    let out;
    if (p === "/" || p === "") out = "index.html";
    else if (p.endsWith("/")) out = p.slice(1, -1) + ".html";
    else out = p.replace(/^\//, "");
    return hash !== undefined ? out + "#" + hash : out;
  });
  // Page output path: perma("book") -> "book/index.html" normally, "book.html" in preview.
  eleventyConfig.addFilter("perma", (slug) => {
    if (slug === "index") return "index.html";
    return PREVIEW ? slug + ".html" : slug + "/index.html";
  });

  // Preview-only stand-ins for the Squarespace CDN images (cropped from screenshots).
  const previewImg = {
    "d59c68c4": "courts", "7bf1aff8": "june", "62a3609b": "chris",
    "d1d03cde": "francis", "cc0ed0ec": "tyler", "dc1c7f67": "serena", "41eac868": "parker",
    "7ebce83f": "caleb", "dffed61c": "lucas", "6d1babad": "jasmine"
  };

  // Image URL helper: Squarespace CDN images get a sensible width; local ones pass through.
  eleventyConfig.addFilter("img", (src, width) => {
    if (!src) return "";
    if (/squarespace-cdn\.com/.test(src)) {
      if (PREVIEW) {
        const key = Object.keys(previewImg).find((k) => src.includes(k));
        return key ? "assets/preview/" + previewImg[key] + ".jpg" : "assets/preview/placeholder.svg";
      }
      return src.split("?")[0] + "?format=" + (width || 1000) + "w";
    }
    return PREVIEW ? src.replace(/^\//, "") : src;
  });

  return {
    dir: { input: "src", includes: "_includes", data: "_data", output: "_site" },
    templateFormats: ["njk", "md"],
    htmlTemplateEngine: "njk",
    markdownTemplateEngine: "njk"
  };
};
