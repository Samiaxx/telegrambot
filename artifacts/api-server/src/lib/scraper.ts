import axios from "axios";
import * as cheerio from "cheerio";
import { logger } from "./logger";

export interface ScrapedItem {
  text: string;
  imageUrl?: string;
}

export async function scrapeWebsite(url: string): Promise<ScrapedItem[]> {
  try {
    const { data: html } = await axios.get(url, {
      timeout: 15000,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; BotScraper/1.0; +https://example.com)",
      },
    });

    const $ = cheerio.load(html);
    const items: ScrapedItem[] = [];

    // Try to find article/post containers
    const selectors = [
      "article",
      ".post",
      ".news-item",
      ".entry",
      ".article",
      "main p",
    ];

    let found = false;
    for (const selector of selectors) {
      const elements = $(selector);
      if (elements.length > 0) {
        elements.each((_i, el) => {
          const text = $(el).text().trim();
          if (text.length > 50) {
            const img = $(el).find("img").first().attr("src");
            items.push({
              text: text.slice(0, 2000),
              imageUrl: img ? resolveUrl(url, img) : undefined,
            });
          }
        });
        found = true;
        break;
      }
    }

    if (!found) {
      // Fallback: grab body text
      const text = $("body").text().replace(/\s+/g, " ").trim().slice(0, 2000);
      if (text.length > 50) {
        items.push({ text });
      }
    }

    return items.slice(0, 5); // max 5 items per scrape
  } catch (err) {
    logger.error({ err, url }, "Scraping failed");
    return [];
  }
}

function resolveUrl(base: string, relative: string): string {
  try {
    return new URL(relative, base).href;
  } catch {
    return relative;
  }
}
