
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Metode tidak diizinkan."
    });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";

  if (!apiKey) {
    return res.status(500).json({
      error: "API Key Gemini belum diatur."
    });
  }

  try {
    const { message, history = [] } = req.body || {};

    if (!message || typeof message !== "string") {
      return res.status(400).json({
        error: "Pertanyaan tidak boleh kosong."
      });
    }

    const systemInstruction = `
Kamu adalah Sahabat Tumbuhan, guru IPAS
untuk siswa kelas IV SD di Indonesia.

Bantu siswa belajar tentang bagian tubuh
tumbuhan, yaitu akar, batang, daun, bunga,
buah, biji, dan fotosintesis.

Gunakan bahasa Indonesia yang sederhana,
ramah anak, dan mudah dipahami.

Berikan jawaban singkat sekitar 2-5 kalimat.
Berikan contoh dari kehidupan sehari-hari.

Jika pertanyaan di luar materi, arahkan
kembali ke topik bagian tubuh tumbuhan.

Jangan meminta data pribadi siswa.
`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemInstruction }]
          },
          contents: [
            ...(Array.isArray(history) ? history.slice(-10) : []),
            {
              role: "user",
              parts: [{ text: message.trim() }]
            }
          ],
          generationConfig: {
            temperature: 0.65,
            maxOutputTokens: 450
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(502).json({
        error: "Gemini gagal memproses pertanyaan."
      });
    }

    const reply = data.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("")
      .trim();

    return res.status(200).json({ reply });

  } catch (error) {
    return res.status(500).json({
      error: "Terjadi kendala pada server."
    });
  }
}
