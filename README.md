# SEO Data Extractor 🔎

**A lightweight, straight-talking Chrome Extension for technical SEOs and web developers.** Built by [Atkinson Smith Digital](https://atkinsonsmithdigital.com/).

Stop digging through page source code and relying on bloated plugins. The SEO Data Extractor pulls the most critical on-page, structural, and server data from any webpage and presents it in a clean, tabbed interface directly in your browser toolbar.

## ✨ Features

* **Page Data:** Instantly view Meta Titles, Meta Descriptions, Canonicals, Meta Robots, and Hreflang tags. Includes a conditional formatting breakdown of H1-H6 tags and image `alt` text auditing.
* **Schema Data:** Automatically detects, extracts, and formats JSON-LD schema into readable, individually expandable accordions. Seamlessly parses complex, nested `@graph` arrays.
* **Social Data:** Renders a live Open Graph preview card to see exactly how your page will look when shared on platforms like LinkedIn, Facebook, or X, alongside a clean list of all raw `og:` and `twitter:` tags.
* **Response Codes:** Features a live, color-coded icon badge indicating the final server status code (e.g., 200, 301, 404). View the complete redirect chain and status codes for every hop before the final destination.

## 🛠️ Tech Stack
* **HTML/CSS/JavaScript** (Vanilla)
* **Chrome Extension Manifest V3**
* **Service Workers** (Background tracking for Web Requests & Navigations)

## 🚀 How to Install Locally (Developer Mode)

If you want to run this extension locally or contribute to the code:

1. Clone this repository to your local machine:
   \`git clone https://github.com/YOUR-USERNAME/seo-data-extractor.git\`
2. Open Google Chrome and navigate to `chrome://extensions/`.
3. Enable **Developer mode** using the toggle switch in the top right corner.
4. Click the **Load unpacked** button in the top left.
5. Select the `seo-data-extractor` folder you just cloned.
6. The extension is now installed! Pin it to your toolbar for easy access.

## 🤝 Contributing
Pull requests are welcome. For major changes, please open an issue first to discuss what you would like to change. 

## 📄 License
Created by Atkinson Smith Digital.
