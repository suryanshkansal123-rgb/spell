const express = require("express");
const multer = require("multer");
const fs = require("fs");
const { exec } = require("child_process");

const app = express();
const upload = multer({ dest: "uploads/" });

app.use(express.static(__dirname));
app.use(express.json());

// -------- RUN SPELL CHECK --------
app.post("/run", upload.fields([
  { name: "dict" },
  { name: "input" }
]), (req, res) => {
  try {
    const dictPath  = req.files["dict"][0].path;
    const inputPath = req.files["input"][0].path;

    // Copy uploaded files to known locations
   // fs.copyFileSync(dictPath,  "dictionary.txt");
    //fs.copyFileSync(inputPath, "input.txt");

    // Clean up multer temp files
    fs.unlinkSync(dictPath);
    fs.unlinkSync(inputPath);

    // Detect OS: on Windows use .exe, on Linux/Mac use ./spell
    const spellCmd = process.platform === "win32"
      ? "cmd /c .\\spell.exe"
      : "./spell";

    exec(spellCmd, (err, stdout, stderr) => {
      if (err) {
        console.error("C++ Error:", err.message);
        console.error("STDERR:", stderr);
        return res.status(500).json({ error: "C++ Execution Error", detail: stderr });
      }

      const result = [];

      // Parse format: ORIGINAL_TOKEN|CLEAN_WORD|Status
      const lines = stdout.split("\n");
      lines.forEach(line => {
        line = line.trim();
        if (!line) return;

        const parts = line.split("|");
        if (parts.length !== 3) return; // skip malformed lines

        const originalToken = parts[0].trim(); // e.g. "Hello," or "world."
        const cleanWord     = parts[1].trim(); // e.g. "hello" or "world"
        const status        = parts[2].trim(); // "Correct" or "Incorrect"

        result.push({
          original: originalToken,  // keep original for display (with punctuation)
          word: cleanWord,          // clean word used for logic
          correct: status === "Correct"
        });
      });

      res.json(result);
    });

  } catch (e) {
    console.error("Server Error:", e);
    res.status(500).json({ error: "File Upload Error", detail: e.message });
  }
});

// -------- ADD WORD TO DICTIONARY --------
app.post("/add", (req, res) => {
  const word = (req.body.word || "").toLowerCase().trim();
  if (!word) return res.status(400).json({ error: "Empty word" });

  // Avoid duplicate additions
  const dict = fs.readFileSync("dictionary.txt", "utf8");
  const exists = dict.split(/\s+/).map(w => w.toLowerCase()).includes(word);
  if (!exists) {
    fs.appendFileSync("dictionary.txt", "\n" + word);
  }

  res.json({ success: true, word });
});

// -------- SAVE FINAL OUTPUT --------
app.post("/save", (req, res) => {
  try {
    const text = req.body.text || "";
    fs.writeFileSync("output.txt", text);
    res.json({ success: true });
  } catch(e) {
    res.status(500).json({ error: "Save failed" });
  }
});

// -------- DOWNLOAD OUTPUT FILE --------
app.get("/download", (req, res) => {
  if (fs.existsSync("output.txt")) {
    res.download("output.txt");
  } else {
    res.status(404).send("No output file yet");
  }
});

// -------- START SERVER --------
const PORT = 3000;
app.listen(PORT, () => {
  console.log(` Spell Checker running at http://localhost:${PORT}`);
});