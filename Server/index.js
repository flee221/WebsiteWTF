import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";
import * as dotenv from "dotenv";
dotenv.config();

const app = express();
// The Gen 3 adapter supplies the listen address; local and Hosting runs default to port 3000.
const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST || undefined;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Amplify compute can write only to temporary storage; local runs keep generated data in data/.
const csvPath =
  process.env.FONT_DATA_PATH ||
  (process.env.AWS_LAMBDA_HTTP_ENDPOINT
    ? "/tmp/wtf-fonts2.csv"
    : path.join(__dirname, "data", "fonts2.csv"));
const defaultCsvPath = path.join(__dirname, "data", "fonts-default.csv");
// Deployment bundles the client inside the compute directory; locally it is a sibling of Server.
const bundledClientPath = path.join(__dirname, "Client");
const clientPath = fs.existsSync(bundledClientPath)
  ? bundledClientPath
  : path.join(__dirname, "../Client");

app.use(express.json());
app.use(express.static(clientPath));
//allowing path to html files

app.get("/", (req, res) => {
  res.sendFile("home.html", { root: clientPath });
});
//Loads home.html upon startup

let dataHeaders = [];
let fonts = [];

{
  // Load before listening so search requests can use the bundled seed on a fresh instance.
  const data = fs.readFileSync(
    fs.existsSync(csvPath) ? csvPath : defaultCsvPath,
    "utf8",
  );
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
}

app.post("/searchFont", (req, res) => {
  // Extract the variable sent from frontend
  const fontName = req.body.font.toLowerCase().trim();
  //BACKEND CONSOLE
  console.log("Font received:", fontName);

  //Search through array from CSV
  let fontSearch = fonts.find((row) => {
    return row[0].trim().toLowerCase() === fontName;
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
      Description: fontSearch[5],
      Base64: fontSearch[6],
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

app.get("/getImages", (req, res) => {
  const galleryFonts = fonts.map((font) => {
    return {
      found: true,
      Family: font[0],
      Category: font[1],
      Variants: font[2],
      Tags: font[3],
      Link: font[4],
      Description: font[5],
      Base64: font[6],
    };
  });

  res.json(galleryFonts);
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
    await fs.promises.writeFile(csvPath, csvToWrite, "utf8");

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

app.listen(port, host, () => {
  console.log(`server is running at http://localhost:${port}`);
});

//create link element
//

// body.fontFamily = "Tangerine";
