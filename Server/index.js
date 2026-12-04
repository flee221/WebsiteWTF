import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";
import * as dotenv from "dotenv";
dotenv.config();

const app = express();
const port = 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// async function to call function with access to API
async function getFonts() {
  const response = await fetch("http://localhost:3000/api/fonts", {
    //changle from just using /api/fonts as the URL to the entire localhosthttps
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(),
  });

  const data = await response.json();
  //console.log(data);
}

const csvPath = path.join(__dirname, "data", "fonts2.csv");
if (!fs.existsSync(csvPath)) {
  getFonts();
}
//call function to get 10 fonts from google API

app.use(express.json());
app.use(express.static(path.join(__dirname, "../Client")));
//allowing path to html files

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "../Client/home.html"));
});
//Loads home.html upon startup

let dataHeaders = [];
let fonts = [];

// Read file with callback
fs.readFile("data/fonts2.csv", "utf8", (err, data) => {
  if (err) {
    console.error("Error reading file:", err);
    return;
  }
  //RAW CSV WRITING
  console.log("File content:", data);
  let table = data.split("\n");
  //split by row
  dataHeaders = table[0].trim().split(",");
  //split by comma, to obtain headers of csv - categories of values stored
  fonts = [];
  for (let i = 1; i < table.length; i++) {
    // Split each row into individual columns by comma
    let row = table[i].trim().split(",");
    row[0] = row[0].toLowerCase();
    // Add the row to the fonts array in order
    if (row.length === dataHeaders.length) {
      fonts.push(row);
    }
  }
  //PARSED CSV WRITING
  console.log(dataHeaders);
  console.log(fonts);
});

app.post("/searchFont", (req, res) => {
  // Extract the variable sent from frontend
  const fontName = req.body.font.toLowerCase().trim();
  //BACKEND CONSOLE
  console.log("Font received:", fontName);

  //Search through array from CSV
  let fontSearch = fonts.find((row) => {
    return row[0].toLowerCase() === fontName;
  });

  if (fontSearch) {
    console.log("Font found:", fontSearch);
    // Send a response back to frontend
    //format for sending to frontend
    res.json({
      found: true,
      Family: fontSearch[0],
      Category: fontSearch[1],
      Variants: fontSearch[2],
      Tags: fontSearch[3],
      Link: fontSearch[4],
    });
  } else {
    console.log("Font not found");
    // Send a response back to frontend even if font isnt found
    res.json({
      found: false,
      message: "Font not found",
    });
  }
});

app.post("/api/fonts", async (req, res) => {
  try {
    const apiKey = process.env.API_KEY;
    //place google fonts API into variable
    if (!apiKey) {
      return res.status(500).json({
        error: "Google Fonts API key is missing",
      });
    }
    //error handling -> return error if no key is accessible

    const response = await fetch(
      `https://www.googleapis.com/webfonts/v1/webfonts?key=${apiKey}&sort=popularity&capability=VF&capability=FAMILY_TAGS`,
    );
    //google fonts URL route
    if (!response.ok) {
      const error = await response.json();

      return res.status(response.status).json({
        error: "Google Fonts API request failed",
        details: error,
      });
    }
    //error handling, return failed request if route to API fails

    const data = await response.json();

    // Return the first 10 fonts with all available information - for MVP
    const fonts10 = data.items.slice(0, 10);

    const headers = ["Family", "Category", "Variants", "Tags", "CSS"];
    const rows = fonts10.map((font) => {
      return [
        font.family,
        font.category,
        font.variants.join("; "),
        font.tags?.[0].name || "No tag",
        "https://fonts.googleapis.com/css?family=" + font.family,
      ];
    });
    //extracting all needed information for csv for each font
    //using .join to place all items in array into one cell, seperated by a ; for later split function
    const csvData = [headers, ...rows];
    //combine two data sources

    //using developer modzilla to determine how to correctly parse the API data
    //into the format ready for CSV
    const csvToWrite = csvData
      .map((row) =>
        row
          .map((value) => {
            return String(value);
          })
          .join(","),
      )
      .join("\n");
    //map iterates through each font and creates a new array with the desired information
    await fs.promises.writeFile(
      path.join(__dirname, "data", "fonts2.csv"),
      csvToWrite,
      "utf8",
    );

    console.log(csvToWrite);
    res.json({
      success: true,
      totalFontsAvailable: data.items.length,
      returnedFonts: fonts10.length,
      fonts: fonts10,
    });

    //do fs write to csv with parsed data you want to insert
  } catch (error) {
    console.error("Google Fonts error:", error);

    res.status(500).json({
      error: "Failed to retrieve Google Fonts",
      details: error.message,
    });
  }
});

app.listen(port, () => {
  console.log(`server is running at http://localhost:${port}`);
});

//create link element
//

// body.fontFamily = "Tangerine";
