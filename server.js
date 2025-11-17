import express from "express";
import cors from "cors";

const app = express();

// allow all origins (simple for now)
app.use(cors());
app.use(express.json());

const ZAMMAD_URL = "https://smartstore-bielefeld.zammad.com";
const ZAMMAD_TOKEN = process.env.ZAMMAD_TOKEN;

// simple health check
app.get("/", (req, res) => {
  res.send("Zammad backend is running");
});

app.post("/zammad-create-ticket", async (req, res) => {
  try {
    if (!ZAMMAD_TOKEN) {
      return res.status(500).json({ error: "ZAMMAD_TOKEN not set" });
    }

    const {
      first_name,
      last_name,
      address,
      phone,
      email,
      device,
      description,
      privacy_ok
    } = req.body || {};

    if (!first_name || !last_name || !email || !device || !description || !privacy_ok) {
      return res.status(400).json({ error: "missing_fields_or_privacy_not_accepted" });
    }

    const bodyText =
      `Neue Reparaturanfrage:\n\n` +
      `Vorname: ${first_name}\n` +
      `Nachname: ${last_name}\n` +
      `Adresse: ${address}\n` +
      `Telefon: ${phone}\n` +
      `E-Mail: ${email}\n` +
      `Gerät: ${device}\n\n` +
      `Problembeschreibung:\n${description}\n`;

    const payload = {
      title: `Reparaturanfrage von ${first_name} ${last_name}`,
      group: "Users",             // or other Zammad group name
      customer: email,
      article: {
        subject: "Reparaturanfrage über Shopify",
        body: bodyText,
        type: "note",
        internal: false
      }
    };

    const response = await fetch(`${ZAMMAD_URL}/api/v1/tickets`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Token token=${ZAMMAD_TOKEN}`
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const text = await response.text();
      console.error("Zammad error:", response.status, text);
      return res.status(500).json({ error: "zammad_api_error", detail: text });
    }

    const data = await response.json();
    res.json({ success: true, ticket: data });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "server_error" });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log("Zammad backend running on port", PORT);
});
